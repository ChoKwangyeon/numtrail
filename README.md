# 숫자꼬리 NumTrail — 「꼬리까지 복사」 인용 교열기

[![deploy-pages](https://github.com/chokwangyeon/numtrail/actions/workflows/deploy.yml/badge.svg)](https://github.com/chokwangyeon/numtrail/actions/workflows/deploy.yml)

> 숫자를 옮길 때, 의미도 함께 옮기세요 — 꼬리까지.

AI 답변·기사에서 숫자를 글에 옮기기 직전에 쓰는 도구입니다. 문장을 붙여 넣으면 조건이 빠진 숫자를 찾아,
**원문에서 복원되는 꼬리**와 **원문에서도 확인되지 않는 꼬리**를 나눠 보여 주고, 빠진 조건 칸을 채우면
완성된 인용 문장을 원클릭으로 복사해 줍니다. AI끼리 비교·순위·참거짓 판정은 하지 않습니다.

- 출처: **GenRank.com** (측정 주 2026-12-27 · 방법론 7.3 · 정적 스냅샷 v2.7)
- 범위: **6개 품목(타이어·원룸 이사·아파트 인테리어·산후조리원·스드메·공기청정기)의 숫자 86개**
- 아키텍처: **정적 Export Next.js 15 + 순수 정적 JSON** — 빌드(`next build`) 때 GenRank.com API v2 를 실제로 호출해 측정 주·응답 해시를 확인하고(`genrank-api.mjs`), 방문 시 브라우저는 API 를 호출하지 않습니다(브라우저 번들에 키 0)
- 앱 버전: **v0.2.7** (스냅샷 v2.7)
- 공개 주소: **https://chokwangyeon.github.io/numtrail/** · 저장소: **github.com/chokwangyeon/numtrail** (public · GitHub Pages 배포)
- 공모전: GenRank 2027 개발 트랙 제출(2026-12-28 18:28 KST · 시연 영상 https://youtu.be/bUpdiy3jQdk) → 1차 예선 「GenRank.com API를 씀」 항목 불통과(심사 AI 가 `scripts/` 아래 호출 코드를 보지 못함) → **API 호출을 저장소 루트 `genrank-api.mjs` 로 올리고, 빌드 때 실제 호출 + 첫 HTML 에 호출 기록·질문 링크·데모 결과를 노출**해 같은 날 재제출.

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

- **키는 서버에만**: API 키는 빌드 러너·Actions Secret(`secrets.GENRANK_KEY`)에만 주입하고 브라우저 번들에는 넣지 않습니다(GenRank.com API 문서의 "Keep it on a server; never put it in a browser"). 그래서 방문 시 브라우저가 API 를 부르는 횟수는 0회이고, 화면 데이터는 빌드 때 호출한 응답과 주 1회 수집 스냅샷으로 만든 정적 HTML 입니다.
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
| 교열기(첫 화면) | `/` | 빈 입력칸 + 예시 칩 4개 → 4상태 매칭 → 교열 문장 + [짧게 복사]/[전체 문장 복사] → 조건 슬롯 5필드 → 근거 원문(접힘) |
| 꼬리표 | `/t/{claimId}` · `/t/{claimId}.json` | 최초 인용(측정 시점 고정 기록) + 주간 기록 표(주 수 1 이상) |
| 사례 | `/w/2026-12-27/cases/{caseId}` | MVP 6사례 — 4단계(질문 → 원문 → 숫자·조건 → 꼬리까지 복사) |
| 질문 | `/q/{slug}` | 공개 허용 질문별 고유 주소 (저장된 스냅샷 SSG) |
| 방법론 | `/method/` | 판정 순서 19단계 · 조건 3분리 · 인용 상태 4단계 · 0콜 실측(보조 지표) · 공식 대조 현황 · 정정 기록(corr-13~39) |
| 내 숫자 꼬리표 | `/my/` | 이 브라우저(localStorage)에만 저장된 꼬리표 ID 목록 + 항목별 복사 버튼 |

## 실행

```bash
# Node 22+ · Python 3
npm install
npm test            # vitest 251 tests (6 files: matcher 127·editor 31·schema 21·tracking 19·observe 43·genrank-api 10)
npm run build       # next build (output: export) → out/ → scripts/check_build_output.mjs (자리표시 도메인·basePath 가드)
                    #   GENRANK_KEY 가 있으면 빌드 때 GenRank.com API v2 를 실제로 호출한다(없거나 실패하면 snapshot-fallback 으로 계속)
# 빌드 시 GenRank.com API v2 호출까지 확인: GENRANK_KEY=... npm run build → out/index.html 에 HTTP 200·해시 대조 기록

npm run check:privacy               # 토큰 목록은 .local/privacy_tokens.json 또는 PRIVATE_TOKENS (없으면 exit 1)
node scripts/check_public_repo.mjs   # 공개 push 전 점검(스테이징 blob·out/ 포함 · 응답 원문·키 파일 추적 금지)
node scripts/e2e_weekly.mjs          # 2주+3주 합성 E2E (임시 폴더에서 fetch→build→update→npm test·privacy·public·build·verify ×2)
npx serve out       # 또는 아무 정적 서버

# 배포 빌드(절대주소 고정): NEXT_PUBLIC_SITE_URL=https://chokwangyeon.github.io NEXT_PUBLIC_BASE_PATH=/numtrail npm run build
# NEXT_PUBLIC_SITE_URL 에 경로를 넣어도 BASE_PATH 와 같으면 한 번만 씁니다(중복 제거). 경로가 BASE_PATH 와 다르면 빌드가 멈춥니다.
```

- 절대주소 조립은 `src/lib/site.ts` 의 `siteUrl()`·`withBasePath()` 한 곳에서만 합니다(데이터에는 `tailPath` 경로만).
- `npm run build` 결과: 정적 페이지 **107개** (`/` · `/method` · `/my` · `/q` 7 · `/t` 86 · 사례 6 · sitemap · robots).
- 로컬 실화면 스크린샷(19장)과 UI 검증: `docs/screenshots/` · `docs/screenshots/report.json` (`scripts/screenshots.mjs`).
- 데이터 계약·빌더·검증은 저장소 안 `contract/` 에도 포함했습니다(제출 커밋만으로 재현 가능 · 응답 원문은 제외, 해시 fixture 로 검증).

## 배포 (GitHub Pages)

- 공개 주소 **https://chokwangyeon.github.io/numtrail/** · 저장소 **github.com/chokwangyeon/numtrail** (public).
- Pages 소스는 **GitHub Actions** 입니다. `.github/workflows/deploy.yml` 이 `main` 푸시·수동 실행(`workflow_dispatch`)마다
  테스트 → 개인정보·공개 저장소 점검 → `npm run build` → 빌드 후 `out/` 재점검 → `contract/verify_v2_7.py` → Pages 아티팩트 업로드 → `deploy-pages` 순서로 배포합니다.
- 저장소 Variables(선택): `SITE_URL` · `BASE_PATH` — 비어 있으면 워크플로 기본값 `https://chokwangyeon.github.io` · `/numtrail` 을 씁니다.
- 저장소 Secrets: `PRIVATE_TOKENS`(개인정보·키 차단 목록, 쉼표·줄바꿈 구분 · 항목 안 공백은 보존) · `PRIVATE_ENV_REF_TOKENS`(환경변수 이름 참조 허용 목록) · `GENRANK_KEY`(**빌드 때 GenRank.com API v2 확인 + 주간 수집** — 빌드 러너에만 주입, 브라우저 번들에 넣지 않음).
- `weekly-snapshot.yml` 의 자동 `schedule` cron 은 첫 실제 자동 수집이 검증되기 전까지 주석 처리해 두었고, 지금은 수동 `workflow_dispatch` 로만 실행합니다.

## GenRank API 경로 (앱 빌드 · 주간 수집이 함께 쓰는 것)

| 용도 | 경로 | 사용처 |
|---|---|---|
| 완료된 측정 주 목록 | `GET /runs?language=ko&scope=national&weeks=2` (resolve 는 `weeks=4`) | **`genrank-api.mjs`** ← `src/lib/genrank-build.ts`(앱 빌드) · `scripts/resolve_week.mjs` · `scripts/fetch_snapshot.mjs` |
| 질문 1개의 그 주 답변·인용 | `GET /questions/{slug}/results?language=ko&week={YYYY-MM-DD}` | **`genrank-api.mjs`** ← `src/lib/genrank-build.ts`(앱 빌드) · `scripts/fetch_snapshot.mjs` |
| 질문 메타데이터 | 같은 `/questions/{slug}/results` 응답의 `question` 필드 | `src/lib/genrank-build.ts` · `scripts/fetch_snapshot.mjs` |

- 기본 base: `https://www.genrank.com/api/v2` (`GENRANK_API_BASE` 로 변경 가능).
- 호출은 **① 앱 빌드(`next build`, `deploy.yml` 이 `secrets.GENRANK_KEY` 주입 — 2회) ② 주 1회 수집 워크플로**에서만 일어나고, 방문자의 브라우저는 API 를 호출하지 않습니다.
- 빌드 호출은 응답 텍스트의 SHA-256 만 계산해 스냅샷 `responseHash` 와 대조합니다(응답 원문은 저장·출력하지 않음).
- `week_start` 가 요청 주와 다르거나 `X-GenRank-Stale` 응답이면 그 주를 저장하지 않습니다.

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
│  │  ├─ page.tsx           # 교열기 첫 화면 (서버 컴포넌트 · 빌드 때 GenRank API 확인 → 예시 결과·근거 블록을 첫 HTML 로)
│  │  ├─ t/[claimId]/       # 꼬리표 페이지 (최초 인용 claimSnapshot 우선 · 누적 꼬리표 전체)
│  │  ├─ w/[week]/cases/[caseId]/  # MVP 6사례 4단계
│  │  ├─ q/[slug]/ · method/ · my/
│  │  └─ sitemap.ts · robots.ts
│  ├─ components/           # EditorApp · HomeEvidence(서버) · CopyButton · ClaimCopyBlock
│  ├─ lib/                  # schema.ts · clause.ts · normalize.ts · matcher.ts · editor.ts · labels.ts · site.ts · genrank-build.ts(빌드 시 API 확인)
│  └─ data/                 # public_index_v2_7.json · public_cases_v2_7.json · tail_registry.json · tail_status_v2_7.json
├─ public/t/{claimId}.json  # 정적 꼬리표 JSON 86개 (claimSnapshot + weeks[] evidence)
├─ public/og.png            # 대표 이미지(1200×630)
├─ tests/                   # vitest 251 tests (matcher·editor·schema·tracking·observe·genrank-api) + 기준 주 fixture
├─ scripts/
│  ├─ fetch_snapshot.mjs     # 주 1회 수집 → ../genrank-api.mjs (GENRANK_KEY Secret · 429/Retry-After · --fixture 로 오프라인 E2E)
│  ├─ lib/observe.mjs        # 문장·표 행 단위 관측기 (교열기 normalize.ts 와 파리티 테스트)
│  ├─ lib/tracking.mjs       # applyWeek · statusFor · updateIndexFromTags
│  ├─ lib/privacy_tokens.mjs # 토큰 목록 로더(코드 하드코딩 없음)
│  ├─ resolve_week.mjs       # /runs 로 완료된 최신 주 판별 (하드코딩 주 없음)
│  ├─ update_weekly_tracking.mjs  # 관측 스냅샷을 주 순서로 재적용(멱등) · 색인 claim 갱신
│  ├─ e2e_weekly.mjs         # 2주+3주 합성 E2E (임시 폴더)
│  ├─ check_build_output.mjs # out/ 자리표시 도메인·절대 꼬리표 URL·basePath 중복 가드 (npm run build 에 연결)
│  ├─ check_public_repo.mjs  # 공개 push 전 추적 파일·스테이징 blob·out/ 점검 (response_text·api_scan/results·키 파일·토큰)
│  ├─ screenshots.mjs        # 로컬 실화면 19장 + UI 검증
│  └─ check_privacy.mjs
├─ contract/                 # 제출 커밋 안의 계약·빌더·검증·해시 fixture (schema_v2_7.json · build_numtrail_v2_7.py · verify_v2_7.py · numtrail_plan_v2_7.md · public_evidence_fixtures.json …)
├─ data/support-slugs.json  # 주간 수집 대상 질문 8개
├─ .github/workflows/weekly-snapshot.yml · deploy.yml
├─ docs/                     # 스크린샷 · report.json · test/build/ui/privacy/e2e 출력 · data-provenance · official-source-checks
├─ CHANGELOG.md · LICENSE · README.md
```

## 주간 수집 (GitHub Actions)

- **자동 실행은 당분간 꺼 둠** — `weekly-snapshot.yml` 의 `schedule` cron(`cron "0 18 * * 0"` = 월요일 03:00 KST)은 첫 실제 자동 수집이 검증되기 전까지 주석 처리해 두었고, 지금은 수동 `workflow_dispatch` 로만 실행합니다. `deploy.yml` 은 main 푸시마다 빌드·배포합니다.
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
