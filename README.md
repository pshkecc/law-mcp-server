# 국가법령정보 MCP 서버

국가법령정보 공동활용(open.law.go.kr) API를 Claude에서 도구(MCP)로 쓸 수 있게 해주는 서버입니다.

제공 도구:
- `search_law` — 법령 검색
- `get_law_detail` — 법령 본문 조회
- `search_precedent` — 판례 검색
- `get_precedent_detail` — 판례 본문 조회

## 1. 로컬에서 테스트

```bash
npm install
export LAW_OC_ID=발급받은아이디   # open.law.go.kr에서 신청 시 등록한 ID
npm start
```

정상 실행되면 `http://localhost:3000/` 접속 시 안내 문구가 뜹니다.

## 2. 인터넷에 배포하기 (택 1)

Claude는 Anthropic 클라우드에서 서버에 접속하므로, **공인 인터넷에서 접근 가능한 URL**이 필요합니다. 무료로 시작하기 쉬운 곳들:

### Render.com (가장 간단, 추천)
1. https://render.com 가입 → New > Web Service
2. 이 폴더를 GitHub 레포에 올리고 연결 (또는 "Public Git repository" 없이 수동 업로드도 가능)
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Environment > Environment Variables 에서 `LAW_OC_ID` = 발급받은 아이디 추가
6. 배포 완료 후 나오는 URL 확인 (예: `https://law-mcp-server.onrender.com`)
   → MCP 엔드포인트는 `https://law-mcp-server.onrender.com/mcp`

### Railway.app
1. https://railway.app 가입 → New Project > Deploy from GitHub repo (또는 CLI로 업로드)
2. Variables에 `LAW_OC_ID` 추가
3. 배포 후 생성되는 도메인 뒤에 `/mcp` 붙이면 됨

### Fly.io / 자체 서버
Node 18+ 환경이면 동일하게 `npm install && npm start` 로 실행, 리버스 프록시(nginx 등)로 443 포트 연결.

## 3. Claude에 커스텀 커넥터로 등록

1. claude.ai 접속 → **Customize(설정) > Connectors**
2. **+** 클릭 → **Add custom connector**
3. **Remote MCP server URL**에 배포한 주소 입력
   예: `https://law-mcp-server.onrender.com/mcp`
4. 이 서버는 별도 OAuth가 없으므로 Advanced settings는 비워두고 **Add** 클릭
5. 채팅 입력창 왼쪽 아래 **"+" > Connectors**에서 방금 추가한 커넥터를 켜면
   대화창에 도구(🔧) 아이콘이 뜨고, "개인정보보호법 찾아줘" 같은 요청 시
   Claude가 자동으로 `search_law` 등을 호출합니다.

## 주의사항

- `LAW_OC_ID` 값은 절대 코드에 하드코딩하지 말고 배포 플랫폼의 환경변수로만 관리하세요.
- 무료 플랫폼(Render 등)은 일정 시간 미사용 시 서버가 슬립 상태가 되어 첫 응답이 느릴 수 있습니다.
- open.law.go.kr API는 호출량 제한이 있을 수 있으니, 사용량이 많아지면 사이트의 이용약관/제한 정책을 확인하세요.
