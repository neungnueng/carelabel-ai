# CareLabel AI

**어떻게 빨지 애매한 옷, 사진 몇 장이면 세탁기에 넣어도 되는지·어떻게 돌릴지 알려주고, 못 빠는 옷은 그 자리에서 세탁소로.**
고려대학교 경영정보시스템(BUSS215-06) 9조 팀 프로젝트

- 데모: https://carelabel-ai.wjddbgus1328.workers.dev (로그인 없이 바로 사용)
- 1분 데모: 홈 화면 아래 "1분 데모 보기" — AI 없이도 항상 같은 흐름을 보여줘요.

## 주요 기능
1. 맞춤 설정 — 세탁기 종류, 자주 빠는 옷, 망친 경험 (선택 동의, 이름·연락처 없음)
2. 라벨 사진 또는 라벨 없이 옷 사진 여러 장 → 원단 후보와 확신도, 다음에 찍을 사진 제안. 70% 미만이면 세탁기 금지
3. 세탁 계획 — 회차별 코스·온도·탈수와 이유, 회차마다 [집에서 빨기] / [세탁소에 맡기기]
4. 세탁소 수거 예약 화면(목업)과 세탁 현황
5. 내 옷장 — 세탁 기록, 결과(괜찮아요/줄었어요/이염됐어요/상했어요)가 다음 계획에 반영

## 구조
| 경로 | 역할 |
|---|---|
| `public/index.html` | 앱 전체 (HTML·CSS·JS 한 파일) |
| `functions/api/ai.js` | 사진과 질문을 Claude API로 보내고 JSON 답을 돌려주는 서버 함수 |
| `functions/api/health.js` | AI 연결 여부 확인 |

API 키는 이 저장소에 없습니다. Cloudflare Pages의 Secret(`ANTHROPIC_API_KEY`)에만 저장합니다.

## 배포 (Cloudflare Pages, Git 연결)
- Framework preset: None · Build command: 비움 · Build output directory: `public`
- Settings → Variables and Secrets: `ANTHROPIC_API_KEY` (Secret). 선택: `MODEL` = `claude-haiku-5-5`
- 남용 방지: 방문자당 시간당 40회, 다른 사이트에서 호출 차단
