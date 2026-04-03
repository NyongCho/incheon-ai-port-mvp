# Incheon AI Port MVP

웹 기반 MVP로 구현한 인천공항 AI 여정비서입니다.  
핵심 목표는 `모바일 사전 준비 -> 현장 안내포인트 이어받기 -> 직원 연결` 흐름이 하나의 서비스처럼 이어지는지 검증하는 것입니다.

![AI Port service flow](assets/ai_port_service_flow.png)

## What this MVP shows

- 모바일 화면에서 항공편 번호 입력 후 출발 준비 카드 생성
- handoff token으로 현장 안내 화면에 여정 이어받기
- 현장 화면에서 다음 행동 카드와 mini-map 표시
- 특수수하물, 유실물, 긴급 도움에 대한 직원 연결 요약 제공
- `arrival-lite` 모드로 도착 후 축약 흐름 제공
- 한국어/영어 전환 지원

## What is not included yet

- 실제 인천공항 API 및 공식 데이터 연동
- LLM 기반 맞춤 안내 문장 생성
- Tool Calling 기반 실시간 조회
- RAG 기반 공항 문서 검색
- 4개 국어 전체 지원
- 음성 입력 및 음성 안내
- 영속 저장소
- 직원/관리자 콘솔

즉, 이 저장소는 실서비스가 아니라 공모전 제출용 `MVP implementation repo`입니다.

## AI roadmap

현재 버전은 규칙 엔진이 행동 카드와 예외 분기를 결정하고, 직원 연결 요약은 결정론적 formatter가 생성합니다.  
차후 확장 방향은 다음과 같습니다.

1. `LLM` 기반 안내 문장 생성
2. `Tool Calling` 기반 공식 데이터 조회
3. `RAG` 기반 FAQ 및 정책 문서 검색
4. `신뢰도 기반 직원 연결`

핵심 원칙은 `LLM이 모든 판단을 하지 않는다`는 점입니다. 규칙 엔진과 Tool 경계가 판단을 통제하고, LLM은 설명과 요약을 고도화합니다.

## Demo flow

1. `/`에서 `KE721` 입력 후 `여정 만들기`
2. `출발 준비`, `주차 이동`, `체크인장 이동` 카드 확인
3. `안내포인트로 이어받기` 클릭 후 token 확인
4. `/kiosk`에서 같은 여정이 이어지는지 확인
5. `특수수하물` 버튼으로 직원 전달 요약과 권장 안내데스크 확인
6. `/arrival`에서 도착 후 축약 흐름 확인

## Tech stack

- `React 19`
- `Vite 7`
- `TypeScript 5`
- `Express 5`
- `Zod`
- `nanoid`
- `qrcode`
- `Vitest`
- `React Testing Library`
- `Supertest`
- `Playwright`

## Run locally

```bash
npm install
npm run dev
```

- Client: `http://localhost:5173`
- API: `http://127.0.0.1:4000`

## Verify

```bash
npm run typecheck
npm run test
npm run build
```

## Repo structure

```text
src/client   React UI
src/server   Express API + rule engine
src/shared   shared contracts
tests        unit/integration/e2e tests
assets       service flow image
```
