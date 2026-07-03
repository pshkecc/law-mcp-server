import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import { parseStringPromise } from "xml2js";

// 국가법령정보 공동활용 사이트(open.law.go.kr)에서 발급받은 ID (OC 파라미터)
// 배포 환경의 환경변수 LAW_OC_ID 에 넣어주세요.
const OC = process.env.LAW_OC_ID;
const BASE = "https://www.law.go.kr/DRF";

if (!OC) {
  console.warn("[경고] LAW_OC_ID 환경변수가 설정되지 않았습니다. API 호출이 실패합니다.");
}

async function callLawApi(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`법령정보 API 호출 실패: ${res.status} ${res.statusText}`);
  }
  const xml = await res.text();
  const json = await parseStringPromise(xml, { explicitArray: false });
  return json;
}

function getServer() {
  const server = new McpServer({ name: "korea-law-mcp", version: "1.0.0" });

  server.tool(
    "search_law",
    "국가법령정보 공동활용에서 법령을 검색합니다. 법령명이나 키워드로 검색해서 목록(법령명, 법령일련번호, 공포일자, 시행일자 등)을 반환합니다.",
    {
      query: z.string().describe("검색할 법령명 또는 키워드 (예: '개인정보보호법')"),
      display: z.number().optional().describe("검색 결과 개수 (기본 20, 최대 100)"),
    },
    async ({ query, display }) => {
      const url = `${BASE}/lawSearch.do?OC=${OC}&target=law&type=XML&query=${encodeURIComponent(
        query
      )}&display=${display ?? 20}`;
      const json = await callLawApi(url);
      return { content: [{ type: "text", text: JSON.stringify(json, null, 2) }] };
    }
  );

  server.tool(
    "get_law_detail",
    "법령일련번호(ID)로 법령 본문(조문, 부칙, 별표 등)을 조회합니다. 먼저 search_law로 법령일련번호를 찾아야 합니다.",
    {
      law_id: z.string().describe("법령일련번호 (search_law 결과의 법령일련번호 값)"),
    },
    async ({ law_id }) => {
      const url = `${BASE}/lawService.do?OC=${OC}&target=law&type=XML&ID=${encodeURIComponent(
        law_id
      )}`;
      const json = await callLawApi(url);
      return { content: [{ type: "text", text: JSON.stringify(json, null, 2) }] };
    }
  );

  server.tool(
    "search_precedent",
    "키워드로 판례를 검색합니다. 사건명, 판례일련번호, 선고일자 등을 반환합니다.",
    {
      query: z.string().describe("검색할 키워드"),
      display: z.number().optional().describe("검색 결과 개수 (기본 20, 최대 100)"),
    },
    async ({ query, display }) => {
      const url = `${BASE}/lawSearch.do?OC=${OC}&target=prec&type=XML&query=${encodeURIComponent(
        query
      )}&display=${display ?? 20}`;
      const json = await callLawApi(url);
      return { content: [{ type: "text", text: JSON.stringify(json, null, 2) }] };
    }
  );

  server.tool(
    "get_precedent_detail",
    "판례일련번호(ID)로 판례 본문(판시사항, 판결요지, 참조조문, 전문)을 조회합니다. 먼저 search_precedent로 판례일련번호를 찾아야 합니다.",
    {
      prec_id: z.string().describe("판례일련번호 (search_precedent 결과의 판례일련번호 값)"),
    },
    async ({ prec_id }) => {
      const url = `${BASE}/lawService.do?OC=${OC}&target=prec&type=XML&ID=${encodeURIComponent(
        prec_id
      )}`;
      const json = await callLawApi(url);
      return { content: [{ type: "text", text: JSON.stringify(json, null, 2) }] };
    }
  );

  return server;
}

const app = express();
app.use(express.json());

// Streamable HTTP 방식 (stateless) - claude.ai 커스텀 커넥터와 호환
app.post("/mcp", async (req, res) => {
  try {
    const server = getServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    res.on("close", () => {
      transport.close();
      server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal server error" },
        id: null,
      });
    }
  }
});

app.get("/mcp", (req, res) => {
  res.status(405).json({
    jsonrpc: "2.0",
    error: { code: -32000, message: "Method not allowed." },
    id: null,
  });
});

app.get("/", (req, res) => {
  res.send("Korea Law MCP server is running. MCP endpoint: POST /mcp");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Law MCP server running on port ${PORT}`));
