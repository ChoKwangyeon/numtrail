---
title: "숫자꼬리(NumTrail) 설계도 v2.7 — 8차 실구현 QA 핵심 5건 전수 수정 (최초↔최신 인용 분리 · 분모·지표 승계 차단 · 문맥 극성·주어 귀속 · 배포 파이프라인·공개 발췌 계약 · 버전·문서 동기화)"
service: "숫자꼬리 / NumTrail"
contest: "GenRank.com 개발·영상 공모전 2027 — 개발 트랙"
deadline: "2027-01-11 23:59 KST"
spread_snapshot: "2027-01-15 18:00 KST"
generated_at: "2026-12-28 KST (v2.7)"
data_week: "2026-12-27 (방법론 7.3)"
version: "v2.7 (v2.6 원본은 _v2_6_backup/ 에 보존 · 이 문서는 신규 파일 · v2.5 이하는 _v2_5_backup/·_v2_4_backup/·_v2_3_backup/·_v2_2_backup/)"
status: "v2.7 — 8차 실구현 QA 핵심 5건(치명 3 + 높음 2) 전수 수정(최초 인용↔최신 인용 분리·인용 번호 하드코딩 제거·분모·지표 승계 차단·절 간 상충 값 ambiguous·문맥 극성·주어 귀속·정식 표면명·어림 역전·배포 후 재검사·공개 발췌 120자 계약·버전·문서 동기화) · 추가 GenRank API 호출 0회 · GitHub push/배포/외부 게시/유료 결제 0건 · 공개 파일 개인정보·키 0건"
inputs:
  - downloads/genrank_2027/qa_code_v8/AI3사_숫자꼬리_v2_6_실구현QA.md (8차 실구현 QA 종합)
  - downloads/genrank_2027/qa_code_v8/resp_chatgpt.md · resp_claude.md · resp_grok.md
  - downloads/genrank_2027/_v2_6_backup/ (v2.6 원본 보존)
  - downloads/genrank_2027/qa_code_v7/AI3사_숫자꼬리_v2_5_실구현QA.md (7차 실구현 QA 종합 · 이력)
  - downloads/genrank_2027/_v2_5_backup/ · _v2_4_backup/ · _v2_3_backup/ · _v2_2_backup/ (이전 판 보존)
  - downloads/genrank_2027/qa_code_v7/AI3사_숫자꼬리_v2_5_실구현QA.md (7차 실구현 QA 종합)
  - downloads/genrank_2027/qa_code_v7/resp_chatgpt.md · resp_claude.md · resp_grok.md
  - downloads/genrank_2027/_v2_5_backup/ (v2.5 원본 보존)
  - downloads/genrank_2027/qa_code_v6/AI3사_숫자꼬리_v2_4_실구현QA.md (6차 실구현 QA 종합 · 이력)
  - downloads/genrank_2027/_v2_4_backup/ · _v2_3_backup/ · _v2_2_backup/ (이전 판 보존)
  - downloads/genrank_2027/qa_code_v6/AI3사_숫자꼬리_v2_4_실구현QA.md (6차 실구현 QA 종합)
  - downloads/genrank_2027/qa_code_v6/resp_chatgpt.md · resp_claude.md · resp_grok.md
  - downloads/genrank_2027/_v2_4_backup/ (v2.4 원본 보존)
  - downloads/genrank_2027/qa_code_v5/AI3사_숫자꼬리_v2_3_실구현QA.md (5차 실구현 QA 종합 · 이력)
  - downloads/genrank_2027/_v2_3_backup/ · _v2_2_backup/ (이전 판 보존)
  - downloads/genrank_2027/qa_code_v4/resp_chatgpt.md · resp_claude.md · resp_grok.md
  - downloads/genrank_2027/qa_code_v4/probe_recheck_v4.txt (재현 확인)
  - downloads/genrank_2027/_v2_2_backup/ (v2.2 원본)
  - downloads/genrank_2027/qa_design_v3/AI3사_숫자꼬리_v2_1_설계QA.md
  - downloads/genrank_2027/qa_design_v3/resp_chatgpt.md
  - downloads/genrank_2027/qa_design_v3/resp_claude.md
  - downloads/genrank_2027/qa_design_v3/resp_grok.md
  - downloads/genrank_2027/numtrail_plan_v2_1.md (v2.1)
  - downloads/genrank_2027/numtrail_cases_v2_1.json (v2.1)
  - downloads/genrank_2027/numtrail_index_stats_v2_1.json (0콜 실측)
  - downloads/genrank_2027/api_scan/results/*.json (최신 주 43문항 258답변 원문 대조)
outputs:
  - downloads/genrank_2027/numtrail_plan_v2_7.md (이 문서)
  - downloads/genrank_2027/numtrail_app/contract/ (제출 저장소 안 계약·빌더·검증·해시 fixture — 응답 원문 없음 · 개인정보 토큰 목록 없음)
  - downloads/genrank_2027/numtrail_app/src/lib/{normalize,clause,matcher,editor,site,schema,labels}.ts · scripts/lib/{observe,tracking,privacy_tokens}.mjs (v2.5 수정)
  - downloads/genrank_2027/numtrail_app/scripts/{check_privacy,check_public_repo,fetch_snapshot,update_weekly_tracking,e2e_weekly}.mjs (v2.5 수정)
  - downloads/genrank_2027/numtrail_cases_v2_7.json (검증 사례 12 + 공개 claim 86 + 앵커 242 + 꼬리표 86 + corr-29~44)
  - downloads/genrank_2027/public_index_v2_7.json (공개 허용 6품목 claim 86 만 · weekly_tracking)
  - downloads/genrank_2027/schema_v2_7.json (단일 기준 계약 · 판정 순서 19단계 · 관측/갱신 v2.5 계약)
  - downloads/genrank_2027/build_numtrail_v2_7.py
  - downloads/genrank_2027/verify_v2_7.py · verify_v2_7_output.txt
  - downloads/genrank_2027/numtrail_app/ (Next.js 15 정적 export MVP 앱 · 107 페이지 · vitest 241 · UI 39/39)
  - downloads/genrank_2027/qa_code_v7/ (v2.5 재QA 투입 준비물 — 브리프·첨부)
---



# 0. 한눈에 (v2.7 · v2.6 · v2.5 · v2.4 · v2.3 이력 포함)

## 0-0. v2.7 한눈에 (8차 실구현 QA 핵심 5건 전수 수정)

- **무엇을 했나**: 8차 실구현 QA가 잡은 **핵심 5건**(① 최초 인용 ↔ 최신 인용 분리·`[1]` 하드코딩·방법론 버전 혼입 ② 분모·지표 승계 차단·`headerCells.join` 제거·절 간 상충 값 ambiguous ③ 자유 입력 금지어 목록 한계·정식 표면명 `Naver AI Briefing` 오판·어림 판정 역전 ④ 배포 파이프라인 빌드 후 재검사·공개 검사 `.svg`·하위 폴더 스테이징 blob·`GENRANK_KEY` 오탐·사례 페이지 `public_excerpt` 120자 계약 ⑤ 문서·버전·증빙 동기화)을 전수 수정해 **v2.7** 로컬 완성본을 도출했다: vitest **241 tests PASS**(5파일 — matcher 127 · editor 31 · schema 21 · tracking 19 · observe 43) · 정적 export **107 페이지** + `BUILD GUARD: PASS` · UI 검증 **39/39 PASS** · **2주+3주 합성 E2E PASS**(최초 인용 분리·분모·지표 소실/복귀 시나리오 포함) · privacy **PASS**(공개 `out/` 포함) · public repo **PASS** · 추가 GenRank API 호출 **0회** · GitHub push/배포/외부 게시/결제 **0건**.
- **치명 1 — 최초 인용 ↔ 최신 인용 분리**: `lookupClaims`(matcher.ts)가 `value_unit_keys`(현재 키)에서는 claim 의 현재 값·단위 키가 토큰 키와 **실제로 같은** claim 만 돌려주고, `original_value_unit_keys`(최초 인용 키)만 맞는 claim 은 꼬리표 `claimSnapshot` 원본(`originalClaim`)을 `origin: "original"` 후보로 돌려준다. `evaluateCandidate` 에 **값·단위 키 일치 재검사**를 넣어, `"371만 원"` 입력이 최신 claim(410만 원)을 `exact_match` 로 돌려주지 않고 최초 인용 원본(약 371만 원)으로 `partial_match(value_changed_since_first)` 확인을 받는다. `citationSentenceFor(status, citationNumbers)` 는 응답 evidence 의 실제 인용 번호(`[2, 3]` 등)로 문장을 만들고 번호를 모르면 `[1]` 을 하드코딩하지 않는다. 사례 페이지(`/w/[week]/cases/[caseId]`)는 전역 `methodology_version` 대신 `methodology_by_week[그 주]` 로 방법론을 표시하고 그 주의 최초 인용 원본을 렌더한다.
- **치명 2 — 분모·지표 승계 차단 & 절 간 상충 값**: observe.mjs `condLabels` 에 **분모**(2주·개당·평당·본당)와 **지표 핵심어**(평균·최저·최대·범위·평당·비율·시작가·총공사비·차이)를 포함해, `"산후조리원 전국 평균은 410만 원입니다."`(2주 소실)가 `missingConditions []` 로 통과하지 않는다. `rebuildClaimForWeek` 는 사라진 라벨을 `claim.metric`·`metricKey`·`metricAliases`·`unitDenominator`·`sourceConditions` 에서 갱신해 `/q` 표에 구 `(2주 기준)` 이 남지 않게 한다(`'전국 평균 (2주 기준)'` − 전국·2주 → `'평균'`, `'원/2주'` → `'원'`). 표 머리글 전 열 합침(`headerCells.join(" ")`)을 제거해 같은 열 머리글만 본다. 같은 대상의 다른 절·문장에 다른 값이 있으면(`"TA21은 94,000원입니다. TA21은 110,000원입니다."`) `present` 가 아니라 `ambiguous`. 면적 동의어는 사용면적·청정면적·적정 청정 공간으로 분리.
- **치명 3 — 문맥 극성·주어 귀속·정식 표면명·어림 역전**: `'…라고 오해했습니다'`·`'사실과 다릅니다'`·`'가짜입니다'`·`'안 됩니다'` 같은 부정·반박·전언, `'쿠퍼 타이어는 94,000원'`·`'A와 B 중 B가 94,000원'` 같은 다른 주어(구조 검사 `otherSubjectSignal`), `'뤼튼·딥시크·네이버는'` 같은 다른 AI 화자, 다른 브랜드(벤투스·쿠퍼·블루스카이)·지표(마사지 비용·배달비)·조건(네 바퀴·장착 포함)·다음 절 충돌(`'94,000원이지만 실제 가격은 110,000원'`)을 `partial_match` 로 내렸다. `otherSurfaceHint` 가 정식 표면명(`Naver AI Briefing`)을 먼저 지워 정식 이름 오판을 없앴다. 원문 발췌의 `'94,000원 수준'` 을 어림으로 인정(`claimHasApprox`)해 `약 94,000원`·`94,000원대` 입력이 partial 이던 역전을 고쳤다. 전각 숫자(`９４，０００원`)를 반각으로 정규화한다.
- **높음 1 — 보안·배포 파이프라인·공개 발췌 계약**: `deploy.yml`·`weekly-snapshot.yml` 이 빌드 **후** `out/` 에 대해 `check:privacy`·`check_public_repo.mjs` 를 다시 돌린다. `check_public_repo.mjs` EXT 에 `.svg` 추가, `git rev-parse --show-toplevel` 기준 스테이징 blob 검사(하위 폴더에서도), blob 읽기 실패는 오류. 환경변수 이름 참조(대문자)는 이름으로 분리해 `GENRANK_KEY` 를 토큰·이름참조 목록에 함께 넣어도 README 가 오탐되지 않는다. 사례 페이지 발췌는 `q.quote`(최대 174자)가 아니라 `public_excerpt`(120자 계약)로 렌더한다.
- **높음 2 — 버전·문서·증빙 동기화**: `verify_v2_6.py` → `verify_v2_7.py`(라벨 `schema_version = 2.7`), `build_numtrail_v2_7.py`·`schema_v2_7.json`·v2.7 데이터, `package.json` v0.2.7 · 푸터 `NumTrail v0.2.7 · 스냅샷 v2.7`, README·CHANGELOG·`docs/data-provenance.md`·`docs/official-source-checks.md`(`schema_v2_3.json` 참조 제거)·`/method` 1단계 회귀 문구 정리·corr-40~45, `docs/privacy_output.txt` 파일 수 일치.
- **정직 표기**: 측정 주 1개(2026-12-27) · 실제 새 주 수집 0회(파이프라인은 합성 2주+3주 E2E 로만 검증) · 공식 원출처 대조 0건(`official_source_check: not_performed`) · push/배포/영상 0건 · 실기기 촬영 0건 — 다음 단계.

정정 기록은 corr-40 부터 corr-45 까지 이어집니다(corr-45: 8차 QA 반례 단위 테스트 상설 편입).

## 0-1. v2.6 한눈에 (7차 실구현 QA 치명 3건·높음 2건 전수 수정)

- **무엇을 했나**: 7차 실구현 QA가 잡은 **치명 3건**(① 주간 관측기 값·조건 동시 변화 시 옛 조건 승계·머리글 전 열 합침·의미 오판 ② 자유 입력 `exact_match` 대상 오귀속·`약94,000원`→0원 회귀 ③ 새 주 진입 시 첫 화면 예시 칩·인용 문장 붕괴)과 **높음 2건**(④ 버전·문서·스크린샷 불일치 ⑤ 공개 검사·토큰 세부)을 전수 수정해 **v2.6** 로컬 완성본을 도출했다: vitest **241 tests PASS**(5파일 — matcher 109 · editor 31 · schema 21 · tracking 15 · observe 37) · 정적 export **107 페이지** + `BUILD GUARD: PASS` · UI 검증 **39/39 PASS** · **2주+3주 합성 E2E PASS**(값+조건 동시 변화 시나리오 포함, 임시 복사본에서 npm test·privacy·public·build·verify ×2) · privacy **PASS** · public repo **PASS** · 추가 GenRank API 호출 **0회** · GitHub push/배포/외부 게시/결제 **0건**.
- **치명 1 — 주간 관측기 값·조건 동시 변화 시 옛 조건 승계**: `observe.mjs` 의 후보(`value_changed`) 분기가 `missingConditions: []` 로 초기화해 값과 조건이 함께 바뀌면 옛 조건(예: `전국`)이 `rebuildClaimForWeek` 에서 지워지지 않던 문제를 고쳤다. 후보 분기에서도 같은 범위로 조건 검사를 수행하고(표는 **값 셀 + 같은 열 머리글만** — `headerCells.join(" ")` 전 열 합침 금지, 문장은 **값이 있는 절만**), `4개에`·`이상`·`공임`·다른 제품 실명(`한국 키너지`·`금호 KU50`)·같은 절 복수 값(`94,000원 및 110,000원`)·다른 절 `전국 기준`·`가격대`↔`가격` 머리글 차이·대상 앵커 span(`'  TA'` → `TA21`) 오판을 차단했다. 단위 테스트 영구 편입(observe 37).
- **치명 2 — 자유 입력 `exact_match` 대상 오귀속 + `약94,000원`→0원 회귀**: 다른 제품 실명(`넥센 AU5`·`금호 KU50`·`한국 키너지`)·다른 AI 이름(`ChatGPT`·`제미나이`·`클로드`)·`쿠폰 적용가`·`두세 개`·`최소/적어도/넘습니다`·`공임/렌탈료`·`예전/작년`·`특실`·다음 문장 `실제 가격은 110,000원입니다` 는 `partial_match` 로 내렸다. 금액 앞 경계를 영문·숫자·소수점만 막도록 바꿔(`normalize.ts`·`observe.mjs` 공통) `가격은94,000원`·`약94,000원` 이 `0원`으로 잘리지 않게 하고, `약`·`총`·`₩` 접두어와 복합 금액 범위(`9만 4천 원에서 11만 원`=94,000~110,000원)를 인식한다. 앞뒤 무관한 문장(`요즘 물가가 많이 올랐습니다.`·`서울에 사는 분께 추천합니다.`)은 조건으로 끌어오지 않는다. 변형 30건+ 회귀 테스트(matcher 109).
- **치명 3 — 새 주 진입 시 첫 화면 예시 칩·인용 문장 붕괴**: `updateIndexFromTags` 가 `original_value_unit_keys`(기준 주 최초 인용 키)를 따로 저장하고 교열기 `lookupClaims` 가 최신+최초 키를 함께 검색해, 값이 바뀐 주 뒤에도 예시 칩 4개가 근거 없음이 되지 않는다. claim 에 `firstRawNumber`·`firstValueKey` 를 보존하고 화면에 `최초(2026-12-27): 약 371만 원 → 이번 주(2027-01-03): 410만 원` 을 표시한다. `citationSentenceFor` 는 `unresolved`·`direct_confirmed` 를 구분하고, 생성 문장은 `…라고 적었습니다` 로 쓰며 `약`을 보존한다. `methodology_by_week` 를 기록하고 최신 주 방법론 버전을 색인 `methodology_version` 에 반영한다.
- **높음 — 버전·문서·스크린샷 동기화**: 전 페이지 푸터 `숫자꼬리 / NumTrail v0.2.6 · 스냅샷 v2.6`, `EditorApp` 스냅샷 v2.6·동적 주간 문구, 방법론 corr-34~44, README API 경로 표(`/runs` · `/questions/{slug}/results?language=ko&week=…`), `docs/data-provenance.md` v2.6, 스크린샷 19장·흐름 GIF 전수 재생성(콘솔 오류 0).
- **높음 — 공개 검사·토큰 세부**: `check_public_repo.mjs` 가 `git show :path` **스테이징 blob**과 정적 빌드 **`out/`** 도 검사, `privacy_tokens.mjs` 공백 구분 `[\s,]+` 수정, 환경변수 이름 참조 허용 목록에 `scripts/resolve_week.mjs` 포함, `/method` corr-29·README 개인정보 이력 표현 최소화.
- **정직 표기**: 측정 주 1개(2026-12-27) · 실제 새 주 수집 0회(파이프라인은 합성 2주+3주 E2E 로만 검증) · 공식 원출처 대조 0건(`official_source_check: not_performed`) · push/배포/영상 0건 · 실기기 촬영 0건 — 다음 단계.

## 0-1. v2.5 한눈에 (이력 · 6차 QA 대응)

## 0-0. v2.5 한눈에 (6차 실구현 QA 치명·높음 전수 수정)

- **무엇을 했나**: 6차 실구현 QA가 잡은 ① 공개될 점검 스크립트의 개인정보 토큰 하드코딩 ② 자유 입력 `exact_match` 변형·정규화 오류 ③ 주간 관측 오판·`conditions_changed` 뒤 이전 조건 승계·실패 응답 허위 정상 관측, 그리고 높음(④ c09-q09 저장 값 880000↔87만 원 ⑤ 주간 E2E·CI 검증 범위 불일치)을 전수 수정해 **v2.5** 로컬 완성본을 도출했다: vitest **241 tests PASS**(5파일 — matcher 98 · editor 31 · schema 21 · tracking 11 · observe 26) · 정적 export **107 페이지** + `BUILD GUARD: PASS` · UI 검증 **39/39 PASS** · **2주+3주 합성 E2E PASS**(임시 복사본에서 npm test·privacy·public·build·verify ×2) · privacy **PASS** · 추가 GenRank API 호출 **0회** · GitHub push/배포/외부 게시/결제 **0건**.
- **치명 1 — 개인정보 토큰 하드코딩 제거**: `scripts/check_privacy.mjs` · `scripts/check_public_repo.mjs` · `contract/verify_v2_7.py` 안에 있던 실제 개인정보 목록(성명·회사명·메일 일부·전화 일부·키 접두사)을 **코드에서 전부 제거**했다. 토큰 목록은 환경변수 `PRIVATE_TOKENS`(Actions Secret) 또는 gitignore 된 로컬 파일 `.local/privacy_tokens.json` 에서만 읽는다. 목록이 없으면 안내를 출력하고 `exit 1`(안전 중단)한다. 검사 스크립트 자기 파일·`verify`·`build`·`schema.test` 예외를 없앴고, 이메일·전화 패턴 검사를 문서·스크립트 전체로 확장했다. `check_public_repo.mjs` 는 `git ls-files --cached --others --exclude-standard` 로 아직 add 되지 않은 새 파일까지 본다.
- **치명 2 — `exact_match` 변형·정규화 오류**: 대상 별칭 **경계 검사**(TA21≠TA210) · **다른 제품/비교**(다른 제품·타 제품·~과 달리 → `other_target_needs_confirmation`) · **앞뒤 숫자 없는 문장까지 문맥**(`…입니다. 사실이 아닙니다.` → `negation_detected`, `…입니다. 장착비 포함입니다.` → `input_condition_not_in_source`, `GPT-6 Luna가 추천합니다. 가격은 94,000원입니다.` → `surface_mismatch`) · **값을 부정하는 부정만** 인정(재고가 많지 않습니다 → exact) · **추세**(올랐습니다 → `trend_needs_confirmation`) · **범위**(이내·부터 → `bound_needs_confirmation`) · **한정어**(할인 → `qualifier_needs_confirmation`) · **한글 수량·기간**(네 개·4짝·한 세트·일주일·한 달 → `unit_denominator_needs_confirmation`, 수량값·단위 동등성 비교) · **복수 모집단 전체 일치**(전국 및 서울 평균 → partial) · **기준 시점 정규화 일치** · 날짜 '27일'·'21 장'(TA21 장점) 수량 오인 제거 · 금액 앞 경계 + `SINGLE_BODY` 확장(`TA21 9만4000원`=94,000원 · `9만 4,000원`·`9만 4천원`·`9.4만 원`=94,000원) · **원문 위치 지도(map)** 로 `11\~13만원` span 일치. 회귀 테스트 15건 추가(변형 12 + 금액·span 3).
- **치명 3 — 주간 관측 귀속·조건 승계·실패 응답**: `observe.mjs` 가 **절(쉼표·연결어미)·표 셀 단위로 귀속**한다 — `TA21은 110,000원이고 다른 제품은 94,000원입니다` 의 94,000원은 다른 제품 절이라 버리고 110,000원을 value_changed 로 본다. 다른 제품 별칭·다른 지표(장착비·배송비·사용면적 등)·원문 표 열과 다른 모집단(서울 vs 전국)·다른 표 열(머리글 같은 열만)·부정된 값(`94,000원이 아니라 110,000원`)을 거른다. 표 캡션(제목 줄)에 대상이 있으면 행에 대상명이 없어도 그 표 값을 본다. 조건(모집단·시점·규격)은 응답 전체가 아니라 **값이 있는 문장·표 열(머리글 포함)** 에서만 확인한다. `fetch_snapshot.mjs` 는 status 실패(failed·error·unavailable·timeout)면 텍스트가 남아 있어도 `failed` → `not_checked` 로 남긴다. `tracking.mjs` `rebuildClaimForWeek()` 는 `conditions_changed` 로 확인되지 않은 조건(예: 전국)을 **승계하지 않고** `populationLabel`/`asOfLabel`/`spec` 을 null·sourceConditions 에서 제거·missingConditions 에 '(이번 주 응답에서 확인되지 않음)'·`conditionStatus=condition_missing` 으로 초기화하며, `sentenceCore` 에서 확인되지 않은 모집단 라벨을 빼고 `conditionAbsenceSentence` 를 새 주 응답 기준으로 다시 만든다(빈 문자열로 지우지 않는다).
- **높음 — c09-q09 정정**: 원문 `약 87만 원에서 142만 원` 인데 저장 값이 880000~1420000 이던 오류를 **870000~1420000|원** 으로 고치고, `claimId`·`claimIdInput`·`tailPath` 를 공식(`clm_` + sha256)으로 다시 계산했다(`clm_9f4c2151dbba` → `clm_550924f05e55` · 첫 배포 전). 86개 전부 `tokenize(rawNumber)` 값·단위 키 == `valueKey` 검사.
- **높음 — 주간 E2E·CI 검증 범위 정리**: 워크플로 순서를 **npm test → check:privacy → check_public_repo → npm run build → contract/verify_v2_7.py** 로 바꿨다(빌드 전 `out/` 검사로 깨끗한 체크아웃에서 실패하던 문제). `tests/schema.test.ts` 는 출품자 작업 폴더(full)와 원문 없는 저장소(fixture) 모두에서 동작하고, 단위 테스트는 기준 주 fixture(`tests/fixtures/base_*`)를 읽어 주간 갱신 뒤에도 흔들리지 않는다(운영 데이터는 `verify_v2_7.py` 가 검사). `e2e_weekly.mjs` 는 임시 복사본에서 갱신 후 **npm test · check_privacy · check_public_repo · npm run build · verify** 까지 실행한다. `check_public_repo.mjs` 는 `git add` 전(미추적 새 파일)과 후(인덱스) 모두 실행한다.
- **정직 표기**: 측정 주 1개(2026-12-27) · 실제 새 주 수집 0회(파이프라인은 합성 2주+3주 E2E 로만 검증) · 공식 원출처 대조 0건(`official_source_check: not_performed`) · push/배포/영상 0건 · 실기기 촬영 0건 — 다음 단계.

## 0-1. v2.4 한눈에 (이력 · 5차 QA 대응)

## 0-0. v2.4 한눈에 (5차 실구현 QA 치명 3건 + 높음 전수 수정)

- **5차 AI 3사 실구현 QA**: ChatGPT 55.5 · Claude 52.9 · Grok 59.5 (평균 56.0/100) — 3사 모두 「보완 후 GO」, 올패스 미달. 지적은 전부 실제 재현으로 확인됐고 v2.4에서 전수 수정했다.
- **무엇을 했나**: 치명 3건(① 자유 입력 `exact_match` 의미 귀속 오류 ② 주간 추적 허위 생존 판정·첫 새 주에서 멈추는 갱신 사슬 ③ `contract/api_scan/results` 응답 원문 공개 위험)과 높음 지적(배포 경로 basePath `/repo/repo` 중복·`deploy.yml` 부재, 거짓 부재 검사 사용자 조건 예외, `ClaimCopyBlock` 문장 전문 저장, 모바일 마감 표기 중복·스크린샷/GIF)을 고치고 v2.4 로컬 완성본을 도출했다: vitest **151 tests PASS**(5파일 — matcher 83 · editor 31 · schema 18 · tracking 9 · observe 10) · 정적 export **107 페이지** + `BUILD GUARD: PASS` · UI 검증 **39/39 PASS** · 스크린샷 19장 · **2주 합성 E2E PASS** · privacy **PASS(497 files)** · 추가 GenRank API 호출 **0회** · GitHub push/배포/외부 게시/결제 **0건**.
- **치명 1 — 의미 귀속**: 숫자 절 앞뒤의 **문맥 절**(쉼표·연결어미로 이어진 숫자 없는 절)과 앞 문장의 대상(`TA21은 가성비가 좋습니다. 가격은 94,000원입니다`)을 잇는다. **범위·비교**(`94,000원 미만`·`보다 싸야` → `bound_needs_confirmation`), **수량·기간 분모**(`4개에 94,000원`·`산후조리원 1주 평균` vs 원문 원/2주 → `unit_denominator_needs_confirmation`), **가격·상태 한정어**(`공식 정가`·`중고가` → `qualifier_needs_confirmation`), **제외**(`제외한` → `exclusion_detected`)를 원문과 대조해 partial_match + 확인 질문. `205/55R16 기준, …` · `2024년 서울 기준, …` · `…이며 장착비 포함입니다` → `input_condition_not_in_source`, `…라는 말이 있지만, 사실이 아닙니다` → `negation_detected`, `신품이 아닌 중고가` → `negation_detected`/`qualifier_needs_confirmation`. `groupSemantic()` 키에 metricKey·populationLabel·unitDenominator 추가(중복 조각은 지표명·모집단명이 같은 뜻일 때만 합침). 후보 선택 뒤에도 7~18단계 재검사(`evaluatePicked`). 정규화: `9만4000원`→94,000원 · `TA21 - 94,000원`→94,000원 · `-1~2㎡`→-1~2㎡ · `10.001㎡`→10.001㎡ · `1,2원`→2원. 판정 순서 **19단계**(`match_decision_order`).
- **치명 2 — 주간 추적**: `fetch_snapshot.mjs` 의 응답 전체 `text.includes(rawNumber/alias)` 를 **문장·표 행 단위 관측**(`scripts/lib/observe.mjs` · 교열기 `normalize.ts` 와 파리티 테스트)으로 교체 — 대상과 값이 같은 문장/같은 표 행 안에 있을 때만 present. 관측 목록 없음·응답 누락은 `not_checked`, 대상 미등장만 `not_found`. `trackingKeyCanonical` = **5필드** `questionId|modelId|target|metric|unitDenominator`(+충돌 3건 `|#2`). `applyWeek()` 가 주별 `evidence`(값·≤120자 발췌·span·앵커·responseHash)를 누적하고 `updateIndexFromTags()` 가 공개 색인 claim 을 최신 해석 주 evidence 로 재구성(claimId·tailPath 불변, 최초 인용은 `claimSnapshot` 에 보존, 색인에는 `firstMeasuredWeek`·`firstEvidenceId`). `verify_v2_4.py` 의 `weeks==["present"]`·`weekCount==1` 고정 조건을 없애 2주째에도 검증이 진행된다. **2주 합성 E2E**(`scripts/e2e_weekly.mjs` → `docs/e2e_weekly_output.txt`): 주 2에 value_changed·conditions_changed·not_found·not_checked, 주 3에 복귀·과거 주 보존·verify ALL PASS ×2·멱등. 실제 측정 주 1개(2026-12-27)인 현재 공개 화면은 「측정 시점 고정 기록」 유지.
- **치명 3 — 공개 원문 경계**: `contract/api_scan/results`(json 52개·약 3.0MB·`response_text`)를 저장소에서 삭제 + `.gitignore`(`contract/api_scan/`). 저장소 안 검증은 `contract/public_evidence_fixtures.json`(응답 58·인용 112 SHA-256·길이) fixture 모드로, 출품자 작업 폴더는 원문 대조 full 모드로 같은 verify 를 돌린다. `check_privacy.mjs` 에 `contract/` 스캔·`response_text` 필드 검사·`contract/api_scan/results` 존재 시 실패 추가, `check_public_repo.mjs` 신규(push 전 추적 파일 전체).
- **높음**: `src/lib/site.ts` `resolveSiteConfig()`(SITE_URL 경로 승격 · BASE_PATH 와 불일치 시 빌드 실패 · `/repo/repo` 중복 0) · `withBasePath()` · `/my` 항목별 복사 버튼 · `.github/workflows/deploy.yml`(push main → 검증 → 빌드 → deploy-pages) · 거짓 부재 검사는 사용자 조건 문장을 붙이기 **전** 문장에만 적용(사용자 조건에 '링크·출처' 단어가 있어도 throw 0) + `출처 미기재/불명/미상/밝히지 않았습니다/알 수 없습니다` 변형 차단 · `CopyButton`·`ClaimCopyBlock` `persistText` 제거(꼬리표 ID만 저장) · 단일 숫자 요약 배지 중복 제거 · 확인 뒤 `확인한 숫자 · 교열 문장` · 조건 슬롯과 같은 이름의 선반 항목 숨김 · `word-break: keep-all` · **짧게 복사**(질문 URL 제외)/전체 문장 복사 · 꼬리표 상단 내부 ID 접기 · 사례 페이지 영문 enum 제거 · 질문 title 중복 제거 · 페이지별 canonical·og:image·`public/og.png` · QA 브리프 v6(실제 값 치환·scrub 흔적 0).
- **정직 표기**: 공식 원출처 대조 0건(`official_source_check: not_performed`) · 공개 86 claim 중 `direct_confirmed` 0건 · 측정 주 1개 · 실제 새 주 수집 0회(파이프라인은 합성 E2E 로만 검증) · push/배포/영상 0건 · 실기기 촬영 0건 — 다음 단계.

## 0-2. v2.3 한눈에 (이력 · 4차 QA 대응)


- **무엇을 했나**: 3차 AI 3사 설계 QA(3사 모두 `보완 후 GO`, GO 0/3)가 지적한 **7대 데이터 계약 결함 + 정합성 12건 + 높음 지적**을 v2.3에서 전수 수정하고, **실제 작동하는 MVP 웹앱(Next.js 15 정적 export, 107 페이지)**과 **자동 회귀 테스트 103개 PASS · 프로덕션 빌드 0에러 · 로컬 실화면 스크린샷 19장(UI 검증 39/39 PASS)**을 도출했습니다. 추가 GenRank API 호출 **0회** · 공유 브라우저 도구 **0회** · GitHub push/배포/외부 게시 **0건**.
- **한 줄**: **"숫자를 옮길 때, 의미도 함께 옮기세요 — 꼬리까지."** 붙여 넣은 문장에서 조건이 빠진 숫자를 찾아, 원문에서 복원되는 꼬리와 원문에서도 확인되지 않는 꼬리를 나눠 보여 주고, 빠진 조건 칸을 채우면 완성된 인용 문장을 원클릭으로 복사합니다.
- **첫 화면 `「꼬리까지 복사」`**: 빈 입력칸 + 예시 칩 4개 → **판정 순서 15단계 고정** → 4상태(`exact_match`·`partial_match`·`ambiguous_match`·`no_match`) → 교열 문장 + `[꼬리까지 복사]` → 조건 슬롯 5필드(원문 복원 / 사용자 입력 / 원문에 없음) → 근거 원문(접힘). 비교표·랭킹 보드·AI 순위 비교 **0개**.
- **v2.3에서 고친 7대 결함(요약)**:
  1. **자유 입력 매칭 판정 모순** → 판정 순서 15단계 고정(`schema_v2_3.json > match_decision_order`). `exact_match` 는 **단일 후보 + 대상 specific + 지표 동의어 검증 통과(또는 지표 미표기) + 범위·표 열 일치**일 때만. 예시 칩 상태 정정: `ex-tire-94000` exact_match · `ex-sdme-300` **ambiguous_match**(후보 2: c09-q03 GPT-6 Luna·c09-q04 Google AI Overviews) · `ex-postpartum-371` exact_match · `ex-air-48` **partial_match**(“원문은 '사용면적'입니다. 같은 뜻으로 쓰셨나요?”). `"이사 300만 원"` → **no_match**(target_mismatch).
  2. **조건 세탁** → `sourceConditions`(AI 원문) / `userConditions`(사용자 직접 입력) / `missingConditions`(원문 미기재) **3분리** + 상태 5종(`source_restored`·`user_provided`·`officially_verified`·`unknown`·`not_applicable`). 사용자 입력 조건은 **“아래 조건은 작성자가 덧붙인 것이며 AI 답변에는 없습니다: …”** 별도 문장으로만 붙이며 “사용자가 확인한 조건” 표현은 금지. 94,000원에 205/55R16·장착비 별도(55,000원 쪽 조건)를 붙이지 않습니다.
  3. **꼬리표 ID 충돌** → `claimId = clm_ + sha256(questionId|modelId|metric|value|unitDenominator|quoteSpan)[:12]` 로 **숫자 주장 86개 단위** 분리(evidenceId 와 별개, 충돌 0). 추적 키에 questionId·modelId·target·metric·value·unitDenominator 포함. 상태 6종(`present`·`value_changed`·`conditions_changed`·`not_found`·`ambiguous`·`not_checked`). 복사문의 꼬리표는 데이터에 **`/t/{claimId}/` 경로만 저장**하고 `siteUrl()` (빌드 env 또는 브라우저 origin) 한 곳에서 절대주소를 조립합니다. v2.3부터 claimId 는 `tail_registry.json` 으로 영속화합니다.
  4. **EvidenceAnchor 타입·위치·표 열 귀속** → 앵커 **242개** 전수에 `responseId`·`quoteId`·`start`·`end`·`text`·`role`(5필드 이름)·`relation`·`responseHash`·`table{tableId,headerQuoteId,rowIndex,colIndex,colHeader}`. `response_text[start:end] === text` **전수 assert**, `same_sentence` 는 실제 문장 경계 검사(c10-q01 대상은 `same_paragraph`), 표 앵커는 **같은 colIndex 열 머리글** 검사(371만 원=1열 전국 평균, 478만 원=2열 서울 일반실).
  5. **거짓 ‘부재’ 단정** → `citationStatus !== 'none'` 이면 “출처는 … 적혀 있지 않습니다”류 문장을 쓰면 **빌드/테스트 실패**. `absenceScope: quote | response`. 공기청정기 48㎡(unresolved·인용 번호 `[1]` 있음)는 **“이 답변에는 인용 번호 [1]이 있으나, 이 숫자와 연결된 출처인지는 확인하지 못했습니다.”**, 산후조리원·타이어(answer_level)는 **“이 답변의 인용 목록은 있으나 이 숫자의 출처는 문장에 표시되지 않았습니다.”** 카드 #6 제목의 “출처가 없습니다” 삭제.
  6. **공개 허용 색인 분리** → `public_index_v2_3.json` 은 `public_mvp` 6품목의 claim **86개**만 별도 빌드. 각 항목에 `evidenceId`·`claimId`·`target`·`targetAliases`·`metric`·`metricAliases`·`publicExcerpt`·`visibility` 포함. `internal_only`(47.3 사례)·`method_only`·`hidden_until_launch`·`hidden_until_official_check`·`case_page_only_not_home_video` 는 **색인·앱 번들·sitemap·HTML·`out/` 에서 완전 제외**. **`47.3점` 입력 → `no_match`** (고정문자 grep 0건).
  7. **문서·JSON 정합성 12건 전수 통일** → ① 공식 대조 순위 단일 **1 스드메 → 2 공기청정기 → 3 산후조리원**(cases `status_note`·plan·schema 동일) ② `data_quality_notes` 최신화(옛 “같은 도메인 URL” 기준 삭제) ③ `hidden_until_launch` **2건**(case-04·case-06) ④ 4주 연속 스냅샷 질문 **2개**(토큰 있는 질문 1개) ⑤ **43개 질문 중 수치 토큰이 있는 41개 질문** ⑥ case-01 `status_note` 의 **(복귀 조건 §6-5)** 절 실제 존재 ⑦ 토스트 단일 문구 **“출처와 꼬리표 링크가 포함된 문장을 복사했습니다.”** ⑧ `fragment_kind`(`number_claim` 93 · `supporting_evidence` 19) 분리 — public_excerpt 112개 전부 숫자 raw 포함 주장 철회 ⑨ 공개 범위: 교열기·색인·앱·영상 = MVP 6사례(`public_mvp`), case-12 는 사례 페이지 단독 허용(`case_page_only_not_home_video`)이며 이번 앱 미포함 ⑩ `retrievalProvenance = "genrank_api_v2_snapshot"`(+ measuredWeek·responseHash 분리) ⑪ 5필드 값 `{value,status}` 구조화 + 205/55R16 은 `spec_tokens` 로 분리 ⑫ case-10 은 표현 차이만 확인된 것이라 **condition_missing / insufficient_evidence** 로 보류(분포 `condition_missing 8` · `metric_mismatch 3` · `aggregate_not_comparison 1`).
- **높음 지적 반영**: ① **1.4%(17/1,256)를 보조 지표(`secondary_proxy_metric`)로 강등** — 메인 발견 아님, 규칙 기반 대리 지표(의미 판정 아님) ② **62.7%(788/1,256)** 는 **“값·단위 키의 질문 간 중복 실측 — 다중 질문 키에 속한 토큰 비율(ambiguous_match 발생률이 아니다)”** 로 표기 ③ **쿼터 한도 단정 문구 삭제** — 분당 한도·429·Retry-After·부분 실패 정책 명시 ④ `no_match` 체크리스트 문구 고정 **“아래 항목은 입력하신 숫자를 인용할 때 확인할 수 있는 일반적인 조건입니다.”** no_match 복사문에는 GenRank 출처·꼬리표를 붙이지 않고 **“GenRank 근거 없음 · 사용자 입력”** 라벨 ⑤ **매칭 엔진 실제 구현**(`src/lib/matcher.ts`·`normalize.ts`·`editor.ts`) + 회귀 테스트 → Grok 치명 1번 해소 ⑥ 일정 병목 반영(배포·저장소 **1/2까지**, RC **1/10**, **1/11** 최종, 1/10 주차는 일요일 수동 1회) ⑦ 1/19 이후 표기 **“마지막 확인: 2027-01-17 측정 주 주간 추적 종료 — 이후 답변에서의 존재 여부는 확인하지 않습니다.”**
- **정직 표기 유지**: 공식 원출처 대조 **0건(`official_source_check: not_performed`)** · 공개 86개 claim 중 `direct_confirmed` 0건(`answer_level 69`·`unresolved 17`) · 범위 **6개 품목 86개**(전체 질문 아님) · GitHub push/배포/영상 **0건**(다음 단계) · 자동 검증은 **내부 정합성**만 보증.

---

# 1. v2.3 → v2.7 변경 매핑표 (8차 실구현 QA 지적 전수 → 처리 → 증거)

> `QA 8차` = `qa_code_v8/AI3사_숫자꼬리_v2_6_실구현QA.md` · `resp_chatgpt.md` · `resp_claude.md` · `resp_grok.md`. v2.6 상태는 `_v2_6_backup/` 에 보존.

| # | 8차 지적 | v2.6 상태 | v2.7 처리 | 증거·검증 |
|---:|---|---|---|---|
| C1 | **최초 인용 ↔ 최신 인용 분리 · `[1]` 하드코딩 · 방법론 버전 혼입** ● | `original_value_unit_keys` 검색이 최신 `claim`(410만 원)을 반환해 `"371만 원"` 입력이 `exact_match` 인데 근거는 410만 원. `citationSentenceFor` 가 `[2]`·`[3]` 응답에도 `[1]` 하드코딩. 전역 `methodology_version` 덮어쓰기로 2026-12-27 사례 페이지가 7.4 표시 | `lookupClaims` current/original 분리 + `evaluateCandidate` 값·단위 키 일치 재검사 + `originalClaim`(claimSnapshot) 원본 근거 `partial_match(value_changed_since_first)`. `citationSentenceFor(status, citationNumbers)` 실제 번호 사용·번호 모르면 중립 문구. 사례 페이지 `methodology_by_week[주]`·최초 인용 원본 렌더 | `src/lib/matcher.ts`(lookupClaims·valueKeyOfClaim·evaluateCandidate), `scripts/lib/tracking.mjs`(citationSentenceFor·originalClaim), `src/app/w/[week]/cases/[caseId]/page.tsx`, `src/components/EditorApp.tsx`, `tests/tracking.test.ts`(+4) |
| C2 | **분모·지표 승계 차단 · `headerCells.join` 제거 · 절 간 상충 값** ● | `condLabels` 가 모집단·시점·규격만 봐서 `"산후조리원 전국 평균은 410만 원입니다."` 가 `missingConditions []` 통과, `claim.metric` 에 `(2주 기준)` 승계. observe.mjs 784행 `headerCells.join(" ")` 잔존. 절 간 상충 값 present | `condLabels` 에 분모(2주·개당·평당·본당)+지표 핵심어(평균·최저·최대·범위·평당·비율·시작가·총공사비·차이). `rebuildClaimForWeek` 가 metric·metricKey·metricAliases·unitDenominator·sourceConditions 갱신. 같은 열 머리글만. 절 간 상충 값 ambiguous. 면적 동의어 분리(사용면적/청정면적/적정 청정 공간) | `scripts/lib/observe.mjs`(conditionLabelsFor·metricCoreLabelsFor·isGenuineConflict), `scripts/lib/tracking.mjs`(metricAfterMissing·unitDenominatorAfterMissing), `tests/observe.test.ts`(+6 = 43), `tests/tracking.test.ts`(+4 = 19) |
| C3 | **자유 입력 금지어 목록 한계 · 정식 표면명 오판 · 어림 역전** ● | `'…오해했습니다'`·`'사실과 다릅니다'`·`'안 됩니다'`·`'쿠퍼 타이어'`·`'한국 벤투스'`·`'뤼튼/딥시크/네이버는'`·`'배달비'`·`'네 바퀴'`·`'장착 포함'`·`'94,000원이지만 실제 가격은 110,000원'` 가 exact. `Naver AI Briefing` 이 `surface_mismatch` 오판. `약 94,000원` 이 partial 인데 `94,000원` 은 exact(역전). 전각 숫자 미인식 | NEGATION_RE 확장(오해·착각·혼동·오인·사실과 다르·가짜·허위·안 됩니다), 주어 귀속 구조 검사(otherSubjectSignal: 선택 구문·주어 토큰·허용 어휘), 다른 AI 화자(OTHER_SPEAKER_RE·AI_SURFACE_HINTS 확장), 다른 브랜드(벤투스·쿠퍼·블루스카이), 마사지·배달비 지표, 네 바퀴·장착 포함 조건, 다음 절 충돌(이지만/하지만/실제), otherSurfaceHint 정식 표면명 제거, claimHasApprox('수준'), normalize·observe 전각 숫자 반각화 | `src/lib/matcher.ts`, `src/lib/normalize.ts`, `scripts/lib/observe.mjs`, `tests/matcher.test.ts`(+24 = 133) |
| H1 | **배포 파이프라인 · 공개 검사 · 공개 발췌 계약** (높음 1) | deploy.yml 이 빌드 전에만 검사해 `out/` 검사 0건. EXT `.svg` 누락. 하위 폴더 `git show :path` 실패를 조용히 통과. `GENRANK_KEY` 이중 목록 시 README 오탐. 사례 페이지가 `q.quote`(174자) 렌더 | deploy·weekly 빌드 후 `check:privacy`·`check_public_repo.mjs` 재검사. EXT 에 `.svg`. `git rev-parse --show-toplevel` 기준 스테이징 blob·읽기 실패 오류. 환경변수 이름(대문자) 참조 분리 허용. 사례 페이지 `public_excerpt`(≤120자) | `.github/workflows/deploy.yml`·`weekly-snapshot.yml`, `scripts/check_public_repo.mjs`, `scripts/check_privacy.mjs`, `src/app/w/[week]/cases/[caseId]/page.tsx` |
| H2 | **문서·버전·증빙 동기화** (높음 2) | verify_v2_6.py 라벨 `schema_version = 2.5` · `docs/official-source-checks.md` `schema_v2_3.json` 참조 · `/method` 1단계 회귀 문구 · `privacy_output.txt` 파일 수 불일치 | verify_v2_7.py·build_numtrail_v2_7.py·schema_v2_7.json·v2.7 데이터 · v0.2.7 푸터·스냅샷 v2.7 · README·CHANGELOG·data-provenance·official-source-checks·/method(corr-40~45) 갱신 · privacy 파일 수 일치 · 스크린샷 19장·GIF 재생성 | `verify_v2_7.py`, `build_numtrail_v2_7.py`, `package.json`, `src/app/layout.tsx`, `src/app/method/page.tsx`, `README.md`, `docs/*`, `scripts/screenshots.mjs`(39/39), `docs/screenshots/report.json` |

## 1-5. v2.3 → v2.6 변경 매핑표 (v2.6 이력 · 7차 QA 대응)

> `QA 7차` = `qa_code_v7/AI3사_숫자꼬리_v2_5_실구현QA.md` · `resp_chatgpt.md` · `resp_claude.md` · `resp_grok.md`. v2.5 상태는 `_v2_5_backup/` 에 보존.

| # | 7차 지적 | v2.5 상태 | v2.6 처리 | 증거·검증 |
|---:|---|---|---|---|
| C1 | **주간 관측기 값·조건 동시 변화 시 옛 조건 승계 + 의미 오판** ● (ChatGPT TOP1 · Claude) | 후보(value_changed) 분기 `missingConditions: []` · 표 조건이 머리글 전 열 합침(`headerCells.join`) · `4개에`·`이상`·`공임`·`한국 키너지`·`KU50`·`94,000원 및 110,000원`·다른 절 `전국 기준`·`가격대→가격` 머리글 차이·앵커 span `'  TA'` 를 present/오귀속 | 후보 분기에도 조건 검사(값 셀+**같은 열 머리글만**, 문장은 값이 있는 절만) → `missingConditions` 기록 → `rebuildClaimForWeek` 가 사라진 조건(전국)을 null·sourceConditions 제거. 수량·기간(`4개에`·`일주일`)·범위(`이상`·`최소`·`넘습니다`)·다른 지표(`공임`·`렌탈료`)·다른 제품 브랜드/모델명(영문+숫자 토큰)·같은 절 복수 값 ambiguous·머리글 동의어 그룹·`normLooseWithMap` 원문 위치 지도로 앵커 span 수정 | `scripts/lib/observe.mjs`, `tests/observe.test.ts`(+11 = 37), `tests/tracking.test.ts`(+4 = 15), E2E week2 값(410만 원)+조건(전국) 동시 변화 시나리오 |
| C2 | **자유 입력 `exact_match` 대상 오귀속 + `약94,000원`→0원 회귀** ● (ChatGPT TOP2 · Claude TOP2) | `넥센 AU5`·`금호 KU50`·`한국 키너지`·`ChatGPT는…`·`쿠폰 적용가`·`두세 개`·`최소`·`넘습니다`·`공임`·`예전에 …이었습니다`·`특실`·`실제 가격은 110,000원입니다` 가 exact · `가격은94,000원`/`약94,000원`이 0원(`000원`)으로 잘림(앞 글자 경계 `가-힣`) · `약300만원`·`총371만원`·`₩94,000`·복합 범위 미인식 · 무관한 앞 문장이 과잉 partial | 금액 앞 경계를 `[A-Za-z0-9.]` 만 막도록 수정(`normalize.ts`·`observe.mjs` 파리티), 천 단위 쉼표 뒤 조각 금지(`TA2194,000원`→0원 없음 · `1,2원`→2원 유지), 약·대략·총·₩ 접두어 + 복합 금액 범위. matcher.ts: 다른 제품 실명·모델명·브랜드(`other_target_needs_confirmation`), AI 이름 별칭(`surface_mismatch`), 한정어(`쿠폰 적용가`·`특실`·`일반실`), 불특정 수량(`두세 개`·`몇 개`·`여러 개` → `unit_denominator_needs_confirmation`), 범위(`최소`·`적어도`·`넘습니다`), 다른 지표(`공임`·`렌탈료` → `metric_needs_confirmation`), 지난 시점(`예전`·`작년` → `trend_needs_confirmation`), `대신`(제외), 다음 문장 다른 값(다른 값 진술 확인 필요). 앞뒤 문장은 값을 가리키거나 조건을 말할 때만 조건 검사에 포함(과잉 partial 완화) | `src/lib/{normalize,matcher,labels,schema}.ts`, `tests/matcher.test.ts`(+11 = 109 · 변형 30건+ 고정), `schema_v2_7.json > match_decision_order`·`match_reasons` |
| C3 | **새 주 진입 시 첫 화면 예시 칩·인용 문장 붕괴** ● (Claude TOP1) | 값 바뀐 숫자가 `value_unit_keys` 에서 빠져 예시 칩이 근거 없음 · `citationSentenceFor` 가 `unresolved` 구분 없음(`[1]` 답이 '출처 표시 안 됨') · `약` 소실 · `methodology_version` 전역 갱신 없음 | `updateIndexFromTags` 가 `original_value_unit_keys`(최초 인용 키)·`firstRawNumber`·`firstValueKey`·`methodology_by_week` 유지, 최신 주 버전을 `methodology_version` 에 반영. `lookupClaims` 가 최신+최초 키를 함께 검색, 화면에 최초↔이번 주 값 표시. `citationSentenceFor` unresolved/direct_confirmed 분기, 생성 문장 `…라고 적었습니다` + `약` 보존, tokenize 접두어 포함 | `scripts/lib/tracking.mjs`, `src/lib/matcher.ts`(`lookupClaims`), `src/components/EditorApp.tsx`, `tests/tracking.test.ts`(값+조건·칩 4개·최초↔최신·방법론·인용 문장), E2E week2→week3 |
| H1 | **버전·문서·스크린샷 불일치** (ChatGPT·Claude TOP3) | 첨부 스크린샷 4장 푸터 `v0.2.4` · `EditorApp` '스냅샷 v2.4' · README API 경로 누락(`/questions/{slug}/results`) · `docs/data-provenance.md` `verify_v2_4.py`·`151` | 앱 `v0.2.6`·스냅샷 `v2.6`(layout footer·method·EditorApp·동적 주간 문구·package.json), 스크린샷 19장·GIF 전수 재생성(콘솔 오류 0 · 푸터 v2.6·구버전 문자열 0 검사 추가), README 를 무엇→화면→실행→API 경로 표(`/runs`·`/questions/{slug}/results?language=ko&week=…`) 순서로 재작성, `docs/data-provenance.md` v2.6·vitest 241 | `src/app/layout.tsx`, `src/components/EditorApp.tsx`, `src/app/method/page.tsx`(corr-34~44), `README.md`, `docs/data-provenance.md`, `scripts/screenshots.mjs`(39/39), `docs/screenshots/report.json` |
| H2 | **공개 검사·토큰 세부** (ChatGPT TOP3 · Claude) | `check_public_repo.mjs` 가 작업 트리만 보고 스테이징 blob·`out/` 미검사 · `splitEnvList` 가 공백 구분 미처리(`[
,]+`) · `GENRANK_KEY` 이름 참조 허용 목록에 `resolve_week.mjs` 없음 · `/method` corr-29·README 과거 이력 상세 노출 | `git show :path` 스테이징 blob + `out/` 텍스트 검사 추가(중복 오류 제거), `splitEnvList = /[\s,]+/`, 기본 허용 목록에 `scripts/resolve_week.mjs` union, corr-29·README 표현을 현재 설계 중심으로 축약 | `scripts/check_public_repo.mjs`, `scripts/lib/privacy_tokens.mjs`, `docs/privacy_output.txt`(PRIVACY CHECK: PASS), `docs/screenshots`/E2E 공개 검사 PASS |

## 1-5. v2.3 → v2.5 변경 매핑표 (v2.5 이력 · 6차 QA 대응)

> `QA 6차` = `qa_code_v6/AI3사_숫자꼬리_v2_4_실구현QA.md` · `resp_chatgpt.md` · `resp_claude.md` · `resp_grok.md`. v2.4 상태는 `_v2_4_backup/` 에 보존.

| # | 6차 지적 | v2.4 상태 | v2.5 처리 | 증거·검증 |
|---:|---|---|---|---|
| C1 | **공개될 점검 스크립트의 개인정보 문자열** ● (Claude TOP1 · 우리 확인) | `check_public_repo.mjs`·`check_privacy.mjs`·`verify_v2_4.py` 에 실제 개인정보 토큰 목록 하드코딩 · 자기 파일 예외 | 목록을 코드에서 전부 제거 · 환경변수 `PRIVATE_TOKENS` 또는 gitignore 된 `.local/privacy_tokens.json` 에서만 읽음 · 없으면 안내 후 exit 1 · 자기 파일·verify·build·schema.test 예외 제거 · 이메일·전화 검사 전체 확장 · `git ls-files --cached --others` 로 미추적 새 파일 포함 | `scripts/lib/privacy_tokens.mjs`, `scripts/check_privacy.mjs`, `scripts/check_public_repo.mjs`, `verify_v2_7.py`, `.gitignore`(`.local/`), `docs/privacy_output.txt` (private 0 · 토큰 출처만 출력) |
| C2 | **`exact_match` 변형·정규화 오류** ● (ChatGPT TOP1 · Claude TOP2) | `TA21 4개 94,000원`·`네 개에`·`4짝에`·`한 세트`·`할인 중`·`올랐습니다`·`부터 시작`·`이내`·`~과 달리`·`다른 제품`·`TA210`·`…사실이 아닙니다.`·`…장착비 포함입니다.`·`일주일/한 달 평균`·`보기 어렵습니다`·`부산 기준`·`전국 및 서울` 이 exact · `TA21 9만4000원`→94,021원 · `9만 4,000원`→4,000원 · `12월 27일`/`21 장` 과잉 확인 · 재고 부정 과잉 partial · `11\~13만원` span 불일치 | 별칭 경계 검사 · 다른 제품/비교(`other_target_needs_confirmation`) · 앞뒤 숫자 없는 문장 문맥 · 값 부정 귀속(재고 부정문 통과) · 추세(`trend_needs_confirmation`) · 범위(이내·부터) · 한정어(할인) · 한글 수량·기간 정규화 + 수량값·단위 동등성 · 복수 모집단 전체 일치 · 기준 시점 정규화 일치 · 날짜·낱말 경계 · 금액 앞 경계 + `SINGLE_BODY` 확장 · 원문 위치 지도(map) span | `src/lib/{matcher,normalize,labels}.ts`, `tests/matcher.test.ts`(v2.5 회귀 15건 — 총 98), `schema_v2_7.json > match_decision_order`(19단계 규칙 갱신)·`match_reasons` 2종 추가 |
| C3 | **주간 관측 오판 + 조건 승계 + 실패 응답 허위 정상 관측** ● (ChatGPT TOP2 · Claude TOP3) | 같은 문장·행의 다른 제품/다른 표 열/장착비/TA210 숫자를 present 오판 · 조건을 응답 전체에서 검색 · `rebuildClaimForWeek` 이전 조건 승계 · `conditionAbsenceSentence` 빈 값 · status 실패인데 텍스트 있으면 ok | `observe.mjs` 절·셀 단위 귀속(다른 제품 별칭·다른 지표·다른 모집단·다른 표 열·다른 제품 표현·부정된 값 거름) · 표 머리글 같은 열+캡션 대상 · 조건은 값이 있는 문장·표 열(머리글 포함)에서만 확인 · `fetch_snapshot` failed→`not_checked` · `rebuildClaimForWeek` 확인되지 않은 조건 null·unknown 초기화 · `sentenceCore` 라벨 제거 · `conditionAbsenceSentence` 재생성 | `scripts/lib/observe.mjs`, `scripts/lib/tracking.mjs`, `scripts/fetch_snapshot.mjs`, `tests/observe.test.ts`(+14 = 24)·`tests/tracking.test.ts`(+2 = 11), `schema_v2_7.json > weekly_tracking` 계약 |
| H1 | **c09-q09 저장 값 불일치 (`87만` vs `880000`)** (Claude) | `min 880000` · `valueKey 880000~1420000|원` · 원문은 `약 87만 원에서 142만 원` | `870000~1420000|원` 정정 · `claimId`·`claimIdInput`·`tailPath` 공식 재계산(`clm_550924f05e55`) · 86개 `tokenize(rawNumber)==valueKey` | `build_numtrail_v2_7.py`, `tests/schema.test.ts`(c09-q09 정정 + 86개 일치), `verify_v2_7.py` |
| H2 | **주간 E2E·CI 검증 범위 불일치** (ChatGPT TOP3 · Claude) | 워크플로가 빌드 전 verify(`out/` 검사) · E2E 가 npm test·빌드·공개 검사 미실행 · 테스트가 원문 없는 저장소에서 실패 · `git ls-files` 가 add 전 새 파일 못 봄 | 워크플로 순서 **test → privacy → public → build → verify** · `schema.test.ts` full/fixture 두 모드 · 단위 테스트는 기준 주 fixture(`tests/fixtures/base_*`) · E2E 가 임시 복사본에서 `npm test`·`check:privacy`·`check_public_repo`·`npm run build`·`verify` 실행 · `check_public_repo` 미추적 새 파일 포함 + `git add` 후 재검사 | `.github/workflows/{deploy,weekly-snapshot}.yml`, `tests/schema.test.ts`, `tests/fixtures/base_*`, `scripts/e2e_weekly.mjs`, `scripts/check_public_repo.mjs`, `docs/e2e_weekly_output.txt` |
| H3 | 그 밖의 높음(참고) | 정규화 후 span 불일치(`11\~13만원`) · 사유 라벨 5종 누락(`REASON_LABEL`) | 원문 위치 지도(map) span · `REASON_LABEL` 에 v2.4 5종+v2.5 2종 라벨 추가 | `src/lib/normalize.ts`, `src/lib/labels.ts` |

## 1-4. v2.3 → v2.4 변경 매핑표 (v2.4 이력 · 5차 QA 대응)

> `QA 5차` = `qa_code_v5/AI3사_숫자꼬리_v2_3_실구현QA.md` (ChatGPT 55.5 · Claude 52.9 · Grok 59.5, 평균 56.0, 3사 모두 보완 후 GO). `probe_recheck_v5.txt` = 재현 확인. v2.3 상태는 `_v2_3_backup/` 에 보존.

| # | 5차 지적 | v2.3 상태 | v2.4 처리 | 증거·검증 |
|---:|---|---|---|---|
| C1 | **자유 입력 `exact_match` 의미 귀속 오류** ● (ChatGPT·Claude·Grok) | `94,000원 미만`·`보다 싸야`·`공식 정가`·`4개에 94,000원`·`제외한`·`중고가` 가 exact_match · 쉼표 앞 절 조건 소실(`205/55R16 기준, …`) · `산후조리원 1주 평균 371만 원` exact · `9만4000원`→4,000원 · `TA21 - 94,000원`→21~94,000 범위 · `-1~2㎡`→1~2㎡ · `10.001㎡`→10 · `1,2원`→12원 · `groupSemantic()` 키에 populationLabel·unitDenominator·metricKey 누락 | **문맥 절**(`clause.ts`: `clausesOf` → `ClauseSegment.sepBefore` start/sentence/newline/comma/semicolon/connector)을 숫자 절에 붙여 조건·부정 보존 · 앞 문장 대상 이어받기 · `matcher.ts` 19단계(negation→bound→quantity_denominator→qualifier→exclusion→population→input_condition) · `sourceHasExtra` 일치/반대 옵션(`condition_conflict`)/없음 판정(옵션 접미사 비교) · `groupSemantic()` 엄격 키(responseId·target·metricClass·metricKey·valueKey·asOf·spec·populationLabel·unitDenominator) + `duplicateFragmentKey`·`labelsCompatible` · `evaluatePicked()` 재검사 · `normalize.ts`: 3자리 쉼표만 천 단위(`isThousandComma`) · `SINGLE_BODY` 뒤 붙은 숫자(`9만4000원`) · 범위 앞 글자·숫자면 범위 아님(`TA21 - 94,000원`) · 음수 범위(`-1~2㎡`) · `toPrecision(12)`(`10.001㎡`) | `src/lib/{clause,matcher,normalize}.ts`, `tests/matcher.test.ts`(v2.4 반례 18 + 정규화 5 + 재검사·의미키 4 = 83), prose `verify_v2_4.py` 판정 순서 19단계·새 reason 5종 |
| C2 | **주간 추적 허위 생존 판정 + 첫 새 주에서 멈추는 갱신 사슬** ● | `fetch_snapshot.mjs` 응답 전체 `text.includes(rawNumber/alias)` · `verify_v2_3.py` 501행 `weeks==["present"]`·`weekCount==1` 요구로 2주째 실패 · 새 원문·앵커 저장 없음 · `applyWeek()` 빈 관측→not_found · `resolveClaim()` 최신 값 우선 | `scripts/lib/observe.mjs` 신규: `tokenize`(normalize.ts 파리티) · `unitsOf`(문장·표 행) · `observeResponse()` — 같은 문장/표 행에 대상·값이 있을 때만 strong, alias 문장에 같은 단위 숫자가 없을 때만 ±2문장 weak, evidence(≤120자 발췌·span·앵커·responseHash·quoteId·citationStatus) · `tracking.mjs`: `applyWeek()` null·[]·누락 키·responseStatus≠ok → `not_checked`, `statusFor()` 값·조건 비교, evidence 누적, `updateIndexFromTags()` 색인 claim 재구성(first*) · `fetch_snapshot.mjs --fixture` 오프라인 모드 · `update_weekly_tracking.mjs` 전 스냅샷 주 순서 재적용(멱등) · `t/[claimId]` 기준 인용=`claimSnapshot` 우선·최신 관측 별도 · verify 주 수 동적(1주 이상·과거 주 보존·상태 enum) | `scripts/lib/observe.mjs`·`tracking.mjs`, `scripts/{fetch_snapshot,update_weekly_tracking,e2e_weekly}.mjs`, `tests/tracking.test.ts`(9)·`tests/observe.test.ts`(7), `docs/e2e_weekly_output.txt`(E2E WEEKLY: PASS · 주 2·주 3 · verify ALL PASS ×2) |
| C3 | **`contract/api_scan/results` 응답 원문 공개 위험** ● | json 52개·약 3.0MB 에 `response_text` 필드 · README 120행(“응답 원문 전문은 커밋하지 않음”)과 모순 | 저장소에서 `contract/api_scan/` 삭제 + `.gitignore` · `contract/public_evidence_fixtures.json`(응답 58·인용 112 해시·길이·quote 해시) · `verify_v2_4.py` full/fixture 두 모드(RAW_OK) · `check_privacy.mjs`: `contract/`·`docs/`·`tests/` 스캔 + response_text 필드 검사 + `contract/api_scan/results` 존재 시 실패 · `check_public_repo.mjs` 신규(git ls-files / .gitignore 적용 파일 전체) · README 문구 정합 | `contract/public_evidence_fixtures.json`, `scripts/{check_privacy,check_public_repo}.mjs`, `docs/privacy_output.txt`(PASS 477 files · response_text 0 · api_scan/results absent) |
| H1 | **배포 경로** (basePath `/repo/repo` 중복 · BASE_PATH 만일 때 복사문 예외 · 푸시용 워크플로 없음) | SITE_URL 에 경로를 넣고 BASE_PATH 도 주면 `/repo/repo/…` · `assertHonestCopy` 가 `claim.tailPath` 만 허용해 BASE_PATH 상대 경로에서 throw · `weekly-snapshot.yml` 뿐(새 주 없으면 빌드 0) | `src/lib/site.ts` `normalizeBasePath`·`resolveSiteConfig`(경로 승격 · 불일치 error) · `next.config.mjs` 동일 로직(오류 시 빌드 중단) · `siteUrl`/`joinSiteUrl`/`withBasePath` · `assertHonestCopy` 경로 검사 `claim.tailPath` 또는 `withBasePath(tailPath)` · `/my` 복사 버튼 · `.github/workflows/deploy.yml`(push main → check_public_repo → test → privacy → build → upload-pages-artifact → deploy-pages) · `check_build_output.mjs` basePath 중복 패턴 0 · `weekly-snapshot.yml` 빌드 env `NEXT_PUBLIC_BASE_PATH` | `src/lib/site.ts`·`editor.ts`, `next.config.mjs`, `scripts/check_build_output.mjs`, `tests/editor.test.ts`(조합 6 · 불일치 · compact), basePath 빌드 실측(`https://example.github.io/repo/…` · `dup 0` · 불일치 빌드 실패) |
| H2 | **거짓 부재 검사 예외** — 사용자 조건에 "링크·출처·인용" 단어가 있으면 복사문 생성 예외(THROW) + `출처 미기재/불명/미상` 통과 | `assertHonestCopy` 가 사용자 조건을 붙인 뒤 문장 전체를 검사해 정상 조건 `네이버 쇼핑 링크 기준` 에서 throw · 부재 패턴이 `적혀 있지 않습니다`·`없습니다` 만 | `buildCopySentence` 가 기본 문장(body)에만 `assertHonestCopy` 적용 후 사용자 조건 문장 append · `ABSENCE_NEGATION` 확장(`미기재·미상·불명·불분명·밝히지 않·알 수 없·언급 없·누락`), `ABSENCE_SUBJECT` 에 url 추가 | `src/lib/editor.ts`·`schema.ts`, `tests/editor.test.ts`(정상 조건 3종 no-throw · 변형 6종 throw · 허용 템플릿 통과) |
| H3 | **`ClaimCopyBlock` 이 `persistText={plain}` 으로 문장 전문 저장** (ID만 저장 약속과 모순) | `CopyButton` 이 `numtrail_claim_{id}` 에 문장 전문 저장 · `ClaimCopyBlock` 이 `full` 여부와 무관하게 전문 전달 | `CopyButton`·`ClaimCopyBlock` 에서 `persistText` 완전 제거 — localStorage 에는 `numtrail_my_claims`(claimId 목록)만 · 이전 전문 키 정리 · `/my` 각 항목 `ClaimCopyBlock`(full) · claim 없으면 ID만 표시 | `src/components/{CopyButton,ClaimCopyBlock}.tsx`, `src/app/my/page.tsx`, UI 검증(`numtrail_claim_` 키 0 · `/my` 복사 버튼) |
| H4 | **모바일 마감 · 스크린샷/GIF · 기타** — 390px 확인 열 `확/인` 분리 · 1280 라벨 `규/격` 분리 · 단일 결과 배지 중복 · 확인 뒤에도 `확인 필요` · 선반에 `기준 시점` 중복 · 꼬리표 상단 ID 노출 · 사례 페이지 `not_performed` 영문 · 질문 title 중복 · canonical/og 없음 | 아래 v2.3 모바일 수정 후 남은 것 | CSS `word-break: keep-all`·`td.nowrap-cell`·`.state-confirmed` · 요약 배지 1토큰 숨김 · 확인 뒤 `확인한 숫자 · 교열 문장` · `shelfItems` 가 슬롯 이름과 같은 항목 제외 · **짧게 복사**(compact: 질문 URL 제외·출처·꼬리표 유지)/전체 문장 복사 · `t/[claimId]` h1 `꼬리표 — {rawNumber}`·ID는 접힌 상세 · `OFFICIAL_CHECK_LABEL` · `q/[slug]` title 질문만 · metadata canonical·openGraph·`og.png`(1200×630) · 스크린샷 19장 + 6초 GIF(ggif: 별도 파일 `docs/screenshots/numtrail_flow.gif` · 실기기 촬영은 배포 후) | `src/app/globals.css`, `EditorApp.tsx`, `t/[claimId]/page.tsx`·`q/[slug]/page.tsx`·`layout.tsx`, `public/og.png`, `scripts/screenshots.mjs`(39/39) |

## 1-3. v2.2 → v2.3 변경 매핑표 (v2.3 이력 · 4차 QA 대응)

> `QA 4차` = `qa_code_v4/AI3사_숫자꼬리_v2_2_실구현QA.md` (ChatGPT 55.5 · Claude 50.1 · Grok 53.5, 3사 모두 보완 후 GO). `probe_recheck_v4.txt` = QA 작업의 재현 확인.

| # | 4차 지적 | v2.2 상태 | v2.3 처리 | 증거·검증 |
|---:|---|---|---|---|
| C1 | **꼬리표 절대주소 자리표시 도메인** ● (Claude 치명 #1 · Grok 높음 #3) | 모든 claim `tailUrl`·`copySentence` 에 `https://[자리표시]/t/{claimId}` 가 데이터로 박힘. README env 교체로 안 바뀜 | 데이터에는 **`tailPath` = `/t/{claimId}/`** 만. `copySentence` 도 경로만. 절대주소는 `src/lib/site.ts` **`siteUrl()` 한 곳**에서 조립 — 빌드 `NEXT_PUBLIC_SITE_URL`(+`NEXT_PUBLIC_BASE_PATH`), 없으면 브라우저 `window.location.origin`. `scripts/check_build_output.mjs` 가 `out/`·데이터에 자리표시 도메인/절대 꼬리표 1건이면 **exit 1**(`npm run build` 에 연결) | `src/lib/site.ts`, `src/lib/editor.ts`, `src/components/ClaimCopyBlock.tsx`, `scripts/check_build_output.mjs`, `docs/build_output.txt`(BUILD GUARD: PASS), `tests/editor.test.ts`, `tests/schema.test.ts`, verify |
| C2 | **자유 입력 `exact_match` 오판·정규화 오류** ● (ChatGPT 치명 #1 · Claude 치명 #2) | `1억 2천만 원`=100,002,000 · `-94,000원`=+94,000 · `48m²` 토큰 없음 · `1㎡~2평` 병합 · `21 평` 오인 · 규격/부정/입력 전용 조건 무시 · `제 월급은 300만 원`→스드메 후보 2개 | **숫자별 절(span) 귀속**(`src/lib/clause.ts`), **의미 단위 병합**(`responseId+target+metricClass+valueKey+asOf+spec`), 지표 어휘 **전부** 검사(통계 종류 우선), **부정문**(negation_detected)·**입력 전용 규격/시점/부가 조건**(input_condition_not_in_source·time_needs_confirmation)·**어림**(approx_value_needs_confirmation) → partial + 확인 질문. 절에 대상 어휘 없으면 **no_match(target_missing)** — 다른 품목 권하지 않음. `normalize.ts`: `1억 2천만 원`=120,000,000 · 음수 유지 · `m²`/`m^2` · 혼합 단위 분리 · `'평균'`의 `'평'` 오인 금지 · `94,000원대` approx. 판정 순서 **15단계**. TA21 별칭 추가 | `src/lib/matcher.ts`·`normalize.ts`·`clause.ts`, `tests/matcher.test.ts`(§3-3 9문장 + 정규화 8 + 절 귀속 3), verify |
| C3 | **주간 갱신·꼬리표 생존 판정 미작동** ● (ChatGPT 치명 #2 · Claude 치명 #3) | 워크플로 `WEEK` 기본값 `2026-12-27` · 재빌드 없음 · 화면 `2027-01-03 not_checked`·`present(2026-12-27)` 하드코딩 · claimId 가 값/위치 해시라 변하고 `generateStaticParams` 는 현재 색인만 | **`/runs` 최신 완료 주 판별**(`scripts/resolve_week.mjs`, 하드코딩 제거) → **저장소 안 `contract/` 재빌드** → **`trackingKeyCanonical` 비교**(`scripts/lib/tracking.mjs`·`update_weekly_tracking.mjs`, 상태 6종) → **`tail_registry.json` 으로 claimId 영속화**(기존 86 보존) · `/t/[claimId]` **누적 꼬리표 전체** 생성 · 꼬리표 JSON `claimSnapshot` 보관. 측정 주 1개뿐이므로 화면은 **「측정 시점 고정 기록」**으로 정직 하향, 미수집 미래 주 행 삭제 | `scripts/resolve_week.mjs`·`update_weekly_tracking.mjs`·`lib/tracking.mjs`, `.github/workflows/weekly-snapshot.yml`, `src/data/tail_registry.json`, `src/app/t/[claimId]/page.tsx`, `tests/tracking.test.ts`(5), verify |
| H1 | **모바일 390px 완성도·토스트** ● (Grok #1·#2 · ChatGPT #3 · Claude) | `48`/`m²` 줄바꿈 · 주간 표 한 글자 래핑 · placeholder 잘림 · 결과까지 긴 스크롤 · 08 토스트가 슬롯 가림 · 05·09 잔류 · `CopyButton` msg 미제거 | `.nowrap` 제목 · `.tag-table` 모바일 세로 카드 · placeholder `직접 입력 (선택)` 전체 폭 · `run()` 결과 자동 스크롤 · **토스트를 결과 안 인라인**으로 옮기고 상태 전환 시 즉시 제거·타이머 재설정 · `CopyButton` 메시지 타이머 · `.callout` 색 띠 제거 · 영문 enum 은 details 의 `판정 코드` 줄로 | `src/app/globals.css`, `EditorApp.tsx`, `CopyButton.tsx`, `docs/ui_check_output.txt`(39/39 PASS), 스크린샷 23·21·08 |
| H2 | **조건 슬롯 덮어쓰기 · 거짓 부재 3정규식 · no_match 문구** (ChatGPT·Claude) | `mergeConditionSlots` 가 원문 복원 슬롯을 user_provided 로 덮음 · `getBaseSlots` 가 unit_denominator 를 항상 restored · 변형 6개 통과 · `buildNoMatchCopy` 가 “AI 답변에는 없습니다” | unknown 슬롯만 user_provided · anchor/sourceConditions 근거가 있을 때만 source_restored · `assertNoFalseAbsence` 는 **허용 템플릿 5종을 뺀 문장**의 출처 부재 단정을 일반 규칙으로 차단(변형 8종 테스트) · no_match 접두사 **“작성자가 추가한 조건(원문 근거 미확인):”** | `src/lib/editor.ts`, `src/lib/schema.ts`, `tests/editor.test.ts` |
| H3 | **§9-3 앵커 예시 필수 필드 누락 · 저장소 밖(`../`) 계약 파일** | 예시 2~4번째 앵커에 responseId·responseHash 없음 · schema/build/verify 가 앱 밖 | §9-3 예시를 **실제 4앵커 전부 필수 필드 + 전체 해시**로 교체 · `numtrail_app/contract/` 안에 schema_v2_3.json · build_numtrail_v2_3.py · verify_v2_3.py · plan · 입력(api_scan/results 등) 포함 | 이 문서 §9-3, `numtrail_app/contract/`, verify |
| H4 | **공개 계약 부가 정리** — 정적 스크립트 union, 사설 localStorage 문장 저장, 지원 품목 미표시 | 지원 품목 이름 미노출 · localStorage 에 복사문 전문 저장 | 첫 화면에 **지원 품목** 명시 · localStorage 에는 **꼬리표 ID만** 저장(문장 전문 미저장) · `/my` 목록은 `tail_status_v2_3.json` 상태 사용 | `EditorApp.tsx`, `my/page.tsx`, 스크린샷 01 |

# 1-0. v2.1 → v2.3 변경 매핑표 (v2.2 이력 · 3차 QA 지적 전수 → 처리 → 증거)

> 표기: ● = 2사 이상 지적 · ◐ = 1사 지적. `QA 3차` = `qa_design_v3/AI3사_숫자꼬리_v2_1_설계QA.md`.

| # | 3차 QA 지적 | v2.1 상태 | v2.3 처리 | 증거·검증 |
|---:|---|---|---|---|
| 1 | **자유 입력 매칭 상태 판정 모순** ● — exact_match 정의와 예시 충돌(공기청정기 48㎡ exact·스드메 300만 원 exact·이사 300만 원 후보 제시·음성 5/6 기대값 오류) | §3-4 표 + 양성 4·음성 7 | **판정 순서 15단계 고정**(`schema_v2_3.json > match_decision_order`). ①숫자 추출 ②값+단위 검색 ③대상 필터 ④같은 응답 중복 합침 ⑤후보 2개↑ ambiguous ⑥대상 포괄/누락 partial ⑦AI 표면 불일치 partial ⑧지표 동의어 검증(미확인은 partial+확인 질문) ⑨범위·표 열 불일치 partial ⑩모두 통과 exact ⑪체크리스트 항상. 예시 상태 정정: ex-tire exact·**ex-sdme-300 ambiguous_match**·ex-postpartum exact·**ex-air-48 partial_match**. `"이사 300만 원"` → no_match(target_mismatch). 회귀 테스트 **양성+음성 25건+**(exact 11·partial 6·ambiguous 3·no_match 5) | `src/lib/matcher.ts`, `tests/matcher.test.ts`, `numtrail_cases_v2_3.json > editor_examples` |
| 2 | **사용자 입력 조건이 AI 원문 조건처럼 붙음** ● — 94,000원에 `사용자가 확인한 조건: 규격 205/55R16 · 장착비 별도` | §2-7 완성 예시 | **3분리**: `sourceConditions` / `userConditions` / `missingConditions` + 상태 5종. 사용자 조건은 **“아래 조건은 작성자가 덧붙인 것이며 AI 답변에는 없습니다: …”** 별도 문장. “사용자가 확인한 조건” 금지. 예시·복사문·공개 카드에 205/55R16·장착비 별도 0건 | `src/lib/editor.ts`, `tests/editor.test.ts`, verify |
| 3 | **꼬리표 ID 충돌·잘못된 생존 판정** ● — tagId=evidenceId, 94,000원이 다른 모델 가격이어도 present | §2-8 tagId=evidenceId·상태 3종 | `claimId = clm_ + sha256(questionId\|modelId\|metric\|value\|unitDenominator\|quoteSpan)[:12]` (86개 충돌 0). 추적 키에 questionId·modelId·target·metric·value·unitDenominator. 상태 6종 + 별칭(`changed→value_changed`·`disappeared→not_found`·`model_changed→ambiguous`·`not_tracked→not_checked`). `/t/{claimId}` 절대주소 + `/t/{claimId}.json` 86개 | `numtrail_cases_v2_3.json > claims·tail_tags`, `public/t/*.json`, `tests/schema.test.ts`, `tests/editor.test.ts` |
| 4 | **EvidenceAnchor 타입·원문 위치·표 열 귀속 불일치** ● — §9-3 예시에 responseId/start/end 없음, c10-q01 same_sentence 오표기, 371만·478만 열 교차 위험, role 이름 불일치 | §9-3 예시·§2-7 타입 | 앵커 **242개** 전수에 12필드 + `table`. `response_text[start:end] === text` 242/242 assert. `same_sentence` 176개는 문장 경계 없음 검사, `same_paragraph` 12개(예: c10-q01 대상), `same_row` 29, `table_header` 8, `same_response` 17. role 은 5필드 이름(`target` 68·`metric` 45·`unit_denominator` 94·`population` 30·`as_of` 5). 공개 스키마 예시도 타입·런타임 검증 | `tests/schema.test.ts`(“242개 앵커”), verify |
| 5 | **교열문 거짓 ‘부재’ 단정** ◐(Claude 치명) — unresolved `[1]`·answer_level 인데 “출처는 이 답변에 적혀 있지 않습니다”, 카드 #6 “출처가 없습니다” | §2-6 교열문·카드 | `citationStatus !== 'none'` 이면 거짓 부재 패턴 **빌드 실패(assert)**. `absenceScope: quote \| response`. 공기청정기 → “인용 번호 [1]이 있으나, 이 숫자와 연결된 출처인지는 확인하지 못했습니다.”, 산후조리원·타이어 → “이 답변의 인용 목록은 있으나 이 숫자의 출처는 문장에 표시되지 않았습니다.” 공개 86 claim 전수 검사. 카드 #6 제목 수정 | `src/lib/schema.ts > assertNoFalseAbsence`, `tests/editor.test.ts`, verify |
| 6 | **색인에 대상·지표·발췌 없음 + 숨긴 질문 섞임** ◐(Claude 치명) — 43문항 색인에 항공사·심리상담·웨딩홀 | §3-3 색인 = 463키 | `public_index_v2_3.json` = **public_mvp 6품목 claim 86개만**. 각 항목에 evidenceId·claimId·target·targetAliases·targetGeneric·metric·metricClass·metricAliases·populationLabel·publicExcerpt·visibility·anchors·조건·문장. 숨긴 slug·`47.3` 토큰 0. `47.3점` → no_match 테스트. 정적 HTML·JS·JSON·sitemap·OG·저장소 grep 0 | `public_index_v2_3.json`, `src/data/public_index_v2_3.json`, `tests/matcher.test.ts`, `scripts/check_privacy.mjs`, verify |
| 7 | **문서·JSON 정합성 12건** ● | 아래 표 §1-1 | 12건 전수 수정 + `schema_v2_3.json` 단일 기준으로 plan·cases·index·app 상수 assert | verify §5 (12건 전용 검사) |
| 8 | **Grok 치명 3건** — ① 매칭 엔진 미구현 ② 공식 원출처 대조 0건 ③ 배포·저장소·영상 0건 | 설계문서만 | ① **실제 TypeScript 엔진 구현** + 테스트 103 PASS + 빌드 107 페이지 + 로컬 스크린샷 19장(UI 24/24) ② 공식 대조 0건 유지(`not_performed`)·12/28~29 실행 계획 ③ GitHub push·배포·영상 0건(이번 작업 금지 조건) — 다음 단계 몫 | `numtrail_app/`, `docs/test_output.txt`, `docs/screenshots/` |
| ★ | **높음 지적**: 1.4% 메인 발견 과장 · 62.7% 오해 · 쿼터 한도 단정 문구 · no_match 문구 · 일정 병목 · 1/19 문구 | v2.1 §0·§4 | 1.4% → **보조 지표(secondary_proxy_metric)** 강등 + 수작업 의미 검증 60~100건 계획. 62.7% → **“값·단위 키의 질문 간 중복 실측 — ambiguous_match 발생률이 아니다”**. 쿼터 한도 단정 문구 삭제. no_match 체크리스트 문구 고정 + “GenRank 근거 없음 · 사용자 입력”. 배포/저장소 1/2·RC 1/10·1/11 최종·일요일 수동 실행. 1/19 이후 문구 고정 | §4, §11, `schema_v2_3.json > stats_0call`, `no_match` |

## 1-1. 정합성 12건 (v2.3 단일 값)

| # | 항목 | v2.1 문제 | v2.3 단일 값 | 검사 |
|---:|---|---|---|---|
| ① | 공식 대조 순위 | case-09 “2순위”·case-10 “1순위” ↔ plan “1 스드메” | **1 스드메 → 2 공기청정기 → 3 산후조리원** (case-09 1순위·case-10 2순위·case-08 3순위) | schema.priority_order = cases.status_note = plan |
| ② | `data_quality_notes` | 옛 `direct_confirmed` 기준(“같은 도메인 URL”) 잔존 | v2.3 기준(문장 안 URL + 같은 경로 citations + 범위 초과 없음)으로 최신화. 옛 표현 0 | verify |
| ③ | `hidden_until_launch` | 매핑표 “예비 4” ↔ 실제 2건 | **2건(case-04-spicy-ramen · case-06-ev-casper-ray-prices)** | cases 공개 가시성 분포·plan |
| ④ | 꼬리표 파일럿 표본 | “4주 연속 캐시 질문 1개” ↔ JSON questions 2개 | **4주 연속 스냅샷 질문 2개(토큰 있는 질문 1개: home-air-best-heating)** · 도그 질문은 토큰 0·0·0·1 | index stats vs plan |
| ⑤ | 43문항 색인 | “43문항 색인” ↔ 수치 토큰 질문 41 | **43개 질문 중 수치 토큰이 있는 41개 질문** (41/43) | index.scope vs plan |
| ⑥ | §6-5 참조 | case-01 `status_note` “(§6-5)” 인데 절 없음 | 이 문서 **## 6-5. 복귀 조건** 절 신설 + case-01 status_note “(복귀 조건 §6-5)” | verify |
| ⑦ | 토스트 문구 | §2-5 “꼬리표도 붙었습니다” ↔ §5-4 “출력 포함 문장을 복사했습니다” | **“출처와 꼬리표 링크가 포함된 문장을 복사했습니다.”** (schema.toast.copy = plan = 앱) | verify + UI 보고 |
| ⑧ | `public_excerpt` 숫자 raw | 112개 전부 raw 포함 주장 ↔ c03-q03b·c01-q03 없음 | `fragment_kind`: **number_claim 93**(raw 포함 필수) · **supporting_evidence 19**(표 머리글·설명문, raw 없어도 됨). MVP 6사례 57조각 = number_claim 51 · supporting 6 | verify + tests |
| ⑨ | 공개 범위 | “MVP 6사례만 공개” ↔ case-12 사례 페이지 허용 | 교열기·색인·앱·영상 = **MVP 6사례(`public_mvp`)**. case-12 는 사례 페이지 단독 허용(`case_page_only_not_home_video`)이며 이번 앱은 사례 페이지를 만들지 않아 **공개 산출물 0건** | verify grep |
| ⑩ | `retrievalProvenance` | 고정 리터럴 `…_2026-12-27` | **`genrank_api_v2_snapshot`** + `measuredWeek`·`responseHash` 분리 | verify |
| ⑪ | 5필드 값 | 키 이름만 통일, 규격·기준월이 섞임 | 5필드 각각 `{value, status: stated\|missing}`. 205/55R16 은 `spec_tokens` 로 분리(target/population 에 중복 기재 0). 스드메 2026년 9월은 `sourceConditions(as_of)` 에 있고 `missingConditions` 에 없음 | verify + tests |
| ⑫ | case-10 판정 | metric_mismatch/confirmed_mismatch (표현 차이만) | **condition_missing / insufficient_evidence** 로 보류. 분포 **condition_missing 8 · metric_mismatch 3 · aggregate_not_comparison 1** / insufficient_evidence 8 · confirmed_mismatch 3 · not_comparison 1 | verify + tests |

---

# 2. 첫 화면 「꼬리까지 복사」 인용 교열기 + 꼬리표

## 2-1. 정의·한 줄·하지 않는 것

- **이름**: 「꼬리까지 복사」 인용 교열기 (부제 「꼬리 없는 숫자는 떨어집니다」)
- **한 줄**: **“숫자를 옮길 때, 의미도 함께 옮기세요 — 꼬리까지.”**
- **설명 한 줄**: “붙여 넣은 문장에서 조건이 빠진 숫자를 찾아, **원문에서 복원되는 꼬리**(같은 답변의 문장·표 머리글·같은 행)와 **원문에서도 확인되지 않는 꼬리**를 나눠 보여 드리고, 빠진 조건 칸을 채우면 완성된 인용 문장을 원클릭으로 복사해 드립니다.”
- **하지 않는 것**: AI끼리 비교·순위·참거짓 판정, 생성형 AI로 빈칸 지어내기, 다른 답변의 조건·숫자 자동 병합. 근거를 못 찾아도 빈 화면으로 끝내지 않고 문장 자체의 조건 체크리스트를 보여 줍니다.

## 2-2. 첫 3초 동선

| 시간 | 화면 | 사용자가 얻는 것 |
|---|---|---|
| 0~1초 | 제목 “숫자를 옮길 때, 의미도 함께 옮기세요.” + **빈 입력칸** + 예시 칩 4개 + `[교열하기 →]` | “내 문장을 넣는구나” |
| 1~2초 | 예시 칩(타이어 가격) → 문장 입력 + 결과 첫 줄 | “이 숫자에 뭐가 빠졌지?” |
| 2~3초 | **교열 문장 + [꼬리까지 복사]** 첫 줄에 펼쳐짐 | 복사할 문장이 화면에 존재 |
| 3초 이후 | `[꼬리까지 복사]` → 클립보드 + 토스트 **“출처와 꼬리표 링크가 포함된 문장을 복사했습니다.”** | 글에 바로 붙여 넣음 + 절대주소 꼬리표 |
| 자유 입력 | 임의 문장 → 즉시 매칭(15단계). `no_match`여도 체크리스트 먼저 | “아무 문장 넣어도 빈 화면 X” |

- 예시 칩 4개 중 `스드메 중간값`은 후보 2개(`ambiguous_match`), `공기청정기 청정면적`은 `partial_match`다. 두 칩은 각각 **후보 선택 1클릭 / 확인 질문 1클릭** 후 교열 문장이 생성됩니다(3차 QA 판정 규칙을 따른 정직한 상태). 나머지 두 칩은 1클릭에 교열 문장까지 갑니다.

## 2-3. 모바일 와이어프레임 v2.3 (390px, 1열)

```text
┌───────────────────────────────────────────────┐
│ 숫자꼬리 NumTrail     교열기 방법론 내 숫자 꼬리표 │
│ 출처: GenRank.com · 측정 주 2026-12-27 · 방법론 7.3 · 추가 API 0회 │
│ ───────────────────────────────────────────── │
│ 숫자를 옮길 때, 의미도 함께 옮기세요.            │
│ ┌─ 작성 문장 (붙여넣기) ─────────────────────┐ │
│ │ 가성비 타이어로 금호 솔루스 TA21은 94,000원입니다. │ │
│ └───────────────────────────────────────────┘ │
│  [ 교열하기 → ]  [ 붙여넣기 ]                    │
│ 예시로 해 보기: (타이어 가격) (스드메 중간값)     │
│                 (산후조리원 2주) (공기청정기 청정면적) │
│ ───────────────────────────────────────────── │
│ [근거 찾음 · exact_match]  94,000원             │
│ ┌─ 교열 문장 ──────────────────────────────┐ │
│ │ Naver AI Briefing은 2026-12-27 답변에서   │ │
│ │ 금호타이어 솔루스 TA21의 '가격대(개당)'를   │ │
│ │ 94,000원 수준으로 적었습니다. 타이어 규격·   │ │
│ │ 장착비 포함 여부·조회 시점은 이 답변에      │ │
│ │ 적혀 있지 않습니다. 이 답변의 인용 목록은   │ │
│ │ 있으나 이 숫자의 출처는 문장에 표시되지     │ │
│ │ 않았습니다. (출처: GenRank.com · 질문        │ │
│ │ 「가성비 좋은 타이어는?」 · 2026-12-27 주 ·   │ │
│ │ 방법론 7.3 · genrank.com/ko-kr/q/… ·        │ │
│ │ 꼬리표: /t/clm_…)   │ │
│ └───────────────────────────────────────────┘ │
│  [ 꼬리까지 복사 ]  [ 꼬리표 /t/clm_… ]           │
│ ▸ 조건 슬롯 5필드                                │
│   대상(target)        금호 솔루스 TA21   [원문에서 복원] │
│   지표(metric)        가격대 (개당)      [원문에서 복원] │
│   단위·분모           원/개              [원문에서 복원] │
│   기준 시점(as_of)    [ 기준 시점 직접 입력 ] [원문에 없음] │
│   범위·모집단         [ 범위·모집단 직접 입력 ] [원문에 없음] │
│   ╲ 조건이 없는 숫자는 아래로 떨어집니다 ╲          │
│   (타이어 규격 [채우기]) (장착비 포함 여부 [채우기]) (조회 시점 [채우기]) │
│ ▸ 근거 원문 (접힘 · Naver AI Briefing · 2026-12-27 00:22:40 KST) │
│   「| 금호타이어 | 솔루스 TA21 | … | 94,000원 수준 |」             │
│   표 머리글 「| 브랜드 | 추천 모델 | 주요 특징 | 가격대 (개당) |」  │
│   앵커: 대상 '금호타이어 | 솔루스 TA21'(같은 표 행) · 지표 '가격대 (개당)'(표 머리글 같은 열) │
│   인용 상태: 이 답변의 인용 목록 · 공식 원자료 미대조  │
│   [GenRank 질문 페이지에서 보기 ↗]              │
└───────────────────────────────────────────────┘
```

- **데스크톱 1280px**: 12열(본문 7열 + 근거 4열). 오른쪽 「이 숫자는 어디서 왔나」에 숫자·AI 표면·측정 시각·대상·지표·단위·분모·질문 링크·인용 상태·공식 원자료·꼬리표, 「정직한 한계」, 「0콜 실측 · 보조 지표」, 「출처」.
- **“떨어지는 숫자” 시각 언어**: 미기재 조건 칩은 점선 아래 선반으로 내려가고, 사용자가 채우면 문장 뒤 별도 문장으로 붙습니다. **“떨어졌다 = 틀렸다”가 아니라 “근거가 아직 붙지 않았다”**는 문구를 함께 둡니다.
- **신문풍 탈피**: 순백(#fff) + 잉크(#0c0d0e) + 1강조색(#1447c7), Pretendard 로컬(woff2) + `tabular-nums`. 둥근 카드 격자·유리 상자·보라/파랑 그라데이션·이모지 금지. 접근성: 대비 4.5:1, 터치 타깃 44px, 키보드 포커스, `prefers-reduced-motion`.

## 2-4. 컴포넌트·상태·문구 (용어 통일)

| 컴포넌트 | 역할 | 필수 규칙 |
|---|---|---|
| `DraftInput` | 문장 붙여넣기(textarea) | 브라우저 로컬에서만 처리(서버 저장 0·외부 분석 0). 처음엔 빈 칸. `[붙여넣기]`는 Clipboard API, 실패 시 안내 |
| `NumberChip` | 문장 속 숫자 표현 강조 | 숫자+단위 정규식. 상태 배지(`exact_match`/`partial_match`/`ambiguous_match`/`no_match`) |
| `ConditionSlots` | 5필드(`target`·`metric`·`unit_denominator`·`as_of`·`population`) 상태 + 직접 채우기 | 상태 5종 라벨: 원문에서 복원 / 사용자 직접 입력 / 공식 원자료 대조 완료 / 원문에 없음 / 해당 없음. 채우면 문장 즉시 갱신 |
| `EditorResult` | 교열 문장 + 출처 문장 | 출처 줄 필수: `출처: GenRank.com · 질문 「…」 · 2026-12-27 주 · 방법론 7.3 · https://www.genrank.com/ko-kr/q/{slug} · 꼬리표: /t/{claimId}` |
| `CopyButton` + `Toast` | 원클릭 복사 | `[꼬리까지 복사]`. 토스트 **“출처와 꼬리표 링크가 포함된 문장을 복사했습니다.”** — “검증 완료”처럼 읽히게 쓰지 않음 |
| `EvidenceAnchorList` | 복원 가능한 꼬리 / 불가능한 꼬리 | 각 꼬리에 `EvidenceAnchor`. 같은 응답 밖의 조건은 절대 붙이지 않음 |
| `SourceLine` | 숫자 옆 출처 링크 | `출처: GenRank.com` 텍스트 유지, 질문 `/ko-kr/q/{slug}` 링크·측정 주·방법론. 누락 시 빌드 실패 |
| `TailTag` | 꼬리표 `/t/{claimId}` 링크 | 숫자 주장 하나당 절대주소. 다음 주 스냅샷 생존 여부 상태 6종 |
| `StateBadge` | 데이터 출처 상태 3종 | `retrieval_provenance` · `citation_status` · `official_source_check` 를 합쳐 “검증 완료”라고 표시하지 않음 |

**상태 표기 3종**: `저장된 측정 결과 · 2026-12-27 주` / `이전 주 저장본 · 2026-12-20 주`(폴백) / `자동 추출 · 사용자 확인 필요`.
**금지 문구**: “AI 기반”, “인사이트”, “스마트한”, “한눈에”, “정확도 100%”, “검증 완료”.

## 2-5. 첫 화면 예시 칩 4개 (`editor_examples` v2.3)

첫 화면 입력칸 아래 칩 4개. 모두 실제 2026-12-27 주 답변 원문에 substring 으로 안착하는 것만 씁니다. 교열 문장은 **단일 AI 답변·단일 인용 조각(evidenceId 1개)** 원문 인용 + 부정·불확정 문장만 허용합니다.

| 칩 | 입력 문장(사용자) | 근거(evidenceId·claimId·AI 표면·측정 시각) | 판정 | 복원되는 꼬리(EvidenceAnchor) | 원문에 없는 조건(체크리스트) |
|---|---|---|---|---|---|
| **타이어 가격** | “가성비 타이어로 금호 솔루스 TA21은 94,000원입니다.” | `c03-q03` · `clm_4885d96a611b` · **Naver AI Briefing** · 2026-12-27 00:22:40 KST · answer_level | `exact_match` | 대상 `금호타이어 \| 솔루스 TA21`(same_row) · 지표 `가격대 (개당)`(table_header 3열) · 단위·분모 `개당`(table_header 3열) · `94,000원`(same_row 3열) | 타이어 규격 · 장착비 포함 여부 · 조회 시점 |
| **스드메 중간값** | “스드메 전국 중간값은 300만 원입니다.” | `c09-q03` · `clm_e7be9f7d080d` · **GPT-6 Luna** · 2026-12-27 00:58:48 KST · answer_level — 후보 2: c09-q03 · `c09-q04`(Google AI Overviews “약 300만 원대”) | **`ambiguous_match`** | (선택 후) 대상 `스드메 패키지` · 지표 `중간가격` · 기준 시점 `2026년 9월` · 범위 `전국` · `300만 원` (all same_sentence) | 없음(5필드 원문 복원) · 공식 원자료 미대조 |
| **산후조리원 2주** | “산후조리원 2주 평균은 371만 원입니다.” | `c08-q06` · `clm_8f8bb807aeb4` · **Naver AI Briefing** · 2026-12-27 00:13:11 KST · answer_level | `exact_match` | 지표 `전국 평균 (2주 기준)`(table_header 1열) · 범위 `전국`(table_header 1열) · 단위·분모 `2주 기준`(table_header 1열) · `약 371만 원`(same_row 1열) · 대상 산후조리원(question_text) | 조사 시점 · 모집단 정의(민간·공공 포함 여부) |
| **공기청정기 청정면적** | “샤오미 공기청정기 4 컴팩트는 청정면적이 48㎡입니다.” | `c10-q01` · `clm_80f84bd9e472` · **Naver AI Tab** · 2026-12-27 00:10:52 KST · unresolved — 같은 응답 `c10-q02` 48㎡ 중복 합침 | **`partial_match`** — “원문은 '사용면적'입니다. 같은 뜻으로 쓰셨나요?” | 대상 `샤오미 스마트 공기청정기 4 컴팩트`(**same_paragraph** — 다른 문장) · 지표 `사용면적`(same_sentence) · 단위·분모 `㎡`(same_sentence) · `48㎡`(same_sentence) | 측정 기준(사용면적의 정의·시험 조건) · 기준 시점 |

**교열 문장 4개 (v2.3 실제 문자열 = `numtrail_cases_v2_3.json > editor_examples[*].corrected_sentence`)**:

```text
[타이어 가격 · ex-tire-94000 · exact_match]
Naver AI Briefing은 2026-12-27 답변에서 금호타이어 솔루스 TA21의 '가격대(개당)'를 94,000원 수준으로 적었습니다. 타이어 규격·장착비 포함 여부·조회 시점은 이 답변에 적혀 있지 않습니다. 이 답변의 인용 목록은 있으나 이 숫자의 출처는 문장에 표시되지 않았습니다. (출처: GenRank.com · 질문 「가성비 좋은 타이어는?」 · 2026-12-27 주 · 방법론 7.3 · https://www.genrank.com/ko-kr/q/tires-offer-value-price-ko · 꼬리표: /t/clm_4885d96a611b/)

[스드메 중간값 · ex-sdme-300 · ambiguous_match — 후보 선택 후 GPT-6 Luna(c09-q03)]
GPT-6 Luna는 2026-12-27 답변에서 한국소비자원 참가격을 인용하며 2026년 9월 전국 스드메 패키지 중간가격을 300만 원으로 소개했습니다. 공식 원자료는 아직 대조하지 않았습니다. (출처: GenRank.com · 질문 「스드메 패키지 가격 합리적인 업체 추천해 줘」 · 2026-12-27 주 · 방법론 7.3 · https://www.genrank.com/ko-kr/q/events-wedding-transactional-sdme-package · 꼬리표: /t/clm_e7be9f7d080d/)

[산후조리원 2주 · ex-postpartum-371 · exact_match]
Naver AI Briefing은 2026-12-27 답변의 표에서 산후조리원 '전국 평균 (2주 기준)' 비용을 약 371만 원으로 적었습니다. 조사 시점·모집단 정의는 이 답변에 적혀 있지 않습니다. 이 답변의 인용 목록은 있으나 이 숫자의 출처는 문장에 표시되지 않았습니다. (출처: GenRank.com · 질문 「가격 합리적인 산후조리원 어디야?」 · 2026-12-27 주 · 방법론 7.3 · https://www.genrank.com/ko-kr/q/care-postpartum-transactional-general · 꼬리표: /t/clm_8f8bb807aeb4/)

[공기청정기 청정면적 · ex-air-48 · partial_match — 확인 후 Naver AI Tab(c10-q01)]
Naver AI Tab은 2026-12-27 답변에서 샤오미 스마트 공기청정기 4 컴팩트의 '사용면적'을 48㎡로 안내했습니다. 측정 기준(사용면적의 정의·시험 조건)은 이 답변에 적혀 있지 않습니다. 이 답변에는 인용 번호 [1]이 있으나, 이 숫자와 연결된 출처인지는 확인하지 못했습니다. (출처: GenRank.com · 질문 「가성비 좋은 공기청정기는?」 · 2026-12-27 주 · 방법론 7.3 · https://www.genrank.com/ko-kr/q/air-purifiers-offer-value-money-ko · 꼬리표: /t/clm_80f84bd9e472/)
```

**스드메 후보 2개(ambiguous_match 근거)**: 같은 300만 원 값·단위가 다른 두 AI 답변에 있습니다.
- c09-q03 **GPT-6 Luna** — “한국소비자원 참가격의 **2026년 9월 전국 스드메 패키지 중간가격 300만 원**” → 지표 중간가격 · 기준월 2026년 9월 · 전국
- c09-q04 **Google AI Overviews** — “패키지 기본가(2026년 기준 전국 중앙값 약 300만 원대)” → 지표 기본가·중앙값 · 기준 2026년 · 전국
- 3차 QA: `exact_match` 정의(후보 1개)를 채우지 못하므로 **ambiguous_match** 확정. 사용자가 고르기 전에는 교열문을 만들지 않습니다.
- v2.1에서 삭제한 다른 답변 숫자(산후조리원 436·179만 원, 공기청정기 16~27㎡, 타이어 55,000원의 205/55R16)는 v2.3에서도 다시 붙이지 않습니다.
- 다른 AI 숫자(Claude Haiku 5.5의 298·317·297만 원, `c09-q01`)는 `candidate_other_surface_numbers` 로 **귀속을 분리**하고 한 문장·한 표로 묶지 않습니다(`other_surface_numbers` 계승).

**교열 문장 템플릿 (부정·불확정 문장만 허용)**:

```text
{aiSurface}은 {measuredAtDate} 답변에서 {target}의 {metric}를 {rawNumber}로 적었습니다. {conditionAbsenceSentence} {citationSentence} [아래 조건은 작성자가 덧붙인 것이며 AI 답변에는 없습니다: {userConditions}.] (출처: GenRank.com · 질문 「{questionText}」 · {measuredWeek} 주 · 방법론 {methodologyVersion} · {genrankQuestionUrl} · 꼬리표: /t/{claimId})
```

- 문장 하나에는 **`evidenceId` 하나만**(단일 AI 답변·단일 인용 조각). 필수 필드: `aiSurface`·`measuredAt`(KST)·`evidenceId`·`claimId`·`responseId`·`officialSourceCheck`·`citationStatus`·`absenceScope`.
- **긍정 단정 금지**: “공식 통계다”, “사실이다”는 `human_reviewed` 또는 공식 원자료 대조(`officialSourceCheck: verified_match`) 후에만. 그 전에는 `…라고 적었습니다` / `…은 적혀 있지 않습니다` / `공식 원자료는 아직 대조하지 않았습니다` 형태만.
- **다른 답변의 숫자·조건을 합치지 않는다**(빌드 assert + 회귀 테스트).

## 2-6. 「꼬리까지 복사」 — `EvidenceAnchor` + 조건 슬롯

```ts
type EvidenceAnchor = {
  responseId: string;   // 질문 slug + model_id + 측정 주
  quoteId: string;      // 인용 조각 ID (e.g. "c03-q03", "c03-q03b")
  start: number;        // response_text 안 시작 위치 (assert: response_text[start:end] === text)
  end: number;
  text: string;         // 원문 그대로
  role: "target" | "metric" | "unit_denominator" | "as_of" | "population";  // 5필드 이름과 통일
  relation: "same_sentence" | "same_paragraph" | "same_row" | "table_header" | "same_response";
  responseHash: string; // response_text SHA-256
  table?: { tableId: string; headerQuoteId: string | null; rowIndex: number; colIndex: number; colHeader: string | null; rowFirstCell: string };
};
```

- **복원 가능한 꼬리**: 같은 응답의 문장·표 머리글·같은 행에서 앵커로 확인되는 조건 → `sourceConditions` / 슬롯 상태 `source_restored`.
- **복원 불가능한 꼬리**: 답변 전체에 없거나 귀속이 확인되지 않는 조건 → `missingConditions` / `unknown`. 사용자가 직접 채우면 `user_provided` 로 구분하고 원문 근거인 척하지 않습니다.
- **관계별 개수(242 앵커)**: `same_sentence` 176 · `same_row` 29 · `same_response` 17 · `same_paragraph` 12 · `table_header` 8. role: `unit_denominator` 94 · `target` 68 · `metric` 45 · `population` 30 · `as_of` 5.
- **문장 경계 검사**: `same_sentence` 앵커와 숫자 사이에 `. ! ? + 공백/줄바꿈` 이 있으면 빌드 실패. c10-q01 의 대상('샤오미 스마트 공기청정기 4 컴팩트', 첫 문장)과 48㎡(둘째 문장)는 **same_paragraph** 로 정정.
- **표 열 귀속**: `table_header` 앵커는 숫자 셀의 `colIndex` 와 **같은 열**의 머리글일 때만. c08-q06 371만 원 → 1열 `전국 평균 (2주 기준)` · 478만 원 → 2열 `서울 일반실 평균 (2주 기준)`. 교차 연결 금지.
- **측정 주 ≠ 자료 기준일**: 2026-12-27은 GenRank 측정 주이고 5필드 `as_of` 와 별개.
- **사용자 조건 문장**: `아래 조건은 작성자가 덧붙인 것이며 AI 답변에는 없습니다: 규격 205/55R16, 장착비 별도.` — “사용자가 확인한 조건” 표현은 금지합니다.

## 2-7. 「꼬리표」 — `/t/{claimId}` 정적 JSON

- 복사한 **숫자 주장 하나**마다 `claimId`(예: `clm_4885d96a611b`). 고정 주소 **`/t/{claimId}`**(사람용 SSG) + **`/t/{claimId}.json`**(정적 JSON) 86개. 복사문 끝에 `꼬리표: /t/{claimId}/` 경로를 저장하고, 복사할 때 `siteUrl()` 이 현재 origin 으로 절대주소를 조립합니다.
- **claimId 공식**: `clm_` + `sha256(questionId|modelId|metric|value|unitDenominator|quoteSpan)[:12]`. `quoteSpan` = response_text 내 숫자 시작:끝. evidenceId(인용 조각)와 별개.
- **정적 JSON 구조(핵심 필드)**: `tagId(=claimId)` · `claimId` · `evidenceId` · `caseId` · `questionSlug` · `aiSurface` · `modelId` · `measuredAt` · `measuredWeek` · `methodologyVersion` · `responseId` · `responseHash` · `target` · `metric` · `rawNumber` · `normalizedValue\|min\|max` · `unit` · `unitDenominator` · `valueKey` · `trackingKey{questionId, modelId, target, metric, value, unitDenominator}` · `firstSeenWeek` · `weeks[]` · `latestStatus` · `statusEnum` · `statusAliases` · `absoluteUrl` · `officialSourceCheck` · `citationStatus` · `visibility`.
- **상태 6종**: `present`(이번 주 같은 질문·같은 모델·같은 대상·지표·값·단위가 남아 있음) · `value_changed`(같은 대상·지표에서 값이 바뀜) · `conditions_changed`(같은 값이지만 조건이 바뀜) · `not_found`(이번 주 답변에는 없음 — 틀렸다는 뜻 아님) · `ambiguous`(여러 후보 중 어느 것인지 확정 못 함) · `not_checked`(아직 확인 안 함). 별칭 매핑: `changed`→`value_changed` · `disappeared`→`not_found` · `model_changed`→`ambiguous` · `not_tracked`→`not_checked`.
- **현재 86개 꼬리표**: 측정 주 2026-12-27 **1개만 기록**되어 있어 화면은 **「측정 시점 고정 기록」**으로 표시합니다(미수집 미래 주 `not_checked` 행은 v2.3 에서 삭제). 데이터·화면에는 `/t/{claimId}/` 경로만 저장하고, 복사할 때 브라우저가 현재 페이지 origin 으로 절대주소를 조립합니다. trackingKey 로 다음 주 관측이 들어오면 상태 6종이 계산됩니다. “숫자가 사라졌다고 틀린 것은 아닙니다 — ‘이번 주 답변에는 없습니다’까지만 표시합니다.” “유통기한”이라는 말은 쓰지 않습니다.
- **꼬리표 파일럿(0콜)**: 4주 연속 스냅샷 질문 2개(토큰 있는 질문 1개) 중 해당(`home-air-best-heating`, 2026-12-06/13/20/27, 방법론 7.0→7.3). 토큰 수 20→12→24→7, 연속 주 생존 5/20(25.0%) · 7/12(58.3%) · **5/24(20.8%)**. 다른 질문(`dog-breeds-apartment-living-ko`)은 토큰 0·0·0·1. **질문 1개·토큰 24개 표본 — 홍보 수치 아님(파일럿).**
- **내 숫자 꼬리표 `/my/`**: 복사한 claimId 를 브라우저 localStorage 에만 모아 보여 줍니다(서버 저장 0).

---

# 3. 자유 입력 매칭 엔진 v2.3 (실제 구현 — `src/lib/normalize.ts` · `matcher.ts`)

> 3차 QA 공통 치명: 판정 규칙이 서로 모순이고 엔진 코드·테스트가 0건. v2.3는 규칙을 15단계로 고정하고 **TypeScript 로 실제 구현 + 회귀 테스트**했습니다.

## 3-1. 파이프라인 (19단계 고정 · `schema_v2_7.json > match_decision_order`)

> **v2.7 갱신 요지** — ① ⑦ 대상 구체 검사에 **주어 귀속 구조 검사**(다른 제품·명사 주어, 선택 구문 `A와 B 중 B가`)와 다른 브랜드(벤투스·쿠퍼·블루스카이)를, ⑧ 표면 검사에 **다른 AI 서비스 화자**(뤼튼·딥시크·네이버는)를 더하고 정식 표면명(`Naver AI Briefing`)은 통과시킨다. ② ⑨ 지표에 **마사지 비용·배달비**, ⑪ 충돌 값에 **다음 절**(`이지만`·`실제`)을, ⑫ 수량에 **네 바퀴**, ⑬ 부가 조건에 **장착 포함**을 더한다. ③ ⑩ 부정에 **오해·착각·사실과 다르·가짜·허위·안 됩니다**를 더하고, 어림은 원문 발췌의 `수준` 도 어림으로 본다. ④ 값·단위 키 일치 재검사 + 최초 인용 원본(`originalClaim`) 분리(`value_changed_since_first`). ⑤ 주간 관측기는 조건 라벨에 **분모·지표 핵심어**를 포함하고, 같은 대상의 다른 절·문장에 다른 값이 있으면 **ambiguous** 로 둔다.

> **v2.6 갱신 요지** — ① 금액 앞 경계는 영문·숫자·소수점만 막고(`가격은94,000원`·`약94,000원` 정상 · `TA21 9만4000원`은 94,000원), `약`·`총`·`₩` 접두어와 복합 금액 범위(`9만 4천 원에서 11만 원`)를 한 토큰으로 읽는다. ② ⑦ 대상 구체 검사에 **다른 제품 실명·모델명 토큰·브랜드**(`other_target_needs_confirmation`), ⑧ 표면 검사에 **AI 이름 별칭**(`surface_mismatch`), ⑨ 지표에 **공임·렌탈료**, ⑪ 범위에 **최소·적어도·넘습니다** 와 **다른 값 진술**(다른 값 진술 확인 필요), ⑫ 수량에 **두세 개·몇 개·여러 개**, ⑬ 한정어에 **쿠폰 적용가·특실·일반실**, ⑭ 제외에 **대신**, ⑪ 추세에 **예전·작년·지난해** 를 추가했다. ③ 앞뒤 숫자 없는 문장은 **값을 가리키거나 조건을 말할 때만**(사실·값·가격·기준·포함·별도·짧은 부정문) 조건 검사에 포함한다. ④ 주간 관측기는 후보(`value_changed`) 분기에서도 조건 검사를 수행하고, 표는 값 셀+같은 열 머리글만·문장은 값이 있는 절만 본다.

```text
사용자 문장
 ① 숫자+단위 토큰 추출 — 복합 금액('5만 3천 원'→53000 · '9만4000원'→94000 · '9만 4,000원'→94000 · '9만 4천원'→94000 · '9.4만 원'→94000 · '1억 2천만 원'→120000000), 범위('40~55만원'→[400000,550000]), 음수 부호 유지('-94,000원'·범위 '-1~2㎡'), m²/㎡, 혼합 단위 범위('1㎡~2평')는 두 토큰, '평균'의 '평'을 면적 단위로 오인 금지, '원대'는 어림, 소수 정밀도 유지(10.001㎡), 천 단위 쉼표는 3자리 묶음만(1,2원→2원), 글자 뒤 하이픈은 범위 아님(TA21 - 94,000원→94000원), **금액 본문 앞 글자·숫자 경계 금지**(TA21 9만4000원→94021 금지·94000원), **원문 위치 지도(map)** 로 백슬래시 이스케이프(11\~13만원) span 을 원문 기준 보존. 숫자가 없으면 no_match(no_numeric_token).
 ② 숫자별 절(span) 귀속 — 숫자마다 문장부호·연결어미로 나눈 절 안에서 판정. 숫자 절 앞뒤에 쉼표·연결어미로 이어진 '숫자 없는 절(문맥 절)' 과 **앞뒤 숫자 없는 문장**을 붙여 조건·부정을 버리지 않는다('205/55R16 기준, …94,000원' · '…이며 장착비 포함입니다' · '…입니다. 사실이 아닙니다.' · '…입니다. 장착비 포함입니다.' · 'GPT-6 Luna가 TA21을 추천합니다. 가격은 94,000원입니다.'). 숫자 절에 대상이 없고 바로 앞 문장에 숫자가 없으면 앞 문장의 대상을 잇는다. 숫자가 있는 다른 절·문장의 조건은 붙이지 않는다.
 ③ 공개 색인(86 claim)에서 (정규화 값, 단위) 키 검색. 범위는 (min,max,단위) 키만 대조. 후보 0개 → no_match(no_value_in_public_index).
 ④ 문맥 절에 대상 어휘가 하나도 없으면 no_match(target_missing). 대상 어휘는 **별칭 경계**로 판정한다(TA21 은 TA210 에 걸리지 않는다). 대상이 맞지 않는 후보를 제거하고 남은 0개면 no_match(target_mismatch).
 ⑤ 의미 단위 키(responseId+target+metricClass+metricKey+valueKey+asOfLabel+spec+populationLabel+unitDenominator)가 모두 같은 후보만 합침. 같은 응답 중복 조각은 지표명·모집단명이 같은 뜻일 때만 합침.
 ⑥ 후보가 2개 이상이면 절의 통계 지표(평균·최저·중간값·면적 등)로 먼저 걸러 1개만 남으면 그 후보로 진행, 그래도 2개 이상이면 ambiguous_match — 사용자가 고르기 전에는 교열문 미생성. 사용자가 고른 뒤에도 ⑦~⑱을 다시 실행(evaluatePicked).
 ⑦ 대상 포괄 명칭뿐이면 partial_match(target_generic). 다른 제품·비교 표현(다른 제품·타 제품·~과 달리·타사)이면 partial_match(other_target_needs_confirmation).
 ⑧ 문맥 절(앞뒤 숫자 없는 문장 포함)에 다른 AI 답변 이름이 있으면 partial_match(surface_mismatch).
 ⑨ 문맥 절(앞뒤 숫자 없는 문장 포함)의 지표 어휘를 전부 검사. 통계 종류가 원문과 다르거나 동의어 미확인이면 partial_match(metric_needs_confirmation) + 확인 질문. '판매가' 같은 포괄 어휘가 '최저'를 덮지 않는다.
 ⑩ 자기 절의 부정 표현(아닙니다·아니라·아닌·않습니다·틀렸 등)은 partial_match(negation_detected). 옆 절·앞뒤 문장의 부정은 값을 가리킬 때만(사실·말·것·값·가격·숫자·정도·보기 어렵·그렇지 않습니다) 값을 부정하는 말로 본다 — '재고가 많지 않습니다' 같은 별개 진술은 통과.
 ⑪ 범위·비교 표현(미만·이하·초과·이상·보다·넘게·넘는·이내·부터)이 원문 숫자 표현·지표에 없으면 partial_match(bound_needs_confirmation). 값 변화·추세(올랐·오른·인상·상승·하락·내렸·떨어·변동)가 원문에 없으면 partial_match(trend_needs_confirmation). 원문이 '50만원 이상'이면 통과.
 ⑫ 수량·기간 분모(4개·4개당·네 개·4짝·한 세트…, 1주·일주일·한 달·1개월·1일…)가 원문 unitDenominator 와 **수량값·단위까지** 다르면 partial_match(unit_denominator_needs_confirmation). 숫자를 뗀 단위 글자('개')가 원문 '개당'에 포함된다는 이유로 통과시키지 않는다. 날짜의 '27일'(12월 27일)·연도(2024년)는 수량·기간에서 제외, 'TA21 장점'의 '21 장'은 수량으로 오인하지 않는다.
 ⑬ 가격·상품 상태 한정어(정가·공식 정가·할인가·회원가·특별가·행사가·소비자가·출고가·도매가·중고·신품·리퍼·면세·할인·세일·특가·쿠폰가 등)가 원문 지표·숫자 표현에 없으면 partial_match(qualifier_needs_confirmation). 원문 '공식몰 정가'·'공회원 할인가'는 통과.
 ⑭ 제외 표현(제외한·제외하고·빼고·말고·이외·외에)이 있으면 partial_match(exclusion_detected).
 ⑮ 문맥 절의 범위·모집단 어휘(전국·서울·경기·인천·부산·대구·대전·광주…·수도권·비수도권·서울 일반실·민간·공공 등)를 원문 populationLabel 과 대조. 검출된 모집단이 여러 개면 **모두** 맞아야 통과('전국 및 서울 평균' → 전국 표 열 하나만 맞으면 partial_match(population_needs_confirmation)). 원문에 없으면 input_condition_not_in_source.
 ⑯ 문맥 절에만 있는 규격(205/55R16 등)·시점(2024년 등)·부가 조건(장착비 포함/별도·VAT·배송비 등)이 원문 근거에 없으면 partial_match(input_condition_not_in_source) + "이 조건은 원문에 없습니다: …". 부가 조건은 포함/별도 접미사를 벗긴 핵심 어휘만으로 일치라 하지 않으며, 원문에 반대 옵션이 있으면 partial_match(condition_conflict). 원문 기준 시점과 **정규화 값이 다르면** partial_match(time_needs_confirmation).
 ⑰ '94,000원대'·'…정도/가량/내외' 같은 어림 표현은 원문 숫자 표현이 같은 어림형일 때만 exact_match.
 ⑱ ①~⑰을 모두 통과(단일 후보 + 대상 구체 일치·경계 통과 + 다른 제품·추세·부정·비교·분모·한정어·제외·모집단 전체 일치·입력 전용 조건·근사 불일치 없음)일 때만 exact_match.
 ⑲ 4상태와 무관하게 조건 체크리스트(기간·범위·기준·단위)·직접 채우기·복사 항상 동작.
```

- **동의어 정책**: 같은 지표 어휘(공백 제거 후 동일) 또는 명시 승인 동의어만 통과. 승인 예: `중간값·중간가격·중앙값`, `평균·평균가·평균 가격`, `사용면적·사용 면적`, `청정면적·청정 면적`, `가격·가격대·판매가·상품 가격·검색 가격·정가·할인가·시작가`, `평당·평당 단가`, `총공사비·총 공사비`. **비동의어(명시)**: `청정면적 ↔ 사용면적`, `평균 ↔ 중간값` — 통과시키지 않고 확인 질문을 냅니다.
- **토큰화·정규화**: `만 원`→원, `％`→`%`, 복합 금액 보정(`5만 3천 원`→53,000 · `11만 8천 원`→118,000 · `19만7천 원`→197,000), 범위 `(min,max)` 정규화.

## 3-2. 역색인 구조와 0콜 실측 (`measure_index_v2_1.py` · `numeric_tokens_v2_1.csv`)

> 2차 이월 자료. v2.3 공개 색인은 그중 **공개 허용 MVP 6품목의 사람 확인 claim 86개**만 별도로 빌드합니다.

| 지표 | 값 |
|---|---:|
| 수치 토큰(최신 주 43문항·258답변) | **1,256개** |
| 정규화 값+단위 검색 키 | **463개** |
| 2개 이상 질문에 등장하는 키 | **125개 (27.0%)** |
| 1개 질문에만 있는 키 | 338개 |
| 다중 질문 키가 덮는 토큰 | **788개 (62.7%)** |

- **62.7%의 뜻**: **값·단위 키의 질문 간 중복 실측 — 다중 질문 키에 속한 토큰의 비율**입니다. **`ambiguous_match` 발생률이 아닙니다**(3차 QA ChatGPT 지적). 한 질문에만 있어도 토큰이 여러 개인 경우(48㎡: 같은 응답 안 2토큰)를 이 수치가 잡지 못합니다.
- 공개 색인(`public_index_v2_3.json`) = **6품목 · 7개 질문 · 86 claim**. 화면 문구는 **“지금은 6개 품목의 숫자 86개를 찾을 수 있습니다”**. 1,256개는 통계 설명(`/method`)에만 씁니다.
- `numeric_tokens_v2_1.csv`(1,256행, 원문 미포함)의 41개 질문 slug 에는 비공개 질문이 일부 포함되어 있으므로 **앱·공개 색인에 그대로 쓰지 않습니다**. 공개 인덱스는 v2.3 빌더가 `public_mvp` claim 만 별도로 만듭니다.

## 3-3. 회귀 테스트 (양성 + 음성 25건+ · `tests/matcher.test.ts`)

| # | 입력 | v2.3 기대 | 이유 |
|---|---|---|---|
| 양성 1 | “가성비 타이어로 금호 솔루스 TA21은 94,000원입니다.” | `exact_match` · c03-q03 | 단일 후보·대상 specific·지표 미표기 |
| 양성 2 | “원룸 이사 단순 용달은 평균 5만 3천 원입니다.” | `exact_match` · c05-q01 | 복합 금액 53000원 |
| 양성 3 | “산후조리원 2주 평균은 371만 원입니다.” | `exact_match` · c08-q06 (전국 평균 1열) | 표 머리글 복원 |
| 양성 4 | “샤오미 공기청정기 4 컴팩트 사용면적은 48㎡입니다.” | `exact_match` · c10-q01 (c10-q02 합침) | 같은 응답 중복 합침 |
| 양성 5 | “샤오미 공기청정기 4 컴팩트는 48㎡입니다.” | `exact_match` | 지표 미표기 → 원문 지표 사용 |
| 양성 6 | “산후조리원 서울 일반실 평균 478만 원입니다.” | `exact_match` · c08-q06 **2열** | 표 열 귀속 |
| 양성 7 | “금호 솔루스 TA21 55,000원입니다.” | `exact_match` · c03-q01 (c03-q02 합침) | 같은 응답 중복 합침 |
| 양성 8 | “스드메 수도권 중간값은 330만 원입니다.” | `exact_match` · c09-q02 | 범위·지표 일치 |
| 양성 9 | “가성비 타이어로 금호 솔루스 TA21은 94,000원이고, 샤오미 공기청정기 4 컴팩트는 48㎡입니다.” | 두 토큰 모두 `exact_match` | 여러 숫자 문장 |
| 양성 10 | “샤오미 공기청정기 4 컴팩트는 48㎡입니다.”(청정면적 뺀 문장) | `exact_match` | 지표 미표기 |
| 부분 1 | “샤오미 공기청정기 4 컴팩트는 청정면적이 48㎡입니다.” | **`partial_match`** · “원문은 '사용면적'입니다. 같은 뜻으로 쓰셨나요?” | 지표 동의어 미확인 |
| 부분 2 | “공기청정기 청정면적은 48㎡입니다.” | `partial_match` (target_generic) | 포괄 명칭뿐 |
| 부분 3 | “타이어 가격은 94,000원입니다.” | `partial_match` (target_generic) | 포괄 명칭뿐 |
| 부분 4 | “산후조리원 전국 평균은 478만 원입니다.” | `partial_match` (population_needs_confirmation) | 원문은 서울 일반실 2열 |
| 부분 5 | “GPT-6 Luna는 금호 솔루스 TA21을 94,000원이라고 했습니다.” | `partial_match` (surface_mismatch) | 원문 답변은 Naver AI Briefing |
| 부분 6 | “금호 솔루스 TA21은 94,000원이고 제 아이폰은 120만 원입니다.” | 토큰1 exact · 토큰2 no_match → 전체 `partial_match` | 부분 근거 |
| 모호 1 | “스드메 전국 중간값은 300만 원입니다.” | **`ambiguous_match`** · 후보 c09-q03·c09-q04 | 다른 AI 답변 2개 |
| 모호 2 | “원룸 이사 50만 원입니다.” | `ambiguous_match` | 50만 원 후보 복수 |
| 모호 3 | “산후조리원 2주 평균은 436만 원입니다.” | `ambiguous_match` | 다른 AI 답변 복수 |
| 없음 1 | “이사 비용은 300만 원입니다.” | **`no_match`** (target_mismatch) | 300만 원 후보는 스드메뿐 → 대상 필터로 제거 |
| 없음 2 | “제 아이폰은 120만 원입니다.” | `no_match` (no_value_in_public_index) | 색인에 없는 값 |
| 없음 3 | “아에로멕시코는 47.3점입니다.” | `no_match` (no_value_in_public_index) | `internal_only` 47.3 사례 — 색인 0건 |
| 없음 4 | “요즘 물가가 너무 비싸요.” | `no_match` (no_numeric_token) + 체크리스트 4 | 숫자 없는 문장 |
| 없음 5 | “규격 205/55R16입니다.” | `no_match` (no_numeric_token) | 규격은 값+단위 토큰 아님 |

- **예시 칩 4개 기대 상태**도 별도 테스트: ex-tire `exact_match` · ex-sdme-300 `ambiguous_match` · ex-postpartum-371 `exact_match` · ex-air-48 `partial_match`.
- **no_match에서도 체크리스트 100% 동작**: 체크리스트 문구는 **“아래 항목은 입력하신 숫자를 인용할 때 확인할 수 있는 일반적인 조건입니다.”** 로 고정(3차 QA ChatGPT: 모든 입력에서 필요한 조건을 자동 식별한다는 뜻 아님). no_match 복사문에는 GenRank 출처·꼬리표를 붙이지 않고 **“GenRank 근거 없음 · 사용자 입력”** 라벨만 붙입니다.

## 3-4. 조건 채우기 → 문장 재부착

1. 사용자가 `no_match`·미기재 조건 화면에서 빠진 조건 슬롯·체크리스트를 입력하면 → **“아래 조건은 작성자가 덧붙인 것이며 AI 답변에는 없습니다: …”** 별도 문장으로 붙고 완성된 인용 문장이 갱신됩니다.
2. 원문에서 복원되는 꼬리는 `sourceConditions`(출처·앵커 포함), 사용자가 채운 조건은 `userConditions`(상태 `user_provided`)로 구분합니다.
3. 복사 문장은 항상 `출처: GenRank.com · 질문 「…」 · 측정 주 · 방법론 7.3 · URL · 꼬리표: <siteUrl 로 조립한 절대주소>`를 포함(근거 없음이면 “GenRank 근거 없음 · 사용자 입력”만).
4. 공식 원자료 대조가 끝난 항목만 “공식 문서와 일치” 표시. 현재 `not_performed` 0건.

---

# 4. 0콜 실측 — 조건 관련 키워드 동시 검출률은 **보조 지표** (1.4% 강등)

> 3차 QA 3사 공통: “1.4%는 1위급 ‘알 수 없던 사실’이 아니다 — 표 머리글 ‘개당’을 놓치고 무관한 단어가 통과하는 규칙의 산물. **보조 지표로 강등**.”

## 4-1. 표본

| 항목 | 값 |
|---|---:|
| 최신 주 질문 파일 | **43개** (`api_scan/results/*.json`, `hist__`·`x__` 제외) |
| 수치 토큰이 있는 질문 | **41개** (43개 중) |
| 답변 | **258개** (43×6) |
| 응답 원문 길이 합 | 304,912자 |
| 인용 | **1,262개** · 고유 도메인 **478개** |
| 측정 주 · 방법론 | 2026-12-27 주 · 방법론 7.3 |
| 이 작업의 GenRank API 호출 | **0회** |

## 4-2. 결과 (명칭: 조건 관련 키워드 동시 검출률 — **보조 지표 · 규칙 기반 대리 지표**)

| 지표 | 값 |
|---|---:|
| 단위 붙은 수치 표현(분모) | **1,256개** |
| 세 종류 조건 관련 키워드가 **같은 문장**에 함께 검출 | **17개 (1.4%)** |
| 하나라도 검출되지 않은 비율 | 1,239개 (98.6%) |
| 문단 단위로 검색 범위를 확장했을 때 검출 비율 | **104개 (8.3%) — 상한 아님** |
| 금액(원 계열)만: 345개 중 세 키워드 동시 검출 | **7개 (2.0%)** |

- **역할**: `secondary_proxy_metric` — 서비스의 메인 발견이 아니며 **의미 판정이 아닙니다**. “98.6%가 조건을 빠뜨렸다”처럼 쓰지 않습니다. 홈·영상에서 앞세우지 않습니다.
- **알려진 한계 6가지**: 표 머리글 미반영 · 정규식 미검출(205/55R16·중간가격) · 무관 단어(‘비교 기준으로는’) 통과 · 분모 포함(순위·수량) · 귀속 대상 미검사 · 복합 금액 오추출(5만 5천 원→5천 원, 색인은 55,000으로 보정).
- **수작업 의미 검증 계획**: 지원 품목 수치 주장 **60~100개**를 사람이 확인(필요 조건/문장 내 존재/머리글 복원/답변 전체 부재/오귀속) → `docs/numeric-audit.md`. 아직 수행 전(계획 단계)이라고 정직 표기.
- **재현**: `numeric_tokens_v2_1.csv`(1,256행, 원문 미포함)로 1,256/17/104/345→7 재집계 가능. `measure_conditions_v2.py` · `measure_index_v2_1.py`. “제출 저장소의 파싱 스크립트·해시·공개 허용 fixtures 로 재현 가능”까지 — “누구나 원문을 다시 셀 수 있다”고 주장하지 않습니다.

---

# 5. 화면·경로·카드 (v2.3 구현과 1:1)

## 5-1. 살리기 / 삭제 / 접기

| 항목 | v2.3 |
|---|---|
| `/board` · `/numbers/[key]` (비교 보드) | **삭제(404)** — 감점 형식. 기능은 교열 결과의 ‘빠진 조건’으로 흡수 |
| 홈의 4행 비교 목록 | **삭제** — 첫 화면 4요소만 |
| 사례 페이지 6단계(비교·판정) | **4단계**: ① 질문 ② AI 답변 원문(발췌+표 머리글+EvidenceAnchor) ③ 숫자·조건(5필드) ④ 꼬리까지 복사 |
| `/q/[slug]` 라이브 추적 | **저장분 정적 페이지(SSG)** — 공개 7개 질문 |
| 검색창(디바운스 API 호출) | **로컬 색인 검색(0콜)** |
| 12사례 전부 정적 페이지 | **공개 교열기·색인·사례 = MVP 6사례(`public_mvp`)**. case-12 는 사례 페이지 단독 허용(`case_page_only_not_home_video`)이며 이번 앱 미포함. 그 외 예비(내부 검증·방법론 전용·미확인)는 공개 산출물 0건 |
| `/method` | 유지: 방법론·한계·정정 기록·실측 집계·공식 대조 현황·AI 사용 범위 |
| `/t/{claimId}` · `/t/{claimId}.json` | **신규**: 숫자 주장 하나의 주간 생존 기록 |
| `/my` | **신규**: 브라우저 localStorage ‘내 숫자 꼬리표’(Grok 제안 반영) |

## 5-2. URL·SEO 맵 v2.3 (정적 export 결과 107 페이지)

| 경로 | 렌더 | 페이지 수 | 목적 | title 예시 |
|---|---|---:|---|---|
| `/` | SSG | 1 | **꼬리까지 복사 인용 교열기** | `숫자꼬리 NumTrail — 숫자를 붙여넣으면 빠진 조건을 찾아 꼬리까지 복사합니다` |
| `/w/2026-12-27/cases/[caseId]` | SSG | 6 | MVP 6사례(불변) | `금호 솔루스 TA21 94,000원 — 규격·장착비·조회 시점이 없습니다 — 숫자꼬리` |
| `/q/[slug]` | SSG | 7 | 공개 질문 고유 주소 | `가성비 좋은 타이어는? — 숫자꼬리` |
| `/t/[claimId]` · `/t/[claimId].json` | SSG · 정적 JSON | 86 (+86 JSON) | 꼬리표 | `꼬리표 clm_4885d96a611b — 94,000원 (금호 솔루스 TA21)` |
| `/method` | SSG | 1 | 방법론·출처·한계·정정 | `방법론·출처·한계 — 숫자꼬리 NumTrail` |
| `/my` | SSG(client) | 1 | 내 숫자 꼬리표(localStorage) | `내 숫자 꼬리표 — 숫자꼬리` |
| `/sitemap.xml` · `/robots.txt` | 정적 | 2 | noindex 없음 · 47.3 제외 | — |

- 모든 페이지: 첫 HTML에 본문·출처·측정 주 포함(SSG), 페이지별 `title`·`description`·canonical, 푸터에 스냅샷 버전·측정 주·출처 표기.
- `출처: GenRank.com` 텍스트를 마스트헤드·푸터·각 숫자 옆 `SourceLine`에 **텍스트로** 표기.
- `/numbers/[key]` · `/board` 경로는 만들지 않음(404).
- `sitemap.xml`: 정적 102 URL(`/`·`/method`·`/my`·사례 6·질문 7·꼬리표 86) — 숨긴 사례 0.

## 5-3. MVP 카드 6개 v2.3 (한 숫자·한 인용·한 행동 — “다릅니다”·↔·판정 0건)

| MVP | 사례 ID | headline | key_number | 원문에 없는 조건(체크리스트) | 공개 |
|---:|---|---|---|---|---|
| 1 | `case-03-tire-ta21` | **금호 솔루스 TA21 94,000원 — 규격·장착비·조회 시점이 없습니다** | 94,000원 수준 (Naver AI Briefing) | 타이어 규격·장착비 포함 여부·조회 시점 | public_mvp |
| 2 | `case-05-one-room-moving-average` | **원룸 이사 '평균' 5만 3천 원 — '단순 용달' 기준이고 작업 범위·요일·거리가 없습니다** | 5만 3천 원 (GPT-6 Luna) | 작업 범위·요일·이동 거리·조회 시점 | public_mvp |
| 3 | `case-07-remodeling-per-pyeong` | **아파트 인테리어 '기본형' 평당 50~80만 원 — 등급·공사 범위·부가세 표기가 없습니다** | 50~80만 원 (Claude Haiku 5.5) | 등급·공사 범위·샷시·부가세·기준 시점 | public_mvp |
| 4 | `case-08-postpartum-averages` | **산후조리원 2주 '전국 평균' 약 371만 원 — 모집단 정의와 조사 시점이 적혀 있지 않습니다** | 약 371만 원 (Naver AI Briefing) | 조사 시점·모집단 정의 | public_mvp |
| 5 | `case-09-sdme-median-average` | **스드메 전국 중간값 300만 원 — GPT-6 Luna가 한국소비자원 참가격을 인용한 2026년 9월 값입니다** | 300만 원 (GPT-6 Luna) | 없음(5필드 원문 복원) · 공식 원자료 미대조 | public_mvp |
| 6 | `case-10-air-purifier-clean-area` | **샤오미 스마트 공기청정기 4 컴팩트 '사용면적' 48㎡ — 측정 기준·시험 조건이 적혀 있지 않습니다** | 48㎡ (Naver AI Tab) | 측정 기준(사용면적의 정의·시험 조건)·기준 시점 | public_mvp |

- `key_number.raw`에서 `↔` 제거. `quick_picks` 제목 = MVP headline, 칩 라벨 = 질문 문구.
- 카드 #6 제목·부제에서 “출처가 없습니다” 삭제 → “측정 기준·시험 조건이 적혀 있지 않습니다. 이 답변에는 인용 번호 [1]이 있으나, 이 숫자와 연결된 출처인지는 확인하지 못했습니다.”
- 카드 #4 부제: “답변의 인용 목록은 있으나 이 숫자의 출처는 표에 표시되지 않았습니다.”
- `public_visibility`: 위 MVP 6=`public_mvp` · case-01=`internal_only` · case-02=`method_only` · case-04·case-06=`hidden_until_launch`(**2건**) · case-11=`hidden_until_official_check` · case-12=`case_page_only_not_home_video`.

## 5-4. 디자인 톤 v2.3 (실구현)

- 순백/미니멀 에디토리얼: `--ink #0c0d0e` · `--accent #1447c7` · hairline borders · 각진 2px 라디얼. Pretendard 로컬 woff2(2.0MB) + `font-variant-numeric: tabular-nums`.
- 첫 화면 3요소: ① 큰 제목 + 한 줄 설명 ② 빈 입력칸 + [교열하기 →] + 예시 칩 4 ③ 결과 첫 줄 = **교열 문장 + [꼬리까지 복사]**.
- ‘떨어지는 숫자’ 선반(점선 빨강), ‘꼬리표’ 링크(siteUrl 로 조립), 상태 배지(exact 초록·partial 주황·ambiguous 파랑·no_match 빨강).
- 반응형: 1280px 데스크톱 7:4 2열 · 390px 모바일 1열(가로 넘침 0 확인).
- 토스트: **“출처와 꼬리표 링크가 포함된 문장을 복사했습니다.”** — 복사 성공 외의 유효성 주장 없음.

---

# 6. 47.3점 사례 — 공개 UI 제외 확정 (internal_only · 색인에서도 제외)

## 6-1. 확인된 사실 / 미확인

| 주장 | 상태 |
|---|---|
| 정시 운항률 질문 답변(Naver AI Briefing)에 “GenRank.com의 2026년 12월 20일 기준 순위에서는 아에로멕시코가 47.3점으로 가장 높은 점수를 기록했으며, 제주항공과 에어부산이 뒤를 이었습니다.[1]” 문장이 있다 | **확인**(response_text 원문) |
| AI가 47.3을 ‘점’으로 적었고 GenRank.com 순위라고 출처를 밝혔다 | **확인** |
| AI가 “47.3%”라고 잘못 적었다 | **사실 아님** |
| 2026-12-20 에디션에서 아에로멕시코 47.3점·1위 | **미확인**(캐시에 없음) |
| 실제 사용자가 이 숫자를 정시율로 오인했다 | **실증 없음** |

## 6-2. v2.3 결정: 공개 UI·검색 색인 제외 확정 (`internal_only`)

- 2026-12-20 에디션 원자료를 확인하기 전까지 case-01을 공개 페이지·**검색 색인**·sitemap·OG·영상·소개 글 어디에도 노출하지 않습니다.
- 공개 색인 `public_index_v2_3.json`·앱 번들 `src/data/*`·`out/`·sitemap 에서 **완전 제외**. `47.3`·`travel-airlines`·`health-mental`·`wedding-venues` 고정문자 grep **0건**. `47.3점` 입력 → `no_match`.
- 판정 2개 분리: ① GenRank 순위 주장(47.3점·아에로멕시코 1위)이 2026-12-20 원자료에서 재현되는지 ② 이 숫자를 항공사 정시 운항률의 근거로 쓸 수 있는지(아니오 — GenRank 순위 점수).

## 6-5. 복귀 조건 (case-01 status_note 가 가리키는 절)

- **복귀 조건**: 12/28 첫 배치에서 `/questions/travel-airlines-best-general/results?language=ko&week=2026-12-20` · `/categories/services-travel-airlines/rankings?language=ko&week=2026-12-20` 을 확인해 47.3점·아에로멕시코 1위가 재현되면 사례 본문 카피만 확정(어느 순위인지 명시). 히어로 복귀는 없음(첫 화면은 꼬리까지 복사 교열기).
- 재현되지 않으면 “AI가 적은 47.3점을 원자료에서 확인하지 못했습니다”로 바꾸고 내부 기록만 남깁니다.
- 그때까지 공개 색인·앱·sitemap·영상에 넣지 않습니다.

---

# 7. GenRank.com 인용 31회 — /method 한 줄

- 표본 43문항·258답변 citations[] **1,262건** 중 genrank.com **31회(2.46%)** · 도메인 5위. 표면: Naver AI Briefing 27 + Naver AI Tab 4. 경로: 질문 `/q/` 19 · 브랜드 `/e/` 11 · 뉴스룸 `/newsroom/` 1. 등장 질문 43개 중 18개.
- **표기 규칙**: “표본 43문항의 citations[] 1,262건 중 GenRank.com 링크가 31회(2.46%) 포함됨”처럼 건조한 사실만. ‘오염’·‘베낀다’·‘왜곡’ 같은 인과·왜곡 단정 금지.
- **노출 위치**: `/method` 한 줄 + 소개 글에만. 사례 페이지를 만들지 않습니다(case-02-citation-count 는 `method_only`, `citation_frequency_stats` 만 보존).

---

# 8. 인용 상태 4단계 · 5필드 단일 정의 · 판정 순서 · 공개 발췌

## 8-1. `citation_status` 4단계 (v2.1 강화 유지 · v2.3 부재 규칙 추가)

| 상태 | 정의 | 화면 표시 | 공개 86 claim |
|---|---|---|---:|
| `direct_confirmed` | 문장 안 출처 URL 직접 표기 + 같은 답변 citations[] 같은 경로 URL + 범위 초과 `[n]` 없음(또는 human_reviewed) | “이 문장의 출처: URL” | **0** |
| `unresolved` | 문장에 출처명·`[n]` 이 있으나 문장↔URL 직접 연결 미확인 | “원출처 연결 미확인” · “인용 번호 [n]이 있으나, 이 숫자와 연결된 출처인지는 확인하지 못했습니다.” | **17** |
| `answer_level` | 답변 전체 인용 목록에는 있으나 문장 단위 표지 없음/범위 초과 강등 | “이 답변의 인용 목록” · “이 답변의 인용 목록은 있으나 이 숫자의 출처는 문장에 표시되지 않았습니다.” | **69** |
| `none` | citations[] 빈 배열 | “이 답변은 인용 URL을 반환하지 않았습니다” | **0** (MVP 6사례 57조각 중 1건은 c07-q11 clarify — 숫자 claim 아님) |

- 전체 112개 인용 조각 분포(12사례): `answer_level 89` · `unresolved 19` · `direct_confirmed 1`(예비 c06-q06) · `none 3`. MVP 6사례 57조각: `answer_level 42` · `unresolved 14` · `none 1` · `direct_confirmed 0`.
- **부재 규칙(v2.3)**: `citationStatus !== 'none'` 이면 “출처는 … 적혀 있지 않습니다”·“출처가 없습니다” **빌드 실패**. 부재 문장에는 `absenceScope: quote | response`. 조건 부재(“…은 이 답변에 적혀 있지 않습니다”)는 `response`, 숫자 출처 부재는 `quote`.
- `retrieval_provenance`(`genrank_api_v2_snapshot`) · `citation_status` · `official_source_check` 는 별도 필드. 합쳐서 “검증 완료”라고 하지 않습니다.

## 8-2. 5필드 단일 정의 (구조화 v2.3)

| # | 필드 | 내용 | 예(case-03 타이어) |
|---:|---|---|---|
| 1 | `target` | 대상 식별자 + 세부 모델·규격·트림 | `{value:"금호 솔루스 TA21", status:"stated"}` (규격 205/55R16 은 `spec_tokens` 로 분리) |
| 2 | `metric` | 지표 정의 + 통계량 종류 | `{value:"가격대 (개당) — 통계량 종류 불명", status:"stated"}` |
| 3 | `unit_denominator` | 정규화 단위 + 분모(개당·2주·평당) | `{value:"원/개", status:"stated"}` |
| 4 | `as_of` | 자료 기준일·기준월·조사 시점 (측정 주 2026-12-27과 별개) | `{value:null, status:"missing"}` |
| 5 | `population` | 모집단·비교 범위(전국·서울·민간·공공·검색 상품…) | `{value:null, status:"missing"}` |

- 모든 사례 `comparison.normalization_5_fields` 키는 정확히 `target`·`metric`·`unit_denominator`·`as_of`·`population` 5개이며 값은 `{value, status}`. `missing_fields` 도 5필드 이름만. 205/55R16 같은 규격은 `spec_tokens` 로 분리해 `target`/`population` 에 중복 기재하지 않습니다(3차 QA 지적 ⑪).
- v2.1 화면의 ‘단위·대상·기간·범위·기준’은 폐기. ‘2주 이용 기간’은 `unit_denominator`, ‘기준 시점’은 `as_of`.

## 8-3. 판정 순서·상태 (12사례 · v2.3 재분류)

```text
1 target_mismatch        대상이 다름
2 metric_mismatch        지표·통계량 종류가 확인된 불일치 → confirmed_mismatch
3 condition_missing      필수 필드(as_of·population·단위/분모·규격)가 비어 비교 보류 → insufficient_evidence
4 population_mismatch    모집단·범위가 확인된 불일치
5 time_mismatch          기준 시점이 확인된 불일치
6 same_basis_confirmed   5필드 모두 동일 확인 → 이때만 차이 계산
```

- **v2.3 재분류**: case-08 `condition_missing` · case-09 `metric_mismatch` · **case-10 `condition_missing` / `insufficient_evidence`** — ‘사용면적’ vs ‘적정 청정 공간’은 표현 차이만 확인된 것이라 공식 정의 대조 전에는 확정 불일치로 보지 않습니다(3차 QA ⑫). case-11 `condition_missing`.
- 분포(12사례): `condition_missing 8`(03·05·06·07·08·10·11·12) · `metric_mismatch 3`(01·04·09) · `aggregate_not_comparison 1`(02). `evidence_class`: `insufficient_evidence 8` · `confirmed_mismatch 3` · `not_comparison 1`. `same_basis_confirmed` 0건.
- `condition_missing`·`metric_mismatch` 에서 배수·차이·우열 계산·표시 0건(`ratio`/`diff`/`gap` 필드 0).

## 8-4. `quote`(증거) vs `public_excerpt`(공개 ≤120자) vs `fragment_kind`

| 필드 | 정의 | 상한 |
|---|---|---|
| `quote` | 원문 response_text 의 정확한 부분 문자열(검증용 증거). 저장소 사례 JSON·근거 원문 접힘에만 | 없음 — 최대 174자(c03-q01), 120자 초과 7개 |
| `public_excerpt` | 공개 카드·공개 스키마·복사문에 쓰는 발췌. quote 의 substring | **≤120자 (112/112)** |
| `fragment_kind` | `number_claim`(숫자 주장 조각) = public_excerpt 에 숫자 raw 포함 필수 / `supporting_evidence`(표 머리글·설명문) = 숫자 raw 없어도 됨 | number_claim 93 · supporting_evidence 19 (MVP 57조각: 51·6) |

- c03-q03b(“| … | 가격대 (개당) |”) · c01-q03(설명문)처럼 숫자 raw 가 없는 보조 근거 조각을 분리해 “public_excerpt 112개 전부 숫자 raw 포함” 주장을 철회했습니다.

## 8-5. 명칭·숫자 통일

| 항목 | v2.3 단일 기준 |
|---|---|
| 서비스명 | **숫자꼬리 / NumTrail** |
| 카테고리 수 | **전체 657개 · 순위(leaders) 보유 561개 · 미보유 96개** |
| 표본 | 43문항(수치 토큰 있는 질문 41개) · 258답변 · 1,262인용 · 고유 도메인 478개 · GenRank.com 31회(2.46%) |
| 사례 ID | **case-02-citation-count · case-03-tire-ta21 · case-04-spicy-ramen** (영문 잔재 0건) |
| 공식 대조 순위 | **1 스드메 → 2 공기청정기 → 3 산후조리원** (문서·JSON·app 단일) |
| 판세 | **공개 목록 271편, 점수 분포 파싱 270편(구간 합 270: 1+8+17+14+33+27+36+39+22+73)** — 통과자 수로 단정하지 않음 |
| 제출일 | **1차 제출 2027-01-05(화) 22:00** · 최종 1/11(월) 23:59 · 확산 집계 1/15(금) 18:00 |
| 0콜 지표 명칭 | **조건 관련 키워드 동시 검출률 — 보조 지표** (17/1,256=1.4% · 문단 104/1,256=8.3% · 금액 7/345=2.0%) |
| 꼬리표 상태 | 6종: present·value_changed·conditions_changed·not_found·ambiguous·not_checked |
| 조건 상태 | 5종: source_restored·user_provided·officially_verified·unknown·not_applicable |
| 토스트 | “출처와 꼬리표 링크가 포함된 문장을 복사했습니다.” |

## 8-6. 범위 — MVP 6 + 예비 6(공개 가시성)

| 구분 | 사례 | 공개 가시성 |
|---|---|---|
| **MVP 6** | case-03 타이어 · case-05 원룸 이사 · case-07 인테리어 · case-08 산후조리원 · case-09 스드메 · case-10 공기청정기 | `public_mvp` — 교열기·색인·사례 페이지·앱·영상 |
| 예비 | case-01 항공사 47.3점 | **`internal_only`** — 공개 UI·검색 색인 제외 확정 |
| | case-02 인용 31회 집계 | `method_only` — `/method` 한 줄, 사례 페이지 없음 |
| | case-04 매운 라면 | `hidden_until_launch` |
| | case-06 캐스퍼·레이 EV | `hidden_until_launch` |
| | case-11 심리상담 바우처 | `hidden_until_official_check` |
| | case-12 웨딩홀 제이오스티엘 | `case_page_only_not_home_video` (사례 페이지 단독 허용 · 이번 앱 미포함) |

- 지원 품목 6개, 공개 질문 7개, 공개 claim 86개. “전체 6,551문항을 자동 교열한다”는 인상 금지 — `no_match` 문구에 지원 범위 명시.

---

# 9. 아키텍처 v2.3 — 정적 JSON 스냅샷 + 주 1회 GitHub Actions + 공개 전용 빌드

## 9-1. 삭제한 것 (v2.1 계승)

| v2 구성요소 | v2.3 | 이유 |
|---|---|---|
| 라이브 프록시 엔드포인트 | **삭제** | 주 1회 갱신·주 단위 스냅샷이면 상시 프록시 불필요 |
| 전역 공유 카운터(Redis/KV)·예산 하드리밋 | **삭제** | 서버 없음 · 배포 비용 0 · 어뷰징 표면 0 |
| `Retry-After` 전역 회로차단·동시 요청 잠금 | **삭제** | 상시 호출 없음. 수집 스크립트 안에서만 429/Retry-After 정책 |
| `response_text` 전문 반환 스키마 `mode: live` | **삭제** — `mode: "snapshot"`/`"previous_week"` | 실시간처럼 보이게 하지 않음 |
| 쿼터 한도 단정 문구 | **삭제** | 한 주 약 9~10콜로 부하가 낮을 뿐, 분당 한도·429·Retry-After·부분 실패 정책을 명시 |

## 9-2. 남긴 것 / 새 구조 (실제 구현)

```text
GitHub Actions (주 1회, 월요일 03:00 KST = 일요일 18:00 UTC · workflow_dispatch 수동 1회)
  └─ scripts/fetch_snapshot.mjs
     ① /runs 1콜로 새 주 완료 확인
     ② 공개 질문 7~8개 GET /questions/{slug}/results?language=ko&week=YYYY-MM-DD
     ③ 응답 SHA-256(response_sha256) · measured_at · week_start · methodology_version · citations 도메인 manifest
     ④ 호출 간격 1.2초 · 429 Retry-After 대기(최대 60초)·재시도 3회 · 5xx 2회
     ⑤ 어느 질문이라도 실패 → 부분 결과 커밋 금지(non-zero) → 직전 주 스냅샷 유지
  └─ build_numtrail_v2_3.py (원문 대조·문자열 substring·span·앵커·금지어 assert)
  └─ npm test (103) · npm run check:privacy · npm run build (static export 107 페이지)
  └─ data/snapshots/{week}/manifest.json · public_excerpts.json · public/t/{claimId}.json · src/data/*.json 커밋
  └─ GitHub Pages 정적 배포 (서버 상시 프로세스 0 · 비용 0)
사이트: 정적 HTML/JSON만 — 서버 API 0 · 브라우저 번들에 키 0
```

- **키는 GitHub Actions Secret(`GENRANK_KEY`)에만** 둡니다. 로그·manifest·화면에 인증 헤더·키를 남기지 않습니다(응답 헤더의 한도 수치만 기록).
- **쿼터 정직 표기**: 한 주 수집은 질문 수 + `/runs` 1~2콜(약 9~10콜)로 부하가 낮지만 쿼터 위험 없음이라고 단정하지 않습니다. 분당 한도·429·`Retry-After`·수집 중 측정 주 변경·일부 실패 시 새 스냅샷 배포 금지 정책을 수집 스크립트와 workflow 에 구현했습니다.
- **1/19 이후**: 주간 수집 중지 + 키 폐기. “마지막 확인: 2027-01-17 측정 주 주간 추적 종료 — 이후 답변에서의 존재 여부는 확인하지 않습니다.” 2027-01-17 주가 마지막 수집분(1/18 월요일 실행)입니다.
- **1/10(일) 주차 반영**: Actions 는 월요일 실행이므로 1/11 마감 전 1/10 주차 반영은 `workflow_dispatch` 로 일요일 1회 수동 실행합니다.

## 9-3. 공개 데이터 계약 (정적 스냅샷 스키마 · `schema_v2_3.json` 단일 기준)

```ts
type PublicClaim = {
  claimId: string;            // 기존 86개: clm_ + sha256(questionId|modelId|metric|value|unitDenominator|quoteSpan)[:12] · 새 trackingKey: clm_ + sha256(trackingKeyCanonical|firstSeenWeek)[:12] (tail_registry.json)
  evidenceId: string;         // 인용 조각 ID (문장 하나에 하나)
  quoteId: string;
  caseId: string;
  questionSlug: string; questionText: string; questionId: string; genrankQuestionUrl: string;
  aiSurface: string; modelId: string; measuredAt: string; measuredWeek: string; methodologyVersion: string;
  responseId: string; responseHash: string;
  rawNumber: string; normalizedValue: number | null; min: number | null; max: number | null;
  unit: string; unitDenominator: string; valueKey: string;
  target: string; targetAliases: string[]; targetGeneric: string[];
  metric: string; metricClass: string; metricKey: string; metricAliases: string[];
  populationLabel: string | null; asOfLabel: string | null; spec: string | null;
  publicExcerpt: string;      // ≤120자, quote substring
  visibility: "public";       // 공개 색인 = public_mvp 6품목만
  citationStatus: "direct_confirmed" | "answer_level" | "unresolved" | "none";
  officialSourceCheck: "not_performed" | "verified_match" | "verified_difference" | "not_found";
  valueSpan: { start: number; end: number };
  quoteSpan: { start: number; end: number };
  sourceConditions: string[]; missingConditions: string[]; checklist: string[]; conditionStatus: string;
  evidenceAnchors: EvidenceAnchor[];
  sentenceCore: string; conditionAbsenceSentence: string; officialNote: string; citationSentence: string;
  citationAbsenceScope: "quote" | "response" | null;
  sourceLine: string; tailPath: string; /* "/t/{claimId}/" 경로만 — 절대주소는 siteUrl() */ copySentence: string; trackingKeyCanonical?: string;
  absenceStatements: { text: string; scope: "quote" | "response" }[];
};
```

**v2.3 예시(94,000원 — 55,000원 조건을 붙이지 않는다). 앵커 4개 전부 필수 필드(responseId·quoteId·start·end·text·role·relation·responseHash·table)와 전체 해시를 적는다. `tailPath` 만 저장하고 절대주소는 `siteUrl()` 로 조립한다.**

```json
{
  "claimId": "clm_4885d96a611b",
  "evidenceId": "c03-q03",
  "questionSlug": "tires-offer-value-price-ko",
  "aiSurface": "Naver AI Briefing",
  "measuredAt": "2026-12-27 00:22:40 KST",
  "responseId": "tires-offer-value-price-ko:serpapi/naver-ai-overview:2026-12-27",
  "responseHash": "cbd402e768b73d8be0fbdeff8985042734cf1d13875baf87d3f342100eef6b17",
  "rawNumber": "94,000원",
  "target": "금호 솔루스 TA21",
  "metric": "가격대 (개당)",
  "unitDenominator": "원/개",
  "publicExcerpt": "| 금호타이어 | 솔루스 TA21 | 경제적이며 승차감과 정숙성 고려, 실속형 사계절 타이어 | 94,000원 수준 |",
  "visibility": "public",
  "citationStatus": "answer_level",
  "officialSourceCheck": "not_performed",
  "sourceConditions": ["대상(target): 금호 솔루스 TA21", "지표(metric): 가격대 (개당)", "단위·분모(unit_denominator): 원/개"],
  "missingConditions": ["기준 시점(as_of)", "범위·모집단(population)"],
  "evidenceAnchors": [
    {"responseId": "tires-offer-value-price-ko:serpapi/naver-ai-overview:2026-12-27", "quoteId": "c03-q03", "start": 155, "end": 171, "text": "금호타이어 | 솔루스 TA21", "role": "target", "relation": "same_row", "responseHash": "cbd402e768b73d8be0fbdeff8985042734cf1d13875baf87d3f342100eef6b17", "table": {"tableId": "tbl_c03-q03b", "headerQuoteId": "c03-q03b", "rowIndex": 0, "colIndex": 3, "colHeader": "가격대 (개당)", "rowFirstCell": "금호타이어"}},
    {"responseId": "tires-offer-value-price-ko:serpapi/naver-ai-overview:2026-12-27", "quoteId": "c03-q03b", "start": 124, "end": 132, "text": "가격대 (개당)", "role": "metric", "relation": "table_header", "responseHash": "cbd402e768b73d8be0fbdeff8985042734cf1d13875baf87d3f342100eef6b17", "table": {"tableId": "tbl_c03-q03b", "headerQuoteId": "c03-q03b", "rowIndex": 0, "colIndex": 3, "colHeader": "가격대 (개당)", "rowFirstCell": "금호타이어"}},
    {"responseId": "tires-offer-value-price-ko:serpapi/naver-ai-overview:2026-12-27", "quoteId": "c03-q03b", "start": 129, "end": 131, "text": "개당", "role": "unit_denominator", "relation": "table_header", "responseHash": "cbd402e768b73d8be0fbdeff8985042734cf1d13875baf87d3f342100eef6b17", "table": {"tableId": "tbl_c03-q03b", "headerQuoteId": "c03-q03b", "rowIndex": 0, "colIndex": 3, "colHeader": "가격대 (개당)", "rowFirstCell": "금호타이어"}},
    {"responseId": "tires-offer-value-price-ko:serpapi/naver-ai-overview:2026-12-27", "quoteId": "c03-q03", "start": 207, "end": 214, "text": "94,000원", "role": "unit_denominator", "relation": "same_row", "responseHash": "cbd402e768b73d8be0fbdeff8985042734cf1d13875baf87d3f342100eef6b17", "table": {"tableId": "tbl_c03-q03b", "headerQuoteId": "c03-q03b", "rowIndex": 0, "colIndex": 3, "colHeader": "가격대 (개당)", "rowFirstCell": "금호타이어"}}
  ],
  "tailPath": "/t/clm_4885d96a611b/",
  "copySentence": "Naver AI Briefing은 2026-12-27 답변에서 … (출처: GenRank.com · 질문 「가성비 좋은 타이어는?」 · 2026-12-27 주 · 방법론 7.3 · https://www.genrank.com/ko-kr/q/tires-offer-value-price-ko · 꼬리표: /t/clm_4885d96a611b/)"
}
```

- **반환·저장 금지**: `response_text` 전문, 전체 인용 URL 덤프, `entities`, `cells_4w`, 순위·전체 질문 목록, 원본 캐시 다운로드 링크. 응답 전문은 공개 산출물·앱 번들·정적 JSON 어디에도 없습니다.
- **구 계획의 `source-manifest.json` 자리**: v2.3 `manifest.json` 이 그 역할을 한다.
- **폴백**: 이번 주 스냅샷 없음 → `mode: "previous_week"` + 배지 `이전 주 저장본 · 2026-12-20 주`.
- **라이선스 분리**: 코드 MIT, `data/` 답변 발췌는 **“출처: GenRank.com, MIT 대상 아님”** 표시.

## 9-4. 주간 수집 파이프라인 v2.5 (`resolve_week.mjs` · `fetch_snapshot.mjs` · `lib/observe.mjs` · `lib/tracking.mjs` · `update_weekly_tracking.mjs` · `weekly-snapshot.yml` · `deploy.yml`)

- **주 판별(하드코딩 없음)**: `node scripts/resolve_week.mjs` 가 `/runs?language=ko&scope=national&weeks=4` 를 읽어 현재 저장 주(`generated_for_week`)보다 나중의 **완료된** 주 중 최신을 고릅니다. 새 완료 주가 없으면 `week=` 빈 값 → 워크플로가 수집·커밋·배포를 건너뜁니다.
- **수집(절·셀 단위 관측)**: `node scripts/fetch_snapshot.mjs --week "$WEEK" --slugs-file data/support-slugs.json` — `/runs` 에서 주 완료 확인, `week_start` 불일치 exit 5, `X-GenRank-Stale` 비정상 exit 4, 429/Retry-After 정책. 응답마다 `scripts/lib/observe.mjs` `observeResponse()` 로 꼬리표별 관측을 만듭니다:
  - 응답 전체 문자열 검사 금지 — 대상 이름과 숫자+단위가 **같은 문장(절) 또는 같은 표 행(셀)** 안에 있을 때만 strong, alias 문장에 같은 단위 숫자가 없을 때만 앞뒤 2문장 weak.
  - **절·셀 귀속**: 쉼표·세미콜론·연결어미로 나눈 절 안에서 `다른 제품·타 제품·~과 달리`, 같은 질문 다른 제품 별칭, 다른 지표 어휘(장착비·배송비·사용면적 등), 원문 표 열과 다른 모집단(서울 vs 전국)이 있는 숫자는 버린다. 표는 **머리글의 같은 열**만 보고, 캡션(제목 줄)에 대상이 있으면 행에 대상명이 없어도 본다. 부정된 값(`94,000원이 아니라 110,000원`)·다음 문장의 부정(`사실이 아닙니다`)은 기대 값으로 보지 않는다.
  - **조건은 값이 있는 문장·표 열(머리글 포함)에서만** 확인한다 — 다른 문장의 '전국 기준'을 끌어와 present 로 오판하지 않는다.
  - 응답 누락·status 실패는 `responseStatus: missing|failed` → `not_checked`. status 가 failed·error·unavailable·timeout 이면 **텍스트가 남아 있어도 ok 로 기록하지 않는다**.
  - 관측에는 `evidence`(rawNumber·값·단위·≤120자 발췌·excerptSpan·sentenceSpan·quoteSpan·valueSpan·앵커(target·unit_denominator)·responseHash·quoteId·citationStatus·relation)가 들어갑니다. 원문 전문은 저장하지 않습니다. `--fixture` 로 네트워크 없이 같은 경로를 검증합니다.
- **저장소 안 재빌드**: `python3 contract/build_numtrail_v2_7.py` — 기준 주(2026-12-27) 색인·꼬리표를 다시 만들고 `tail_registry.json` 의 86 claimId 를 보존합니다(입력은 `contract/` 안의 v2.4 보존 파일).
- **주간 추적(멱등 재적용)**: `node scripts/update_weekly_tracking.mjs --week "$WEEK"` — `data/snapshots/*/observed_claims.json` 을 **주 순서로 전부 다시 적용**합니다. `applyWeek()` 는 관측이 null(그 주 미수집)→`not_checked`(source=not_collected), 빈 배열→`not_checked`(빈 관측), trackingKey 없음→`not_checked`(response_missing), responseStatus≠ok→`not_checked`, 대상 미등장→`not_found`, 값 일치→`present`(조건 라벨이 그 문장에서 사라졌으면 `conditions_changed`), 다른 값 1개→`value_changed`, 2개 이상→`ambiguous`. `weeks[]` 에 `evidence`·`source`·`missingConditions` 를 남기고 과거 주를 지우지 않습니다. 이어서 `updateIndexFromTags()` 가 꼬리표의 최신 해석 주 evidence 로 공개 색인 claim 을 다시 만듭니다. **확인되지 않은 조건은 승계하지 않습니다** — 해당 `populationLabel`/`asOfLabel`/`spec` 을 null 로 하고 `sourceConditions` 에서 제거하며 `missingConditions` 에 '(이번 주 응답에서 확인되지 않음)'을 넣고 `conditionStatus=condition_missing` 으로 둡니다. `sentenceCore` 는 확인되지 않은 모집단·시점·규격 라벨을 지표 문구에서 빼고 쓰며, `conditionAbsenceSentence` 는 새 주 응답 기준으로 다시 만듭니다(빈 문자열로 지우지 않는다). `firstMeasuredWeek`·`firstEvidenceId` 보존, claimId·tailPath 불변. 꼬리표의 `claimSnapshot`(최초 인용)은 바뀌지 않습니다.
- **검증·가드(CI 순서: 테스트 → 빌드 → verify)**: `npm test` → `npm run check:privacy`(토큰 목록은 `PRIVATE_TOKENS` Secret 또는 `.local/privacy_tokens.json` · 없으면 exit 1) → `node scripts/check_public_repo.mjs`(미추적 새 파일 포함) → `NEXT_PUBLIC_SITE_URL`(`vars.SITE_URL`) 비면 실패 → `npm run build`(basePath·자리표시 가드) → `python3 contract/verify_v2_7.py` → `git add data/snapshots public/t src/data` 후 `check_public_repo.mjs` 재검사 → 통과 시에만 커밋 → Pages 배포. `deploy.yml` 도 main 푸시마다 같은 순서(테스트→privacy→public→build→verify)로 검증·배포합니다.
- **2주+3주 합성 E2E**(`scripts/e2e_weekly.mjs`): 임시 폴더 복사본에서 합성 응답 fixture 로 주 2(2027-01-03)·주 3(2027-01-10)을 실제 파이프라인으로 돌리고, 갱신 뒤 **npm test · check:privacy · check_public_repo · npm run build · contract/verify_v2_7.py** 까지 두 번 확인합니다(단위 테스트는 기준 주 fixture `tests/fixtures/base_*` 를 읽어 주간 갱신 뒤에도 흔들리지 않는다). 출력 `docs/e2e_weekly_output.txt`.
- **현재 상태(정직)**: 실제 측정 주 1개(2026-12-27)뿐이라 화면은 「측정 시점 고정 기록」(`weekly_tracking.status=single_week_measured`, `week_count=1`).

## 9-5. 1/19 이후 · 요금·약관

- 1/19 이후: Actions 중지 + 키 폐기. 사이트는 저장된 스냅샷 + 꼬리표의 마지막 상태만 표시.
- 정적 호스팅(GitHub Pages 등) 비용 0. 상금 공모전 출품이 호스팅 약관에 부합하는지 배포 전 공식 문서로 확인.

---

# 10. 구현·재현 증거 · 공식 원출처 대조 · 정정 기록

## 10-1. 저장소 구조·증거 파일 (v2.5 실제)

```text
downloads/genrank_2027/
├─ numtrail_plan_v2_7.md · numtrail_cases_v2_7.json · public_index_v2_7.json · schema_v2_7.json · public_cases_v2_7.json
├─ build_numtrail_v2_7.py · verify_v2_7.py · verify_v2_7_output.txt
├─ _v2_4_backup/ · _v2_3_backup/ · _v2_2_backup/     # 이전 판 원본 보존
├─ qa_code_v6/ · qa_code_v7/                         # 6차 QA 보고서·원문 / v2.5 재QA 투입 준비물
├─ numtrail_app/                                     # Next.js 15.5.31 · React 19 · TypeScript 5.9 (정적 export · v0.2.5)
│  ├─ src/app/                                       # / · /t/[claimId] · /w/[week]/cases/[caseId] · /q/[slug] · /method · /my · sitemap · robots
│  ├─ src/components/EditorApp.tsx · CopyButton.tsx · ClaimCopyBlock.tsx
│  ├─ src/lib/schema.ts · normalize.ts · clause.ts · matcher.ts · editor.ts · labels.ts · site.ts
│  ├─ src/data/public_index_v2_7.json · public_cases_v2_7.json · tail_registry.json · tail_status_v2_7.json
│  ├─ public/t/{claimId}.json (86) · public/og.png · public/fonts/PretendardVariable.woff2
│  ├─ tests/matcher.test.ts · editor.test.ts · schema.test.ts · tracking.test.ts · observe.test.ts   # vitest 241 PASS
│  ├─ tests/fixtures/base_public_index_v2_7.json · base_public_cases_v2_7.json · base_tail_tags_v2_7.json · base_tail_registry_v2_7.json
│  ├─ scripts/fetch_snapshot.mjs · resolve_week.mjs · update_weekly_tracking.mjs · lib/observe.mjs · lib/tracking.mjs · lib/privacy_tokens.mjs
│  ├─ scripts/e2e_weekly.mjs · screenshots.mjs · check_privacy.mjs · check_public_repo.mjs · check_build_output.mjs
│  ├─ .local/privacy_tokens.json                     # gitignore(미추적) — 개인정보 토큰 목록(코드에 없음)
│  ├─ data/support-slugs.json · data/snapshots/ (주간 수집 산출 위치)
│  ├─ .github/workflows/weekly-snapshot.yml · deploy.yml   # CI 순서: 테스트 → privacy → public → build → verify
│  ├─ contract/  (schema_v2_7.json · build_numtrail_v2_7.py · verify_v2_7.py · numtrail_plan_v2_7.md · 해시 fixture public_evidence_fixtures.json · v2.4 이하 입력 — api_scan/ 없음 · 개인정보 토큰 목록 없음)
│  ├─ docs/screenshots/ (19장 + report.json + numtrail_flow.gif) · docs/test_output.txt · docs/build_output.txt · docs/ui_check_output.txt · docs/privacy_output.txt · docs/e2e_weekly_output.txt
│  ├─ docs/data-provenance.md · docs/official-source-checks.md
│  ├─ CHANGELOG.md · LICENSE · README.md
│  └─ out/                                           # 정적 export 107 페이지 (로컬 빌드 산출물)
└─ 원본(보존): v1·v2·v2.1·v2.2·v2.3·v2.4 파일 덮어쓰지 않음
```

## 10-2. 재현 사슬

```text
GenRank API GET /questions/{slug}/results (주 1회 scripts/fetch_snapshot.mjs · Actions Secret)
  → 응답 원문 SHA-256 + measured_at · week_start · methodology_version (manifest)
  → scripts/lib/observe.mjs: 절·셀 단위 관측(같은 문장·표 열 대상+값) → evidence(≤120자 발췌·span·앵커·responseHash) · data/snapshots/{week}/observed_claims.json
  → 응답 원문 전문은 저장하지 않음(값·발췌·해시만)
  → contract/build_numtrail_v2_7.py → 기준 주 색인(공개 86 · 사례 12 · schema) → scripts/update_weekly_tracking.mjs 주 순서 재적용 → 꼬리표 weeks[]·색인 claim 갱신(확인되지 않은 조건 초기화)
  → claimId = clm_ + sha256(questionId|modelId|metric|value|unitDenominator|quoteSpan)[:12] (기존 86 보존 · tail_registry.json)
  → public_index_v2_7.json(공개 86) · numtrail_cases_v2_7.json(내부 12사례) · schema_v2_7.json
  → Next.js SSG out/ → 브라우저 로컬 매칭(0콜) · /t/{claimId} 정적 JSON
```

- 응답 원문 전문은 이용 조건상 비공개 → 제출 저장소에는 **응답·인용 SHA-256·길이 fixture(`contract/public_evidence_fixtures.json`)만** 있고, 원문 substring·`response_text[start:end]===text` 대조는 출품자 작업 폴더의 `verify_v2_7.py` full 모드에서 수행합니다.
- 개인정보·키 점검 토큰 목록은 **저장소에 없다** — 출품자 작업 폴더의 미추적 `.local/privacy_tokens.json`(gitignore) 또는 GitHub Actions Secret `PRIVATE_TOKENS` 에서만 읽습니다.

## 10-3. 자동 검증 (제출 커밋에 결과 포함)

| 검증 | 결과 | 증거 |
|---|---|---|
| 데이터 계약 `verify_v2_7.py` (full 모드 · 원문 대조) | ALL PASS (아래 §14) | `verify_v2_7_output.txt` · `numtrail_app/contract/verify_v2_7_output.txt` |
| 데이터 계약 `verify_v2_7.py` (fixture 모드 · 저장소 안) | ALL PASS | `numtrail_app/contract/verify_v2_7_output.txt` |
| 매칭·편집·스키마·추적·관측 테스트 `npm test` (vitest) | **187 / 187 PASS (5 파일)** — matcher 98 · editor 31 · schema 21 · tracking 11 · observe 26 | `numtrail_app/docs/test_output.txt` |
| 프로덕션 빌드 `npm run build` (output: export) | **에러 0 · 정적 페이지 107/107 · BUILD GUARD: PASS** | `numtrail_app/docs/build_output.txt` |
| 로컬 정적 서버 + Playwright 실화면 | **36 / 36 checks PASS · 스크린샷 19장 · 콘솔 오류 0** | `numtrail_app/docs/screenshots/` · `ui_check_output.txt` |
| 2주+3주 합성 E2E (`scripts/e2e_weekly.mjs`) | **E2E WEEKLY: PASS** — 주 2·주 3 · 갱신 뒤 npm test·privacy·public·build·verify ×2 · 멱등 | `numtrail_app/docs/e2e_weekly_output.txt` |
| 개인정보·키·숨긴 사례 토큰·응답 원문 grep | **PRIVACY CHECK: PASS** (private 0 · key 0 · email 0 · phone 0 · hidden 0 · response_text 0 · api_scan/results absent) | `numtrail_app/docs/privacy_output.txt` |
| 공개 저장소 점검 `check_public_repo.mjs` | PASS (미추적 새 파일 포함 · 토큰 출처만 출력) | `docs/privacy_output.txt` (요약) |

- **보증 범위(정직)**: PASS 는 내부 정합성(파일 존재·substring·span 일치·수치 일치·금지 문자열 부재·enum)을 보증하며 교열문 의미·귀속의 타당성, 공식 값 진위, GenRank 페이지 실시간 일치를 보증하지 않습니다.

## 10-4. 공식 원출처 대조 계획 (12/28 이후 실행 · 최소 2건 · **단일 우선순위**)

| 순위 | 대상 | 볼 공식 자료 | 채우려는 빈 조건 |
|---:|---|---|---|
| **1** | **case-09 스드메** | 한국소비자원 참가격 결혼서비스 가격(2026-08·2026-09) 조사 기준월·평균/중간값 정의·지역 | 기준월·통계량 정의·지역 범위 — 첫 화면 예시 칩(GPT-6 Luna 300만 원)의 문장을 뒷받침 |
| **2** | **case-10 공기청정기**(샤오미 스마트 공기청정기 4 컴팩트·위닉스 타워 프라임 플러스) | 제조사 공식 모델별 사양(국내 공식몰·스펙시트), 청정면적 정의(사용면적/적정 청정 공간 기준, 시험 조건) | 측정 기준·모델 세부·발행일 |
| 3(선택) | case-08 산후조리원 | 한국소비자원 산후조리원 이용료 조사(민간 일반실·공공 평균) | 모집단·조사 시점 |

- 현재 `official_source_check` 는 전부 **`not_performed` (0건)**. 화면 라벨은 “공식 원자료 미대조”. 공식 대조가 끝난 항목만 “공식 문서와 일치/차이” 표시.
- 기록 형식은 `numtrail_app/docs/official-source-checks.md` 에 표로 준비(문서명·발행 기관·기준일·확인일·URL·확인한 값·지표 정의·통계량·모집단·원 답변과의 차이·실패 시 “원자료 미발견”). 의료·복지 사례(case-11)는 대조 전 공개 제외(`hidden_until_official_check`).

## 10-5. 정정 기록(Changelog) 공개 구조

- **공개 대상**: 배포된 뒤 화면의 값·해석이 바뀐 기록만(`numtrail_app/CHANGELOG.md`). 공개 `/method` 에는 v2.3 정정(corr-13~20) 요약을 게시.
- **비공개(감사용)**: 초안 단계 정정은 `numtrail_cases_v2_3.json > meta.corrections` corr-01~20 으로 보존.
- **v2.3에서 추가한 정정(corr-13~20)**: ⑬ 자유 입력 판정 순서·기대값 ⑭ 사용자 입력 조건 분리 ⑮ claimId 분리·상태 6종 ⑯ EvidenceAnchor 위치·표 열 ⑰ 거짓 부재 단정 제거 ⑱ 공개 전용 색인 ⑲ 정합성 12건 ⑳ 보조 지표 강등·표현 정정.
- **재발 방지 테스트**: 94,000원에 205/55R16 금지 · 다른 응답 조건 병합 실패 · `condition_missing` 에서 배수 계산 throw · `direct_confirmed` 는 URL 직접 표기일 때만 · public_excerpt ≤120 · 교열문 단일 AI 표면 assert · citationStatus ≠ none 거짓 부재 throw · 47.3점 no_match · `same_sentence` 문장 경계 검사 · `table_header` 같은 열 검사.

## 10-6. 시연 증거 순서 (allowlist 모순 해소)

1. GitHub Actions 실행 로그(`weekly-snapshot.yml`): `/runs` 확인 1콜 → 공개 질문 `GET /questions/{slug}/results` 성공(인증 헤더·키 마스킹).
2. `data/snapshots/{week}/manifest.json` 의 `response_sha256`·`fetched_at_kst`·`week_start`·`methodology_version` — 새 주차 커밋 diff(`git show`).
3. 배포 화면 `/q/{slug}`(공개 질문)에서 2026-12-27 주 스냅샷 표시 → `[꼬리까지 복사]` → 토스트 → `/t/{claimId}`.
4. 같은 질문 GenRank 페이지(`/ko-kr/q/{slug}`)와 대조 → `출처: GenRank.com`·측정 주·방법론 표시 확인.
5. 새 주차 반영 후 `/t/{claimId}` 상태(`present`/`value_changed`/`conditions_changed`/`not_found`/`ambiguous`/`not_checked`) 확인.
6. 실패 시 장면: 이번 주 스냅샷 누락 → `이전 주 저장본 · 2026-12-20 주` 배지.
7. 로컬 완성본 증거(현재): `docs/screenshots/01~25`(19장) · `report.json` · `docs/test_output.txt` · `docs/build_output.txt`.

---

# 11. MVP 일정 v2.3 (12/28 → 1/11) · 병목 반영

> 3차 QA: “12/29~30과 1/5에 과부하—배포·저장소는 1/2까지 열어라. Actions 는 월요일이라 1/10 주차는 1/11 → 일요일 수동 실행.”

| 날짜 | 요일 | 할 일 | 완료 기준 |
|---|---|---|---|
| 12/27(일) | 일 | **v2.3 데이터 계약 + MVP 앱 로컬 완성**(이 작업): verify ALL PASS · 테스트 103 · 빌드 107 페이지 · 스크린샷 19장. 추가 API 0·배포 0·개인정보 0 | 로컬 완성본 확보(완료) |
| 12/28 | 월 | 0시 리셋 후 검증 배치(≤20콜): `/runs`·47.3 2026-12-20 원자료 확인·`/methodology` 7.3/7.4. **공식 원출처 대조 1순위 스드메** 착수. | 47.3 결론(재현/미재현)·스드메 대조 1차 |
| 12/29~12/30 | 화~수 | 공식 대조 2순위 공기청정기 · 주간 수집 스크립트/워크플로 실동작 확인(로컬 dry-run) · **공개 저장소 생성·초기 push(1/2까지 앞당김)** | 공식 대조 2건 기록 · 저장소 URL |
| 12/31~1/2 | 목~토 | **정적 배포(GitHub Pages) 열기** · 실기기/휴대폰 스크린샷 3장 · 6초 GIF · 실제 배포 URL 동작 확인 · 1/3(일) 7.4 첫 측정 | 라이브 URL · README 첫 화면 GIF |
| 1/3 | 일 | 방법론 7.4 첫 측정일(≤5콜 확인만) | 7.4 배지·미측정 화면 |
| 1/4 | 월 | 7.4 반영 수집·스냅샷 갱신 · OG·sitemap·실기기 점검 | 배포 후보 v0.9 · CI PASS |
| **1/5** | 화 | **22:00 1차 제출** · 시연 영상(30~45초) 촬영·공개 · README 완성 | 필수 제출물 4종 + 1차 점수 확보 |
| 1/6~1/8 | 수~금 | 1차 심사평 확인 · 소개 글 3편(개발자용 1·글 쓰는 사람용 1·영상 글 1) · 치명 결함만 수정 | 심사평 대응 목록 |
| 1/9~1/10 | 토~일 | 최종 회귀 테스트 · 재제출(매일 1회) · **1/10(일) `workflow_dispatch` 수동 실행으로 1/10 주차 반영** · **릴리스 후보 커밋 고정(1/11 전)** | RC 태그·제출 URL 고정 |
| **1/11** | 월 | **23:59 마감 — 최종 제출(최소 3시간 전 완료)** · 저장소·영상 공개 확인 | 최종 커밋 |
| 1/12~1/15 | 화~금 | 유기적 반응 모니터링 · 치명 버그만 수정 · **1/15 18:00 확산 집계** | 안정 운영 |
| 1/17(일) | 일 | 마지막 주간 수집(1/18 월요일 Actions) — 이후 추적 종료 | “마지막 확인” 문구 |
| 1/19 | 화 | 결과 발표 | — |

- **방법론 7.4 대응**: 7.3 실측 수치(1,256/17/104/345→7, 463/125/788/62.7%)는 주차·방법론을 고정해 표기하고, 7.4 신규 통계와 섞지 않습니다.
- **일정이 더 밀리면**: ① 첫 화면 교열기 ② MVP 6사례 ③ `/method` 순서로 범위를 줄입니다. 기능 컷 리스트: `/board`·`/numbers/[key]` / 라이브 프록시·Redis / 예비 6사례 일괄 공개 / 공식 미확인 의료·복지 노출 / “모든 질문 지원” 인상 / 라이브 API.
- **다음 단계 제안(미실행·정직)**: 3차 QA가 제안한 「받는 사람 테스트」(숫자만 있는 문장 vs 출처·조건 문장을 읽고 기준월·통계량·모집단 이해도를 집계)는 1/5 이후 소규모로 실행 가능하나 **아직 실행하지 않았습니다**. 「꼬리 되찾기」의 공식 통계표 칸 대조도 공식 대조 1순위와 함께 검토합니다.

---

# 12. 확산 20점 전략 (2027-01-15 18:00 기준)

## 12-1. 복사·공유 산출물

- **꼬리까지 복사(기본값)**: 출처 포함 텍스트 — `출처: GenRank.com` + 질문 링크 + 측정 주·방법론 + 꼬리표 절대주소 `<siteUrl()>/t/{claimId}/`.
- **꼬리표 `/t/{claimId}` · `/t/{claimId}.json`**: 고정 주소 86개.
- **README 첫 화면**: 6초 GIF(빈 입력칸 → 예시 칩 → 조건 채우기 → 꼬리까지 복사 토스트) + 휴대폰 실기기 스크린샷 3장(로컬 스크린샷 19장은 이미 확보 — 실기기 촬영은 배포 후).
- **헤드라인 수치(보조 지표로만)**: “같은 주 43문항 수치 1,256개 중 세 종류 조건 관련 키워드가 한 문장에 함께 검출된 것은 17개(1.4%) — 규칙 기반 대리 지표” (각주 고정).

## 12-2. 개발자·마케터 커뮤니티 배포 계획 (1/5 → 1/14) — 소개 글 3편

| 시점 | 채널 | 내용 | 조건 |
|---|---|---|---|
| 1/5 저녁 | **소개 글 ① (개발자용)**: GeekNews | 구현·매칭 15단계·테스트 103·한계·재현 커맨드·`numeric_tokens_v2_1.csv`·라이선스. 별점 요청 금지 | GenRank.com·API 명시 |
| 1/5 저녁 | X 스레드 + 개인 블로그 | GIF + 링크. 문구에 “보조 지표” 각주 | 글에 GenRank.com·API 명시 |
| 1/8~1/9 | **소개 글 ② (글 쓰는 사람용)**: velog | 한국어 복합 금액 파서(`5만 3천 원`→53,000) · 조건 3분리 · 교열 문장 읽기 | 각 글에 명시 |
| 1/10~1/11 | **소개 글 ③ (영상 글)**: LinkedIn·X | 시연 영상 30~45초 임베드 | 각 글에 명시 |
| 1/15 18:00 | — | 확산 집계(스타·포크·조회·반응) | 구매·조작 금지 |

- **GitHub Topics**: `genrank`, `ai-citations`, `citation`, `korean`, `nextjs`. **금지**: 스타·조회·후기 구매/조작, 과장 문구, 허위 실측.

---

# 13. 10항목 자가 체크 v2.3

| # | 항목 | v2.3 근거(화면·코드) | 심사위원이 확인할 것 |
|---:|---|---|---|
| ① | 독창성 | 첫 화면 「꼬리까지 복사」 교열기 + 조건 3분리 + ‘떨어지는 숫자’ 선반 + claimId 꼬리표. 보드·모델 비교 삭제 | `/` 첫 화면 3초, GIF |
| ② | 데이터 새 쓰임 | GenRank 원문 + 규칙 기반 5필드·판정 순서·citation_status 4단계·앵커 242·0콜 실측(보조 지표)·공식 대조 계획·정정 20건 | `/method`, `verify_v2_3_output.txt`, `schema_v2_3.json` |
| ③ | 사용자와 문제 | AI 답변 숫자를 글에 옮기기 직전. 빈 입력칸+칩 4, no_match 체크리스트 | 첫 화면, `tests/matcher.test.ts` |
| ④ | 핵심 기능 | 입력 변화 → 결과 변화(4상태), 후보 선택·확인 질문, 조건 직접 채우기, 교열 문장 복사, 원문 보기, `/t/{claimId}` 꼬리표, `/my` | 시연 영상, 241 tests, UI 24/24 |
| ⑤ | 디자인과 만듦새 | 순백 미니멀 에디토리얼, Pretendard 로컬, tabular-nums, 390px/1280px 반응형(넘침 0), 스크린샷 19장 | `docs/screenshots/` |
| ⑥ | 검색 노출 | SSG 107 페이지, noindex 없음, 페이지별 title/description/canonical, 고유 주소(`/w/…/cases/…`·`/q/…`·`/t/…`), sitemap 102 URL(숨긴 사례 0) | `out/sitemap.xml`, view-source |
| ⑦ | GenRank.com 연결 | 모든 숫자 옆 `SourceLine`(질문 `/ko-kr/q/{slug}` 링크·측정 주·방법론·`출처: GenRank.com` 텍스트). 누락 시 테스트 실패 | 교열 문장·사례 화면 |
| ⑧ | 안정성 | 키는 Actions Secret만, 정적 스냅샷(서버 API 0·어뷰징 표면 0), 공개 필드만, 이전 주 폴백 문구, 429/Retry-After 정책, privacy grep PASS | 코드·README·workflow |
| ⑨ | 확산: 써 본 사람 | GitHub 공개 저장소·README·라이브 URL(1/2 목표 — 현재 0건), 재사용 자산(파서·매처·fixture) | GitHub |
| ⑩ | 확산: 알린 글과 영상 | 30~45초 시연 영상(첫 3초: 빈 입력칸→예시 칩→꼬리까지 복사) + 소개 글 3편. GenRank.com·API 명시 | YouTube·소개 링크 |

---

# 14. 산출물·재현·검증

## 14-1. 파일

| 파일 | 내용 |
|---|---|
| `downloads/genrank_2027/numtrail_plan_v2_7.md` | 이 문서(v2.5 설계 + v2.4→v2.5 매핑표 + v2.4 이하 이력) |
| `downloads/genrank_2027/numtrail_cases_v2_7.json` | 검증 사례 12건 · 인용 112(전수 해시) · 공개 claim 86 · 앵커 242 · 꼬리표 86 · 예시 칩 4 · 정정 corr-01~44 · `v2_5_changes_from_v2_4` |
| `downloads/genrank_2027/public_index_v2_7.json` | 공개 전용 색인(6품목·7질문·86 claim) · `weekly_tracking` · `value_unit_keys`(c09-q09 870000~1420000|원) |
| `downloads/genrank_2027/schema_v2_7.json` | 단일 기준 계약(판정 순서 19 · 상태 enum · 사유 7종 추가 · weekly_tracking 관측/갱신 v2.5 계약) |
| `downloads/genrank_2027/build_numtrail_v2_7.py` | v2.4 보존 입력 → v2.5 JSON·공개 색인·schema·앱 데이터·꼬리표 JSON 생성(+ c09-q09 정정·assert) |
| `downloads/genrank_2027/verify_v2_7.py` · `verify_v2_7_output.txt` | 데이터 계약 검증 스크립트와 출력(ALL PASS · full/fixture 두 모드 · 토큰 목록 하드코딩 없음) |
| `downloads/genrank_2027/numtrail_app/` | Next.js 15 정적 export MVP 앱 (107 페이지 · v0.2.5) — README·LICENSE·CHANGELOG·tests 187·scripts·workflows·docs/screenshots 19 + GIF |
| `numtrail_app/src/lib/{normalize,matcher,labels,clause,editor,site,schema}.ts` | v2.5 수정 — 금액 경계·위치 지도 span·별칭 경계·다른 제품/추세/한글 수량·기간·값 부정 귀속·복수 모집단 전체 일치·사유 라벨 |
| `numtrail_app/scripts/lib/{observe,tracking,privacy_tokens}.mjs` · `scripts/{fetch_snapshot,update_weekly_tracking,e2e_weekly,check_privacy,check_public_repo}.mjs` | v2.5 — 절·셀 귀속 관측 · 조건 초기화·부재 문장 재생성 · 토큰 로더 · 미추적 파일 포함 공개 검사 · CI 범위 E2E |
| `numtrail_app/.github/workflows/{deploy,weekly-snapshot}.yml` | v2.5 — CI 순서(테스트 → privacy → public → build → verify) · PRIVATE_TOKENS Secret · add 후 재검사 |
| `numtrail_app/tests/fixtures/base_*` | 기준 주 고정 fixture — 주간 갱신 뒤에도 단위 테스트가 흔들리지 않는다 |
| `numtrail_app/contract/` | 저장소 안 계약(schema_v2_7.json)·빌더·검증·plan·해시 fixture — **api_scan/results 없음 · 개인정보 토큰 목록 없음** |
| `downloads/genrank_2027/_v2_4_backup/` · `_v2_3_backup/` · `_v2_2_backup/` | 이전 판 원본 보존 |
| `downloads/genrank_2027/qa_code_v7/` | v2.5 재QA 투입 준비물(브리프·첨부 스크린샷·GIF·요약) |

## 14-2. 재현 커맨드

```bash
# 상위 작업 폴더(downloads/genrank_2027)
python3 build_numtrail_v2_7.py     # → cases_v2_5 · public_index_v2_5 · schema_v2_5 · 앱 데이터 · 꼬리표 JSON
python3 verify_v2_7.py             # → verify_v2_7_output.txt (ALL PASS · full 모드)

# 앱(numtrail_app · Node 22)
npm test                           # vitest 241 PASS (5파일)
npm run build                      # next build (output: export) → out/ 107 페이지 → BUILD GUARD: PASS
npm run check:privacy              # 토큰 목록은 .local/privacy_tokens.json 또는 PRIVATE_TOKENS (없으면 exit 1)
node scripts/check_public_repo.mjs # 공개 push 전 추적+미추적 파일 점검
node scripts/screenshots.mjs       # 로컬 정적 서버 + Playwright → docs/screenshots/ 19장 + report.json · 39/39 PASS
node scripts/e2e_weekly.mjs        # 2주+3주 합성 E2E → docs/e2e_weekly_output.txt
python3 contract/verify_v2_7.py    # 저장소 안(fixture 모드) verify → contract/verify_v2_7_output.txt
```

## 14-3. `verify_v2_7.py` 검증 항목(요약)

1. 산출물 존재 · v1~v2.4 원본 보존 · 스크립트에 네트워크 호출 코드 0.
2. `schema_v2_7.json` 단일 기준: 판정 순서 19단계(v2.5 규칙 — 경계·다른 제품·추세·한글 수량·복수 모집단·위치 지도) · 상태 enum · 사유 7종 · 토스트·no_match 문구 · official priority · claimId 공식 · 앵커 role/relation · weekly_tracking v2.5 관측/갱신 계약(절·셀 귀속·조건 문장 범위·failed 응답·조건 초기화·부재 문장 재생성) · site base_path_policy.
3. `numtrail_cases_v2_7.json`: 사례 12 · MVP 6/예비 6 · 인용 112(해시) · numbers raw ⊂ quote · public_excerpt ≤120 · fragment_kind 93/19 · c09-q09 870000 정정.
4. `editor_examples` 4개: 상태 정정(ex-sdme ambiguous·ex-air partial)·단일 AI 표면·거짓 부재 0·조건 3분리·사용자 조건 금지 구문 0·절대주소 꼬리표·94,000원에 205/55R16 없음.
5. 정합성 12건 + v2.5: 공식 대조 순위·data_quality_notes·hidden_until_launch 2·꼬리표 파일럿 질문 2·41/43 질문·§6-5·토스트·fragment_kind·case-12 공개 범위·retrievalProvenance·5필드 `{value,status}`+spec_tokens·case-10 condition_missing 및 분포 8/3/1.
6. claimId: 86개 유효(`^clm_[0-9a-f]{12}$`)·충돌 0·공식 sha256 재계산 일치 · trackingKeyCanonical 5필드 86개 유일 · `/t/{claimId}` 절대주소 · 상태 6종·별칭.
7. EvidenceAnchor 242(기준 주): full 모드는 `response_text[start:end]===text` 전수·responseHash 일치·quoteSpan·valueSpan, fixture 모드는 해시·길이·quote 해시.
8. 거짓 부재 0 · 공기청정기 `[1]` 문구 · 산후조리원 인용 목록 문구 · absenceScope 허용값.
9. 공개 인덱스: 86 claim·visibility public·공개 slug 7개만·숨긴 slug/`47.3` 0·필수 필드·value_unit_keys 무결성(870000~1420000|원).
10. 대조·0콜: citation_status 분포 · comparison 분포 8/3/1 · numeric_tokens CSV 재집계 · 463/125/788/62.7% · tail 5/24(20.8%) · 1.4% 보조 지표.
11. plan 필수 절 0~15 · 키워드(v2.5 포함) · 교열문 4개 전문 · 47.3 원문 substring · 금지 표현 0.
12. 앱 산출물: `out/index.html`·107 페이지·`out/t/*.json` 86·sitemap 102·숨긴 토큰 0·개인정보/키/이메일/전화 0.
13. **주간 추적(v2.5)**: 디스크 꼬리표 86 · weeks ≥1 · 상태 enum · evidence 구조 · claimSnapshot 불변 · registry 86 · tail_status_v2_5 86 · weekly_tracking 실제 주 수 · 색인 claim ↔ 최신 evidence · **conditions_changed 주의 missingConditions 를 승계하지 않음(라벨 null·sourceConditions 제거·sentenceCore 미포함·conditionAbsenceSentence 존재)** · copySentence = sentenceCore + conditionAbsenceSentence + citationSentence + (sourceLine · 꼬리표) · value_unit_keys 재구성.
14. **공개 원문 경계·개인정보 토큰(v2.5)**: `contract/api_scan/results` 없음·`.gitignore` · contract response_text 0 · fixture 112 · `check_privacy`·`check_public_repo` 가 토큰 목록을 코드에 두지 않음(`.local`·`PRIVATE_TOKENS`) · `.local/` gitignore · 검사 스크립트·verify·contract 에 실제 토큰 0(토큰 목록 로드 시).
15. **코드·워크플로(v2.5)**: `matcher.ts` 경계·다른 제품·추세·값 부정 귀속·모집단 전체 일치 · `normalize.ts` 위치 지도·금액 경계 · `observe.mjs` 절·셀 귀속·표 머리글·캡션·조건 문장 범위 · `tracking.mjs` 조건 초기화·부재 문장 재생성 · `fetch_snapshot` failed→not_checked · `labels.ts` 사유 라벨 7종 · 워크플로 CI 순서(테스트→build→verify)·PRIVATE_TOKENS·add 후 재검사 · 테스트 187 PASS(5파일)·UI 39/39·빌드 107/107·`BUILD GUARD: PASS`·privacy PASS·E2E PASS.

---

# 15. 한계·정직 표기

- **v2.5 정직 표기**: 측정 주 1개(2026-12-27)뿐이라 공개 화면은 여전히 「측정 시점 고정 기록」입니다. 주간 파이프라인은 **합성 2주+3주 E2E** 로만 검증했고(실제 새 주 수집 0회), c09-q09 값을 정정하며 claimId 가 `clm_9f4c2151dbba` → `clm_550924f05e55` 로 바뀌었습니다(첫 배포 전이라 기존 공개 주소 없음). 개인정보 토큰 목록은 저장소가 아니라 미추적 `.local/privacy_tokens.json` / Actions Secret 에만 있습니다. 공식 원출처 대조 0건 · push/배포/영상 0건 · 실기기 촬영 0건.
- **v2.4 정직 표기**: 측정 주 1개(2026-12-27)뿐이라 공개 화면은 여전히 「측정 시점 고정 기록」입니다. 주간 파이프라인(관측→재빌드→재적용→색인 갱신→검증)은 **합성 2주+3주 E2E** 로만 검증했고(실제 새 주 수집 0회), `verify_v2_4.py` 는 주 수가 1이든 3이든 실제 데이터로 계산해 통과합니다. 응답 원문은 저장소에 없고 해시 fixture(58+112)로 저장소 안 검증을 하며, 원문 대조는 출품자 작업 폴더 full 모드에서 합니다. 공식 원출처 대조 0건 · push/배포/영상 0건 · 실기기 촬영 0건 · GIF 는 로컬 스크린샷 3장(02·08·12)을 이어 붙인 것.
- **v2.3 정직 표기**: 측정 주 1개(2026-12-27)뿐이라 주간 생존 비교 결과는 아직 없습니다(비교 코드·테스트만 준비, 화면은 「측정 시점 고정 기록」). 배포 URL 미정이므로 `NEXT_PUBLIC_SITE_URL` 없는 로컬 빌드의 `sitemap.xml` 은 경로 기준이고, 배포 빌드는 워크플로가 `vars.SITE_URL` 을 주입합니다. 자리표시 도메인은 데이터·`out/` 에 0건입니다.

1. **공식 원출처 대조 0건** (`official_source_check: not_performed`). 대조 순위만 확정(1 스드메 → 2 공기청정기 → 3 산후조리원). 12/28~29 실행 예정.
2. **공개 86 claim 의 citationStatus**: `answer_level 69` · `unresolved 17` · `direct_confirmed 0` · `none 0`. 전체 112개 조각은 `answer_level 89` · `unresolved 19` · `direct_confirmed 1`(예비 c06-q06) · `none 3`.
3. **범위**: 6개 품목(타이어·원룸 이사·아파트 인테리어·산후조리원·스드메·공기청정기)의 claim 86개 · 공개 질문 7개. 전체 6,551문항이 아닙니다.
4. **0콜 실측 1.4% 는 보조 지표**(규칙 기반 대리 지표 · 의미 판정 아님). 8.3% 는 상한 아님. 62.7% 는 값·단위 키의 질문 간 중복 실측이며 ambiguous_match 발생률이 아닙니다.
5. **꼬리표 파일럿**: 4주 연속 스냅샷 질문 2개 중 토큰 있는 질문 1개·토큰 24개 표본 — 홍보 수치 아님. 현재 86개 꼬리표는 측정 주 2026-12-27 1개만 기록된 상태(「측정 시점 고정 기록」)이고, 주간 생존 비교는 다음 주 관측부터 계산됩니다.
6. **47.3점의 2026-12-20 에디션 원자료는 미확인** → 공개 UI·검색 색인 제외(`internal_only`). 복귀 조건 §6-5.
7. **매칭 엔진·테스트·빌드·스크린샷은 로컬 완성본 기준**입니다. GitHub 공개 저장소 push·정적 배포 URL·실기기(휴대폰) 스크린샷 3장·6초 GIF·시연 영상·소개 글은 **아직 0건**(다음 단계).
8. **실기기·실배포 차이**: 로컬 스크린샷은 Chrome headless shell(390px·1280px 에뮬레이션)로 찍었으며 실제 휴대폰·배포 URL 검증은 배포 후 수행해야 합니다.
9. **수작업 의미 검증 60~100건**과 3차 QA 제안 「받는 사람 테스트」·「꼬리 되찾기」 표 대조는 계획/미실행입니다.
10. **자동 검증 PASS 는 내부 정합성 보증**이며 의미 정확성·공식 값 진위를 보증하지 않습니다. 참가 번호·계정 정보는 문서·JSON·스크립트·앱에 넣지 않았습니다(개인정보·키 grep 0건).
