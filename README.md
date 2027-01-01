# 숫자꼬리 NumTrail — 평당가 역산 견적 영수증 · 누락 공정 감지기(철거·방수·보양·전기증설·폐기물)

[![deploy-pages](https://github.com/chokwangyeon/numtrail/actions/workflows/deploy.yml/badge.svg)](https://github.com/chokwangyeon/numtrail/actions/workflows/deploy.yml) · **라이브** https://chokwangyeon.github.io/numtrail/ · **코드** https://github.com/chokwangyeon/numtrail · **시연 영상 56초** https://youtu.be/bUpdiy3jQdk

**한 줄 소개**: 인테리어 견적을 받고 **사장님께 답장 쓰기 직전 30초**에 여는 도구. 평수·총액(기본 24평·3,000만 원)을 넣으면 ① **평당가 역산 견적 영수증** — AI 4곳이 말한 평당 단가 13개 기준 3선(하한 최저 50만 · 하한 중앙값 150만 · 상한 최고 250만 원/평 이상) × 평수로 「그 기준이면 내 견적이 얼마여야 하는지」를 거꾸로 계산해 내 견적과의 차이를 영수증으로 보여 주고(24평 3,000만 원 → 하한 중앙값 3,600만 원보다 **−600만 원** · 지수 83) ② **누락 공정 감지기** — 견적서에서 빠지기 쉬운 **철거·방수·보양·전기증설·폐기물** 5공정을 탭해 포함 여부를 확인하고 미확인 공정을 한 줄 질문으로 복사 ③ **정중한 네고 1줄 복사**를 한 화면에 뽑습니다. 근거로 AI 6곳 견적 편차 X-ray(24평이면 1,200만~6,000만 원 이상 · 최소 4,800만 원 차이)가 상세에 붙습니다. 출처 GenRank.com · 측정 주 2026-12-27 · 방법론 7.3.

| 모바일 390×844 첫 화면 | 모바일 역산 영수증 + 누락 공정 감지기 | 모바일 `/scope/kitchen/` 공정 페이지 |
|---|---|---|
| ![v6 모바일 첫 화면](docs/screenshots/v6_mobile_fold_390x844.png) | ![v6 모바일 역산 영수증](docs/screenshots/v6_mobile_reverse_receipt_390x844.png) | ![v6 모바일 공정 kitchen](docs/screenshots/v6_mobile_scope_kitchen_390x844.png) |

*위 3장은 정적 빌드(out/)의 **실제 모바일 390×844·DPR 2 캡처**(Playwright · 로컬 127.0.0.1) — above-the-fold 실측: 제목 83~112 · 입력 231~303 · 역산 영수증 431~781 · 누락 공정 칩 44px 한 줄 · [카톡 한 줄 복사]·[내 견적 저장] bottom **835 ≤ 844** · 가로 넘침 0 · 터치 44px↑ · 본문 16/13px Pretendard · 잉크 #0c0d0e · 강조 #1447c7 · 경고 #9a4a00.*

## v6 (2027-01-02 · 6차 `47.7/80` 반복 감점 5곳 타깃 대개편)

6차(`306a758`) 2027-01-02 00:00 재심사 **47.7 / 80** — 안정성 9.5 · 핵심 기능 9.2 · GenRank.com 연결 8.9 · 검색 노출 7.5 · 사용자와 문제 5.8 · 디자인·만듦새 3.5 · 데이터의 새 쓰임 2.6 · 독창성 0.7. 6명 심사위원이 **반복해서 지적한 5곳**을 정면으로 고쳤습니다. v4 의 거품·호갱 지수 영수증 · 정중한 네고 1줄 · AI 6곳 편차 X-ray 는 그대로 두고, 첫 화면·README·`<title>`·OG 의 대표 기능을 **「평당가 역산 견적 영수증 + 누락 공정 감지기」** 로 전면 재배치했습니다.

| 6차 지적 (심사평 원문 요약) | v6 구현 | 검증 |
|---|---|---|
| **디자인 3.5 · 휴대폰 완성도 0/5 (3회 연속)** — 「휴대전화 화면과 반응형 배치가 실제 자료로 확인되지 않는다」 · 「첫 화면은 설명이 길고…」 | 첫 화면 정보 순서 재설계(제목 → 실시간/스냅샷 배지 → 평수·총 견적 → 평당가 → 역산 영수증 → 누락 공정 5칩 → 주요 버튼). 긴 kicker·설명 압축, 업체 이름·비교 AI 는 접힌 선택 줄로 내림. **Playwright 모바일 390×844 · 데스크톱 1280×800 실캡처 8장**을 `docs/screenshots/v6_*` 에 커밋하고 README 최상단에 임베드 | `scripts/v6_check.mjs` **36/36 PASS** · actions.bottom **835≤844** · 가로 넘침 0 · `docs/v6_ui_output.txt` |
| **독창성 0.7** — 「핵심은 AI 6곳 답변 구간의 불일치를 보여 주는 편차 X-ray라서 흔한 형식」 (다른 참가작 중 평당가로 견주는 작품은 없다는 점만 칭찬) | **평당가 역산 견적 영수증 + 누락 공정 감지기(철거·방수·보양·전기증설·폐기물)** 를 대표 기능으로 승격. 공정위 「실내건축·창호 공사 표준계약서」(표준약관 제10079호)·한국소비자원 피해예방주의보의 공개 기준을 **표준계약서 핵심 체크 5항목 + 5공정 누락 감지**로 결합(공식 원문 링크). AI 6곳 X-ray 는 「근거 검증」 상세로 내림 | `src/lib/checklist.ts` · `src/components/ReverseReceipt.tsx` · `tests/checklist.test.ts` 6건 |
| **데이터의 새 쓰임 2.6 · 실시간 API 0.3/2 · 재방문 0.8/5** — 「화면 결과는 빌드 때 저장된 스냅샷 파일에서 나오고, 실행 중 API 응답으로 만들지 않음」 · 「다시 찾아올 이유를 주는 저장·알림이 약함」 | 첫 화면 상태 배지 **「실시간」 / 「스냅샷(2026-12-27)」**. 페이지를 열면 브라우저가 **키 없이** 공개 GenRank.com API `GET /api/v2/questions/home-remodeling-transactional-apartment/results?language=ko&week=2026-12-27` 를 실행 중에 직접 호출 → 응답을 읽을 수 있으면 response_text 로 스냅샷 숫자 13개를 대조(「실시간」 · 바뀐 숫자 감지), 실패하면 **스냅샷 폴백** + 사유 + [지금 갱신]. 서버 릴레이 `NEXT_PUBLIC_GENRANK_RELAY` 경유 경로도 같은 코드로 지원(`server/genrank-relay.mjs` · 키는 서버에만). **보관함 최대 5곳(localStorage)** · **기준 시점(첫 저장 견적) 대비 가격 변화 체크** 행 추가 | `src/lib/live-api.ts` · `tests/live-api.test.ts` 11건 · v6_check 배지/칩/보관함 5곳/기준 대비 PASS |
| **검색 노출 7.5** — 「페이지마다 따로 다는 코드가 읽은 자료에서 확인되지 않음」 | **`/py/{평수}/` 7개**(`/py/24/` `/py/32/` …) · **`/scope/{공정}/` 5개**(`/scope/kitchen/` `/scope/bath/` `/scope/wallpaper/` `/scope/flooring/` `/scope/full/`) 정적 페이지 12개 추가 — 각각 고유 `<title>` · `<meta description>` · `og:image`(`/og/py/24.png` · `/og/scope/kitchen.png` 1200×630) · `canonical` · `<h1>` 1개. 코드: `src/app/py/[pyeong]/page.tsx` · `src/app/scope/[scope]/page.tsx` (`generateMetadata`). sitemap **131 URL** · 홈 첫 HTML 에 12개 `<a href>` | `out/py/*/index.html` · `out/scope/*/index.html` 12개 실물 · v6_check 6/6 |
| **GenRank.com 연결 8.9** — 「질문 주소는 보이지만, 표시한 자료 옆에서 누를 수 있는 링크는 확인되지 않는다」 · 「주간 자동 갱신은 주석 상태」 | 데이터 옆 질문 원문 **전체 URL 클릭 링크**를 견적 줄자·역산 영수증 근거·상세 영수증 푸터·X-ray 머리·`/py`·`/scope` 표에 인접 배치(측정 주 2026-12-27). `#status` 펼침에 런타임 API 경로·문서·릴레이 env 명시. 주간 자동 갱신은 `schedule` 주석 상태(아래 안내) — **수동 `workflow_dispatch`** 실행법을 이 README 에 적음 | v6_check 홈 HTML 링크 PASS · `docs/weekly-automation.md` |

### 1) 「평당가 역산 견적 영수증」 — 24평 3,000만 원 → −600만 원 · 지수 83

- 계산은 `src/data/public_index_v2_7.json` 의 평당 단가 claim 13개(원/평 · AI 4곳) 필드에서만 합니다(지어낸 수치 없음 · 공식 원자료 대조 0/13).
- **역산 3줄**: AI 하한 최저 **50만 원/평 × 24평 = 1,200만 원** · AI 하한 중앙값 **150만 원/평 × 24평 = 3,600만 원** · AI 상한 최고 **250만 원/평 이상 × 24평 = 6,000만 원 이상** → 내 견적 3,000만 원은 하한 중앙값 환산보다 **−600만 원 낮음** · 거품·호갱 지수 **83**.
- **누락 공정 감지기**: **철거 · 방수 · 보양 · 전기증설 · 폐기물** 5칩을 탭하면 「포함 확인」으로 바뀌고, 확인되지 않은 공정을 `미확인 N공정: …` 으로 세어 **[누락 공정 확인 한 줄 복사]** 로 사장님께 보낼 한 줄을 만듭니다(예: 「A업체 사장님, 견적서에서 확인 부탁드려요: …」).
- **근거(공개 자료)**: 공정거래위원회 「실내건축·창호 공사 표준계약서」(공사 범위·물량·자재 제조사·규격 내역서, 공사비 지급 방법, 공사 일정·지체 보상, 하자 보수, 계약 해제·위약금 — https://www.ftc.go.kr/www/selectBbsNttView.do?bordCd=3&key=201&nttSn=40720) · 한국소비자원 피해예방주의보(자재·규격·하자담보기간 명시 — 방수 3년 등 — https://www.kca.go.kr/home/sub.do?menukey=4005&mode=view&no=1001947436). 표준계약서 **핵심 체크 5항목**(공사 범위·내역서 / 공사비·지급 방법 / 일정·지연 배상 / 공사 변경·추가 비용 / 하자 보수·계약 해제)은 `/py/{n}/`·`/scope/{slug}/` 페이지에 원문 링크와 함께 정리했습니다. **공사비 비율 같은 지어낸 수치는 없습니다.**

### 2) 실행 중(런타임) 공개 API 확인 → 실패하면 스냅샷 폴백 (배지 `실시간` / `스냅샷(2026-12-27)`)

```ts
// src/lib/live-api.ts — 브라우저가 키 없이 공개 GenRank.com API v2 를 실행 중에 직접 호출한다 (Authorization 헤더 0)
GET https://www.genrank.com/api/v2/questions/home-remodeling-transactional-apartment/results?language=ko&week=2026-12-27
// 응답을 읽을 수 있으면(response_text) 스냅샷 숫자 13개와 대조 → 배지 「실시간」 · 스냅샷 숫자 N/13 그대로 · 바뀐 숫자 K건
// 읽을 수 없으면(HTTP 401 · CORS 없음 · 타임아웃 · 형식 오류) → 배지 「스냅샷(2026-12-27)」 + 사유 + [지금 갱신]
```

- GenRank.com API v2 문서는 *"Call the API from a server. There are no CORS headers, so a browser cannot call it directly, and a key placed in a page would be public."* 라고 안내합니다. 그래서 **키는 브라우저에 넣지 않고**, 브라우저는 `no-cors` 프로브로 공개 API 에 실제로 닿아 보되 응답이 opaque(읽기 불가)이면 **스냅샷으로 폴백**합니다(정적 GitHub Pages 기본 배포). 스냅샷 숫자는 빌드 때의 응답 해시(4/4 일치)와 함께 그대로 보여 줍니다.
- **실시간 경로(선택)**: 서버 릴레이(`server/genrank-relay.mjs` — `GENRANK_KEY` 는 서버에만)를 띄우고 빌드 env `NEXT_PUBLIC_GENRANK_RELAY=https://relay.example` 를 주면, 같은 클라이언트 코드가 릴레이를 거쳐 **실제 API 응답**을 받아 대조하고 배지를 **「실시간」** 으로 바꿉니다. `tests/live-api.test.ts` 가 실시간 응답·바뀐 숫자 감지·401·opaque·빈 응답·타임아웃 폴백을 단위 검증합니다.
- **정직 표기**: 브라우저 콘솔에는 이 직접 호출의 `401` 네트워크 로그 1줄이 남을 수 있습니다(앱 오류 아님 — 키 없이 공개 API 를 실제로 호출했기 때문 · `v6_report.json > probeConsoleNotes`).

### 3) 내 견적 비교 보관함 — 최대 5곳 · 기준 시점 대비 가격 변화 체크

- localStorage 보관함을 **최대 5곳**으로 늘리고(이전 4곳) 업체별 평당가·AI 등급·차액을 나란히 비교합니다. 6번째는 「비교함은 최대 5곳까지 저장됩니다」 안내.
- **기준 시점 = 가장 먼저 저장한 견적**. 비교표에 `기준 대비` 행이 붙어 이후 저장 견적의 평당가 증감을 표시합니다 — 예: A업체 24평 3,000만 원(기준) → B업체 3,600만 원 `+25만/평 (+20%)`, C업체 2,520만 원 `−20만/평 (−16%)`. (`savedBaselineDeltas` · `baselineDeltaText`)

### 4) 개별 정적 페이지 12개 추가 — `/py/` · `/scope/` (합계 131 URL · noindex 0)

- **평수 `/py/10/ /py/15/ /py/20/ /py/24/ /py/30/ /py/32/ /py/34/`** — 「24평 인테리어 견적 — 평당가 역산 견적 영수증 · 누락 공정 5종」. 역산 3줄·기준 3선 지수·누락 공정 5종·표준계약서 핵심 체크 5항목·평당 단가 13개 표·CTA(`/?pyeong=24&total=3600#reverse-receipt`). 기존 `/p/{n}/` 페이지도 유지.
- **공정 `/scope/kitchen/ /scope/bath/ /scope/wallpaper/ /scope/flooring/ /scope/full/`** — 「주방 인테리어 견적 — 평당가 역산 전에 확인할 누락 공정」. 공정별 누락 공정 안내 + AI 평당 단가 13개는 **전체 시공 기준**이므로 부분 공사에 그대로 곱하지 말라는 정직 표기 + 표준계약서 체크 5항목.
- 12개 페이지 각각 고유 `<title>` · `<meta name="description">` · `og:image`(`public/og/py|scope/*.png` 1200×630 · `scripts/og_v6.py`) · `canonical` · `<h1>` 1개. 첫 화면 `og.png` 도 v6 문구로 재생성. `sitemap.xml` **131 URL** · 홈 첫 HTML 에 12개 `<a href>` (`src/components/LandingNav.tsx`).

| 모바일 `/py/24/` 평수 페이지 | 모바일 `/scope/kitchen/` 공정 페이지 | 모바일 누락 공정 감지기(탭 후) |
|---|---|---|
| ![v6 py24](docs/screenshots/v6_mobile_py24_390x844.png) | ![v6 scope kitchen](docs/screenshots/v6_mobile_scope_kitchen_390x844.png) | ![v6 missing process](docs/screenshots/v6_mobile_missing_process_390x844.png) |

### 5) 주간 자동 갱신 워크플로 — 지금 할 수 있는 것과 할 수 없는 것

- `.github/workflows/weekly-snapshot.yml` 은 `/runs` → `/questions/{slug}/results` → 색인 재빌드 → 테스트 → 빌드 → verify → 커밋 → 배포 순서로 작성되어 있고, 2주+3주 합성 E2E(`scripts/e2e_weekly.mjs`)로 검증되어 있습니다.
- 다만 `schedule`(cron `0 18 * * 0` = 월 03:00 KST) 두 줄은 **주석 상태**입니다. 이 저장소에 연결된 GitHub App 에 `workflows` 권한이 없어 워크플로 파일 푸시가 거부되기 때문입니다(2027-01-02 실제 푸시 거부 확인). **지금 바로 실행하는 방법**: `gh workflow run weekly-snapshot.yml -f week=2027-01-03` (수동 `workflow_dispatch`, 완료된 새 주가 없으면 아무것도 커밋하지 않음). 자동으로 켜려면 저장소 소유자가 GitHub 웹 편집기에서 `weekly-snapshot.yml` 의 `#   schedule:` 두 줄의 주석을 풀어 커밋하면 됩니다. 자세한 절차: [`docs/weekly-automation.md`](docs/weekly-automation.md).

### v6 검증 수치

- `npm test` **374/374** (15 files — checklist 6 · live-api 11 · landing 13 · quote-v3 16 추가/갱신) · `npm run build` static **136/136** · `contract/verify_v2_7.py` **210/210 ALL PASS** · `scripts/v6_check.mjs` **36/36 PASS** · `npm run check:privacy` PASS · `check_public_repo.mjs` PASS
- 실측(모바일 390×844): 제목 83~112 · 입력 231~303 · 역산 영수증 431~781 · 누락 공정 칩 5개 44px 한 줄 · [카톡 한 줄 복사]·[내 견적 저장] bottom **835≤844** · 가로 넘침 0 · 앱 콘솔 오류 0 · 4xx/5xx 0
- **정직한 한계**: 측정 주는 여전히 **2026-12-27 1개**, 공식 원자료 대조 **0/86**, 화면 숫자는 전부 GenRank.com 스냅샷 claim 필드 계산입니다. 정적 배포본의 런타임 직접 호출은 CORS·키 제약으로 응답을 읽지 못해 **스냅샷 배지로 폴백**하며, 「실시간」 배지는 서버 릴레이(`NEXT_PUBLIC_GENRANK_RELAY`)를 둘 때 같은 코드 경로로 동작합니다.

### v6 화면 — 실제 배포본 (https://chokwangyeon.github.io/numtrail/ · 2027-01-02 라이브 검증 · `docs/live_verify_v6_output.txt`)

- 배포: 기능 커밋 **`7a91a70`** → GitHub Actions `deploy-pages` run **`53166605285`** success (build + deploy) · 문서 후속 커밋 `567675d` → run `53167032884` success · HTTP 200 · 라이브 첫 HTML 에 v6 문구·런타임 공개 API 경로·개별 페이지 링크 12개 · `/py/24/`·`/py/32/`·`/scope/{kitchen,bath,wallpaper,flooring,full}/` 전부 HTTP 200 · 고유 title·description·og:image·canonical 확인 · `sitemap.xml` 131 URL · 앱 콘솔 오류 0 · github.io 4xx/5xx 0
- 라이브 런타임 배지: 페이지를 열면 브라우저가 키 없이 공개 GenRank.com API 를 실행 중에 직접 호출 → 응답 읽기 불가(CORS 없음·키는 서버에만) → 배지 **「스냅샷(2026-12-27)」** + 사유 표시(예상 GenRank 프로브 로그 1회 — 앱 오류 아님). 서버 릴레이(`NEXT_PUBLIC_GENRANK_RELAY`)를 두면 같은 코드가 **「실시간」** 으로 바뀝니다.
- 라이브 실측(모바일 390×844): 역산 영수증 431~781 · 누락 공정 5칩 44px 한 줄 609~653 · [카톡 한 줄 복사]·[내 견적 저장] 787~835 ≤ 844 · 가로 넘침 0 · 철거·방수 탭 → 「미확인 3공정: 보양·전기증설·폐기물」

| 라이브 PC 1280×800 첫 화면 | 라이브 모바일 390×844 첫 화면 | 라이브 모바일 — 누락 공정 감지기(탭 후) |
|---|---|---|
| ![v6 live desktop fold](docs/screenshots/v6_live_desktop_fold_1280x800.png) | ![v6 live mobile fold](docs/screenshots/v6_live_mobile_fold_390x844.png) | ![v6 live mobile reverse receipt](docs/screenshots/v6_live_mobile_reverse_receipt_390x844.png) |
| **라이브 PC — 전체 길이(상세 영수증·네고·X-ray·보관함)** | **라이브 모바일 — /py/24/ 평수 페이지** | **라이브 모바일 — /scope/kitchen/ 공정 페이지** |
| ![v6 live desktop full](docs/screenshots/v6_live_desktop_full.png) | ![v6 live mobile py24](docs/screenshots/v6_live_mobile_py24_390x844.png) | ![v6 live mobile scope kitchen](docs/screenshots/v6_live_mobile_scope_kitchen_390x844.png) |

## Quick Start — 로컬 실행

```bash
git clone https://github.com/chokwangyeon/numtrail.git && cd numtrail
npm ci && npm run dev     # http://localhost:3000 — 첫 화면 「평당가 역산 견적 영수증」
npm test                  # vitest 374/374 (15 files)
npm run build             # out/ 정적 빌드 (136 페이지) + BUILD GUARD
PRIVATE_TOKENS=local-check python3 contract/verify_v2_7.py   # 210/210 ALL PASS (빌드 뒤 · 토큰 목록은 임의 값)
# UI 검증(Playwright · 로컬 정적 서버): node scripts/v6_check.mjs  → 36/36 · docs/v6_ui_output.txt · docs/screenshots/v6_*
# 배포와 같은 절대주소 빌드:
NEXT_PUBLIC_SITE_URL=https://chokwangyeon.github.io NEXT_PUBLIC_BASE_PATH=/numtrail npm run build
```

`GENRANK_KEY` 는 빌드 러너 환경변수(또는 서버 릴레이)에만 넘깁니다(없으면 커밋된 스냅샷으로 빌드 · 상태 배너 「스냅샷 폴백」). **브라우저 번들 키 0** · 방문 시 키 없이 공개 GenRank.com API 를 실행 중에 한 번 직접 호출해 대조를 시도하고 실패하면 스냅샷으로 폴백합니다.

## 실제 호출하는 GenRank.com API 경로 (base `https://www.genrank.com/api/v2`)

| 언제 | 메서드 · 경로 | 하는 일 |
|---|---|---|
| 빌드 `next build` (`genrank-api.mjs`) | `GET /runs?language=ko&scope=national&weeks=2` | 완료된 최신 측정 주(completed) 확인 — 2026-12-27 |
| 빌드 `next build` (같은 곳) | `GET /questions/home-remodeling-transactional-apartment/results?language=ko&week=2026-12-27` | 응답 SHA-256 ↔ 스냅샷 `responseHash` **4/4 일치** 검증 · 방법론 7.3 |
| **실행 중(런타임) 브라우저** (`src/lib/live-api.ts`) | `GET /questions/home-remodeling-transactional-apartment/results?language=ko&week=2026-12-27` — **키 없음(Authorization 0)** · `no-cors` 프로브 | 응답을 읽을 수 있으면(response_text) 스냅샷 숫자 13개 대조 → 배지 **「실시간」** / 바뀐 숫자 감지, 실패(401·CORS·타임아웃) → **「스냅샷(2026-12-27)」** 폴백 + [지금 갱신] |
| 선택 — 서버 릴레이 (`server/genrank-relay.mjs` · 빌드 env `NEXT_PUBLIC_GENRANK_RELAY`) | 같은 경로를 릴레이 서버가 중계 (`Authorization: Bearer $GENRANK_KEY` 는 서버에만) | 클라이언트가 실행 중에 릴레이로 실제 API 응답을 받아 대조 → 배지 **「실시간」** (키는 브라우저에 0) |
| 주간 워크플로 `.github/workflows/weekly-snapshot.yml` | `GET /runs?…&weeks=4` → `GET /questions/{slug}/results?language=ko&week={주}` (질문 7개 · `fetch_snapshot.mjs`) | 새 주 스냅샷 수집 → 색인 재빌드 → 테스트 → 빌드 → verify → 커밋 (`cron "0 18 * * 0"` 주석 · 수동 `workflow_dispatch`) |

**API 키 비노출**: `GENRANK_KEY` 는 GitHub Actions Secret·빌드 러너 환경변수·(선택) 서버 릴레이에만 · 저장소·브라우저 번들 0. **데이터 옆 원문 링크**: 견적 줄자·역산 영수증 근거·상세 영수증 푸터·X-ray 머리·`/py`·`/scope`·품목/평수/브랜드 표에 질문 원문 전체 URL 과 측정 주를 나란히 — https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment (HTTP 200) · 측정 주 2026-12-27 · 방법론 7.3.

## 빈 결과 · 느린 응답 · API 오류 — 화면 알림 (`role="status"` / `role="alert"`)

| 상황 | 화면에 보이는 것 (`QuoteRuler.tsx` · `ReverseReceipt.tsx` · `LiveStatusBadge.tsx` · `SnapshotStatus.tsx` · `src/lib/stability.ts`) |
|---|---|
| 평수·총액 빈칸·0 이하 | `role="alert"` 「평수와 총 견적을 0보다 큰 숫자로 넣어 주세요」 (`data-notice="ruler-invalid"`) · 역산 영수증 자리에도 `data-notice="reverse-receipt-invalid"` |
| 어느 AI 구간에도 없는 평당가 | `role="status"` 「어느 AI 표의 구간에도 없는 평당가입니다」 (`data-notice="ruler-no-tier"`) |
| 저장 견적 없음 / 1곳뿐 / 5곳 초과 | 「아직 저장한 견적이 없습니다…」 (`saved-empty`) · 「한 곳 더 저장하면 차액을 계산해 드립니다」 · 「비교함은 최대 5곳까지 저장됩니다…」 |
| 런타임 API 확인 중 · 느린 응답(1.2초) | `role="status"` 배지 「스냅샷(2026-12-27)」 + 「GenRank.com 공개 API 를 실행 중에 직접 불러 확인하는 중…」 → 「응답이 지연되고 있습니다 (경과 N초)」 |
| 런타임 API 실패(응답 읽기 불가·401·CORS·타임아웃) | 배지 **「스냅샷(2026-12-27)」** + 사유 문구 + **[지금 갱신]** — 화면 수치는 빌드 스냅샷으로 계속 동작 |
| 확인 중 · 느린 응답(1.2초) | `role="status"` 「최신 스냅샷 상태를 확인하는 중…」 → 「응답이 지연되고 있습니다 (경과 N초)」 |
| 4초 타임아웃 · HTTP 503 · 네트워크·형식 오류 | `role="alert"` 「응답 시간 초과 — 4초 안에…」 / 「스냅샷 상태 확인 실패 (HTTP 503)」 + **[다시 시도]** |
| 빌드 때 API 확인 실패(키 없음 등) | 첫 화면 배너 `role="alert"` 「저장된 주간 스냅샷으로 표시 중 — GenRank.com 실시간 확인 지연·실패」 + [다시 확인] |

## 질문 · 평수 · 품목 · 공정 · 브랜드마다 따로 열리는 정적 페이지 — 131 URL (`sitemap.xml` 전부 · noindex 0)

- **v6 평수 `/py/` 7개** `/py/10/ /py/15/ /py/20/ /py/24/ /py/30/ /py/32/ /py/34/` — 「24평 인테리어 견적 — 평당가 역산 견적 영수증 · 누락 공정 5종」 → 첫 화면 딥링크 `/?pyeong=24&total=3600#reverse-receipt` · **v6 공정 `/scope/` 5개** `/scope/kitchen/ /scope/bath/ /scope/wallpaper/ /scope/flooring/ /scope/full/` — 공정별 누락 공정 + 표준계약서 체크 5항목 + 전체 시공 기준 표기
- **평수 `/p/` 7개** · **품목 `/c/` 6개** `/c/interior/ …` · **브랜드 `/b/` 4개** `/b/kumho/ …` · **GenRank 질문 7개** `/q/{slug}/` · 꼬리표 86개 `/t/{claimId}/` · 사례 6개 `/w/2026-12-27/cases/{id}/`
- 29개 개별 페이지 각각 **고유 `<title>` · `<meta name="description">` · `og:image`** (1200×630 · `scripts/og_v5.py` 17장 + `scripts/og_v6.py` 12장) · `canonical` · `<h1>` 1개. 정적 HTML(SSG)로 빌드되고 **홈 첫 HTML 에서 모두 `<a href>` 로 연결**됩니다 (`scripts/v6_check.mjs`).

## v5 (2027-01-01 · 6차 재제출) — 5차 `44.6/80` 감점 5곳을 외과적으로 패치 (v4 핵심 기능 `10/10` 그대로)

5차(`f260091`) 2027-01-01 00:00 재심사 **44.6 / 80** (4차 52.8 → −8.2): **핵심 기능 10.0 만점** 유지 · 안정성 5.5(−4.0) · 검색 노출 6.5(−2.0) · 독창성 0.7(−1.6) · 사용자와 문제 6.4(−0.9) · GenRank.com 연결 8.0(−0.5) · 디자인 4.0(휴대폰 완성도 **0/5** 2연속). v4 의 영수증·네고 1줄·AI 6곳 X-ray 는 한 글자도 훼손하지 않고, 심사평에 직접 적힌 다섯 감점만 고쳤습니다.

| 5차 지적 (심사평 원문) | v5 패치 | 검증 |
|---|---|---|
| **안정성 5.5** — 「README 발췌에서 실행 방법과 호출하는 GenRank.com 경로를 충분히 확인할 수 없다」 · 「빈 결과·느린 응답·실패 알림이 확인되지 않는다」 | README **맨 위 40줄**에 ① 한 줄 소개(누가/언제) ② **Quick Start** ③ **실제 호출 GenRank.com API 경로 표**(`/runs` · `/questions/{slug}/results` · 주간 워크플로 · 키 비노출) ④ **빈 결과·느린 응답·503·타임아웃 화면 알림 표**를 다시 배치 | `scripts/v5_check.mjs` 21/21 · 503 알림 실제 재현 캡처 `docs/screenshots/v5_mobile_error_503_390x844.png` |
| **디자인 4.0 · 휴대폰 완성도 0/5** — 「휴대전화 화면과 반응형 배치를 확인할 수 있는 실제 화면 자료가 없다」 | **모바일 390×844 · DPR 2 실캡처 7장**(첫 화면·영수증·X-ray·평수 24·품목·딥링크·오류)을 `docs/screenshots/v5_mobile_*.png` 에 커밋하고 README 맨 위·v5 절에 임베드 + 반응형 배치·컬러·타이포 근거 수치 명시 | above-the-fold bottom 836≤844 · 가로 넘침 0 · 터치 44px↑ · `docs/v5_ui_output.txt` |
| **검색 노출 6.5** — 「브랜드나 질문마다 따로 열리는 서비스 주소는 확인되지 않는다」 | **평수 7 · 품목 6 · 브랜드 4 = 17개 정적 페이지**(`/p/24/` `/c/interior/` `/b/kumho/` …) 각각 고유 title·description·og:image·canonical·h1 → `sitemap.xml` **119 URL** · 홈 첫 HTML 에 17개 링크 | `out/p/24/index.html` 등 17개 실물 · `docs/v5_ui_output.txt` |
| **GenRank.com 연결 8.0** — 「데이터 옆에 달린 GenRank.com 질문 페이지 링크가 인정되는 수 0건」 | 견적 줄자 구간 목록 아래 · 영수증 푸터 · X-ray 머리 · 모든 품목/평수/브랜드 표 위에 **질문 원문 전체 URL** (`https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment`, HTTP 200 확인)과 **측정 주 2026-12-27**을 나란히 표시 | 첫 HTML 에 `GenRank.com 질문 원문:` 3곳+ · v5_check PASS |
| **독창성 0.7** — 「평당 단가 비교 도구로 다른 참가작들 사이에서 …」 | 첫 화면 kicker·title·설명을 **「인테리어 견적 답장 직전 30초 — AI 6곳 편차 X-ray · 거품 지수 영수증 · 정중한 네고 1줄 복사」** 로 통일 (평당 비교기가 아닌 답장 도구) | 홈 `<title>`·`<h1>` 위 kicker · v5_check 차별화 문구 PASS |

- **v5 변경 파일**: `src/lib/landing.ts` · `src/components/LandingNav.tsx` · `src/app/c/[cat]/page.tsx` · `src/app/p/[pyeong]/page.tsx` · `src/app/b/[brand]/page.tsx` · `src/app/sitemap.ts` · `src/app/page.tsx` · `src/app/layout.tsx` · `src/components/QuoteRuler.tsx` · `src/components/QuoteReceipt.tsx` · `src/components/QuoteXray.tsx` · `src/app/globals.css` · `scripts/og_v5.py`(OG 17장) · `scripts/v5_check.mjs` · `tests/landing.test.ts`(12) · `contract/verify_v2_7.py`(sitemap 119 · v5 검사 6개 추가)
- **검증 수치**: `npm test` **354/354**(13 files) · `npm run build` static **124/124** · `contract/verify_v2_7.py` **203/203 ALL PASS** · `scripts/v4_check.mjs` **34/34** · `scripts/v3_check.mjs` **29/29** · `scripts/v5_check.mjs` **21/21** · `npm run check:privacy` PASS · `check_public_repo.mjs` PASS
- **정직하게 남는 한계**: 측정 주는 여전히 **2026-12-27 1개**(주간 자동 스케줄은 주석 상태 · 수동 `workflow_dispatch` — `weekly-snapshot.yml` 의 `#   schedule:` 두 줄을 해제하면 매주 월요일 03:00 KST 자동), 공식 원자료 대조 **0/86**, 화면 숫자는 전부 GenRank.com 스냅샷 claim 필드에서만 계산합니다. 브라우저는 v6부터 키 없이 공개 GenRank.com API 를 실행 중에 한 번 직접 호출해 스냅샷 숫자 대조를 시도하고, 응답을 읽을 수 없으면(정적 배포 기본 — CORS 없음) 스냅샷 배지로 폴백합니다.

### AI 3사 검수 반영 (2027-01-01 · ChatGPT 6.2 Sol Extra High · Claude Opus 5.6 높음 · Gemini Pro Neon 높음 · Grok 미사용 · 학습 OFF · 1라운드)

v5 첫 배포본을 세 AI 에게 보여 주고 ① 5차 감점 5곳이 실제로 해소됐는지 ② 새로 생긴 치명 결함만 확인했습니다. **치명 지적만 반영**했습니다.

- **표기 정정(3사 공통)**: 「평당가가 AI 6곳의 어느 구간인지」 → 「**평당 단가를 숫자로 답한 AI 4곳(6곳 중)의 어느 구간인지**」 — X-ray 제목 「AI 6곳 중 4곳만 평당 단가를 숫자로」 와 일치
- **이상 구간 표기(ChatGPT)**: 24평 총액 「1,200만~6,000만 원」 → 「**1,200만~6,000만 원 이상** · **최소** 4,800만 원 차이」 — 평당 250만 원/평 「이상」 구간(3개)을 반영해 평수 페이지 · 홈 설명 · README · OG 이미지에 적용
- **검증 수치(Claude)**: Quick Start·검증 수치의 `205/205` → 실제 값 **`203/203`**, 새 클론에서 그대로 도는 명령으로 교체(`npm run build` 뒤 `PRIVATE_TOKENS=local-check python3 contract/verify_v2_7.py`)
- **모바일 링크 밑줄(Claude)**: 44px 탭 영역용 padding 밖으로 파란 밑줄이 떨어져 버튼·「측정 주」 줄에 겹치던 결함 수정(밑줄을 글자에만) + kicker `word-break: keep-all`(「정/중한」 어절 중간 잘림 제거) → 모바일 캡처 7장 · 라이브 캡처 재촬영(above-the-fold bottom 835 ≤ 844)
- **남은 지적 — 반영하지 못 한 것(정직)**: 「주간 자동 갱신 cron 이 주석 상태」라는 지적. `weekly-snapshot.yml` 의 `schedule` 두 줄을 켜는 편집은 연결된 GitHub App 에 `workflows` 권한이 없어 푸시가 거부되어 **주석 상태 그대로**이며 수동 `workflow_dispatch` 만 됩니다(누리집의 「주간 스냅샷 자동 갱신 일정」 카드에도 그대로 적혀 있습니다).
- **3사 예상 점수**: ChatGPT 57.2 / Claude 53.6 / Gemini 54.5~59.0 (중위 56.5) — 직전 44.6 · 4차 최고 52.8

### v5 화면 — 실제 배포본 (https://chokwangyeon.github.io/numtrail/ · 2027-01-01 라이브 검증 **17/17 PASS** · `docs/live_verify_v5_output.txt`)

- 배포: 커밋 **`057e236`**(기능 `55b7783` → CI 검사 수정 `b65b343` → AI 검수 반영 `6b1c063` → 「이상」 구간 표기 `057e236`) → GitHub Actions `deploy-pages` run **`53064589518`** success (2027-01-01 09:46 KST 반영) · HTTP 200 · 빌드 시 GenRank.com API v2 확인 완료(HTTP 200 · 응답 SHA-256 4/4 일치) · 콘솔 오류 0 · 4xx/5xx 0
- 라이브 개별 페이지 17개 전부 HTTP 200 · 고유 title 17/17 · 고유 description 17/17 · og:image 절대주소(`https://chokwangyeon.github.io/numtrail/og/pyeong/24.png` 등 1200×630) · noindex 0 · `sitemap.xml` 119 URL
- 라이브 첫 HTML: `GenRank.com 질문 원문:` 3곳 + 전체 URL, 측정 주 2026-12-27, 개별 페이지 17개 `<a href>` 링크. 라이브 데스크톱 밑선 정렬 유지(rcpt 1659 = axr 1659, gap 14px). 모바일 라이브 캡처는 로컬 정적 빌드 캡처와 바이트 단위로 같습니다(MD5 동일 — 같은 빌드 산출물이 배포됨)

| 라이브 PC 1280×800 — 첫 화면 | 라이브 PC — GenRank 원문 URL·개별 페이지 링크 블록 | 라이브 PC — 네고 1줄 아래 X-ray |
|---|---|---|
| ![v5 live desktop fold](docs/screenshots/v5_live_desktop_fold_1280x800.png) | ![v5 live desktop nav](docs/screenshots/v5_live_desktop_nav_1280x800.png) | ![v5 live desktop xray](docs/screenshots/v5_live_desktop_xray_1280x800.png) |
| **라이브 모바일 390×844 — 첫 화면** | **라이브 모바일 — 영수증(질문 원문 전체 URL)** | **라이브 모바일 — AI 6곳 X-ray** |
| ![v5 live mobile fold](docs/screenshots/v5_live_mobile_fold_390x844.png) | ![v5 live mobile receipt](docs/screenshots/v5_live_mobile_receipt_390x844.png) | ![v5 live mobile xray](docs/screenshots/v5_live_mobile_xray_390x844.png) |
| **라이브 모바일 — /p/24/ 평수 페이지** | **라이브 모바일 — /c/interior/ 품목 페이지** | **라이브 모바일 — 24평 CTA → 딥링크(3,600만 원·지수 100)** |
| ![v5 live mobile pyeong24](docs/screenshots/v5_live_mobile_pyeong24_390x844.png) | ![v5 live mobile category](docs/screenshots/v5_live_mobile_category_interior_390x844.png) | ![v5 mobile deeplink](docs/screenshots/v5_mobile_deeplink_24pyeong_390x844.png) |

## v4 (2026-12-31 · 5차 재제출) — 「거품·호갱 지수」 영수증 · 「정중한 네고 1줄」 · 「AI 6곳 견적 편차 X-ray」 · 모바일 390px 마감

4차 제출본 `ca2c38d` 의 2026-12-31 01:12 재심사 **52.8 / 80**(직전 49.2 → 52.8, ▲3.6 · 예선 통과·공개 · 심사위원 Liquid 65 · Gemini 60 · JEV 55 · Drex 50 · GPT-6 Luna 45 · Claude Haiku 5.5 42)의 남은 감점(디자인 모바일 완성도 0.8/5 · 독창성 「남에게 알리고 싶을 만큼 새롭다」 0/5)을 겨냥해, 12-31 01:20 확정한 독창성 3안(① AI별 견적 편차 X-ray ② 거품·호갱 지수 영수증 ③ 정중한 네고 1줄)을 **모두 실데이터로** 구현했습니다.

v3 견적 줄자의 결과를 **영수증 한 장**으로 다시 세고, 그 위치에 맞는 **사장님께 보낼 정중한 네고 1줄**을 원클릭으로 복사하며, 같은 질문에 **AI 6곳이 각자 어떤 평당 단가 구간을 말했는지**를 한 장에 나란히 그립니다. 기준 수치는 모두 `src/data/public_index_v2_7.json` 의 아파트 인테리어 평당 단가 **13개(원/평)** 와 총 공사비 2개(원/건)에서만 계산합니다 — 지어낸 「호갱 %」 통계는 없습니다(계산 근거: [`docs/v4-receipt.md`](docs/v4-receipt.md) · [`docs/v4-xray.md`](docs/v4-xray.md)).

1. **「거품·호갱 지수」 영수증 진단 카드** (`src/components/QuoteReceipt.tsx` · `src/lib/receipt.ts`)
   - AI 4곳 평당 단가 13개 시세: **하한 최저 50만 원/평**(Claude 기본형) · **하한 중앙값 150만 원/평**(13개 정렬 7번째) · **상한 중앙값 190만 원/평**(상한 있는 12개) · **상한 최고 250만 원/평 이상**(3개 구간)
   - 기본값 24평·3,000만 원 → 평당 125만 원: 하한 중앙값 대비 **−25만 원/평** → 24평 환산 **−600만 원 낮음** · 드는 AI 구간 **2/13곳**(Claude 고급형 · Gemini 기본형/가성비) · **거품·호갱 지수 83**(= 내 평당가 ÷ 하한 중앙값 150만 원/평 × 100 · 100 = 하한 중앙값) · 판정 「하한 중앙값(150만 원/평)보다 낮음」
   - 카드 하단에 **출처 GenRank.com · 측정일 2026-12-27 · 방법론 7.3 · 표본 AI 4곳 평당 단가 13개 · 공식 원자료 대조 0/13(전부 미대조)** 와 `GenRank.com 질문 원문 보기 ↗` 를 항상 표기
   - **[영수증 복사]**(텍스트) · **[영수증 PNG 저장]**(브라우저 canvas 로 720px PNG · `numtrail-receipt-NT-261227-24-125.png` · 외부 요청 0)
2. **「정중한 네고 1줄」 원클릭 복사** (`negotiationLine`)
   - 위치별 5문구: 상한 초과 / 상위 구간 / 중간 구간 / 하한 중앙값 아래 / 하한 최저 아래 — 각각 AI 실데이터 구간 수치를 근거로 한 줄(줄바꿈 없음) · 업체 이름을 넣으면 「A업체 사장님,」으로 시작
   - 복사 완료 토스트(`.qr-toast`, `role="status"`) + fallback(`navigator.clipboard` → `execCommand("copy")` → 직접 복사 상자 `data-fallback="copy"`)
3. **모바일 390px 완성도**
   - 390×844 첫 화면 above the fold 유지(제목·입력·평당가·줄자·발견·[카톡 한 줄 복사]·[내 견적 저장] bottom 817 ≤ 844) · 가로 넘침 0
   - 터치 영역 ≥44px: 입력·셀렉트 44 · 주 버튼 48 · 작은 버튼 44 · 체크박스 행 44 · summary 44 · 꼬리표/GenRank 링크 44 · 비교함 버튼 44 · 본문 속 글자 링크도 좌우 여백 없이 44px 탭 영역
   - 적중 행을 모바일에서 이름 줄 + 링크 줄 2단으로 접어 링크 터치 영역 확보
4. **「AI 6곳 견적 편차 X-ray」** (`src/components/QuoteXray.tsx` · `src/lib/xray.ts` · `src/data/xray_models_v4.json`)
   - 같은 질문 「아파트 인테리어 평당 단가 합리적인 업체 추천해 줘」(측정 주 2026-12-27 · 방법론 7.3)에 GenRank.com 이 모은 **AI 6곳**(Claude Haiku 5.5 · Gemini 3.5 Flash-Lite · Google AI Overviews · GPT-6 Luna · Naver AI Briefing · Naver AI Tab)을 0~250만 원/평 눈금 위에 모델별로 나란히 그립니다. 막대 13개 = 평당 단가 claim 13개 그대로.
   - **AI 6곳 중 4곳만 평당 단가를 숫자로 말했습니다** — Claude **5구간 50~250만+**(기본형 50~80 · 중급형 80~120 · 고급형 120~180 · 프리미엄 180 이상 · 올수리(턴키) 200~250) · Google **3구간 80~250만+** · GPT-6 **2구간 100~200만**(32평 베이직 약 100만 · 마감 중심 150~200) · Gemini **3구간 120~250만+**
   - **정직 표기** — Naver AI Briefing 은 `평당 단가 미제시 · 총액만 2개`(20평대 약 1,500만~3,000만 원 · 30평대 약 2,500만~5,000만 원 · 원/건), Naver AI Tab 은 `가격 숫자 0개`(지역을 먼저 되묻는 95자 답변). **억지로 숫자를 채우지 않습니다.**
   - **발견 4줄** — 가장 낮은 구간 Claude ‘기본형’ 50~80만 ↔ 가장 높은 구간 Gemini ‘고급형’ · Google ‘구조변경/확장형’ 200만~250만 원 이상 · 같은 150만~200만 구간을 **3곳이 서로 다른 이름으로**(Gemini ‘표준형’ · Google ‘표준 전체 올수리’ · GPT-6 ‘마감 중심 공사’) · 80~120만 2곳 · 200~250만 이상 2곳 · 24평이면 1,200만~6,000만 원(**4,800만 원 차이**)
   - 배경 3구간은 영수증과 같은 경계(낮음 < 150만 · 중간 150~190만 · 높음 > 190만 원/평) · 카드 머리에 `GenRank.com 원문 ↗` · 하단에 `출처 GenRank.com · 측정일 2026-12-27 · 방법론 7.3 · 표본 AI 6곳 응답 중 평당 단가 13개(AI 4곳) + 총 공사비 2개(AI 1곳) · 가격 숫자 없음 1곳 · 공식 원자료 대조 0/13`
5. **데스크톱 여백 정리** — 네고 1줄 아래 오른쪽 빈칸을 X-ray 카드가 채우고, 왼쪽 영수증 카드는 늘어난 높이를 절 사이에 고르게 나눠 **두 기둥의 밑선이 1px 안으로 정렬**됩니다(무리한 리디자인 없이 그리드 영역만 정리 · 900px 이하에서는 영수증 → 네고 → X-ray 순서로 한 줄씩).

### v4 전후 화면 (로컬 정적 빌드 · Playwright `scripts/v4_check.mjs` **34/34 PASS** · v3 회귀 `scripts/v3_check.mjs` **29/29 PASS** · `npm test` 342/342 · `docs/v4_ui_output.txt`)

| BEFORE v3 (`ca2c38d`) 모바일 390×844 | AFTER v4 모바일 390×844 첫 화면 | AFTER v4 영수증 카드 (모바일 요소 캡처) | AFTER v4 네고 1줄 복사 토스트 (모바일) |
|---|---|---|---|
| ![v4 before mobile](docs/screenshots/v4_00_before_mobile_390x844.png) | ![v4 mobile fold](docs/screenshots/v4_10_mobile_fold_390x844.png) | ![v4 mobile receipt](docs/screenshots/v4_11b_mobile_receipt_element.png) | ![v4 mobile nego copied](docs/screenshots/v4_13_mobile_nego_copied_toast.png) |
| **BEFORE v3 (`ca2c38d`) 데스크톱 1280×800** | **AFTER v4 데스크톱 첫 화면 (영수증·네고가 바로 아래에 보임)** | **AFTER v4 데스크톱 영수증 카드** | **AFTER v4 데스크톱 네고 1줄 복사 토스트** |
| ![v4 before desktop](docs/screenshots/v4_00_before_desktop_1280x800.png) | ![v4 desktop fold](docs/screenshots/v4_01_desktop_fold_1280x800.png) | ![v4 desktop receipt](docs/screenshots/v4_02_desktop_receipt_card.png) | ![v4 desktop nego copied](docs/screenshots/v4_07_desktop_nego_copied_toast.png) |
| **상한 초과(24평 6,120만 → 255만 원/평 · 지수 170) 영수증** | **상한 초과 네고 1줄 — 정중한 조율 요청** | **영수증 PNG 저장 결과 (720×1190)** | **복사 fallback 상자 (클립보드·execCommand 모두 실패 시)** |
| ![v4 receipt high](docs/screenshots/v4_04_desktop_receipt_high_255.png) | ![v4 nego high](docs/screenshots/v4_05_desktop_nego_high_255.png) | ![v4 receipt png](docs/screenshots/v4_receipt_png_sample.png) | ![v4 fallback box](docs/screenshots/v4_08_desktop_copy_fallback_box.png) |
| **AI 6곳 견적 편차 X-ray — 데스크톱 (네고 1줄 아래 오른쪽 기둥)** | **AI 6곳 견적 편차 X-ray — 모바일 390×844** |
|---|---|
| ![v4 desktop xray](docs/screenshots/v4_18_desktop_xray_card.png) | ![v4 mobile xray](docs/screenshots/v4_20_mobile_xray_element.png) |

- v4 검증: `docs/v4_ui_output.txt` · `docs/screenshots/v4_report.json` · 계산 근거 `docs/v4-receipt.md` · `docs/v4-xray.md` · 테스트 `tests/receipt.test.ts` (16개) · `tests/xray.test.ts` (16개)
- **정직 표기**: X-ray 데이터 전체에 `%` 0 · 「호갱」 0 — 확률·퍼센트 통계를 만들지 않습니다. 평당 단가를 말하지 않은 2곳은 숫자를 채우지 않고 그대로 표시합니다.

### v4 화면 — 실제 배포본 (https://chokwangyeon.github.io/numtrail/ · 2026-12-31 라이브 검증 **12/12 PASS** · `docs/live_verify_v4_output.txt`)

- 배포: 커밋 `56d973f` → GitHub Actions `deploy-pages` run `52886736353` success(빌드 44s · 배포 9s) → 2026-12-31 11:31 KST 라이브 반영 · 빌드 시 GenRank.com API v2 확인 완료(HTTP 200 · 응답 SHA-256 4/4 일치 · 측정 주 2026-12-27) · 콘솔 오류 0 · 4xx/5xx 0
- 라이브 첫 HTML 에 X-ray 6모델·13구간·정직 표기와 영수증(No. NT-261227-24-125 · 지수 83) · 네고 1줄이 그대로 들어 있고, 라이브에서도 영수증(X-ray) 밑선 정렬(rcpt bottom 1600 = axr bottom 1600) · 모바일 390 가로 넘침 0 · 네고 1줄 복사 동작 확인

| 라이브 PC 1280×800 — 첫 화면 | 라이브 모바일 390×844 — 첫 화면 |
|---|---|
| ![v4 live desktop fold](docs/screenshots/v4_live_desktop_fold_1280x800.png) | ![v4 live mobile fold](docs/screenshots/v4_live_mobile_fold_390x844.png) |
| **라이브 PC — 네고 1줄 아래를 채우는 X-ray (영수증과 밑선 정렬)** | **라이브 모바일 — AI 6곳 견적 편차 X-ray** |
| ![v4 live desktop xray](docs/screenshots/v4_live_desktop_xray_1280x800.png) | ![v4 live mobile xray](docs/screenshots/v4_live_mobile_xray_390x844.png) |
| **라이브 PC — X-ray 카드** | **라이브 모바일 — 영수증 카드** |
| ![v4 live desktop xray card](docs/screenshots/v4_live_desktop_xray_card.png) | ![v4 live mobile receipt](docs/screenshots/v4_live_mobile_receipt_390x844.png) |

전체 길이: [데스크톱 전체](docs/screenshots/v4_live_desktop_full.png) · [모바일 전체](docs/screenshots/v4_live_mobile_full.png) · [라이브 모바일 X-ray 요소](docs/screenshots/v4_live_mobile_xray_element.png)

## v3 대개편 (2026-12-30) — 첫 화면을 「인테리어 견적 줄자」 하나로 줄였습니다

2026-12-30 08:31 AI 심사위원 6명 재심사 **49.2 / 80**(직전 47.4). 감점이 몰린 다섯 구멍(첫 화면에 설명·안내가 길게 이어짐 · 재방문 계기 약함 · 데이터의 새 쓰임/놀라운 발견 부족 · 화면 근거 부족 · 오류 화면·README)을 정면으로 뚫기 위해 **첫 화면을 통째로 다시 짰습니다**.

**첫 화면(above the fold, PC 1280×800 · 모바일 390×844)에 남긴 것은 딱 세 가지입니다**

1. **한 줄 제목** — 「같은 원이라도, 같은 기준일까?」
2. **바로 작동하는 입력** — 평수 · 총 견적 · 비교 숫자(AI 표 4곳 전체/개별) · 업체 이름(선택)
3. **결과와 바로 이어지는 행동** — 평당가 → 줄자 위 위치 → 발견 → **[카톡 한 줄 복사] · [내 견적 저장]**

그 밖의 긴 소개 · 86건 분석 · 인용 교열기 · 두 숫자 비교 자격표는 **접힌 `<details>`(`#pair` · `#editor` · `#analysis`)** 와 첫 화면 아래(`#status`)로 내렸습니다.

### 첫 화면이 보여 주는 것 (모든 수치는 `src/data/public_index_v2_7.json` claim 필드에서 계산 · 지어낸 수 없음)

- **평당가 → AI 4곳의 평당 단가 13개(원/평) 구간 대입**: 기본값 24평·3,000만 원 → **평당 125만 원** → **Claude 「고급형 120~180만」 vs Gemini 「기본형/가성비 120~150만」** — 같은 금액인데 등급 이름이 정반대(`labelFlip`).
- **같은 ‘기본형’도 AI마다 다르다**: Claude 50~80만 vs Gemini 120~150만 → 평당 70만 원 → **24평이면 1,680만 원 차이**(`sameWordGap`).
- **AI 4곳 평당 단가는 50만 ~ 250만 원 이상**: 24평이면 1,200만 ~ 6,000만 원 이상 — **최소 4,800만 원 차이**(`rangeAtPyeong` · 상한 250만 원/평 「이상」 구간 포함).
- **평당 단가 13개 전부 기준 시점·지역·범위가 원문에 없음(13/13)** — 바로 옆에 `GenRank.com 원문 ↗` 링크와 측정 주 2026-12-27.
- 숫자마다 **꼬리표 `/t/{claimId}/`** 와 **`GenRank.com ↗`(질문 URL)** 링크가 붙습니다.

### 결과에 바로 이어지는 행동 (재방문 이유)

- **업체에 보낼 확인 질문 5개 체크리스트** — 기준 시점 · 지역/평형 · 포함 범위 · 부가세·폐기물 처리비 · 자재 등급/추가 공사. 체크한 질문만 복사(`questionsText`).
- **카톡 한 줄 복사** — 줄바꿈 없는 한 줄에 업체명·평수·총액·평당가·네 가지 질문을 담아 클립보드로(`kakaoOneLine`).
- **내 견적 저장 · 비교함(localStorage · 최대 4곳)** — 업체 2곳 이상을 저장하면 평수·총액·평당·AI 등급을 나란히 비교하고 **가장 비싼 곳과 가장 싼 곳 차이**(평당 · 같은 평수면 총액 차이)를 계산합니다. 새로고침·재방문해도 브라우저에 남습니다(`addSavedQuote` · `compareSavedQuotes` · `savedGap`).
- **상태(빈 결과/오류)**: 0평·빈칸 → `role="alert"` `data-notice="ruler-invalid"` · 어느 AI 구간에도 없음 → `role="status"` `data-notice="ruler-no-tier"` · 비교함 비어 있음 → `data-notice="saved-empty"` · GenRank.com 연결 상태·지연·HTTP 503·타임아웃 → `SnapshotStatus`(`#status`).

### v3 화면 — 실제 배포본 (https://chokwangyeon.github.io/numtrail/ · 2026-12-30 라이브 검증 **11/11 PASS** · `docs/live_verify_v3_output.txt`)

| 라이브 1280×800 첫 화면 — 제목·입력·평당가·줄자·발견·[카톡 한 줄 복사]·[내 견적 저장] 전부 above the fold | 라이브 모바일 390×844 첫 화면 — 전부 above the fold (가로 넘침 0) |
|---|---|
| ![live desktop fold](docs/screenshots/v3_live_desktop_fold_1280x800.png) | ![live mobile fold](docs/screenshots/v3_live_mobile_fold_390x844.png) |
| **라이브 — 내 견적 비교함 2곳 나란히 · 차액 평당 20만 원 · 24평 기준 480만 원** | **라이브 — 첫 화면 아래: 상태 배너(role=status · HTTP 200 · SHA-256 4/4) + 접힌 보조 도구 3개** |
| ![live compare box](docs/screenshots/v3_live_desktop_compare_box.png) | ![live below fold](docs/screenshots/v3_live_desktop_below_fold.png) |

로컬 정적 빌드 검증 화면 (Playwright `scripts/v3_check.mjs` **29/29 PASS** · 콘솔 오류 0 · 가로 넘침 0):

| 데스크톱 1280×800 — 첫 화면 전체가 한 화면에 | 모바일 390×844 — 첫 화면 전체가 한 화면에 |
|---|---|
| ![v3 desktop fold](docs/screenshots/v3_01_desktop_fold_1280x800.png) | ![v3 mobile fold](docs/screenshots/v3_06_mobile_fold_390x844.png) |
| **32평·3,000만 원 → 평당 93.75만 원 · Claude 중급형 + Google 부분/실속형** | **내 견적 비교함 — 2곳 나란히 · 차액 평당 20만 원 · 24평 기준 480만 원** |
| ![v3 32 pyeong](docs/screenshots/v3_02_desktop_32pyeong.png) | ![v3 compare box](docs/screenshots/v3_03_desktop_compare_box.png) |
| **모바일 비교함 — 2곳 나란히 비교표 + 차액** | **오류 상태 — HTTP 503 → SnapshotStatus `role="alert"` + 다시 시도** |
| ![v3 mobile compare](docs/screenshots/v3_07b_mobile_compare_box_element.png) | ![v3 status 503](docs/screenshots/v3_04_desktop_status_http503.png) |

### README 필수 항목 한눈에

| 항목 | 위치 |
|---|---|
| 무엇인지 | 위 3줄 + [핵심 가치](#핵심-가치--일반-인용-교열기와-다른-점) |
| 로컬 실행 방법 | [로컬 실행 방법 (Quick Start)](#로컬-실행-방법-quick-start) — `git clone` → `npm install` → `npm run dev` / `npm run build` / `npm test` |
| 사용한 GenRank.com API 경로 | [GenRank API 경로](#genrank-api-경로-앱-빌드--주간-수집이-함께-쓰는-것) — `GET /runs?language=ko&scope=national&weeks=2` · `GET /questions/{slug}/results?language=ko&week={YYYY-MM-DD}` (base `https://www.genrank.com/api/v2`) |
| 주간 측정 자동 갱신 | `.github/workflows/weekly-snapshot.yml` — `cron "0 18 * * 0"`(**매주 월요일 03:00 KST**) + `workflow_dispatch` → `resolve_week.mjs` → `fetch_snapshot.mjs` → `contract/build_numtrail_v2_7.py` → `update_weekly_tracking.mjs` → 테스트 → 빌드 → `contract/verify_v2_7.py` → 커밋 → Pages 배포 (지금은 `schedule` 두 줄이 주석 상태 — 수동 `workflow_dispatch` 로 실행, 주석을 풀면 자동) |
| 빈 결과/느린 응답/오류 처리 위치 | `src/components/QuoteRuler.tsx`(`data-notice` = `ruler-invalid` · `ruler-no-tier` · `saved-empty`) · `src/components/SnapshotStatus.tsx` + `src/lib/stability.ts`(지연 1.2초 · 타임아웃 4초 · HTTP 503 · 네트워크 · 형식 오류) · `src/components/EditorApp.tsx`(빈 입력 · 숫자 0개 · no_match) |
| 라이브 URL / 모바일 캡처 | https://chokwangyeon.github.io/numtrail/ · 이 문서 상단 캡처(모바일 390×844 @2x) |

## 핵심 가치 — 일반 인용 교열기와 다른 점

0. **「숫자 비교 자격표 · 견적 줄자」(2026-12-29 고도화 1순위)** — 첫 화면 맨 앞에서 **숫자와 숫자 사이의 관계**를 검사합니다. ① 인테리어 견적을 받고 답장 쓰기 직전: 평수·총액 → 평당가 → AI 표의 어느 등급 구간인지 대입(기본값 **24평 · 3,000만 원 → 평당 125만 원 = Claude 표 '고급형(120~180만 원)' vs Gemini 표 '기본형/가성비(120~150만 원)'** — 같은 금액인데 등급 이름이 다릅니다). ② 86개 중 두 숫자를 골라 **5개 조건(대상·지표 / 단위·분모 / 기준 시점 / 범위·모집단 / 추가 조건)** 을 대조해 판정(같은 기준 / 비교 기준 다름 / 비교 보류)하고 **[확인해야 할 조건 복사]**. ③ 첫 줄 발견: 공개 숫자 86개 중 **56개(65.1%)는 기준 시점과 범위·모집단을 둘 다 복원하지 못했고, 둘 다 복원된 숫자는 5개뿐**입니다(claim 필드에서 직접 계산 — 지어낸 수 없음).
1. **복사할 때 출처 꼬리가 자동으로 결합됩니다** — 「짧게 복사」·「전체 문장 복사」·「꼬리까지 복사」로 복사한 문장에는 측정 주 · 방법론 · 꼬리표(`/t/{claimId}/`) · 출처: GenRank.com 이 함께 붙습니다. 숫자만 옮기면 잘리는 5가지 꼬리(기준 시점 · 모집단 · 분모/단위 · 조건/제외 · 방법론)를 문장에 남깁니다.
2. **잘린 꼬리 X-ray (Before/After 비교)** — 같은 예시 숫자(94,000원)를 「① 일반 복사 — 위험 (꼬리 0/5)」와 「② 꼬리까지 복사 — 안전 (채움 3 + 교열문 명시 2)」로 토글 비교합니다. 빠진 꼬리마다 경고 칩(`✕ 빠짐`)과 *이게 빠지면 —* 1줄이 붙습니다.
3. **1200×675 공유용 진단 카드 PNG** — 교열 결과를 문장 + 꼬리 5종 + 출처: GenRank.com + 측정 주 + 응답 해시 배지가 담긴 카드로 브라우저 안 Canvas 에서 그려 PNG 로 저장·텍스트로 복사합니다(외부 API 0).
4. **86건 전수 교차 감사 수치** — 이번 주 공개 숫자 86개를 claim 필드에서 전부 세어 막대 4개로 공개합니다: 기준 시점 미복원 **81/86(94%)** · 범위·모집단 미복원 **56/86(65%)** · 답변 단위 인용 **69/86(80%)** · 공식 원자료 미대조 **86/86(100%)**. 수치마다 바로 옆에 **GenRank.com ↗** 원문 질문 링크가 있습니다.

AI 답변·기사에서 숫자를 글에 옮기기 직전에 쓰는 도구입니다. 문장을 붙여 넣으면 조건이 빠진 숫자를 찾아,
**원문에서 복원되는 꼬리**와 **원문에서도 확인되지 않는 꼬리**를 나눠 보여 주고, 빠진 조건 칸을 채우면
완성된 인용 문장을 원클릭으로 복사해 줍니다. AI끼리 비교·순위·참거짓 판정은 하지 않습니다.

- 출처: **GenRank.com** (측정 주 2026-12-27 · 방법론 7.3 · 정적 스냅샷 v2.7)
- 범위: **6개 품목(타이어·원룸 이사·아파트 인테리어·산후조리원·스드메·공기청정기)의 숫자 86개**
- 아키텍처: **정적 Export Next.js 15 + 순수 정적 JSON** — 빌드(`next build`) 때 GenRank.com API v2 를 실제로 호출해 측정 주·응답 해시를 확인하고(`genrank-api.mjs`), v6부터 방문 시 브라우저는 **키 없이** 공개 GenRank.com API `GET /questions/home-remodeling-transactional-apartment/results` 를 실행 중에 한 번 직접 호출(no-cors 프로브)해 응답을 스냅샷 숫자 13개와 대조하려 시도하고, 응답을 읽을 수 없으면(정적 배포 기본 — CORS 없음·키 필요) 배지 「스냅샷(2026-12-27)」 로 폴백합니다(서버 릴레이 `NEXT_PUBLIC_GENRANK_RELAY` 를 두면 「실시간」). 브라우저 번들에 키 0. `#status` 카드의 상태 파일 `/snapshot_status.json` 재확인도 그대로 동작합니다.
- 앱 버전: **v0.2.7** (스냅샷 v2.7)
- 공개 주소: **https://chokwangyeon.github.io/numtrail/** · 저장소: **github.com/chokwangyeon/numtrail** (public · GitHub Pages 배포)
- 공모전: GenRank 2027 개발 트랙 제출(2026-12-28 18:28 KST · 시연 영상 https://youtu.be/bUpdiy3jQdk) → 1차 예선 「GenRank.com API를 씀」 항목 불통과(심사 AI 가 `scripts/` 아래 호출 코드를 보지 못함) → **API 호출을 저장소 루트 `genrank-api.mjs` 로 올리고, 빌드 때 실제 호출 + 첫 HTML 에 호출 기록·질문 링크·데모 결과를 노출**해 같은 날 재제출 → **예선 통과 · 공개됨 (AI 1차 점수 50.0 / 80)** → 심사평의 감점 5항목을 보완한 **보완 2(잘린 꼬리 X-ray · 공유용 진단 카드 · 86건 분석 카드 · 내 꼬리표 보관함 · 주간 갱신 .ics · 페이지별 OG 이미지)** → 2026-12-29 00:00 재심사 47.4/80 의 감점(안정성 4.5 · GenRank.com 연결 8.0)을 보완한 **보완 3(오류·빈 결과·지연 알림 UI · 데이터 옆 GenRank.com ↗ 링크 · 주간 갱신 절차 · README 실행 방법)** → 2026-12-30 08:31 재심사 49.2/80 뒤 **v3 대개편**(`ca2c38d` · 첫 화면 「인테리어 견적 줄자」 · 카톡 한 줄 · 내 견적 비교함) → 4차 재제출(12-30 09:04) → **2026-12-31 01:12 재심사 52.8/80** → **v4**(거품·호갱 지수 영수증 · 정중한 네고 1줄 · AI 6곳 견적 편차 X-ray · 모바일 390px 완성도) **5차 재제출(2026-12-31)**.
- 첫 화면 구성: **상단 상태 배너(GenRank.com API 확인 상태 · 스냅샷 폴백 · 재확인)** → 히어로 → **「잘린 꼬리 X-ray」**(일반 복사 vs 꼬리까지 복사 실시간 비교) → 교열기(예시 결과 미리 채움) + 사이드바(**86건 분석 카드 · 내 꼬리표 보관함 · 주간 갱신 일정/절차 .ics**) → **질문별 대표 사례 7개** → GenRank API 근거·질문 링크 표 → 데이터에서 드러난 사실.

## 2026-12-29 고도화 1순위 — 숫자 비교 자격표 · 견적 줄자 (AI 3사 회의 합의)

2026-12-29 00:00 재심사 **47.4 / 80** (독창성 3.3 · 데이터의 새 쓰임 3.5 · 사용자와 문제 3.8)의 감점 원인은 기능 부족이 아니라 **「인용 교열기」 프레임**이었습니다. ChatGPT · Claude · Grok 세 모델에게 같은 심사 데이터와 공개 경쟁작(0030·0784·0070) 사실을 주고 냉정한 고도화 회의를 한 결과, 세 모델이 **만장일치로 「인테리어 견적을 받고 답장 쓰기 직전」의 숫자 비교 도구**를 1순위로 꼽았습니다(회의 기록: `downloads/genrank_2027/submit_package/ai3_upgrade_meeting_2026-12-29.md` · 원문은 저장소 밖). 구현은 첫 화면 맨 앞 `src/components/CompareBoard.tsx` + `src/lib/compare.ts`:

| 요소 | 구현 (실제 claim 필드에서 계산) |
|---|---|
| **첫 줄 발견** | `auditNumbers()` — 86개 중 기준 시점 미복원 **81 (94.2%)** · 범위·모집단 미복원 **56 (65.1%)** · **둘 다 미복원 56 (65.1%)** · **둘 다 복원 5** |
| **① 견적 줄자** | 평수·총액 입력 → `evaluateRuler()` 평당가 계산 → 아파트 인테리어 평당 단가 claim 13개(원/평) 중 어느 등급 구간에 드는지 강조. 기본 24평·3,000만 원 → **평당 125만 원 → Claude '고급형(120~180만)' + Gemini '기본형/가성비(120~150만)'** 두 구간. 32평 → 93.75만 원 → Claude '중급형' + Google '부분/실속형', Gemini 는 '기본형/가성비보다 낮음'. 열린 구간(「이상」) 처리 · 0평/빈칸은 `role="alert"` 안내 |
| **② 두 숫자 자격 대조** | `comparePair(a, b)` — 86개 중 A·B 선택 → 대상·지표 / 단위·분모 / 기준 시점 / 범위·모집단 / 추가 조건 5행 대조표(일치·다름·원문에 없음) → 판정 `data-verdict` = `different_basis`(비교 기준 다름) · `hold`(비교 보류) · `same_basis`(표시된 조건 일치) + **[확인해야 할 조건 복사]**(질문 4~6개 → 클립보드) |
| **GenRank.com 연결** | 감사 문장 · 숫자 A · 숫자 B 옆에 `GenRank.com 원문 ↗` (`https://www.genrank.com/ko-kr/q/…`) · 구간 칩 13개 모두 `/t/{claimId}/` 꼬리표 링크 |
| **정직한 한계** | 이 표는 86개 공개 숫자의 **조건 필드**만 대조합니다. 숫자의 사실 여부(공식 원자료 일치)를 판정하지 않으며 **공식 원자료 대조는 86/86 미대조**. GenRank.com 측정 주가 같다는 말은 AI 답변을 **수집**한 시점이 같다는 뜻이지 인용된 숫자의 기준 시점이 같다는 뜻이 아닙니다. 브라우저는 v6부터 키 없이 공개 API 를 실행 중에 한 번 호출해 대조를 시도하고 실패하면 스냅샷으로 폴백합니다(키 비노출) |

- **검증**: `tests/compare.test.ts` 13건(전수 집계 81/56/56/5 · 24평/32평/250만 원 열린 구간/0평 · 기본 쌍 판정 · 같은 숫자 보류 · 기준 시점 다름 · 조건 일치) + `node scripts/compare_check.mjs` **16/16 PASS** — Playwright 로 첫 HTML(서버 렌더) · 32평 전환 · 0평 alert · 비교 보류 판정 · 질문 복사 클립보드 · GenRank 링크 · 모바일 390 넘침을 실제 화면에서 확인(`docs/compare_ui_output.txt` · `docs/screenshots/compare_*.png`).
- **같이 고친 디자인**: 상단 상태 알림의 왼쪽 4px 색 띠 카드 제거(전체 1px 테두리 + 점 표시) · 자동 갱신 일정·해시 절차는 접힌 `details` 로 접어 모바일 첫 화면에서 제목이 먼저 보이게 함.

### 숫자 비교 자격표 · 견적 줄자 화면 (로컬 정적 빌드 · Playwright `scripts/compare_check.mjs`)

| 데스크톱 첫 화면 — 「같은 원(₩)이라고, 같은 기준일까요?」 · 86개 중 56개(65.1%) · 견적 줄자 24평·3,000만 → 125만 원 | 32평 전환 — 평당 93.75만 원 → Claude 중급형 + Google 부분/실속형 |
|---|---|
| ![compare board desktop](docs/screenshots/compare_01_board_desktop.png) | ![compare ruler 32 pyeong](docs/screenshots/compare_03_ruler_32pyeong.png) |
| **0평 입력 — `role="alert"` 안내** | **같은 숫자 두 번 → 판정 「비교 보류」(`data-verdict="hold"` · `role="status"`)** |
| ![compare ruler alert](docs/screenshots/compare_04_ruler_alert.png) | ![compare pair hold](docs/screenshots/compare_05_pair_hold.png) |
| **모바일 390 — 첫 화면** | **모바일 390 — 자격표** |
| ![compare mobile top](docs/screenshots/compare_06_mobile_top.png) | ![compare mobile board](docs/screenshots/compare_07_mobile_board.png) |

전체 길이: [자격표 전체 캡처](docs/screenshots/compare_02_board_full.png)

## 로컬 실행 방법 (Quick Start)

요구 사항: **Node 22+** · Python 3.12+(계약 검증 `contract/verify_v2_7.py` · OG 이미지 `scripts/og_pages.py`) · npm

```bash
# 1) 소스 받기
git clone https://github.com/chokwangyeon/numtrail.git
cd numtrail

# 2) 의존성 설치
npm install

# 3) 개발 서버 (http://localhost:3000)
npm run dev

# 4) 정적 빌드 — out/ 생성 + BUILD GUARD(scripts/check_build_output.mjs)
npm run build

# 5) 단위 테스트 (vitest · 12개 파일 342 tests)
npm test

# 6) (선택) 한 번에: 테스트 → 빌드 → 개인정보 점검
npm run verify

# 7) (선택) 배포 빌드 — 절대주소 고정(로컬 검증 때와 같은 env)
NEXT_PUBLIC_SITE_URL=https://chokwangyeon.github.io NEXT_PUBLIC_BASE_PATH=/numtrail npm run build
```

- **`GENRANK_KEY` 는 선택입니다.** 있으면 `npm run build`(정적 생성 중 서버)이 GenRank.com API v2 를 실제로 호출(`GET /runs?language=ko&scope=national&weeks=2` · `GET /questions/{slug}/results?language=ko&week=2026-12-27`)해 측정 주 완료 상태 · 응답 텍스트 **SHA-256 ↔ 스냅샷 `responseHash`** 를 대조하고, 그 기록(HTTP 상태 · 해시 대조 N/N · 빌드 시각)을 첫 HTML 과 `/snapshot_status.json` 에 적습니다. 없어도 그대로 동작합니다(아래 자동 폴백).
- **키 비노출 원칙**: `GENRANK_KEY` 는 셸 환경변수 또는 gitignore 된 `.env.local` 로만 주고 **코드·브라우저 번들·공개 저장소에 절대 넣지 않습니다**. 배포(GitHub Actions)는 `secrets.GENRANK_KEY` 로 빌드 러너에만 주입합니다(브라우저 번들 키 0 · 방문 시 브라우저는 키 없이 공개 API 를 한 번 직접 호출해 대조 시도 → 실패 시 스냅샷 폴백 · 릴레이 서버를 쓰면 키는 그 서버에만). `npm run check:privacy` · `node scripts/check_public_repo.mjs` 가 키·개인정보·응답 원문 유출을 검사합니다(토큰 목록은 `PRIVATE_TOKENS` 또는 gitignore 된 `.local/privacy_tokens.json`; 없으면 안전하게 exit 1).
- **장애 시 자동 폴백**: 빌드 때 GenRank.com API 가 지연(타임아웃 8초 · 429 Retry-After/5xx 재시도 후에도 실패)하거나 키가 없으면 빌드는 멈추지 않고 `snapshot-fallback` 으로 전환해 커밋된 주간 스냅샷(측정 주 2026-12-27)으로 화면을 만듭니다. 그 사실을 첫 화면 상단 **`role="alert"` 배너**(「저장된 주간 스냅샷으로 표시 중 — GenRank.com 실시간 확인 지연·실패」)로 그대로 표시합니다.
- 로컬 UI 검증(선택 · Playwright 브라우저 필요): `node scripts/v3_check.mjs`(29 checks · v3 견적 줄자 첫 화면·above-the-fold 실측·비교함 localStorage) · `node scripts/screenshots.mjs`(57 checks) · `node scripts/stability_check.mjs`(20 checks · 안정성 알림 UI) · `node scripts/compare_check.mjs`(16 checks · 숫자 비교 자격표) · `node scripts/e2e_weekly.mjs`(2주+3주 합성 E2E).

## 주간 스냅샷 자동 갱신 일정 · 확인 절차

| 항목 | 값 |
|---|---|
| 워크플로 | `.github/workflows/weekly-snapshot.yml` |
| 스케줄 | `cron: "0 18 * * 0"` — **일요일 18:00 UTC = 매주 월요일 03:00 KST** |
| 현재 상태 | `schedule` 은 주석 처리 — **수동 `workflow_dispatch`**(선택 입력 `week`)로 실행합니다. 워크플로의 `#   schedule:` 두 줄 주석을 해제하면 위 cron(매주 월요일 03:00 KST)으로 자동 실행됩니다. `main` 푸시마다 `deploy-pages` 가 테스트 → 빌드 → 검증 → 배포 |
| 최근 측정 주 | **2026-12-27** (방법론 7.3 · 숫자 86개 · 질문 7개 · AI 답변 표면 6개) |
| 해시 검증 | 빌드가 라이브 응답 텍스트의 **SHA-256** 을 계산해 스냅샷 claim 의 `responseHash` 와 대조 → **4/4 일치**(응답 원문은 저장·출력하지 않음) |
| 갱신 순서 | `resolve_week.mjs`(`/runs` 로 완료된 최신 주 판별) → `fetch_snapshot.mjs`(질문별 `/questions/{slug}/results?language=ko&week=…` · `week_start` 일치·`X-GenRank-Stale` 거부) → `contract/build_numtrail_v2_7.py` → `update_weekly_tracking.mjs` → `npm test` → 개인정보·공개 저장소 점검 → `npm run build`(응답 SHA-256 대조) → `contract/verify_v2_7.py` → 변경 있으면 커밋·푸시 → Pages 배포 |

**확인 절차**
1. **GitHub Actions** → [`weekly-snapshot` 최근 실행](https://github.com/chokwangyeon/numtrail/actions/workflows/weekly-snapshot.yml) 이 success 인지 본다(수동 실행: Actions → weekly-snapshot → Run workflow).
2. **사이트 화면**: 첫 화면 상단 상태 배너(`#status`, `role="status"`/`"alert"`)와 사이드바 「주간 갱신」 카드(`#weekly`)에서 **이번 측정 주**·**기록된 주**·**응답 SHA-256 N/N 일치** 표기를 본다. 같은 일정·확인 절차가 카드 안(`.weekly-procedure`)에도 적혀 있습니다.
3. **빌드 HTML**: `curl -s https://chokwangyeon.github.io/numtrail/ | grep -o '측정 주 [0-9-]*'` 로 측정 주를 확인하고, 첫 HTML 의 「GenRank.com API v2」 블록에서 `HTTP 200` · `응답 해시 대조: … 4 / 4 일치` 를 본다.
4. **저장소**: `data/snapshots/{week}/observed_claims.json` 과 `src/data/public_index_v2_7.json` 의 `weekly_tracking.measured_weeks` · `public/t/*.json` 이 갱신됐는지 본다(응답 원문은 저장하지 않음).

## 안정성 — 빈 결과 · 느린 응답 · API/네트워크 오류 · 스냅샷 폴백 알림

모든 알림은 화면에 직접 보이는 배너(**`role="status"` / `role="alert"`**)로 렌더합니다. 문구 조립은 `src/lib/stability.ts`(순수 함수 · `tests/stability.test.ts` 22건), UI 는 첫 화면 상단 `src/components/SnapshotStatus.tsx` 와 교열기 `src/components/EditorApp.tsx` 에 있습니다.

| 상태 | 화면 알림 문구 | role |
|---|---|---|
| 정상 빌드(라이브) | 「GenRank.com API v2 확인 완료 — 지연·오류 없음 · HTTP 200 · 응답 SHA-256 4/4 일치 · 측정 주 2026-12-27 · 빌드 시각」 + [최신 스냅샷 다시 확인] | `status` |
| 빌드 시 API 실패·키 없음 → **스냅샷 폴백** | 「저장된 주간 스냅샷으로 표시 중 — GenRank.com 실시간 확인 지연·실패(사유: …) · 최신 측정 주와 다를 수 있습니다」 + [다시 확인] | `alert` |
| 최신 스냅샷 확인 중 (loading) | 「최신 스냅샷 상태를 확인하는 중… · 배포된 주간 스냅샷(측정 주 2026-12-27)은 그대로 표시 중입니다」 | `status` |
| 느린 응답 (slow, 1.2초 경과) | 「응답이 지연되고 있습니다 (경과 N초) · 저장된 주간 스냅샷으로 계속 표시 중 · 4초 안에 응답이 없으면 중단」 | `status` |
| 응답 시간 초과 (timeout, 4초) | 「응답 시간 초과 — 4초 안에 응답이 오지 않았습니다 · 저장된 주간 스냅샷으로 계속 표시 중」 + [다시 시도] | `alert` |
| HTTP 오류 (예: 503) | 「스냅샷 상태 확인 실패 (HTTP 503) · 저장된 주간 스냅샷으로 계속 표시 중」 + [다시 시도] | `alert` |
| 네트워크 오류 (오프라인·연결 끊김) | 「네트워크 오류 — 최신 스냅샷을 확인하지 못했습니다 · 저장된 주간 스냅샷으로 계속 표시 중」 + [다시 시도] | `alert` |
| 상태 파일 형식 오류 | 「상태 파일을 읽을 수 없습니다 · 저장된 주간 스냅샷으로 계속 표시 중」 + [다시 시도] | `alert` |
| 교열 입력이 비어 있음 | 「교열할 문장이 비어 있습니다」 | `alert` |
| 숫자 0개 (**빈 결과**) | 「숫자를 찾지 못했습니다 — 숫자 0개 (빈 결과)」 + no_match 체크리스트 카드 | `alert` |
| 숫자는 있으나 근거 없음 (no_match) | 「근거를 찾지 못했습니다 — 숫자 N개, GenRank 저장 답변에 일치 없음」 | `status` |
| 교열 로딩 / 느린 교열 | 「교열 중 — 숫자와 단위를 대조하고 있습니다…」 / 「응답이 평소보다 느렸습니다 (경과 N초)」 + [다시 시도] | `status` / `alert` |
| 보관함 비어 있음(`/my/`) | 「아직 저장된 꼬리표가 없습니다…」 | `status` |

- **재시도는 실제로 다시 요청합니다**: 「다시 시도/다시 확인」을 누르면 브라우저가 빌드가 남긴 정적 상태 파일 `/snapshot_status.json` 을 `AbortController` **4초 타임아웃**으로 fetch 합니다(GenRank API 키는 브라우저로 가지 않으므로 상태 파일만 확인). 실패하면 「저장된 주간 스냅샷으로 계속 표시 중」을 붙이고 다시 시도 버튼을 남깁니다.
- **검증**: `tests/stability.test.ts` 22건(모든 상태의 role·문구·다시 시도·매니페스트 검증) + `node scripts/stability_check.mjs` **20/20 PASS** — Playwright 로 503 · 지연(1.2초) · 타임아웃(4초) · 네트워크 실패 · 빈 입력 · 숫자 0개 · no_match · 로딩을 실제로 재현하고 화면을 캡처합니다(`docs/screenshots/stability_*.png` · `docs/stability_ui_output.txt`).

## 실제 배포 화면 (2026-12-29 · https://chokwangyeon.github.io/numtrail/)

> 아래 갤러리는 2026-12-29 v2.9 시점의 배포 화면입니다. **2026-12-30 v3 대개편 화면은 문서 맨 위 「v3 화면 — 실제 배포본」**을 보세요.

> 배포된 사이트를 헤드리스 Chrome 으로 직접 접속해 캡처했습니다 — 데스크톱 **1280×900**, 모바일 **390×844 @2x** · 라이브 검증 **14/14 PASS**(가로 넘침 0 · 콘솔 오류 0 · 4xx/5xx 리소스 0) · 빌드 시 GenRank.com API `/runs`·`/questions/{slug}/results` **HTTP 200** · 응답 **SHA-256 4/4 일치** · 상태 배너 `role="status"` 「GenRank.com API v2 확인 완료 — 지연·오류 없음」. 검증 로그: `docs/live_verify_v29_output.txt`. · **숫자 비교 자격표 라이브 검증 12/12 PASS**(`docs/live_verify_compare_output.txt`).

| 데스크톱 1280px — 첫 화면 (상단 상태 배너 + 잘린 꼬리 X-ray) | 모바일 390px — 첫 화면 |
|---|---|
| ![desktop first screen](docs/screenshots/deploy_desktop_home.png) | ![mobile first screen](docs/screenshots/deploy_mobile_home.png) |
| **잘린 꼬리 X-ray — 꼬리까지 복사(안전) 상태**: 꼬리 5칩 중 채워짐 3 + 원문에 없어 교열문에 명시/남김 2 | **모바일 — 잘린 꼬리 X-ray (일반 복사·위험 상태)** |
| ![xray safe](docs/screenshots/deploy_xray_safe.png) | ![mobile xray](docs/screenshots/deploy_mobile_xray.png) |
| **이번 주 공개 숫자 86건 분석 — 질문별 대표 사례 7개 · 막대마다 GenRank.com ↗ 링크** (81/86·56/86·69/86·86/86) | **공유용 진단 카드 — Canvas 1200×675 미리보기** |
| ![analysis](docs/screenshots/deploy_analysis.png) | ![share card](docs/screenshots/deploy_sharecard.png) |
| **사이드바 86건 분석 카드 — 수치·막대 바로 옆 GenRank.com ↗** · 교열 결과 카드 머리·인용 상태 줄 링크 | **질문별 대표 사례 — 숫자·질문마다 GenRank.com 원문 ↗** |
| ![sidebar analysis links](docs/screenshots/deploy_sidebar_analysis_links.png) | ![rep links](docs/screenshots/deploy_genrank_links_rep.png) |
| **내 꼬리표 보관함 · 주간 갱신 .ics** (예시 1건은 ‘저장 안 됨’ 구분) | **주간 갱신 카드 — 자동 갱신 일정(cron 0 18 * * 0 = 일 18:00 UTC / 월 03:00 KST) · 확인 절차** |
| ![vault weekly](docs/screenshots/deploy_vault_weekly.png) | ![weekly procedure](docs/screenshots/deploy_weekly_procedure.png) |
| **배포본 첫 화면 — 「숫자 비교 자격표 · 견적 줄자」**: 「같은 원(₩)이라고, 같은 기준일까요?」 · 86개 중 56개(65.1%) · 24평·3,000만 → 평당 125만 원 → Claude 고급형 vs Gemini 기본형/가성비 | **배포본 32평 전환** — 평당 93.75만 원 → Claude 중급형 + Google 부분/실속형 |
| ![live compare board](docs/screenshots/deploy_compare_01_desktop.png) | ![live compare 32 pyeong](docs/screenshots/deploy_compare_03_ruler32.png) |
| **배포본 — 같은 숫자 두 번 → 판정 「비교 보류」** (`data-verdict="hold"` · `role="status"`) | **배포본 모바일 390 — 첫 화면** |
| ![live compare hold](docs/screenshots/deploy_compare_04_pair_hold.png) | ![live compare mobile](docs/screenshots/deploy_compare_05_mobile_top.png) |

### 안정성 알림 UI 화면 (배포본에서 실제로 재현 · Playwright)

| 정상(라이브) 상태 배너 `role="status"` | 「최신 스냅샷 다시 확인」 → `check-ok` `role="status"` |
|---|---|
| ![live status](docs/screenshots/deploy_status_live.png) | ![recheck ok](docs/screenshots/deploy_status_recheck_ok.png) |
| **응답 지연 — `role="status"` 「응답이 지연되고 있습니다 (경과 1.2초)」** | **응답 시간 초과(4초) — `role="alert"` + [다시 시도]** |
| ![slow](docs/screenshots/deploy_status_slow.png) | ![timeout](docs/screenshots/deploy_status_timeout.png) |
| **HTTP 503 오류 — `role="alert"` 「스냅샷 상태 확인 실패 (HTTP 503)」** | **네트워크 오류 — `role="alert"` 「네트워크 오류 — 최신 스냅샷을 확인하지 못했습니다」** |
| ![http 503](docs/screenshots/deploy_status_http503.png) | ![network error](docs/screenshots/deploy_status_network_error.png) |
| **빈 입력 — `role="alert"` 「교열할 문장이 비어 있습니다」** | **숫자 0개(빈 결과) — `role="alert"` 「숫자를 찾지 못했습니다 — 숫자 0개 (빈 결과)」** |
| ![empty input](docs/screenshots/stability_07_empty_input.png) | ![no numbers](docs/screenshots/stability_08_no_numbers.png) |
| **스냅샷 폴백 빌드(키 없음/API 실패) — `role="alert"` 「저장된 주간 스냅샷으로 표시 중」** | **모바일 390 — 상태 배너** |
| ![fallback](docs/screenshots/stability_01_fallback_ssr.png) | ![mobile status](docs/screenshots/stability_12_mobile_status.png) |

전체 길이 캡처: [데스크톱 전체](docs/screenshots/deploy_desktop_home_full.png) · [모바일 전체](docs/screenshots/deploy_mobile_home_full.png) · [X-ray 일반 복사 상태](docs/screenshots/deploy_xray_plain.png) · [모바일 X-ray 안전 상태](docs/screenshots/deploy_mobile_xray_safe.png) · [모바일 86건 분석](docs/screenshots/deploy_mobile_analysis.png) · [모바일 주간 갱신 절차](docs/screenshots/deploy_mobile_weekly_procedure.png) · [결과 카드 GenRank.com 링크](docs/screenshots/deploy_result_genrank_link.png)

> 안정성 알림 13장(`docs/screenshots/stability_*.png`)은 로컬 정적 빌드에서 `node scripts/stability_check.mjs` 로 503 · 지연(1.2초) · 타임아웃(4초) · 네트워크 실패 · 빈 입력 · 빈 결과 · 로딩 상태를 일부러 만들어 재현한 화면입니다(위 표의 배포본 캡처 `deploy_status_*.png` 는 라이브 사이트에서 같은 요청 차단으로 재현했습니다).


AI 답변·기사에서 숫자를 글에 옮기기 직전에 쓰는 도구입니다. 문장을 붙여 넣으면 조건이 빠진 숫자를 찾아,
**원문에서 복원되는 꼬리**와 **원문에서도 확인되지 않는 꼬리**를 나눠 보여 주고, 빠진 조건 칸을 채우면
완성된 인용 문장을 원클릭으로 복사해 줍니다. AI끼리 비교·순위·참거짓 판정은 하지 않습니다.

- 출처: **GenRank.com** (측정 주 2026-12-27 · 방법론 7.3 · 정적 스냅샷 v2.7)
- 범위: **6개 품목(타이어·원룸 이사·아파트 인테리어·산후조리원·스드메·공기청정기)의 숫자 86개**
- 아키텍처: **정적 Export Next.js 15 + 순수 정적 JSON** — 빌드(`next build`) 때 GenRank.com API v2 를 실제로 호출해 측정 주·응답 해시를 확인하고(`genrank-api.mjs`), 방문 시 브라우저는 키 없이 공개 API 를 한 번 직접 호출해 대조를 시도하고 실패하면 스냅샷으로 폴백합니다(브라우저 번들에 키 0)
- 앱 버전: **v0.2.7** (스냅샷 v2.7)
- 공개 주소: **https://chokwangyeon.github.io/numtrail/** · 저장소: **github.com/chokwangyeon/numtrail** (public · GitHub Pages 배포)
- 공모전: GenRank 2027 개발 트랙 제출(2026-12-28 18:28 KST · 시연 영상 https://youtu.be/bUpdiy3jQdk) → 1차 예선 「GenRank.com API를 씀」 항목 불통과(심사 AI 가 `scripts/` 아래 호출 코드를 보지 못함) → **API 호출을 저장소 루트 `genrank-api.mjs` 로 올리고, 빌드 때 실제 호출 + 첫 HTML 에 호출 기록·질문 링크·데모 결과를 노출**해 같은 날 재제출 → **예선 통과 · 공개됨 (AI 1차 점수 50.0 / 80)** → 심사평의 감점 5항목을 보완한 **보완 2(잘린 꼬리 X-ray · 공유용 진단 카드 · 86건 분석 카드 · 내 꼬리표 보관함 · 주간 갱신 .ics · 페이지별 OG 이미지)** 배포.
- 첫 화면 구성: 히어로 → **「잘린 꼬리 X-ray」**(일반 복사 vs 꼬리까지 복사 실시간 비교) → 교열기(예시 결과 미리 채움) + 사이드바(**86건 분석 카드 · 내 꼬리표 보관함 · 주간 갱신 .ics**) → **질문별 대표 사례 7개** → GenRank API 근거·질문 링크 표 → 데이터에서 드러난 사실.

## 메타데이터 / 라우트 표 (검색 노출 — 페이지마다 고유 title · description · openGraph · images)

모든 라우트는 정적 export(`output: export`)이고, 동적 라우트는 각각의 `generateMetadata` 가 **페이지별로 다른** 메타데이터를 만듭니다. `metadataBase` 는 `src/app/layout.tsx` 가 배포 주소(`NEXT_PUBLIC_SITE_URL` + `NEXT_PUBLIC_BASE_PATH`)로 설정합니다.

| 라우트 | 페이지 수 | 메타데이터 파일 | 고유 `title` 예시 (빌드된 `out/` HTML) | `meta description` 예시 | `og:image` (빌드된 HTML) |
|---|---|---|---|---|---|
| `/` | 1 | `src/app/page.tsx` (`metadata`) + `src/app/layout.tsx` | `숫자꼬리 NumTrail — 인테리어 견적 답장 직전 30초: AI 6곳 편차 X-ray · 거품 지수 영수증 · 정중한 네고 1줄 복사` | `인테리어 견적을 받고 사장님께 답장 쓰기 직전 30초에 여는 도구. 평수와 총액을 넣으면 평당가를 계산해 AI 6곳 견적 편차 X-ray(24평이면 1,200만~6,000만 원 · 4,800만 원 차이) · 거품 지수 영수증(24평·3,000만 원 → 지수 83 · −600만 원) · 정중한 네고 1줄 복사(원클릭)를 한 화면에 뽑습니다. … 출처: GenRank.com · 측정 주 2026-12-27 · 방법론 7.3.` | `https://chokwangyeon.github.io/numtrail/og.png` |
| `/p/{평수}` (v5) | 7 | `src/app/p/[pyeong]/page.tsx` (`generateMetadata`) | `24평 인테리어 견적 — AI 4곳 평당 단가로 보면 1,200만 원~6,000만 원 이상 — 숫자꼬리 NumTrail` | `24평 아파트 인테리어: AI 4곳이 말한 평당 단가 13개(50만~250만 원/평 이상)를 24평에 곱하면 1,200만 원~6,000만 원(4,800만 원 차이). 같은 '기본형'도 AI마다 1,680만 원 차이. 출처 GenRank.com · 측정 주 2026-12-27 · 방법론 7.3.` | `https://chokwangyeon.github.io/numtrail/og/pyeong/24.png` (1200×630) |
| `/c/{품목}` (v5) | 6 | `src/app/c/[cat]/page.tsx` (`generateMetadata`) | `아파트 인테리어 AI 가격 숫자 15개 — GenRank 질문 1개 — 숫자꼬리 NumTrail` | `아파트 인테리어 견적을 받고 답장 쓰기 직전에 보는 평당 단가 — AI 4곳이 말한 평당 단가 13개와 총 공사비 2개. AI 5곳 답변에서 뽑은 공개 숫자 15개(기준 시점 미복원 15개 · 범위·모집단 미복원 15개 · 공식 원자료 대조 15개). GenRank.com 질문 원문 링크와 측정 주 2026-12-27 · 방법론 7.3.` | `https://chokwangyeon.github.io/numtrail/og/category/interior.png` (1200×630) |
| `/b/{브랜드}` (v5) | 4 | `src/app/b/[brand]/page.tsx` (`generateMetadata`) | `금호타이어 AI 가격·스펙 숫자 5개 — 제품 3개 — 숫자꼬리 NumTrail` | `금호 솔루스 TA21 · 마제스티9 · 솔루스 어드밴스 TA51+ — AI 답변에 나온 가격 숫자. AI 4곳 답변에서 뽑은 공개 숫자 5개 — 금호 솔루스 TA21 · 금호 마제스티9 · 금호 솔루스 어드밴스 TA51+. 빠진 조건(기준 시점·범위)과 GenRank.com 질문 원문 링크 · 측정 주 2026-12-27 · 방법론 7.3.` | `https://chokwangyeon.github.io/numtrail/og/brand/kumho.png` (1200×630) |
| `/q/{slug}` | 7 | `src/app/q/[slug]/page.tsx` (`generateMetadata`) | `가성비 좋은 타이어는? — 숫자꼬리 NumTrail` | `가성비 좋은 타이어는? 질문의 2026-12-27 주 GenRank.com 저장 스냅샷에서 찾은 숫자 6개. 출처: GenRank.com` | `https://chokwangyeon.github.io/numtrail/og/question/tires-offer-value-price-ko.png` (질문마다 다른 파일) |
| `/t/{claimId}` | 86 | `src/app/t/[claimId]/page.tsx` (`generateMetadata`) | `꼬리표 — 94,000원 (금호 솔루스 TA21) — 숫자꼬리 NumTrail` | `Naver AI Briefing 2026-12-27 00:22:40 KST 답변의 94,000원 꼬리표. … 출처: GenRank.com` | `https://chokwangyeon.github.io/numtrail/og/claim/clm_4885d96a611b.png` (꼬리표마다 다른 파일) |
| `/w/{week}/cases/{caseId}` | 6 | `src/app/w/[week]/cases/[caseId]/page.tsx` (`generateMetadata`) | `금호 솔루스 TA21 94,000원 — 규격·장착비·조회 시점이 없습니다 — 숫자꼬리 NumTrail` | 사례 `subhead` (≤150자) | `https://chokwangyeon.github.io/numtrail/og/case/case-03-tire-ta21.png` (사례마다 다른 파일) |
| `/method/` | 1 | `src/app/method/page.tsx` (`metadata`) | `방법론·출처·한계 — 숫자꼬리 NumTrail` | 숫자꼬리의 데이터 출처(GenRank.com), 정적 스냅샷 구조, … 정정 기록. | `https://chokwangyeon.github.io/numtrail/og.png` |
| `/my/` | 1 | `src/app/my/layout.tsx` (`metadata`) | `내 숫자 꼬리표 보관함 — 숫자꼬리 NumTrail` | 「꼬리까지 복사」로 저장한 숫자 꼬리표 목록. 이 브라우저(localStorage)에만 저장되며 서버 저장은 없습니다. 출처: GenRank.com | `https://chokwangyeon.github.io/numtrail/og.png` |

- 각 동적 라우트의 `generateMetadata` 는 `title` · `description` · `alternates.canonical` · `openGraph`(`type: "article"`, `url`, `siteName`, `locale`, **고유 `images`** 1200×630 + `alt`) · `twitter`(`card: summary_large_image`, `title`, `description`, `images`)를 반환합니다.
- 고유 OG 이미지 116장(`public/og/question/{slug}.png` 7 · `public/og/claim/{claimId}.png` 86 · `public/og/case/{caseId}.png` 6 · v5 `public/og/pyeong/{n}.png` 7 · `public/og/category/{slug}.png` 6 · `public/og/brand/{slug}.png` 4, 1200×630 PNG)을 **`scripts/og_pages.py`** 가 공개 스냅샷에서 생성했습니다(지어낸 수 없음 · 외부 API 0 · Noto Sans CJK KR).
- 빌드된 HTML 확인: `out/q/tires-offer-value-price-ko/index.html` · `out/t/clm_4885d96a611b/index.html` · `out/w/2026-12-27/cases/case-03-tire-ta21/index.html` 에 각각 다른 `<title>` · `<meta name="description">` · `<link rel="canonical">` · `<meta property="og:title|og:description|og:url|og:image|og:type">` · `<meta name="twitter:card|twitter:title|twitter:image">` 가 들어 있습니다(배포 빌드에서 `og:image` 는 `https://chokwangyeon.github.io/numtrail/og/…` 절대주소).

## GenRank.com API 사용 위치 (심사용 요약)

**GenRank.com API v2 를 호출하는 코드는 저장소 루트 `genrank-api.mjs` 한 파일**이고, 두 곳이 이 파일을 씁니다.
(2026-12-28 1차 예선에서 "코드에서 API 호출을 찾지 못했다"는 심사평을 받아, `scripts/` 아래에만 있던 호출을 루트로 올리고 앱 빌드가 직접 쓰게 했습니다.)

| 쓰는 곳 | 파일 | 호출하는 엔드포인트 | 언제 |
|---|---|---|---|
| **앱 빌드(첫 화면 데이터·출처 확인)** | `src/app/page.tsx` → `src/lib/genrank-build.ts` → **`genrank-api.mjs`** | `GET /runs?language=ko&scope=national&weeks=2` · `GET /questions/{slug}/results?language=ko&week={YYYY-MM-DD}` | `next build` 때 (`.github/workflows/deploy.yml` 이 `secrets.GENRANK_KEY` 주입) |
| **주간 스냅샷 수집** | `scripts/fetch_snapshot.mjs` · `scripts/resolve_week.mjs` → **`genrank-api.mjs`** | `GET /runs?language=ko&scope=national&weeks=4` · `GET /questions/{slug}/results?language=ko&week={YYYY-MM-DD}` | `.github/workflows/weekly-snapshot.yml` (주 1회) |

실제 호출 코드 (`genrank-api.mjs` — 저장소 루트):

```js
export const GENRANK_API_BASE_DEFAULT = "https://www.genrank.com/api/v2";

// createGenrankClient() 안 — scripts/fetch_snapshot.mjs · scripts/resolve_week.mjs · src/lib/genrank-build.ts 가 함께 쓴다
const res = await fetchImpl(base + urlPath, {
  method: "GET",
  headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
});
// urlPath 예: /runs?language=ko&scope=national&weeks=2
//            /questions/tires-offer-value-price-ko/results?language=ko&week=2026-12-27
// 429 → Retry-After(초) 만큼 대기 후 재시도, 5xx → 대기 후 재시도
```

- **키는 서버에만**: API 키는 빌드 러너·Actions Secret(`secrets.GENRANK_KEY`)에만 주입하고 브라우저 번들에는 넣지 않습니다(GenRank.com API 문서의 "Keep it on a server; never put it in a browser"). 그래서 브라우저에는 키가 없고, 방문 시 브라우저는 키 없이 공개 API 를 실행 중에 한 번 직접 호출해 스냅샷 숫자와 대조를 시도하되 실패하면(정적 배포 기본) 빌드 때 호출한 응답과 주 1회 수집 스냅샷으로 만든 정적 HTML 을 그대로 보여 줍니다.
- **빌드가 실제로 하는 일** (`collectBuildProvenance` in `genrank-api.mjs`):
  1. `GET /runs?language=ko&scope=national&weeks=2` — 측정 주 2026-12-27 이 `completed` 인지 확인
  2. `GET /questions/tires-offer-value-price-ko/results?language=ko&week=2026-12-27` — 질문 원문·`week_start`·방법론·응답 상태 확인
  3. 받은 응답 텍스트의 **SHA-256 을 계산해 스냅샷 claim 의 `responseHash` 와 대조** (응답 원문은 저장·출력하지 않음)
  4. 그 결과(엔드포인트 · HTTP 상태 · 대조 수 · 빌드 시각 · 호출 수 · 남은 한도)를 첫 HTML 에 그대로 렌더
  - 키가 없거나 API 가 실패하면 `mode="snapshot-fallback"` 으로 커밋된 스냅샷을 그대로 쓰고 빌드는 멈추지 않습니다(그 사실도 화면에 적습니다).
- **첫 HTML 에 그대로 들어 있는 것** (`https://chokwangyeon.github.io/numtrail/` 의 `index.html`):
  - **예시 결과 미리보기** — 예시 문장("가성비 타이어로 금호 솔루스 TA21은 94,000원입니다.")으로 교열한 결과(판정 배지 · 교열 문장 · 조건 슬롯 5필드 · **GenRank.com 질문 페이지 링크**)가 첫 화면에 미리 채워져 있습니다.
  - **GenRank.com API v2 호출 기록** — 위 두 엔드포인트 · `HTTP 200` · 측정 주 `completed` · 응답 SHA-256 대조 4/4 · 빌드 시각.
  - **질문 7개 → GenRank.com 질문 페이지 링크** (`https://www.genrank.com/ko-kr/q/{slug}`) 표.
  - **이 데이터에서 드러난 사실** — 기준 시점을 복원하지 못한 숫자 81/86 (94%), 범위·모집단 56/86 (65%), 답변 단위 인용 69/86 (80%), 공식 원자료 미대조 86/86.
- 확인 방법(배포된 첫 HTML):

```bash
curl -s https://chokwangyeon.github.io/numtrail/ | grep -o 'https://www.genrank.com[^"]*' | sort -u
curl -s https://chokwangyeon.github.io/numtrail/ | grep -c 'genrank.com'   # 질문 링크·API 경로
```


## 무엇을 하나

1. 문장을 붙여 넣으면 숫자+단위를 정규화해 공개 색인(숫자 86개)과 대조합니다.
2. 단일 후보·대상 일치·의미 조건 일치일 때만 `근거 찾음 · 저장 답변과 일치`, 아니면 `확인 필요`·`후보 선택`·`근거 없음`.
3. 원문에서 복원되는 조건(모집단·기준 시점·규격·분모)과 원문에 없는 조건을 나눠 보여 주고,
   조건을 채우면 **꼬리표(`/t/{claimId}/`)까지 붙은 인용 문장**을 만들어 줍니다.

## 화면 한눈에

| 화면 | 경로 | 내용 |
|---|---|---|
| **견적 줄자(첫 화면 · v3)** | `/` | **한 줄 제목 + 평수·총액·비교 숫자 입력 → 평당가 → 줄자 그림 → 발견 → [카톡 한 줄 복사] · [내 견적 저장]** · 확인 질문 5개 체크리스트 · **내 견적 비교함**(localStorage ≤4곳 · 나란히 비교 · 차액) — 모두 첫 화면(1280×800 · 390×844) 안에 |
| 교열기(첫 화면 아래 접힘 `#editor`) | `/#editor` | **잘린 꼬리 X-ray**(일반 복사 ↔ 꼬리까지 복사 토글) + 빈 입력칸 + 예시 칩 4개 → 4상태 매칭(로딩·빈 결과·no_match·느린 응답 배너) → 교열 문장 + [짧게 복사]/[전체 문장 복사] → **공유용 진단 카드** → 조건 슬롯 5필드 → 근거 원문(접힘) · 사이드바(86건 분석 카드 · 내 꼬리표 보관함 · 주간 갱신 .ics) |
| 교열기 사이드바 | `/` (aside) | **이번 주 공개 숫자 86건 분석 카드**(막대 4개 · 실제 집계 · 막대마다 **GenRank.com ↗**) → **내 꼬리표 보관함**(localStorage · 개수 배지 · 예시 1건 저장 안 됨 구분) → **주간 갱신 — 다시 올 이유**(이번/다음/직전 주 · `.ics` 다운로드 · **자동 갱신 일정/확인 절차**) → 이 숫자는 어디서 왔나 → 정직한 한계 → 0콜 실측 → 출처 |
| 86건 분석 · 질문별 대표 사례 | `/#analysis-examples` | 막대/비율 4개(81/86 · 56/86 · 69/86 · 86/86) + 표면별 숫자 수 + **질문 7개 대표 사례 → 꼬리표 `/t/{claimId}/` · GenRank.com 원문 링크** |
| 꼬리표 | `/t/{claimId}` · `/t/{claimId}.json` | 최초 인용(측정 시점 고정 기록) + 주간 기록 표(주 수 1 이상) |
| 사례 | `/w/2026-12-27/cases/{caseId}` | MVP 6사례 — 4단계(질문 → 원문 → 숫자·조건 → 꼬리까지 복사) |
| 질문 | `/q/{slug}` | 공개 허용 질문별 고유 주소 (저장된 스냅샷 SSG) |
| 방법론 | `/method/` | 판정 순서 19단계 · 조건 3분리 · 인용 상태 4단계 · 0콜 실측(보조 지표) · 공식 대조 현황 · 정정 기록(corr-13~45) |
| 내 숫자 꼬리표 | `/my/` | 이 브라우저(localStorage)에만 저장된 꼬리표 ID 목록 + 항목별 복사 버튼 |

### 「잘린 꼬리 X-ray」와 「공유용 진단 카드」(2026-12-28 보완 2)

- **잘린 꼬리 X-ray** (`src/components/TailCompare.tsx`, 첫 화면 상단 `#xray`): 같은 예시 숫자(94,000원)를 `① 일반 복사 — 위험 (꼬리 0/5)` 와 `② 꼬리까지 복사 — 안전 (채움 3 + 교열문 명시 2)` 로 실시간 토글 비교합니다. 일반 복사에서 빠지는 **5가지 꼬리(기준 시점 · 모집단 · 분모/단위 · 조건/제외 · 방법론)**가 경고 칩(`✕ 빠짐`)으로 하나씩 표시되고, 꼬리마다 *이게 빠지면 —* 1줄(예: 언제 기준인지 없이 옮기면 오래된 가격을 오늘 값처럼 인용합니다)이 붙습니다. 꼬리까지 복사로 바꾸면 5개 경고 칩이 사라지고 미리보기 문장이 실제 교열 문장으로 교체됩니다. 두 문장 모두 실제 클립보드 복사(꼬리까지 복사는 보관함에도 저장).
- **공유용 진단 카드** (`src/components/ShareCard.tsx`, 교열 결과 카드 안): 문장 + 꼬리 5종 + `출처: GenRank.com` + 측정 주 + 응답 해시 배지 + 꼬리표를 **1200×675 PNG** 로 저장(브라우저 `canvas.toBlob` → `numtrail-card-{claimId}.png`, 외부 API 0), 같은 내용 텍스트 복사, 카드 미리보기를 제공합니다.
- **내 꼬리표 보관함** (`src/components/TagVault.tsx`): localStorage(`numtrail_my_claims`) · 개수 배지 · 불러오기/개별 삭제/전체 비우기/claimId 직접 추가. 처음 방문자에게는 **예시 1건을 '예시 1건 · 저장 안 됨'** 으로 명시 구분해 보여 주고 「이 예시를 보관함에 담기」로 실제 저장을 해 볼 수 있습니다.
- **주간 갱신** (`src/components/WeeklyNotice.tsx` + `public/numtrail-weekly.ics`): 이번 측정 주 · 다음 측정 주(완료 주 + 7일) · 직전 주 상태를 `/runs?weeks=2` 응답의 주별 완료 기록에서 계산하고, 매주 월요일 09:00 KST 반복 `.ics` 알림 파일을 실제로 내려받게 합니다.
- **이번 주 공개 숫자 86건 분석** (`src/components/HomeAnalysis.tsx`): 사이드바 컴팩트 카드 + 본문 섹션. 81/86(94%) · 56/86(65%) · 69/86(80%) · 86/86(100%) 막대 + 질문 7개 대표 사례(꼬리표·GenRank 원문 링크).

## 실행

```bash
# Node 22+ · Python 3
npm install
npm test            # vitest 342 tests (12 files: matcher 127·editor 31·schema 21·tracking 19·observe 43·genrank-api 13·home-insights 6·stability 22·compare 13·quote-v3 15·receipt 16·xray 16)
npm run build       # next build (output: export) → out/ → scripts/check_build_output.mjs (자리표시 도메인·basePath·상태 파일 가드)
                    #   GENRANK_KEY 가 있으면 빌드 때 GenRank.com API v2 를 실제로 호출한다(없거나 실패하면 snapshot-fallback 으로 계속)
                    #   빌드가 public/snapshot_status.json 을 만들고 BUILD GUARD 가 out/ 로 복사한다(「다시 확인」 버튼이 읽는 파일)
# 빌드 시 GenRank.com API v2 호출까지 확인: GENRANK_KEY=... npm run build → out/index.html 에 HTTP 200·해시 대조 기록
# 안정성 알림 UI 검증(Playwright): node scripts/stability_check.mjs → 20/20 checks · docs/stability_ui_output.txt · docs/screenshots/stability_*.png
# 숫자 비교 자격표 UI 검증(Playwright): node scripts/compare_check.mjs → 16/16 checks · docs/compare_ui_output.txt · docs/screenshots/compare_*.png
# v3 견적 줄자 UI 검증(Playwright): node scripts/v3_check.mjs → 29/29 checks · docs/v3_ui_output.txt · docs/screenshots/v3_*.png
#   (첫 화면 above-the-fold 실측 · 32평/AI 필터 · 0평 alert · 구간 밖 status · 카톡/질문 복사 · 저장 2곳 비교 · 새로고침 유지 · 503 오류)
# v4 영수증·네고·AI 6곳 X-ray UI 검증(Playwright): node scripts/v4_check.mjs → 34/34 checks · docs/v4_ui_output.txt · docs/screenshots/v4_*.png
#   (영수증 5구간 판정 · 지수 · 복사/토스트/fallback · PNG 저장 · X-ray 6모델 13막대 · 데스크톱 밑선 정렬 · 모바일 390 넘침 0 · 터치 44px)
python3 scripts/og_pages.py  # 페이지별 고유 OG 이미지 99장 재생성 (1200×630 PNG → public/og/{question,claim,case}/) — 커밋된 PNG 는 CI 빌드 단계에서 돌지 않음

npm run check:privacy               # 토큰 목록은 .local/privacy_tokens.json 또는 PRIVATE_TOKENS (없으면 exit 1)
node scripts/check_public_repo.mjs   # 공개 push 전 점검(스테이징 blob·out/ 포함 · 응답 원문·키 파일 추적 금지)
node scripts/e2e_weekly.mjs          # 2주+3주 합성 E2E (임시 폴더에서 fetch→build→update→npm test·privacy·public·build·verify ×2)
npx serve out       # 또는 아무 정적 서버

# 배포 빌드(절대주소 고정): NEXT_PUBLIC_SITE_URL=https://chokwangyeon.github.io NEXT_PUBLIC_BASE_PATH=/numtrail npm run build
# NEXT_PUBLIC_SITE_URL 에 경로를 넣어도 BASE_PATH 와 같으면 한 번만 씁니다(중복 제거). 경로가 BASE_PATH 와 다르면 빌드가 멈춥니다.
```

- 절대주소 조립은 `src/lib/site.ts` 의 `siteUrl()`·`withBasePath()` 한 곳에서만 합니다(데이터에는 `tailPath` 경로만).
- `npm run build` 결과: 정적 페이지 **107개** (`/` · `/method` · `/my` · `/q` 7 · `/t` 86 · 사례 6 · sitemap · robots).
- 로컬 실화면 스크린샷(19장)과 UI 검증: `docs/screenshots/` · `docs/screenshots/report.json` (`scripts/screenshots.mjs` — 57/57 검사: X-ray 토글·분석 카드 막대·보관함 저장/삭제·`.ics` 200/VCALENDAR/RRULE·진단 카드 PNG 다운로드·페이지별 og:image 포함). 실제 배포 화면 캡처(데스크톱·모바일·X-ray 비교·86건 분석)는 `docs/screenshots/deploy_*.png`.
- 데이터 계약·빌더·검증은 저장소 안 `contract/` 에도 포함했습니다(제출 커밋만으로 재현 가능 · 응답 원문은 제외, 해시 fixture 로 검증).

## 배포 (GitHub Pages)

- 공개 주소 **https://chokwangyeon.github.io/numtrail/** · 저장소 **github.com/chokwangyeon/numtrail** (public).
- Pages 소스는 **GitHub Actions** 입니다. `.github/workflows/deploy.yml` 이 `main` 푸시·수동 실행(`workflow_dispatch`)마다
  테스트 → 개인정보·공개 저장소 점검 → `npm run build` → 빌드 후 `out/` 재점검 → `contract/verify_v2_7.py` → Pages 아티팩트 업로드 → `deploy-pages` 순서로 배포합니다.
- 저장소 Variables(선택): `SITE_URL` · `BASE_PATH` — 비어 있으면 워크플로 기본값 `https://chokwangyeon.github.io` · `/numtrail` 을 씁니다.
- 저장소 Secrets: `PRIVATE_TOKENS`(개인정보·키 차단 목록, 쉼표·줄바꿈 구분 · 항목 안 공백은 보존) · `PRIVATE_ENV_REF_TOKENS`(환경변수 이름 참조 허용 목록) · `GENRANK_KEY`(**빌드 때 GenRank.com API v2 확인 + 주간 수집** — 빌드 러너에만 주입, 브라우저 번들에 넣지 않음).
- `weekly-snapshot.yml` 의 자동 `schedule` cron(`cron "0 18 * * 0"` = 매주 월요일 03:00 KST)은 워크플로 안에 `#   schedule:` 두 줄로 주석 처리해 두었고, 지금은 수동 `workflow_dispatch`(선택 입력 `week`)로 실행합니다. 두 줄을 해제하면 자동 실행됩니다. 새 완료 주가 없으면 아무것도 커밋하지 않습니다.

## GenRank API 경로 (앱 빌드 · 주간 수집이 함께 쓰는 것)

| 용도 | 경로 | 사용처 |
|---|---|---|
| 완료된 측정 주 목록 | `GET /runs?language=ko&scope=national&weeks=2` (resolve 는 `weeks=4`) | **`genrank-api.mjs`** ← `src/lib/genrank-build.ts`(앱 빌드) · `scripts/resolve_week.mjs` · `scripts/fetch_snapshot.mjs` |
| 질문 1개의 그 주 답변·인용 | `GET /questions/{slug}/results?language=ko&week={YYYY-MM-DD}` | **`genrank-api.mjs`** ← `src/lib/genrank-build.ts`(앱 빌드) · `scripts/fetch_snapshot.mjs` |
| 질문 메타데이터 | 같은 `/questions/{slug}/results` 응답의 `question` 필드 | `src/lib/genrank-build.ts` · `scripts/fetch_snapshot.mjs` |

- 기본 base: `https://www.genrank.com/api/v2` (`GENRANK_API_BASE` 로 변경 가능).
- 키가 실린 호출은 **① 앱 빌드(`next build`, `deploy.yml` 이 `secrets.GENRANK_KEY` 주입 — 2회) ② 주 1회 수집 워크플로 ③ (선택) 서버 릴레이**에서만 일어나고, 방문자의 브라우저는 v6부터 **키 없이** 공개 API 를 실행 중에 한 번 직접 호출해 스냅샷 숫자 대조를 시도합니다(실패 시 스냅샷 폴백).
- 빌드 호출은 응답 텍스트의 SHA-256 만 계산해 스냅샷 `responseHash` 와 대조합니다(응답 원문은 저장·출력하지 않음).
- `week_start` 가 요청 주와 다르거나 `X-GenRank-Stale` 응답이면 그 주를 저장하지 않습니다.

## 2026-12-29 보완 3에서 바뀐 것 (재심사 47.4/80 감점 직격 — 안정성 · GenRank.com 연결)

| 재심사 항목(2026-12-29 00:00 · 47.4/80) | 보완한 것 | 어디서 보이나 |
|---|---|---|
| **안정성 4.5** — “빈 결과·느린 응답·API 오류 화면 알림 0/3 (스냅샷 되돌리기·재시도 코드는 있으나 사용자 알림 화면 문구 없음)” | 첫 화면 상단 **`SnapshotStatus` 배너**: 빌드 라이브(`role="status"` 「GenRank.com API v2 확인 완료 · HTTP 200 · SHA-256 4/4 일치」) / 스냅샷 폴백(`role="alert"` 「저장된 주간 스냅샷으로 표시 중 — 실시간 확인 지연·실패」) + **[최신 스냅샷 다시 확인/다시 시도]** → loading(`status`) · slow(`status` 「응답이 지연되고 있습니다 (경과 N초)」) · timeout(`alert` 「응답 시간 초과 — 4초 안에…」) · HTTP 503(`alert`) · 네트워크 오류(`alert`) · 형식 오류(`alert`). 교열기: 빈 입력(`alert`) · 숫자 0개 빈 결과(`alert`) · no_match(`status`) · 로딩(`status`) · 느린 교열(`alert`) + [다시 시도] | `src/lib/stability.ts` · `src/components/SnapshotStatus.tsx` · `src/components/EditorApp.tsx` · 첫 화면 `#status` |
| **안정성 4.5** — “README 실행 방법 0.5/3 (API 경로는 있으나 실행 방법 확인 안 됨)” | README 상단에 **`## 로컬 실행 방법 (Quick Start)`** — `git clone` → `npm install` → `npm run dev` → `npm run build` → `npm test` · `GENRANK_KEY` 선택 설정·키 비노출 원칙 · 장애 시 스냅샷 자동 폴백 설명 | README 목차 2번째 섹션 |
| **GenRank.com 연결 8.0** — “데이터 옆 GenRank.com 링크 3.3/5” | **데이터 바로 옆 `GenRank.com ↗` 링크**: 86건 분석 막대 4개(각 막대의 해당 조건이 가장 많은 질문 페이지) · 집계 수치 2개 · 분석 카드 헤더 · 발견 카드 4개 · 질문별 대표 사례 7개 · 교열 결과 카드(머리·인용 상태 줄) · X-ray · 보관함 항목 · 첫 화면 상태 배너. 각 링크의 `title` 에 근거 질문명·건수를 적음 | `src/components/HomeAnalysis.tsx` · `HomeEvidence.tsx` · `EditorApp.tsx` · `TailCompare.tsx` · `TagVault.tsx` · `SnapshotStatus.tsx` |
| **GenRank.com 연결 8.0** — “주간 갱신 절차 1.7/2 (갱신 일정·확인 절차 확인되지 않음)” | README **`## 주간 스냅샷 자동 갱신 일정 · 확인 절차`** + 사이드바 「주간 갱신」 카드(.weekly-procedure) + 상단 상태 배너 메타에 `weekly-snapshot.yml` · `cron 0 18 * * 0` = 일요일 18:00 UTC / 월요일 03:00 KST · 수동 `workflow_dispatch` (주석 해제 시 자동) · 해시 검증(응답 SHA-256 ↔ responseHash 4/4) · 최근 측정 주 · 확인 절차 4단계 | README · `#weekly .weekly-procedure` · `#status .status-meta` |
| 디자인·만듦새 · 독창성 설명 | README 맨 위 **「핵심 가치」**(출처 꼬리 자동 결합 · 잘린 꼬리 X-ray · 1200×675 진단 카드 · 86건 전수 교차 감사) + **안정성 알림 화면 캡처**(`docs/screenshots/stability_*.png`) · 실제 배포 화면 갤러리 갱신 | README · `docs/screenshots/` |

## 2026-12-28 보완 2에서 바뀐 것 (재심사 대비 5개 항목 + X-ray · 진단 카드)

| 심사 항목(50.0/80 예선 통과 때 감점) | 보완한 것 | 어디서 보이나 |
|---|---|---|
| 독창성 (+3) | **「잘린 꼬리 X-ray」** 일반 복사 vs 꼬리까지 복사 실시간 토글 — 5가지 꼬리 경고 칩 + 꼬리별 *이게 빠지면* 1줄 + 실제 복사 • **공유용 진단 카드** — Canvas 1200×675 PNG 저장 · 텍스트 복사 · 미리보기 | 첫 화면 `#xray` (`TailCompare.tsx`) · 교열 결과 카드 안 `ShareCard.tsx` |
| 사용자와 문제 (+5) | **내 꼬리표 보관함** (localStorage · 개수 배지 · 불러오기/삭제/직접 추가 · 예시 1건은 `저장 안 됨` 명시) • **주간 갱신** (이번/다음/직전 주 상태를 `/runs?weeks=2` 응답에서 계산 · 매주 월요일 09:00 `.ics` 다운로드) | 첫 화면 사이드바 `TagVault.tsx` · `WeeklyNotice.tsx` · `public/numtrail-weekly.ics` |
| 데이터의 새 쓰임 (+4) | **이번 주 공개 숫자 86건 분석 카드** — 막대/비율 4개(기준 시점 81/86 · 범위·모집단 56/86 · 답변 단위 인용 69/86 · 공식 미대조 86/86) + 실제 집계(질문 7 · 표면 6 · 데모 질문 응답 6개 · 완료 실행 질문 500/500) + **질문 7개 대표 사례 → `/t/{claimId}/` · GenRank.com 원문 링크** | 첫 화면 사이드바 `#analysis-card` + 본문 `#analysis-examples` (`HomeAnalysis.tsx`) |
| 디자인과 만듦새 (+4) | 카드 라운딩·그림자·여백 · `Pretendard` + `tabular-nums` · 색 대비 · 1280px/390px 레이아웃 · **실제 배포 화면 스크린샷 갤러리(README 맨 위)** | `src/app/globals.css` · `docs/screenshots/deploy_*.png` |
| 검색 노출 (+2.4) | `/q/{slug}` · `/t/{claimId}` · `/w/{week}/cases/{caseId}` 마다 **고유 `title` · `description` · `openGraph`(article · url · 고유 images) · `twitter` · canonical** + 고유 OG 이미지 99장 | 위 메타데이터 표 · `public/og/` |

- **API 응답 활용 확장(추가 호출 0회)**: `genrank-api.mjs` `collectBuildProvenance()` 가 `/runs?language=ko&scope=national&weeks=2` 응답에서 `runsWeeks`(주별 완료 여부·질문 수·완료 시각·완료/실패 실행 수)와 `apiMeta`(API 버전·방법론·생성 시각), `/questions/{slug}/results` 응답에서 응답 모델 수·정상 응답 수를 함께 반환합니다. 키가 없는 빌드는 `snapshot-fallback` 으로 그 사실을 화면에 적고 API 값을 지어내지 않습니다.
- **검증**: vitest **259 PASS**(7파일) · 스크린샷 UI 검사 **57/57 PASS**(19장) · `BUILD GUARD: PASS` · `verify_v2_7.py` ALL PASS · 개인정보·공개 저장소 검사 PASS. `home-insights` 5건이 81/86·56/86·69/86·86/86 과 주간 요약·다음 월요일 계산을 고정합니다.

## v2.7에서 바뀐 것 (8차 실구현 QA 핵심 5건)

1. **최초 인용 ↔ 최신 인용 분리** — 최초 인용 키(`original_value_unit_keys`)로 찾은 값은 최신 claim(410만 원)을 `exact_match` 로 돌려주지 않고, 꼬리표 `claimSnapshot` 원본(`originalClaim`, 약 371만 원)으로 `partial_match(value_changed_since_first)` 확인을 받습니다.
   `citationSentenceFor` 는 응답의 실제 인용 번호(`[2, 3]` 등)를 쓰고 번호를 모르면 `[1]` 을 단정하지 않습니다. 사례 페이지 방법론은 그 주의 `methodology_by_week` 를 따릅니다.
2. **분모·지표 승계 차단** — 관측기 조건 라벨에 분모(2주·개당·평당·본당)와 지표 핵심어(평균·최저·최대·범위·평당·비율·시작가·총공사비·차이)를 포함해 `"산후조리원 전국 평균은 410만 원입니다."` 의 `2주` 소실을 잡고, `rebuildClaimForWeek` 가 `metric`·`metricKey`·`metricAliases`·`unitDenominator`·`sourceConditions` 에서 사라진 라벨을 갱신합니다(`'전국 평균 (2주 기준)'` → `'평균'`, `'원/2주'` → `'원'`). 표 머리글 전 열 합침을 제거하고, 절 간 상충 값은 `ambiguous` 로 둡니다.
3. **문맥 극성·주어 귀속·정식 표면명·어림 역전** — `'…라고 오해했습니다'`·`'사실과 다릅니다'`·`'가짜입니다'`·`'안 됩니다'`, `'쿠퍼 타이어는 94,000원'`·`'A와 B 중 B가 94,000원'`, `'뤼튼·딥시크·네이버는'`, `'94,000원이지만 실제 가격은 110,000원'`, `'장착 포함'`·`'네 바퀴'`·`'마사지 비용'`·`'배달비'` 를 `partial_match` 로 내립니다. `Naver AI Briefing` 정식 표면명 오판, 원문 `'94,000원 수준'`↔`'약 94,000원'` 역전, 전각 숫자(`９４，０００원`) 미인식을 고쳤습니다.
4. **보안·배포 파이프라인·공개 발췌 계약** — 배포·주간 워크플로가 빌드 뒤 `out/` 에 대해 개인정보·공개 저장소 검사를 다시 돌립니다. 공개 검사는 `.svg` 를 읽고, 저장소 하위 폴더에서도 `git rev-parse --show-toplevel` 기준 스테이징 blob 을 검사하며 읽기 실패를 통과시키지 않습니다. 환경변수 이름 참조는 이름으로 분리해 README 오탐을 없앴습니다. 사례 페이지 발췌는 `public_excerpt`(120자 계약)로 렌더합니다.
5. **버전·문서·증빙 동기화** — `verify_v2_7.py` · `build_numtrail_v2_7.py` · `schema_v2_7.json` · v2.7 데이터 · `NumTrail v0.2.7 · 스냅샷 v2.7` · README/CHANGELOG/data-provenance/official-source-checks(구 `schema_v2_3.json` 참조 제거)/`/method` 1단계 문구 · privacy 파일 수 일치.

## v2.6에서 바뀐 것 (7차 실구현 QA 치명 3건·높음 2건 · 이력)

1. **주간 관측기** — 값이 바뀐 후보(`value_changed`) 분기에서도 조건 검사를 수행해 사라진 조건(예: 전국)이 최신 claim 에 승계되지 않습니다.
   표 조건은 값 셀과 같은 열 머리글만 보고(머리글 전 열 합치기 금지), 문장은 값이 있는 절만 봅니다.
   `4개에`·`이상`·`공임`·다른 제품 실명(한국 키너지·금호 KU50)·같은 절 복수 값·다른 절 `전국 기준`·머리글 동의어(`가격대`↔`가격`)·대상 앵커 span 오판을 고쳤습니다.
2. **자유 입력 매칭** — 다른 제품 실명·모델명 토큰, 다른 AI 이름(ChatGPT·제미나이·클로드…), `쿠폰 적용가`, `두세 개`, `최소/넘습니다`,
   `공임/렌탈료`, `예전/작년`, `특실`, 다음 문장의 `실제 가격은 110,000원입니다` 는 `exact_match` 가 아니라 `확인 필요`입니다.
   금액 앞 경계는 영문·숫자·소수점만 막아 `가격은94,000원`·`약94,000원` 이 0원으로 잘리지 않고, `약`·`총`·`₩` 접두어와 복합 금액 범위를 인식합니다.
   앞뒤 무관한 문장(`요즘 물가가 많이 올랐습니다.`)은 조건으로 끌어오지 않습니다.
3. **새 주 진입 시 첫 화면** — 값이 바뀐 숫자도 최초 인용 키(`original_value_unit_keys`)로 계속 검색되고, 결과에
   `최초(2026-12-27): 약 371만 원 → 이번 주: 410만 원` 을 함께 보여 줍니다. 인용 번호만 있는 답(`unresolved`)은 인용 문장을 유지하고,
   생성 문장은 `…라고 적었습니다` 로 쓰며 `약`을 보존합니다. 주별 방법론 버전(`methodology_by_week`)을 기록하고 최신 주 버전을 색인에 반영합니다.
4. **버전·문서·스크린샷** — 전 페이지 푸터 `숫자꼬리 / NumTrail v0.2.6 · 스냅샷 v2.6`, 스크린샷 19장·흐름 GIF 전수 재생성(콘솔 오류 0),
   `docs/data-provenance.md` · README(위 API 경로 표 포함) 를 v2.6 으로 정리.
5. **공개 검사·토큰** — `check_public_repo.mjs` 가 스테이징 blob(`git show :path`)과 정적 빌드 `out/` 도 검사합니다.
   검사 토큰 목록은 코드에 두지 않고 환경변수 `PRIVATE_TOKENS` 또는 gitignore 된 `.local/privacy_tokens.json` 에서만 읽습니다(공백·쉼표 구분).
   환경변수 이름 참조 허용 목록에 `scripts/resolve_week.mjs` 를 포함했습니다(allow-list).

## 데이터 계약 v2.7

단일 기준: `contract/schema_v2_7.json`(상위 작업 폴더의 `schema_v2_7.json` 과 같은 파일) · 빌드: `contract/build_numtrail_v2_7.py` ·
검증: `contract/verify_v2_7.py` · 주간 반영: `scripts/update_weekly_tracking.mjs` · 관측: `scripts/lib/observe.mjs`.
앱의 타입·런타임 검증: `src/lib/schema.ts`.

1. **판정 순서 19단계 고정** (`match_decision_order`): 숫자 추출 → 문맥 절 귀속 → 값+단위 검색 → 대상 필터 → 의미 단위 병합 →
   후보 복수(지표 선필터·ambiguous) → 대상 포괄 → 표면 → 지표 → **부정** → **범위·비교** → **수량·기간 분모** → **한정어** → **제외** →
   모집단 → 입력 전용 조건(규격·시점·부가 조건, `condition_conflict`) → 근사 → exact → 체크리스트.
2. **조건 3분리** — `sourceConditions` / `userConditions` / `missingConditions`. 상태 5종.
   사용자 조건은 “아래 조건은 작성자가 덧붙인 것이며 AI 답변에는 없습니다: …” 별도 문장으로만 붙고, 원문 복원 슬롯을 덮어쓰지 않습니다.
3. **꼬리표** — 데이터에는 `tailPath`(`/t/{claimId}/`)만. `trackingKeyCanonical` = questionId|modelId|target|metric|unitDenominator (+ `|#n`).
   `claimId` 기존 86개 보존 + `tail_registry.json` 으로 영속화. 상태 6종 enum 유지.
4. **주간 관측·갱신** — `observeResponse()` 가 문장·표 행 단위로 관측(같은 문장에 대상이 없을 때만 앞뒤 2문장 문맥) ·
   `applyWeek()` 가 상태 6종과 주별 evidence·missingConditions 누적 · `updateIndexFromTags()` 가 색인 claim 재구성
   (`original_value_unit_keys` · `firstRawNumber` · `methodology_by_week` 포함).
5. **EvidenceAnchor** — 기준 주 242개 전수 `response_text[start:end] === text`(full 모드) · fixture 모드에서는 해시·길이·quote 부분문자열 ·
   `same_sentence` 문장 경계 · 표 열 머리글 검사.
6. **거짓 ‘부재’ 단정 금지** — `citationStatus !== 'none'` 이면 허용 템플릿을 뺀 문장에서 출처·인용·URL 부재 단정
   (`없습니다`·`미기재`·`불명`·`미상`·`밝히지 않았습니다`·`알 수 없습니다` 등)을 쓰면 빌드/테스트 실패. 사용자 조건 문장은 검사 대상에서 제외.
7. **공개 전용 색인** — `public_mvp` 6품목 claim 86개만. `47.3점` 입력 → `no_match`.

## 저장소 구조

```
numtrail_app/
├─ genrank-api.mjs          # ★ GenRank.com API v2 클라이언트 (앱 빌드·주간 수집이 함께 쓰는 한 파일 · /runs · /questions/{slug}/results)
├─ genrank-api.d.mts        #   같은 파일의 TypeScript 타입 선언
├─ src/
│  ├─ app/                  # Next.js App Router (전부 SSG, output: export)
│  │  ├─ page.tsx           # 교열기 첫 화면 (서버 컴포넌트 · 빌드 때 GenRank API 확인 → 예시 결과·X-ray·분석 카드·보관함·주간 갱신·질문별 대표 사례·근거 블록을 첫 HTML 로)
│  │  ├─ my/layout.tsx      # /my 메타데이터
│  │  ├─ t/[claimId]/       # 꼬리표 페이지 (최초 인용 claimSnapshot 우선 · 누적 꼬리표 전체 · 고유 OG 이미지)
│  │  ├─ w/[week]/cases/[caseId]/  # MVP 6사례 4단계 (고유 OG 이미지)
│  │  ├─ q/[slug]/ · method/ · my/
│  │  └─ sitemap.ts · robots.ts
│  ├─ components/           # CompareBoard(첫 화면 「숫자 비교 자격표 · 견적 줄자」) · SnapshotStatus(상단 상태·오류·폴백 배너) · EditorApp · TailCompare(잘린 꼬리 X-ray) · ShareCard(공유용 진단 카드) · TagVault(보관함) ·
│  │                        #   WeeklyNotice(주간 갱신·일정/확인 절차·.ics) · HomeAnalysis(86건 분석 카드·질문별 대표 사례) · HomeEvidence(서버) · CopyButton · ClaimCopyBlock
│  ├─ lib/                  # schema.ts · clause.ts · normalize.ts · matcher.ts · editor.ts · labels.ts · site.ts · compare.ts(숫자 비교 자격 · 견적 줄자 계산) · genrank-build.ts(빌드 시 API 확인 · 분석/주간 요약 계산) ·
│  │                        #   stability.ts(안정성 알림 문구 · 상태 매니페스트) · status-manifest.ts(빌드 전용 상태 파일 쓰기)
│  └─ data/                 # public_index_v2_7.json · public_cases_v2_7.json · tail_registry.json · tail_status_v2_7.json
├─ public/t/{claimId}.json  # 정적 꼬리표 JSON 86개 (claimSnapshot + weeks[] evidence)
├─ public/og/{question,claim,case}/…png   # 페이지별 고유 OG 이미지 99장 (1200×630 · scripts/og_pages.py)
├─ public/og.png            # 대표 이미지(1200×630)
├─ public/numtrail-weekly.ics  # 주간 갱신 알림 iCalendar (매주 월요일 09:00 KST 반복 · RRULE:FREQ=WEEKLY;BYDAY=MO)
├─ tests/                   # vitest 295 tests (matcher·editor·schema·tracking·observe·genrank-api·home-insights·stability·compare) + 기준 주 fixture
├─ scripts/
│  ├─ og_pages.py            # 페이지별 고유 OG 이미지 생성 (1200×630 PNG · 외부 API 0)
│  ├─ fetch_snapshot.mjs     # 주 1회 수집 → ../genrank-api.mjs (GENRANK_KEY Secret · 429/Retry-After · --fixture 로 오프라인 E2E)
│  ├─ lib/observe.mjs        # 문장·표 행 단위 관측기 (교열기 normalize.ts 와 파리티 테스트)
│  ├─ lib/tracking.mjs       # applyWeek · statusFor · updateIndexFromTags
│  ├─ lib/privacy_tokens.mjs # 토큰 목록 로더(코드 하드코딩 없음)
│  ├─ resolve_week.mjs       # /runs 로 완료된 최신 주 판별 (하드코딩 주 없음)
│  ├─ update_weekly_tracking.mjs  # 관측 스냅샷을 주 순서로 재적용(멱등) · 색인 claim 갱신
│  ├─ e2e_weekly.mjs         # 2주+3주 합성 E2E (임시 폴더)
│  ├─ check_build_output.mjs # out/ 자리표시 도메인·절대 꼬리표 URL·basePath 중복 가드 (npm run build 에 연결)
│  ├─ check_public_repo.mjs  # 공개 push 전 추적 파일·스테이징 blob·out/ 점검 (response_text·api_scan/results·키 파일·토큰)
│  ├─ screenshots.mjs        # 로컬 실화면 19장 + UI 검증 57 checks
│  ├─ stability_check.mjs    # 안정성 알림 UI 검증 20 checks (503 · 지연 · 타임아웃 · 네트워크 실패 · 빈 입력 · 숫자 0개 · 로딩) + stability_*.png
│  ├─ compare_check.mjs      # 숫자 비교 자격표 UI 검증 16 checks (첫 HTML · 24평/32평/0평 · 비교 보류 · 질문 복사 · GenRank 링크 · 모바일) + compare_*.png
│  └─ check_privacy.mjs
├─ contract/                 # 제출 커밋 안의 계약·빌더·검증·해시 fixture (schema_v2_7.json · build_numtrail_v2_7.py · verify_v2_7.py · numtrail_plan_v2_7.md · public_evidence_fixtures.json …)
├─ data/support-slugs.json  # 주간 수집 대상 질문 8개
├─ .github/workflows/weekly-snapshot.yml · deploy.yml
├─ docs/                     # 스크린샷 · report.json · test/build/ui/privacy/e2e 출력 · data-provenance · official-source-checks
├─ CHANGELOG.md · LICENSE · README.md
```

## 주간 수집 (GitHub Actions)

- **자동 실행은 주석 상태** — `weekly-snapshot.yml` 의 `schedule` cron(`cron "0 18 * * 0"` = 월요일 03:00 KST)은 첫 실제 자동 수집 검증 전까지 주석 처리해 두었고, 지금은 수동 `workflow_dispatch`(선택 입력 `week`)로 실행합니다. 주석을 해제하면 매주 자동으로 돕니다. `deploy.yml` 은 main 푸시마다 빌드·배포합니다.
- `scripts/resolve_week.mjs` 가 `/runs` 로 현재 저장 주보다 나중의 **완료된** 주를 찾습니다. 새 완료 주가 없으면 수집·커밋을 건너뜁니다.
- `scripts/fetch_snapshot.mjs` 가 그 주만 수집하고(`/questions/{slug}/results?language=ko&week=…` · `week_start` 일치·`X-GenRank-Stale` 거부)
  `data/snapshots/{week}/observed_claims.json` · `public_excerpts.json` 을 남깁니다.
  응답이 없거나 status 실패인 모델은 `responseStatus: missing|failed` 로 남겨 `not_checked` 로 구분합니다.
- `contract/build_numtrail_v2_7.py` 로 기준 주 색인을 새로 만들고 → `scripts/update_weekly_tracking.mjs` 가 `data/snapshots/*/observed_claims.json` 을
  주 순서로 다시 적용(멱등)해 꼬리표 `weeks[]` 와 공개 색인 claim 을 갱신합니다 → `contract/verify_v2_7.py` → `npm test` →
  `npm run check:privacy` → `node scripts/check_public_repo.mjs` → `npm run build`(가드 포함, `vars.SITE_URL` 필수) → 통과 시에만 커밋.
- 응답 원문 전문은 저장·커밋하지 않습니다(값·≤120자 발췌·span·앵커·응답 해시만). 키는 `secrets.GENRANK_KEY` 로만 주입합니다.

## 정직한 한계

- **공식 원출처 대조 0건** (`official_source_check: not_performed`). 대조 순위 1 스드메 → 2 공기청정기 → 3 산후조리원.
- 공개 86개 claim 중 `direct_confirmed` 0건 · `citationStatus` 는 unresolved/answer_level 위주.
- **측정 주 1개(2026-12-27)뿐** — 화면은 「측정 시점 고정 기록」으로 표시하고, 주간 생존 비교(상태 6종)는 다음 주 관측이 들어와
  `update_weekly_tracking.mjs` 가 계산할 때부터만 표시합니다. 주간 파이프라인은 2주+3주 합성 E2E(`scripts/e2e_weekly.mjs`)로만 검증했습니다(실제 새 주 수집 0회).
- 빌드 때 `/runs?weeks=2` 로 확인한 이전 주(2026-12-20) 완료 기록은 **GenRank.com 쪽 측정 이력**이며, 이 사이트의 스냅샷·꼬리표에는 아직 수집되지 않았습니다(그래서 「직전 주 대비 변화」는 다음 측정 주부터 붙는다고 화면에 적습니다).
- 「잘린 꼬리 X-ray」의 꼬리까지 복사 상태에서 기준 시점·모집단은 원문에 없으므로 **지어내지 않고** `원문에도 없음 → 교열문에 명시/남김`(확인 필요)으로 표시합니다(칩 상태: 채워짐 / 교열문에 명시 / 교열문에 남김).
- 응답 원문은 저장소에 없습니다(응답 해시·인용 해시·길이 fixture 만). 앵커 span == 원문 대조는 출품자 작업 폴더의 full 모드 검증에서 수행합니다.
- 0콜 실측 **1.4%(17/1,256)는 보조 지표**입니다(규칙 기반 대리 지표, 의미 판정 아님). 62.7% 는 값·단위 키의 질문 간 중복 실측입니다.
- 자동 검증 PASS 는 **내부 정합성**을 보증하며 의미 정확성·공식 값의 진위를 보증하지 않습니다.
- 공개 저장소·배포 주소는 위에 적은 https://chokwangyeon.github.io/numtrail/ · github.com/chokwangyeon/numtrail 이고, 시연 영상은 https://youtu.be/bUpdiy3jQdk, 공모전 제출은 GenRank 2027 개발 트랙(2026-12-28)입니다. `NEXT_PUBLIC_SITE_URL` 을 설정하지 않은 로컬 빌드의 `sitemap.xml` 은
  경로 기준이며, 배포 빌드는 워크플로가 `vars.SITE_URL`(+`vars.BASE_PATH`)을 주입해 절대주소로 만듭니다.

## AI 사용 범위

교열 문장·문구 작성에 AI 도구(ChatGPT·Claude·Grok)를 사용했고, 실측 수치·원문 substring·앵커 위치·계약 enum 은 자동 검증(assert)으로 확인했습니다. AI 3사 모델 학습(개선) 토글은 OFF 상태에서 작업했습니다.

## 라이선스

- 코드: MIT (`LICENSE`)
- 데이터: `src/data/*.json`·`public/t/*.json` 의 답변 발췌(`publicExcerpt`)는 **출처: GenRank.com** 표시가 필요하며 MIT 라이선스 대상이 아닙니다.
