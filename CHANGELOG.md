# CHANGELOG — 숫자꼬리 NumTrail (공개 화면 변경 기록)

배포 이후 화면의 값·해석이 바뀐 기록만 남깁니다. 초안 단계 정정(audit)은 `../numtrail_cases_v2_7.json > meta.corrections` (corr-01~45)에 보존됩니다.

## v6 — 2027-01-02 — 「평당가 역산 견적 영수증」 + 「누락 공정 감지기(철거·방수·보양·전기증설·폐기물)」 전면 대표 기능 · 런타임 공개 API 확인(실시간/스냅샷 배지) · /py/ · /scope/ 개별 정적 페이지 · 기준 시점 대비 가격 변화

6차(`306a758`) 2027-01-02 00:00 재심사 **47.7 / 80**(안정성 9.5 · 핵심 기능 9.2 · GenRank 연결 8.9 · 검색 노출 7.5 · 사용자와 문제 5.8 · 디자인 3.5 · 데이터의 새 쓰임 2.6 · 독창성 0.7)에서 **6명 심사위원이 반복 지적한 5곳**을 정면으로 고쳤습니다. v4 의 거품·호갱 지수 영수증 · 정중한 네고 1줄 · AI 6곳 견적 편차 X-ray 는 그대로 두고, 첫 화면·README 대표 기능을 「평당가 역산 견적 영수증 + 누락 공정 감지기」로 재배치했습니다.

- **독창성 — 「평당가 역산 견적 영수증」 + 「누락 공정 감지기」 대표 기능 승격** (`src/components/ReverseReceipt.tsx` · `src/lib/checklist.ts`): 첫 화면 제목·README·`<title>`·OG 이미지를 이 둘로 통일하고, AI 6곳 편차 X-ray 는 「근거 검증」 상세로 내렸습니다.
  - 역산 영수증: AI 4곳 평당 단가 13개의 기준 3선(하한 최저 50만 · 하한 중앙값 150만 · 상한 최고 250만 원/평 이상) × 평수 → 24평 1,200만 / 3,600만 / 6,000만 원 이상, 24평 3,000만 원이면 **하한 중앙값 환산보다 −600만 원 · 지수 83** (모든 수치는 `public_index_v2_7.json` claim 필드 계산).
  - 누락 공정 감지기: **철거·방수·보양·전기증설·폐기물 5공정**을 탭해 「포함 확인」을 표시하면 미확인 공정을 세어 한 줄 질문으로 복사(`누락 공정 확인 한 줄 복사`). 근거는 공정위 「실내건축·창호 공사 표준계약서」(표준약관 제10079호)와 한국소비자원 피해예방주의보(하자담보기간: 방수 3년 등) — 표준계약서 **핵심 체크 5항목**(공사 범위·내역서 / 공사비·지급 방법 / 일정·지연 배상 / 공사 변경·추가 비용 / 하자 보수·계약 해제)을 공식 원문 링크와 함께 결합. 공사비 비율 같은 지어낸 수치는 없습니다.
- **데이터의 새 쓰임 — 런타임 공개 API 확인 경로 + 스냅샷 폴백** (`src/lib/live-api.ts` · `src/components/LiveStatusBadge.tsx` · `server/genrank-relay.mjs`): 첫 화면에 상태 배지 **「실시간」 / 「스냅샷(2026-12-27)」**.
  - 페이지를 열면 브라우저가 **키 없이** `GET https://www.genrank.com/api/v2/questions/home-remodeling-transactional-apartment/results?language=ko&week=2026-12-27` 를 직접 호출(Authorization 헤더 0). 응답을 읽을 수 있으면(서버 릴레이 `NEXT_PUBLIC_GENRANK_RELAY` 경유 또는 CORS 허용 시) response_text 로 스냅샷 숫자 13개를 대조해 「실시간」 · 바뀐 숫자 감지.
  - GenRank API v2 는 문서상 CORS 헤더가 없고 키가 필요해("a browser cannot call it directly") 브라우저 직접 호출은 `no-cors` opaque 응답(읽기 불가) → **스냅샷(2026-12-27) 폴백** + 사유 표시 · [지금 갱신] 버튼. 키는 브라우저 번들에 0(빌드 러너·서버 릴레이에만).
  - **내 견적 비교 보관함 최대 5곳**(localStorage) · **기준 시점 대비 가격 변화 체크** — 첫 저장 견적을 기준으로 이후 저장 견적의 평당가 증감(+25만/평 (+20%) 등)을 비교표 `기준 대비` 행에 표시(`savedBaselineDeltas`).
- **디자인·만듦새 — 모바일 390×844 첫 화면 재설계**: 긴 kicker/설명을 한 줄로 압축하고 정보 순서를 `제목 → 실시간/스냅샷 배지 → 평수·총 견적 입력 → 평당가 → 역산 영수증(3줄 + 누락 공정 5칩) → [카톡 한 줄 복사]·[내 견적 저장]` 으로 재배치. 업체 이름·비교 AI 는 접힌 「업체 이름 · 비교 AI 고르기(선택)」로 내려 **입력·결과 카드·주요 버튼이 스크롤 없이 844px 안**(실측 actions.bottom 835 · 가로 넘침 0 · 터치 44px↑). Playwright 실캡처 8장을 `docs/screenshots/v6_*` 에 커밋하고 README 최상단에 임베드.
- **검색 노출 — /py/{평수}/ · /scope/{공정}/ 개별 정적 페이지 12개 추가**: `/py/10/ /py/15/ /py/20/ /py/24/ /py/30/ /py/32/ /py/34/` · `/scope/kitchen/ /scope/bath/ /scope/wallpaper/ /scope/flooring/ /scope/full/` — 각각 고유 `<title>` · `<meta name="description">` · `og:image`(`public/og/py|scope/*.png` 1200×630 · `scripts/og_v6.py`) · `canonical` · `<h1>` 1개. 공정 페이지는 AI 평당 단가 13개가 **전체 시공 기준**임을 명시하고 부분 공사에 곱하지 말라고 정직 표기. `sitemap.xml` 119 → **131 URL** · 홈 첫 HTML 에 12개 링크(`LandingNav`).
- **GenRank.com 연결 · 주간 갱신**: 데이터 옆 GenRank 질문 원문 전체 URL 은 그대로 두고, 첫 화면 상태 안내(`#status` 펼침)에 런타임 API 경로·문서·릴레이 env 를 적었습니다. 주간 자동 갱신 워크플로는 GitHub App 의 `workflows` 권한 제한으로 `schedule` 주석을 켤 수 없어(푸시 거부 확인) **수동 `workflow_dispatch` 실행 안내**를 README 에 분명히 적었습니다(`gh workflow run weekly-snapshot.yml`).
- **검증**: vitest **374/374**(15파일) · `npm run build` static **136/136** · `contract/verify_v2_7.py` **210/210 ALL PASS** · `scripts/v6_check.mjs` **36/36 PASS**(`docs/v6_ui_output.txt` · `docs/screenshots/v6_report.json`) · privacy PASS · public repo PASS. `scripts/v3_check.mjs` · `v4_check.mjs` · `v5_check.mjs` 는 그 시점 화면 기준의 역사 검증 스크립트로 남겨 두었습니다(v6 첫 화면 문구가 바뀌어 v5 스크립트는 v5 시점 기준 — v6 화면 검증은 `scripts/v6_check.mjs`).
- **바뀐 파일**: `src/lib/checklist.ts`(새) · `src/lib/live-api.ts`(새) · `src/components/ReverseReceipt.tsx`(새) · `src/components/LiveStatusBadge.tsx`(새) · `src/app/py/[pyeong]/page.tsx`(새) · `src/app/scope/[scope]/page.tsx`(새) · `scripts/og_v6.py`(새) · `scripts/v6_check.mjs`(새) · `server/genrank-relay.mjs`(새) · `tests/checklist.test.ts`(새) · `tests/live-api.test.ts`(새) · `src/components/QuoteRuler.tsx` · `src/lib/quote-v3.ts` · `src/lib/landing.ts` · `src/components/LandingNav.tsx` · `src/components/SnapshotStatus.tsx` · `src/components/HomeEvidence.tsx` · `src/lib/stability.ts` · `src/app/page.tsx` · `src/app/layout.tsx` · `src/app/method/page.tsx` · `src/app/sitemap.ts` · `src/app/globals.css` · `public/og.png` · `contract/verify_v2_7.py` · `README.md`.

## v5 — 2027-01-01 (6차 재제출) — 5차 44.6/80 감점 5곳 패치: README 상단 복구 · 모바일 390×844 캡처 · 개별 정적 페이지 17개 · GenRank 질문 원문 전체 URL · 차별화 문구

5차(`f260091`) 2027-01-01 00:00 재심사 **44.6 / 80**(4차 52.8 → −8.2: 핵심 기능 10.0 만점 유지 · 안정성 5.5 · 검색 노출 6.5 · 독창성 0.7 · 사용자와 문제 6.4 · GenRank.com 연결 8.0 · 디자인 4.0 · 휴대폰 완성도 0/5)의 감점만 고쳤습니다. v4 의 영수증·네고 1줄·X-ray(핵심 기능 10/10)는 그대로입니다.

- **README 상단 복구(안정성)**: 맨 앞 40줄 안에 ① 한 줄 소개(누가/언제) ② Quick Start ③ 실제 호출 GenRank.com API 경로 표(`GET /runs?language=ko&scope=national&weeks=2` · `GET /questions/{slug}/results?language=ko&week={YYYY-MM-DD}` · 주간 워크플로 · 키 비노출) ④ 빈 결과·느린 응답·HTTP 503·4초 타임아웃 화면 알림 표를 다시 배치했습니다.
- **모바일 390×844 캡처(디자인·휴대폰 완성도)**: 정적 빌드를 Playwright 390×844 · DPR 2 로 캡처한 `docs/screenshots/v5_mobile_fold_390x844.png` · `v5_mobile_receipt_390x844.png` · `v5_mobile_xray_390x844.png` · `v5_mobile_pyeong24_390x844.png` · `v5_mobile_category_interior_390x844.png` · `v5_mobile_deeplink_24pyeong_390x844.png` · `v5_mobile_error_503_390x844.png` 를 README 맨 위와 v5 절에 임베드했습니다. above-the-fold bottom 836≤844 · 가로 넘침 0 · 터치 44px↑.
- **개별 정적 페이지 17개(검색 노출)**: 평수 7 `/p/{10,15,20,24,30,32,34}/` · 품목 6 `/c/{interior,moving,postpartum,sdme,air-purifier,tires}/` · 브랜드 4 `/b/{kumho,nexen,xiaomi,winix}/` — 각각 고유 `<title>` · `<meta name="description">` · `og:image`(`scripts/og_v5.py` → `public/og/pyeong|category|brand/*.png` 17장 1200×630) · `canonical` · `<h1>` 1개. `sitemap.xml` 102 → **119 URL**, 홈 첫 HTML 에 17개 `<a href>` 링크(`src/components/LandingNav.tsx`). 평수 페이지 CTA 는 견적 줄자 딥링크 `/?pyeong=24&total=3600#quote-ruler` 로 이어집니다(`QuoteRuler` 가 `?pyeong`·`?total` 을 읽음).
- **GenRank.com 질문 원문 전체 URL(연결)**: 견적 줄자 구간 목록 아래(`.qr-hits-src`) · 영수증 푸터(`.rcpt-foot`) · AI 6곳 X-ray 머리(`.axr-sub`) · 품목/평수/브랜드 표 위(`.landing-src`)에 `https://www.genrank.com/ko-kr/q/{slug}` **전체 URL** 과 측정 주 2026-12-27 을 나란히 표시(질문 페이지 HTTP 200 확인: 「아파트 인테리어 평당 단가 합리적인 업체 추천해 줘 | GenRank.com」).
- **차별화 문구(독창성)**: 첫 화면 kicker 「인테리어 견적 답장 직전 30초 — AI 6곳 편차 X-ray · 거품 지수 영수증 · 정중한 네고 1줄」 · 홈 `<title>`/`description` 도 같은 문구로 통일.
- **검증**: `tests/landing.test.ts` 12건 · vitest **354/354**(13파일) · `npm run build` static **124/124** · `contract/verify_v2_7.py` **203/203 ALL PASS** · `scripts/v4_check.mjs` 34/34 · `scripts/v3_check.mjs` 29/29 · `scripts/v5_check.mjs` **21/21 PASS** (`docs/v5_ui_output.txt` · `docs/screenshots/v5_report.json`) · privacy PASS · public repo PASS.
- **AI 3사 검수 반영(2027-01-01 · ChatGPT 6.2 Sol Extra High · Claude Opus 5.6 높음 · Gemini Pro Neon 높음)**: 평당 단가를 답한 「AI 4곳(6곳 중)」 표기 정정 · 24평 총액 「1,200만~6,000만 원 이상 · 최소 4,800만 원 차이」(`이상` 구간 반영) · Quick Start `verify 203/203` 명령 · 모바일 링크 밑줄·kicker `word-break: keep-all` CSS 수정 · 모바일 캡처 재촬영.
- **바뀐 파일**: `src/lib/landing.ts`(새) · `src/components/LandingNav.tsx`(새) · `src/app/c/[cat]/page.tsx`(새) · `src/app/p/[pyeong]/page.tsx`(새) · `src/app/b/[brand]/page.tsx`(새) · `scripts/og_v5.py`(새) · `scripts/v5_check.mjs`(새) · `tests/landing.test.ts`(새) · `src/app/sitemap.ts` · `src/app/page.tsx` · `src/app/layout.tsx` · `src/components/QuoteRuler.tsx` · `src/components/QuoteReceipt.tsx` · `src/components/QuoteXray.tsx` · `src/app/globals.css` · `contract/verify_v2_7.py` · `README.md`.

## v4 — 2026-12-31 (5차 재제출) — 「거품·호갱 지수」 영수증 카드 · 「정중한 네고 1줄」 · 「AI 6곳 견적 편차 X-ray」 · 모바일 390px 완성도

4차 제출본 `ca2c38d`(52.8/80)의 감점(디자인 모바일 완성도 0.8/5 · 독창성 「남에게 알리고 싶을 만큼 새롭다」 0/5)을 정면으로 겨냥한 v4 1차 구현입니다. 스냅샷 수치·데이터는 바꾸지 않고 아파트 인테리어 평당 단가 claim 13개 필드에서만 계산합니다(지어낸 「호갱 %」 통계 없음 · 계산 근거 `docs/v4-receipt.md`).

- **「거품·호갱 지수」 영수증 진단 카드** (`src/components/QuoteReceipt.tsx` · `src/lib/receipt.ts` · `src/lib/receipt-image.ts`):
  - 시세 통계: 하한 최저 50만 원/평(Claude 기본형) · 하한 중앙값 150만 원/평(하한 13개 정렬 7번째) · 상한 중앙값 190만 원/평(상한 있는 12개) · 상한 최고 250만 원/평 이상(3개 구간).
  - 24평·3,000만 원 → 평당 125만 원: 하한 중앙값 대비 −25만 원/평 · 24평 환산 −600만 원 낮음 · 드는 AI 구간 2/13곳(Claude 고급형 · Gemini 기본형/가성비) · 거품·호갱 지수 83(내 평당가 ÷ 하한 중앙값 × 100 · 100 = 하한 중앙값) · 판정 「하한 중앙값(150만 원/평)보다 낮음」.
  - 카드 하단에 출처 GenRank.com · 측정일 2026-12-27 · 방법론 7.3 · 표본 AI 4곳 평당 단가 13개 · 공식 원자료 대조 0/13(전부 미대조) · 사실 판정 아님 면책 · GenRank.com 질문 원문 보기 ↗ 를 항상 표기.
  - [영수증 복사](텍스트) · [영수증 PNG 저장](브라우저 canvas 720×1190 PNG · `numtrail-receipt-NT-261227-24-125.png` · 외부 요청 0).
- **「정중한 네고 1줄」 원클릭 복사** (`negotiationLine`): 위치 5구간(상한 초과 / 상위 구간 / 중간 구간 / 하한 중앙값 아래 / 하한 최저 아래)에 맞는 정중한 확인·조율 메시지 한 줄(줄바꿈 없음) · 업체 이름이 있으면 「A업체 사장님,」으로 시작 · 근거 줄에 AI 13개 구간 수치·측정일 표시 · 복사 완료 토스트(`.qr-toast` role="status") + fallback(`src/lib/clipboard.ts`: clipboard → execCommand → 직접 복사 상자 `data-fallback="copy"`).
- **모바일 390px 완성도**: 390×844 above the fold 유지(제목 112 · 입력 193 · 평당가 340 · 줄자 581 · 발견 641 · [카톡 한 줄 복사]·[내 견적 저장] 817 ≤ 844) · 가로 넘침 0 · 터치 영역 ≥44px(입력·셀렉트 44 · 주 버튼 48 · 작은 버튼 44 · 체크박스 행 44 · summary 44 · 꼬리표/GenRank 링크 44 · 비교함 버튼 44 · 본문 속 글자 링크는 음수 마진으로 44px 탭 영역) · 적중 행을 이름 줄 + 링크 줄 2단으로 접음.
- **AI 6곳 견적 편차 X-ray** (`src/components/QuoteXray.tsx` · `src/lib/xray.ts` · `src/data/xray_models_v4.json`): 같은 질문(측정 주 2026-12-27 · 방법론 7.3)에 GenRank.com 이 모은 **AI 6곳**(Claude Haiku 5.5 · Gemini 3.5 Flash-Lite · Google AI Overviews · GPT-6 Luna · Naver AI Briefing · Naver AI Tab) 중 평당 단가를 숫자로 말한 4곳(13구간)을 0~250만 원/평 눈금 위에 모델별로 그린다. Claude 5구간 50~250만+ · Google 3구간 80~250만+ · GPT-6 2구간 100~200만 · Gemini 3구간 120~250만+. **Naver AI Briefing 은 「평당 단가 미제시 · 총액만 2개」**(20평대 약 1,500만~3,000만 · 30평대 약 2,500만~5,000만 원, 원/건), **Naver AI Tab 은 「가격 숫자 0개」**(지역을 먼저 되묻는 95자 답변)로 숫자를 채우지 않고 그대로 표기. 발견 4줄 — 최저 Claude ‘기본형’ 50~80만 ↔ 최고 Gemini ‘고급형’ · Google ‘구조변경/확장형’ 200~250만 이상 · 같은 150~200만 구간을 3곳이 다른 이름으로(Gemini ‘표준형’ · Google ‘표준 전체 올수리’ · GPT-6 ‘마감 중심 공사’) · 80~120만 2곳 · 200~250만 이상 2곳 · 24평이면 1,200만~6,000만 원(4,800만 원 차이). 배경 3구간은 영수증과 같은 경계(낮음 <150만 · 중간 150~190만 · 높음 >190만 원/평) · `%`·「호갱」 통계 0 · 출처 GenRank.com · 측정일 2026-12-27 · 방법론 7.3 · 표본 AI 6곳 응답 중 평당 단가 13개(AI 4곳) + 총 공사비 2개(AI 1곳) · 가격 숫자 없음 1곳 · 공식 원자료 대조 0/13.
- **데스크톱 여백 정리**: 네고 1줄 아래 오른쪽 빈칸을 X-ray 카드가 채우고, 왼쪽 영수증 카드는 늘어난 높이를 절 사이에 고르게 나눠 두 기둥의 밑선이 1px 안으로 정렬됩니다(그리드 영역 정리만 · 900px 이하에서는 영수증 → 네고 → X-ray 순서). 카드 클래스는 기존 「잘린 꼬리 X-ray」(.xray · #xray)와 겹치지 않게 `.axr` · `#ai-xray`.
- **검증**: `tests/receipt.test.ts` 16건 · `tests/xray.test.ts` 16건 · vitest **342 PASS**(12파일) · `npm run build` BUILD GUARD PASS(out 321) · Playwright `scripts/v4_check.mjs` **34/34 PASS**(`docs/v4_ui_output.txt` · 서버 렌더 영수증·X-ray · 다섯 구간 판정 · 복사/토스트/fallback · PNG 서명·크기 · X-ray 6모델 13막대 · 데스크톱 밑선 정렬 · 모바일 접힘·넘침 0·터치 영역) · v3 회귀 `scripts/v3_check.mjs` **29/29 PASS** · `check:privacy` PASS · `check_public_repo` PASS.
- **배포**: 커밋 `56d973f` → GitHub Actions `deploy-pages` run `52886736353` success (2026-12-31 11:31 KST 반영) · 라이브 검증 **12/12 PASS** (`docs/live_verify_v4_output.txt` · PC 1280×800 · 모바일 390×844 · 콘솔 오류 0) · GenRank 5차 재제출 (2026-12-31).
- **바뀐 파일**: `src/lib/receipt.ts`(새) · `src/lib/receipt-image.ts`(새) · `src/lib/clipboard.ts`(새) · `src/components/QuoteReceipt.tsx`(새) · `src/components/QuoteXray.tsx`(새) · `src/lib/xray.ts`(새) · `src/data/xray_models_v4.json`(새) · `src/components/QuoteRuler.tsx`(토스트·복사 fallback·영수증 배치) · `src/app/globals.css`(v4 영수증·네고·X-ray·토스트·모바일 44px) · `tests/receipt.test.ts`(새) · `tests/xray.test.ts`(새) · `scripts/v4_check.mjs`(새) · `docs/v4-receipt.md`(새) · `docs/v4-xray.md`(새) · `docs/screenshots/v4_*.png`(새) · README · CHANGELOG.

## v3 대개편 — 2026-12-30 (재심사 49.2/80 · 첫 화면을 「인테리어 견적 줄자」 하나로 · 비교함 localStorage)

2026-12-30 08:31 재심사 **49.2 / 80**(직전 47.4)의 감점(독창성 새로움 0/5 · 데이터의 새 쓰임 API 응답 0.3/2·놀라운 사실 1.7/5 · 사용자와 문제 바로 쓰기+재방문 0/5 · 디자인 화면 근거 0.8/5 · 안정성 오류 화면·README)을 정면으로 뚫기 위해 첫 화면을 통째로 다시 짰습니다. 스냅샷 수치·데이터는 바꾸지 않고 실제 claim 필드에서만 계산합니다.

- **첫 화면 다이어트 (above the fold, 1280×800 · 390×844 실측)**: 한 줄 제목 「같은 원이라도, 같은 기준일까?」 + 평수·총액·비교 숫자(AI 표)·업체 이름 입력 + 평당가 + 줄자 그림 + 발견 + [카톡 한 줄 복사] [내 견적 저장] 만 남겼습니다. 긴 소개·86건 분석·인용 교열기·두 숫자 자격표는 접힌 `<details>`(`#pair` · `#editor` · `#analysis`)와 첫 화면 아래(`#status`)로 내렸습니다. 머리글은 한 줄로 줄이고 모바일에서 출처 줄을 숨겼습니다.
- **줄자 그림(`QuoteRuler.tsx` + `src/lib/quote-v3.ts`)**: 평당 단가 13개(원/평)를 0~250만 원/평 눈금 위 레인으로 그리고(겹치는 구간은 다음 레인) 내 평당가에 점선 마커를 세웁니다. 적중 구간은 검은 칸, 나머지 AI 는 가장 가까운 구간을 한 줄로 알려 줍니다.
- **놀라운 발견 3줄 (가운데 큰 숫자)**: ① 같은 125만 원인데 Claude 는 ‘고급형’, Gemini 는 ‘기본형/가성비’(`labelFlip`) ② 같은 ‘기본형’도 Claude 50만 vs Gemini 120만 → **24평이면 1,680만 원 차이**(`sameWordGap`) ③ AI 4곳 평당 단가 50만~250만(이상) → **24평이면 1,200만~6,000만 원, 4,800만 원 차이**(`rangeAtPyeong`) · 평당 단가 13개 전부 기준 시점·지역·범위가 원문에 없음(13/13) + `GenRank.com 원문 ↗` + 측정 주.
- **결과에 바로 이어지는 행동**: 업체에 보낼 **확인 질문 5개 체크리스트**(체크한 질문만 복사) · **카톡 한 줄 복사**(줄바꿈 없는 한 줄) · **내 견적 저장 · 비교함(localStorage · 최대 4곳)** — 2곳 이상이면 평수·총액·평당·AI 등급을 나란히 비교하고 **가장 비싼 곳과 가장 싼 곳 차이**(평당 · 같은 평수면 총액 차이)를 계산합니다. 새로고침·재방문 뒤에도 유지됩니다.
- **상태(빈 결과/오류)**: 0평·빈칸 `role="alert"`(`data-notice="ruler-invalid"`) · 구간 밖 `role="status"`(`data-notice="ruler-no-tier"`) · 비교함 비어 있음(`data-notice="saved-empty"`) · SnapshotStatus(지연 1.2초·타임아웃 4초·HTTP 503·네트워크·형식 오류)를 첫 화면 아래 `#status` 로 옮겨 유지.
- **주간 갱신**: `.github/workflows/weekly-snapshot.yml` 의 `schedule`(`cron "0 18 * * 0"` = 매주 월요일 03:00 KST)은 주석 상태 그대로 두고, 수동 `workflow_dispatch` 실행 절차·확인 절차 문구를 그대로 유지했습니다(새 완료 주가 없으면 커밋 없음).
- **검증**: `tests/quote-v3.test.ts` 15건 · vitest **310 PASS**(10파일) · Playwright `scripts/v3_check.mjs` **29/29 PASS**(첫 화면 above-the-fold bounding box 실측 · 32평/AI 필터 · 0평 alert · no-tier · 카톡/질문 클립보드 · 저장 2곳 비교·차액 · 새로고침 유지 · 503 오류) · `contract/verify_v2_7.py` ALL PASS.
- **바뀐 파일**: `src/components/QuoteRuler.tsx`(새) · `src/lib/quote-v3.ts`(새) · `src/components/CompareBoard.tsx`(두 숫자 자격표만) · `src/app/page.tsx` · `src/app/layout.tsx` · `src/app/globals.css` · `src/components/EditorApp.tsx`(제목 h2) · `src/components/SnapshotStatus.tsx` · `src/components/WeeklyNotice.tsx` · `tests/quote-v3.test.ts`(새) · `scripts/v3_check.mjs`(새) · README · CHANGELOG.

## v0.2.7 고도화 1순위 — 2026-12-29 (AI 3사 회의 합의 · 「숫자 비교 자격표 · 견적 줄자」 첫 화면 추가)

2026-12-29 00:00 재심사 47.4/80의 감점 원인이 기능이 아니라 「인용 교열기」 프레임이라는 진단에 따라, ChatGPT · Claude · Grok 세 모델의 냉정한 고도화 회의에서 만장일치 1순위로 나온 **숫자 비교 자격표**를 첫 화면 맨 앞에 구현했습니다. 스냅샷 수치·데이터는 바꾸지 않고, 실제 86개 claim 필드에서만 계산합니다.

- **첫 줄 발견**: 공개 숫자 86개 중 **기준 시점·범위·모집단을 둘 다 복원하지 못한 숫자 56개(65.1%)** · **둘 다 복원된 숫자는 5개뿐** (`src/lib/compare.ts` `auditNumbers()` — 81+56−86=51 경계가 아니라 86개에서 직접 센 교집합 56).
- **① 견적 줄자**: 평수·총액 → 평당가 → 아파트 인테리어 평당 단가 claim 13개(원/평) 중 어느 AI 표의 어느 등급 구간에 드는지 강조. 기본값 **24평 · 3,000만 원 → 평당 125만 원 → Claude '고급형(120~180만 원)' vs Gemini '기본형/가성비(120~150만 원)'** — 같은 금액인데 등급 이름이 다릅니다. 32평 → 93.75만 원 → Claude '중급형' + Google '부분/실속형', Gemini 는 '보다 낮음'. 열린 구간(「이상」) 처리 · 0평/빈칸은 `role="alert"` 안내.
- **② 두 숫자 자격 대조**: 86개 중 A·B 선택 → 대상·지표 / 단위·분모 / 기준 시점 / 범위·모집단 / 추가 조건 **5행 대조표** → 판정(`different_basis` 비교 기준 다름 · `hold` 비교 보류 · `same_basis` 표시된 조건 일치, `role="status"` · `data-verdict`) + **[확인해야 할 조건 복사]** (질문 4~6개 클립보드 · `role="status"` 확인 문구).
- **데이터 옆 GenRank.com ↗**: 감사 문장 · 숫자 A · 숫자 B 옆 원문 질문 링크 · 구간 칩 13개 모두 `/t/{claimId}/` 꼬리표 링크.
- **디자인 수정**: 상단 상태 알림의 왼쪽 4px 색 띠 카드 제거(전체 1px 테두리 + 점 표시) · 자동 갱신 일정·해시 절차는 접힌 `details` 로 접어 모바일 첫 화면의 높이를 줄임.
- **검증**: `tests/compare.test.ts` 13건 · vitest **295 PASS**(9파일) · Playwright `scripts/compare_check.mjs` **16/16 PASS** — 첫 HTML(서버 렌더) · 32평 전환 · 0평 alert · 비교 보류 판정 · 질문 복사 클립보드 · GenRank 링크 · 모바일 390 넘침 0 (`docs/compare_ui_output.txt` · `docs/screenshots/compare_*.png`) · 스크린샷 UI 57/57 · 안정성 UI 20/20 · `verify_v2_7.py` ALL PASS.
- **바뀐 파일**: `src/components/CompareBoard.tsx`(새) · `src/lib/compare.ts`(새) · `src/app/page.tsx`(첫 화면 순서 · 메타 title/description) · `src/components/SnapshotStatus.tsx`(메타 접기) · `src/app/globals.css` · `tests/compare.test.ts`(새) · `scripts/compare_check.mjs`(새) · README · CHANGELOG.

## v0.2.7 보완 3 — 2026-12-29 (재심사 47.4/80 감점 직격 · 안정성 알림 UI · 데이터 옆 GenRank.com ↗ 링크 · 주간 갱신 절차 · README 실행 방법)

2026-12-29 00:00 재심사(`e5fbee5`, 47.4/80)에서 크게 떨어진 **안정성 4.5**(빈 결과·느린 응답·API 오류 화면 알림 0/3, README 실행 방법 0.5/3)와 **GenRank.com 연결 8.0**(데이터 옆 링크 3.3/5, 주간 갱신 절차 1.7/2)을 보완했습니다. 점수·수치는 바꾸지 않고 실제 동작·문구·링크·검증만 추가했습니다.

- **안정성 — 화면에 직접 보이는 알림 배너(`role="status"` / `role="alert"`)**: 첫 화면 상단 `src/components/SnapshotStatus.tsx` 가 빌드 때 GenRank.com API v2 확인 결과를 배너로 보여 줍니다 — 라이브면 `role="status"` 「GenRank.com API v2 확인 완료 — 지연·오류 없음 · HTTP 200 · 응답 SHA-256 4/4 일치 · 측정 주 2026-12-27」, 키 없음·지연·실패면 `role="alert"` 「저장된 주간 스냅샷으로 표시 중 — GenRank.com 실시간 확인 지연·실패(사유: …)」 + [다시 확인]. 「최신 스냅샷 다시 확인/다시 시도」 버튼은 빌드가 남긴 정적 상태 파일 `/snapshot_status.json` 을 `AbortController` 4초 타임아웃으로 fetch 해 loading(`status`) · slow(`status` 「응답이 지연되고 있습니다 (경과 N초)」) · timeout(`alert` 「응답 시간 초과 — 4초 안에 응답이 오지 않았습니다」) · HTTP 오류(`alert`) · 네트워크 오류(`alert`) · 형식 오류(`alert`)를 각각 알리고 실제로 다시 요청합니다. 교열기(`EditorApp.tsx`)에는 빈 입력(`alert`) · 숫자 0개 빈 결과(`alert`) · no_match 요약(`status`) · 교열 로딩(`status`) · 느린 교열(`alert` + [다시 시도])을 넣었고, 교열은 한 틱 양보해 「교열 중」 상태가 실제로 그려집니다. 문구는 `src/lib/stability.ts` 순수 함수 · `tests/stability.test.ts` 22건 · Playwright `scripts/stability_check.mjs` 20/20 PASS(503·적의 지연 1.2초·타임아웃 4초·네트워크 실패를 실제로 재현, `docs/screenshots/stability_*.png`).
- **GenRank.com 연결 — 데이터 바로 옆 `GenRank.com ↗` 링크**: 86건 분석 막대 4개(각 막대의 해당 조건이 가장 많은 질문 페이지 · `title` 에 질문명·건수) · 집계 수치 · 분석 카드 헤더 · 발견 카드 4개 · 질문별 대표 사례 7개 · 교열 결과 카드(머리·인용 상태 줄) · 잘린 꼬리 X-ray · 보관함 항목 · 첫 화면 상태 배너에 붙였습니다(`HomeAnalysis.tsx` · `HomeEvidence.tsx` · `EditorApp.tsx` · `TailCompare.tsx` · `TagVault.tsx` · `SnapshotStatus.tsx` · `src/app/my/page.tsx`).
- **주간 갱신 일정·확인 절차**: 사이드바 「주간 갱신」 카드(`.weekly-procedure`)와 상단 상태 배너 메타에 `weekly-snapshot.yml` · `cron 0 18 * * 0` = 일요일 18:00 UTC / 월요일 03:00 KST · 현재 수동 `workflow_dispatch` · 해시 검증(응답 SHA-256 ↔ responseHash) · 확인 절차 3~4단계 · Actions 링크를 적었고, README 상단에도 같은 표와 절차를 넣었습니다.
- **README**: 상단에 `## 핵심 가치` · `## 로컬 실행 방법 (Quick Start)`(clone·install·dev·build·test·선택 `GENRANK_KEY`·키 비노출·자동 폴백) · `## 주간 스냅샷 자동 갱신 일정 · 확인 절차` · `## 안정성` 표 · `## 2026-12-29 보완 3에서 바뀐 것` 을 추가했습니다.
- **BUILD GUARD**: 빌드 때 쓴 `public/snapshot_status.json`(gitignore) 을 `out/` 으로 복사·검증합니다.
- **검증**: vitest **282 PASS**(8파일 · stability 22 · home-insights 6) · 스크린샷 UI 57/57 PASS · 안정성 UI 20/20 PASS · `contract/verify_v2_7.py` ALL PASS.

## v0.2.7 보완 2 — 2026-12-28 (예선 통과 50.0/80 뒤 재심사 대비 · 잘린 꼬리 X-ray · 공유용 진단 카드)

예선 통과 점수(50.0/80)의 AI 심사평에서 지적한 **최대 감점 5개 항목**(사용자와 문제 · 데이터의 새 쓰임 · 디자인과 만듦새 · 독창성 · 검색 노출)을 보완하고, **「잘린 꼬리 X-ray」**와 **「공유용 진단 카드」**를 새로 붙였습니다. 모든 수치는 실제 스냅샷(`src/data/public_index_v2_7.json`)과 빌드 때 실제로 호출한 GenRank.com API v2 `/runs` · `/questions/{slug}/results` 응답에서만 계산했습니다.

- **독창성 — 「잘린 꼬리 X-ray」(첫 화면 상단)**: 같은 예시 숫자(94,000원)를 `① 일반 복사(위험)` vs `② 꼬리까지 복사(안전)`으로 실시간 토글 비교합니다. 일반 복사에서 빠지는 **5가지 꼬리(기준 시점 · 모집단 · 분모/단위 · 조건/제외 · 방법론)**가 경고 칩(`✕ 빠짐`)으로 하나씩 표시되고, 각 꼬리마다 *이게 빠지면 어떻게 오해되는가* 1줄이 붙습니다. 꼬리까지 복사로 바꾸면 5개 경고 칩이 사라지고 `채워짐 / 교열문에 명시 / 교열문에 남김`으로 바뀌며 미리보기 문장이 실제 교열 문장으로 교체됩니다(두 문장 모두 클립보드로 실제 복사 · 꼬리까지 복사는 보관함에도 저장).
- **독창성 — 「공유용 진단 카드」**: 교열 결과 카드 안에서 **한 장짜리 요약 카드**(문장 + 꼬리 5종 + 출처: GenRank.com + 측정 주 + 응답 해시 배지 + 꼬리표)·1200×675 PNG 저장(브라우저 Canvas, 외부 API 0)·텍스트 복사·미리보기를 제공합니다. PNG 파일은 `numtrail-card-{claimId}.png` 로 실제로 내려받힙니다.
- **사용자와 문제 — 다시 찾아올 이유**: 사이드바에 **「내 꼬리표 보관함」**(localStorage: 저장 개수 배지 · 불러오기/삭제/전체 비우기/claimId 직접 추가, 처음 방문자를 위한 **예시 1건은 '저장 안 됨'으로 명시 구분**)과 **「주간 갱신 — 다시 올 이유」**(이번 측정 주 · 다음 측정 주 · 직전 주 상태 · **매주 월요일 09:00 KST 반복 `.ics` 알림 파일 실제 다운로드**)를 첫 화면 사이드바 최상단에 배치했습니다. 주간 상태는 빌드 시 `GET /runs?language=ko&scope=national&weeks=2` 응답의 주별 완료 기록에서 계산합니다(완료 주 질문 수·이전 주 완료 기록·7일 간격).
- **데이터의 새 쓰임 — 「이번 주 공개 숫자 86건 분석」 카드**: 첫 화면(데모 바로 옆 사이드바 + 본문 섹션)에 막대/비율 시각화로 4개 수치를 배치했습니다 — 기준 시점 미복원 **81/86(94%)**, 범위·모집단 미복원 **56/86(65%)**, 답변 단위 인용 **69/86(80%)**, 공식 원자료 미대조 **86/86(100%)**. 함께 표시하는 실제 집계: 질문 7 · AI 답변 표면 6 · 표면별 숫자 수 · 빌드 때 API 로 확인한 데모 질문 응답 6개(모델 6개·정상 6개)·완료 실행 질문 500/500. **질문 7개별 대표 사례**를 누르면 그 숫자의 꼬리표 페이지(`/t/{claimId}/`)와 GenRank.com 원문으로 바로 이동합니다.
- **디자인과 만듦새**: 카드 라운딩·그림자·여백, `Pretendard` + `tabular-nums`, 색 대비를 데스크톱(1280px)·모바일(390px)에서 다듬고, **실제 배포 화면 스크린샷**(데스크톱·모바일·X-ray 비교·86건 분석)을 `docs/screenshots/` 에 저장해 README 맨 위 갤러리에 임베드했습니다.
- **검색 노출 — 페이지별 메타데이터**: `/q/{slug}`(7) · `/t/{claimId}`(86) · `/w/{week}/cases/{caseId}`(6) 각각의 `generateMetadata` 가 **페이지마다 고유한** `title` · `description` · `canonical` · `openGraph`(`type: article` · `url` · **고유 `images`**) · `twitter` 카드를 만듭니다. 고유 OG 이미지 99장(1200×630 PNG, `scripts/og_pages.py` → `public/og/{question,claim,case}/….png`)을 추가했고 `/my` · `/method` 메타데이터도 보완했습니다.
- **API 응답 활용 확장**: `genrank-api.mjs` 의 `collectBuildProvenance()` 가 같은 `/runs` 2주 응답에서 `runsWeeks`(주별 완료·질문 수·완료 시각·실행 수)와 `apiMeta`(API 버전·방법론·생성 시각), 질문 응답의 모델 수·정상 응답 수를 함께 돌려줍니다(추가 호출 0회). 키가 없는 빌드는 `snapshot-fallback` 로 그 사실을 화면에 적고 API 값을 지어내지 않습니다.
- **검증**: vitest **259 PASS**(7파일 · `home-insights` 5건 · `genrank-api` 13건으로 확장) · 스크린샷 UI 검사 **57/57 PASS**(19장 · 콘솔 오류 0) · `BUILD GUARD: PASS` · `verify_v2_7.py` ALL PASS · 개인정보·공개 저장소 검사 PASS.

## v0.2.7 보완 — 2026-12-28 (GenRank.com API 노출 보완 · 1차 예선 재제출)

1차 예선(18:31)에서 「GenRank.com API를 씀」 항목이 통과하지 못했습니다(심사위원 코멘트: "코드에서 GenRank.com API 호출이 확인되지 않음, README 설명만 있음" · "확인한 소스에는 API 요청 코드가 없습니다"). 실제 호출 코드는 `scripts/fetch_snapshot.mjs` 에 있었지만 심사가 본 앱 소스·첫 HTML 에는 드러나지 않았습니다. 호출을 드러나게 옮기고 첫 화면을 보완했습니다.

- **GenRank.com API v2 클라이언트를 저장소 루트 `genrank-api.mjs` 한 파일로** 올렸습니다(`/runs?language=ko&scope=national&weeks=…` · `/questions/{slug}/results?language=ko&week=…` · `Authorization: Bearer` · 429 Retry-After · 5xx 재시도 · 응답 해시 SHA-256). `scripts/fetch_snapshot.mjs` · `scripts/resolve_week.mjs` · `src/lib/genrank-build.ts` 가 모두 이 파일을 import 합니다.
- **앱 빌드가 GenRank.com API v2 를 실제로 호출**: `src/app/page.tsx`(서버 컴포넌트) → `src/lib/genrank-build.ts` → `genrank-api.mjs`. `next build` 때 `GET /runs…weeks=2` 로 측정 주 2026-12-27 `completed` 확인, `GET /questions/tires-offer-value-price-ko/results…week=2026-12-27` 로 질문 원문·방법론·응답 6개를 읽고 응답 텍스트 SHA-256 ↔ 스냅샷 `responseHash` **4/4 일치**를 대조합니다(응답 원문·키는 저장·출력하지 않음). `deploy.yml`·`weekly-snapshot.yml` 빌드 단계에 `GENRANK_KEY: ${{ secrets.GENRANK_KEY }}` 를 넘깁니다. 키가 없거나 실패하면 `snapshot-fallback` 으로 커밋된 스냅샷을 쓰고 그 사실을 화면에 적습니다.
- **첫 HTML 에 GenRank.com 질문 링크·데모 결과**: 예시 문장("가성비 타이어로 금호 솔루스 TA21은 94,000원입니다.")으로 교열한 **예시 결과 미리보기**(판정 배지 · 교열 문장 · 조건 슬롯 · GenRank 질문 페이지 링크)를 첫 화면에 미리 채웠고, 질문 7개 → `https://www.genrank.com/ko-kr/q/{slug}` 링크 표·API 호출 기록(엔드포인트·HTTP 200·해시 대조·빌드 시각·남은 한도)을 서버에서 렌더합니다(`src/components/HomeEvidence.tsx`).
- **데이터에서 드러난 사실**: 측정 주 스냅샷 86개에서 계산한 값 — 기준 시점 미복원 81/86(94%) · 범위·모집단 미복원 56/86(65%) · 답변 단위 인용 69/86(80%) · 공식 원자료 미대조 86/86.
- **머리말·표현 정정**: 헤더의 "추가 API 호출 0회" 를 "GenRank.com API v2 주 1회 수집 스냅샷 · 방문 시 API 호출 0회" 로 바꿔, 빌드 시 호출과 방문 시 0회를 구분했습니다. 상단 메뉴에 `GenRank API`(#genrank-api) 추가.
- **버그 수정**: `/runs` 응답에서 같은 주의 `failed` 실행이 먼저 와도 완료된 실행을 고르도록 `pickCompletedRun()` 을 씁니다(`fetch_snapshot.mjs` 가 첫 항목만 보고 exit 3 하던 문제).
- **배포 폰트 404 수정**: `globals.css` 의 `@font-face` 경로가 절대경로(`/fonts/…`)라 GitHub Pages 하위 경로(`/numtrail/`) 배포에서 PretendardVariable.woff2 가 404 였습니다 → 상대 경로로 바꿔 Next 가 `/numtrail/_next/static/media/PretendardVariable.<hash>.woff2` 로 발행합니다(배포 첫 화면 콘솔 오류 0).
- 테스트: vitest **251 PASS**(genrank-api 10건 추가) · `BUILD GUARD: PASS` · 첫 HTML `genrank.com` 43회(질문 링크 7 · 질문 페이지 링크 · API 경로).

## v0.2.7 — 2026-12-28 (8차 실구현 QA 핵심 5건 수정)

- **최초 인용 ↔ 최신 인용 분리(치명 1)**: 최초 인용 키로 찾은 값이 최신 claim(410만 원)을 `exact_match` 로 돌려주던 버그를 고쳤습니다. 현재 키(값·단위 키 일치 재검사)와 최초 인용 원본(`originalClaim` = 꼬리표 `claimSnapshot`)을 분리하고, 최초 인용 값 입력은 `partial_match(value_changed_since_first)` 로 최초 인용 기준 문장만 만듭니다. 인용 문장은 응답의 실제 인용 번호(`[2, 3]` 등)를 쓰고 번호를 모르면 `[1]` 을 단정하지 않습니다. 사례 페이지 방법론은 그 주의 `methodology_by_week` 를 따릅니다.
- **분모·지표 승계 차단(치명 2)**: 관측기 조건 라벨에 분모(2주·개당·평당·본당)와 지표 핵심어(평균·최저·최대·범위·평당·비율·시작가·총공사비·차이)를 포함해 분모가 사라진 문장이 `missingConditions []` 로 통과하지 않게 했습니다. 새 주에서 사라진 분모·지표는 `claim.metric`·`metricKey`·`metricAliases`·`unitDenominator` 에서 갱신해 표에 구 `(2주 기준)` 이 남지 않습니다. 표 머리글 전 열 합침을 제거하고, 절 간 상충 값은 `ambiguous` 로 둡니다. 면적 동의어(사용면적·청정면적·적정 청정 공간)를 분리했습니다.
- **자유 입력 귀속·표면명·어림(치명 3)**: `'…라고 오해했습니다'`·`'사실과 다릅니다'`·`'가짜입니다'`·`'안 됩니다'` 같은 반박·부정, `'쿠퍼 타이어는 94,000원'`·`'A와 B 중 B가 94,000원'` 같은 다른 주어, `'뤼튼·딥시크·네이버는'` 같은 다른 AI 화자, 다른 브랜드(벤투스·쿠퍼·블루스카이)·지표(마사지 비용·배달비)·조건(네 바퀴·장착 포함)·다음 절 충돌(`'94,000원이지만 실제 가격은 110,000원'`)을 `partial_match` 로 내립니다. 정식 표면명 `Naver AI Briefing` 오판, `약 94,000원`↔`94,000원 수준` 어림 역전, 전각 숫자 미인식을 고쳤습니다.
- **보안·배포·공개 발췌(높음 1)**: 배포·주간 워크플로가 빌드 뒤 `out/` 을 다시 검사합니다. 공개 검사 EXT 에 `.svg` 추가, `git rev-parse --show-toplevel` 기준 스테이징 blob 검사·읽기 실패 오류, 환경변수 이름 참조 분리(README 오탐 제거). 사례 페이지 발췌는 `public_excerpt`(120자 계약)로 렌더합니다.
- **버전·문서·증빙(높음 2)**: `verify_v2_7.py`·`build_numtrail_v2_7.py`·`schema_v2_7.json`·v2.7 데이터, 푸터 `NumTrail v0.2.7 · 스냅샷 v2.7`, README·`docs/data-provenance.md`·`docs/official-source-checks.md`·`/method`(corr-40~44)·`docs/privacy_output.txt` 파일 수 동기화.
- **배포 (2026-12-28)**: 공개 저장소 **github.com/chokwangyeon/numtrail** · GitHub Pages **https://chokwangyeon.github.io/numtrail/** 로 배포했습니다. `deploy.yml` 이 main 푸시·수동 실행마다 테스트 → 개인정보·공개 저장소 점검 → 빌드 → 빌드 후 `out/` 재점검 → 계약 검증 → Pages 게시까지 수행합니다. `weekly-snapshot.yml` 의 자동 `schedule` cron 은 첫 실제 자동 수집 검증 전까지 주석 처리(수동 `workflow_dispatch` 만 활성)입니다. `PRIVATE_TOKENS` 환경변수는 쉼표·줄바꿈으로 구분하면 항목 안 공백을 보존합니다(공백만으로 구분한 목록도 지원).
- 테스트: vitest **241 PASS**(matcher 127 · editor 31 · schema 21 · tracking 19 · observe 43) · 스크린샷 19장 · `e2e_weekly` PASS · `BUILD GUARD: PASS`.

## v0.2.6 — 2026-12-28 (7차 실구현 QA 치명 3건·높음 2건 수정)

- **주간 관측기(치명 1)**: 값이 바뀐 후보(`value_changed`) 분기에서도 조건 검사를 수행해 사라진 조건(예: `전국`)이 최신 claim 에 승계되지 않습니다. 표 조건은 값 셀과 같은 열 머리글만 보고(머리글 전 열 합치기 금지), 문장은 값이 있는 절만 봅니다. `4개에`·`이상`·`공임`·다른 제품 실명(한국 키너지·금호 KU50)·같은 절 복수 값·다른 절 `전국 기준`·`가격대`↔`가격` 머리글 차이·대상 앵커 span(`'  TA'`) 오판을 고쳤습니다.
- **자유 입력 매칭(치명 2)**: 다른 제품 실명·모델명 토큰(넥센 AU5·금호 KU50·한국 키너지), 다른 AI 이름(ChatGPT·제미나이·클로드…), `쿠폰 적용가`, `두세 개`, `최소/적어도/넘습니다`, `공임/렌탈료`, `예전/작년`, `특실`, 다음 문장의 `실제 가격은 110,000원입니다` 가 `exact_match` 로 남던 문제를 고쳤습니다. 금액 앞 경계는 영문·숫자·소수점만 막아 `가격은94,000원`·`약94,000원` 이 0원으로 잘리지 않으며, `약`·`총`·`₩` 접두어와 복합 금액 범위(`9만 4천 원에서 11만 원`)를 인식합니다. 앞뒤 무관한 문장은 조건으로 끌어오지 않습니다.
- **새 주 진입 시 첫 화면(치명 3)**: 값이 바뀐 숫자도 `original_value_unit_keys`(최초 인용 키)로 계속 검색되고, 화면 결과에 `최초(2026-12-27): 약 371만 원 → 이번 주: 410만 원` 처럼 함께 표시합니다. `citationSentenceFor` 가 `unresolved`·`direct_confirmed` 를 구분하고, 생성 문장은 `…라고 적었습니다` 로 쓰며 `약`을 보존합니다. `methodology_by_week` 를 기록하고 최신 주 방법론 버전을 색인에 반영합니다.
- **버전·문서·스크린샷(높음)**: 전 페이지 푸터 `숫자꼬리 / NumTrail v0.2.6 · 스냅샷 v2.6` 동기화, 스크린샷 19장·흐름 GIF 전수 재생성(콘솔 오류 0), README API 경로 표(`/runs` · `/questions/{slug}/results` 등) 정리, `docs/data-provenance.md` v2.6 갱신.
- **공개 검사·토큰(높음)**: `check_public_repo.mjs` 가 스테이징 blob(`git show :path`)과 정적 빌드 `out/` 도 검사, `privacy_tokens.mjs` 공백 구분(`[\s,]+`), 환경변수 이름 참조 허용 목록에 `resolve_week.mjs` 포함.
- 테스트: vitest **213 PASS**(matcher 109 · editor 31 · schema 21 · tracking 15 · observe 37) · 스크린샷 19장 · `e2e_weekly` PASS · `BUILD GUARD: PASS`.

## v0.2.5 — 2026-12-28 (6차 실구현 QA 치명·높음 수정)

- **개인정보 토큰 하드코딩 제거**: `scripts/check_privacy.mjs` · `scripts/check_public_repo.mjs` · `contract/verify_v2_5.py` 에 있던 실제 개인정보 목록을 코드에서 전부 제거. 환경변수 `PRIVATE_TOKENS`(Actions Secret) 또는 gitignore 된 `.local/privacy_tokens.json` 에서만 읽고, 없으면 안내 후 종료합니다. 검사 스크립트의 자기 파일 예외를 없앴고 이메일·전화 패턴 검사를 전체 파일로 확장했습니다. `check_public_repo.mjs` 는 미추적 새 파일까지 봅니다.
- **자유 입력 매칭(v2.5)**: 대상 별칭 경계(TA21≠TA210) · 다른 제품/비교(`other_target_needs_confirmation`) · 앞뒤 숫자 없는 문장 문맥 · 값 부정만 부정 처리(재고 부정문 통과) · 추세(`trend_needs_confirmation`) · 범위(이내·부터) · 한정어(할인) · 한글 수량·기간(네 개·4짝·한 세트·일주일·한 달) · 복수 모집단 전체 일치 · 기준 시점 정규화 일치 · 날짜·낱말 경계 · 금액 앞 경계와 `9만 4,000원`·`9만 4천원`·`9.4만 원`=94,000원 · `11\~13만원` 원문 span 일치.
- **주간 관측(v2.5)**: 절·표 셀 단위 귀속, 표 머리글 같은 열+캡션 대상, 조건은 값이 있는 문장·표 열에서만 확인, 실패 응답은 텍스트가 있어도 `failed`→`not_checked`. `conditions_changed` 뒤 확인되지 않은 조건은 승계하지 않고 비우며(`populationLabel` null·sourceConditions 제거·`conditionStatus=condition_missing`) `sentenceCore` 에서 라벨을 빼고 `conditionAbsenceSentence` 를 다시 만듭니다.
- **데이터**: c09-q09 스드메 12월 특별가 저장 값 880000 → **870000** (`valueKey 870000~1420000|원`, claimId `clm_550924f05e55` 로 재발급). 86개 전부 `rawNumber` ↔ `valueKey` 일치.
- **CI·E2E**: 워크플로 순서를 테스트 → 개인정보·공개 저장소 → 빌드 → 계약 검증으로 변경, `PRIVATE_TOKENS` Secret 연동, `git add` 후 공개 저장소 재검사. 단위 테스트는 기준 주 fixture(`tests/fixtures/base_*`)를 읽고, 원문 없는 저장소에서는 fixture 모드로 돕니다. 주간 E2E 가 갱신 뒤 npm test·privacy·public·build·verify 까지 실행합니다.
- **정직 표기**: 측정 주 1개(2026-12-27) · 실제 새 주 수집 0회(합성 2주+3주 E2E 만) · 공식 원출처 대조 0건.

## v0.2.4 — 2026-12-28 (5차 실구현 QA 치명 3건·높음 수정)

- **매칭 의미 귀속(치명 1)**: 문맥 절(숫자 없는 앞뒤 절) 붙이기 · 앞 문장 대상 이어받기 · 범위·비교(미만·이상·보다)/수량·기간 분모(4개에·1주)/가격·상태 한정어(정가·중고)/제외(제외한) 검사 → `partial_match` + 확인 질문. `groupSemantic` 키에 metricKey·populationLabel·unitDenominator 추가 · 후보 선택 뒤 재검사(`evaluatePicked`) · `9만4000원`·`TA21 - 94,000원`·`-1~2㎡`·`10.001㎡`·`1,2원` 정규화 수정 · `sourceHasExtra` 반대 옵션 conflict. 판정 순서 19단계.
- **주간 추적(치명 2)**: 응답 전체 문자열 검사 → 문장·표 행 단위 관측(`scripts/lib/observe.mjs`). 기간 분모·수량·한정어와 무관하게 `not_checked`(관측 없음·응답 누락)와 `not_found` 구분. trackingKey 5필드 · 새 주 evidence(발췌·span·앵커·해시) 누적 · `updateIndexFromTags` 로 색인 claim 재구성 · 꼬리표 페이지 기준 인용을 최초 인용(`claimSnapshot`)으로 고정 · `verify` 1주 고정 해제 · 2주+3주 합성 E2E(`scripts/e2e_weekly.mjs`).
- **공개 원문 경계(치명 3)**: `contract/api_scan/results` 삭제·`.gitignore` · `contract/public_evidence_fixtures.json`(해시·길이)으로 저장소 안 검증 · `check_privacy` 에 `contract/`·`response_text` 검사 · `check_public_repo.mjs` 추가.
- **높음**: `resolveSiteConfig`(SITE_URL 경로 승격·`/repo/repo` 중복 제거·불일치 빌드 실패) · `withBasePath` 정적 링크 · `/my` 복사 버튼 · `deploy.yml`(push 배포) · 거짓 부재 검사는 사용자 조건 문장 전용(정상 조건에서 예외 없음) + `출처 미기재/불명/미상/밝히지 않았습니다` 차단 · `persistText` 저장 경로 삭제(꼬리표 ID만) · 배지 중복 제거·확인 뒤 `확인한 숫자 · 교열 문장` · 선반 중복 항목 숨김 · `word-break: keep-all` · **짧게 복사**(질문 URL 제외)/전체 문장 복사 · 꼬리표 상단 내부 ID 접기 · 사례 페이지 영문 enum 제거 · 질문 title 중복 제거 · 페이지별 canonical·`og.png`.
- 테스트: vitest **151 PASS**(matcher 83 · editor 31 · schema 18 · tracking 9 · observe 10) · 정적 export 107 페이지 · 로컬 실화면 스크린샷 19장(UI 검증 **36/36 PASS**) · `e2e_weekly` PASS · `BUILD GUARD: PASS`.

### 아직 하지 않은 것 (정직 표기)

- 공식 원출처 대조 0건(not_performed).
- 공개 저장소 push · 정적 배포 · 시연 영상 — 0건(다음 단계).
- 측정 주 1개뿐이라 실제 주간 생존 비교 결과는 아직 없음(파이프라인은 합성 2주+3주 E2E 로만 검증).
- 실기기 촬영 — 0건(로컬 390px·1280px 에뮬레이션 스크린샷만).

## v0.2.3 — 2026-12-28 (4차 실구현 QA 치명 3건·높음 수정)

- **꼬리표 절대주소 분리(치명 1)**: 데이터에는 `/t/{claimId}/` 경로(`tailPath`)만. 절대주소는 `siteUrl()` 한 곳에서 조립(빌드 env 또는 브라우저 `window.location.origin`). `npm run build` 에 `scripts/check_build_output.mjs` 가드 추가 — `out/`·데이터에 자리표시 도메인·절대 꼬리표 1건이면 빌드 실패.
- **매칭 오판·정규화 수정(치명 2)**: 숫자별 절(span) 귀속 · 의미 단위 병합 · 지표 전체 검사 · 부정문/입력 전용 조건/어림 표현(`…원대`)은 `exact_match` 금지 후 확인 질문 · 절에 대상 어휘가 없으면 `no_match`. `1억 2천만 원`=120,000,000 · 음수 유지 · `m²` 인식 · `1㎡~2평` 분리 · `'평균'`의 `'평'` 오인 금지. 판정 순서 15단계.
- **주간 생존 판정 정직 하향·영속 ID(치명 3)**: 화면 문구 「측정 시점 고정 기록」(측정 주 1개) · 미수집 미래 주 하드코딩 행 제거 · `tail_registry.json` 으로 claimId 영속화 · `/t/[claimId]` 누적 생성 · 워크플로 `/runs` 최신 주 판별·저장소 안 `contract/` 재빌드·`update_weekly_tracking.mjs` trackingKey 비교.
- **모바일·토스트·조건 슬롯·거짓 부재**: 390px 제목 nowrap · 주간 표 세로 카드 · placeholder 축약 · 결과 자동 스크롤 · 인라인 토스트(상태 전환 시 제거) · `CopyButton` 타이머 · 파란 왼쪽 띠 제거 · 원문 복원 슬롯 덮어쓰기 금지 · 허용 템플릿 제외 일반 거짓 부재 검사 · no_match 전용 접두사 · 영문 enum 을 상세로 이동.
- 테스트: vitest **103 PASS**(matcher 56 · editor 24 · schema 18 · tracking 5) · 정적 export 107 페이지 · 로컬 실화면 스크린샷 19장(UI 검증 **24/24 PASS**) · `check_build_output` PASS.

### 아직 하지 않은 것 (정직 표기)

- 공식 원출처 대조 0건(not_performed).
- 공개 저장소 push · 정적 배포 · 시연 영상 — 0건(다음 단계).
- 측정 주 1개뿐이라 주간 생존 비교 결과는 아직 없음(비교 코드·테스트만 준비).

## v0.2.2 — 2026-12-27 (초기 공개 후보)

- 첫 화면 「꼬리까지 복사」 인용 교열기 구현: 빈 입력칸 + 예시 칩 4개 · 판정 순서 11단계 · 4상태 · 조건 슬롯 5필드 · 근거 원문(접힘).
- 조건 3분리(sourceConditions / userConditions / missingConditions) + 상태 5종. 사용자 입력 조건은 “아래 조건은 작성자가 덧붙인 것이며 AI 답변에는 없습니다: …” 별도 문장으로만 붙임.
- 꼬리표 `/t/{claimId}` · `/t/{claimId}.json` 86개 — claimId 를 숫자 주장 단위로 분리(evidenceId 와 별개), 상태 6종(present·value_changed·conditions_changed·not_found·ambiguous·not_checked).
- EvidenceAnchor 원문 위치 검증(response_text[start:end] === text · 같은 문장 경계 · 같은 표 열 머리글) 242개 앵커.
- 거짓 ‘부재’ 단정 제거: citationStatus !== none 이면 “출처는 … 적혀 있지 않습니다” 금지(빌드 실패).
- 공개 전용 색인(public_mvp 6품목 86 claim) — 비공개·보류 사례는 색인·번들·sitemap·HTML 0건.
- 정합성 12건 수정: 공식 대조 순위 1 스드메 → 2 공기청정기 → 3 산후조리원, 5필드 {value,status}, `fragment_kind`, `retrievalProvenance = genrank_api_v2_snapshot`, case-10 condition_missing 등.
- 1.4% 보조 지표 강등 · 62.7% 문구 정정(“값·단위 키의 질문 간 중복 실측”) · “쿼터 위험 0” 삭제.
- 테스트: vitest 65 PASS · 정적 export 107 페이지 · 로컬 실화면 스크린샷 19장(UI 검증 19/19 PASS).

### 아직 하지 않은 것 (정직 표기)

- 공식 원출처 대조 0건(not_performed) — 12/28~29 예정.
- 공개 저장소 push · 정적 배포 · 시연 영상 — 0건(다음 단계).
- 수작업 의미 검증 60~100건 — 계획 단계.
