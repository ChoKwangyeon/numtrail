# 데이터 출처와 재현 범위 (data provenance) — v2.7

## 한 줄

GenRank.com API v2의 2026-12-27 주 저장 스냅샷(질문 43 · 답변 258 · 수치 토큰 1,256)에서 **공개 허용 MVP 6품목의 숫자 주장 86개**만 사람이 확인해 큐레이션하고, 정적 JSON 으로 빌드했습니다. 추가 GenRank API 호출은 이 작업에서 0회입니다.

## 빌드 시 GenRank.com API v2 확인 (2026-12-28 보완)

- `genrank-api.mjs`(저장소 루트)가 앱 빌드와 주간 수집이 함께 쓰는 유일한 GenRank.com API v2 클라이언트입니다.
- `next build` 때 `src/app/page.tsx` → `src/lib/genrank-build.ts` → `collectBuildProvenance()` 가
  `GET /runs?language=ko&scope=national&weeks=2` 와 `GET /questions/{slug}/results?language=ko&week=2026-12-27` 를 호출해
  측정 주 `completed` 상태·질문 원문·방법론·응답 6개를 확인하고, 응답 텍스트 SHA-256 을 스냅샷 claim 의 `responseHash` 와 대조합니다(4/4 일치).
- 응답 원문과 API 키는 저장·출력하지 않으며, 브라우저 번들에 들어가지 않습니다. 호출 기록(엔드포인트·HTTP 상태·해시 대조·빌드 시각)은 첫 HTML 에 그대로 적힙니다.
- 키가 없거나 호출이 실패하면 `snapshot-fallback`(커밋된 스냅샷 사용)으로 표시하고 빌드는 계속합니다.

## 자동 생성 vs 사람이 쓴 것 (분리)

| 구분 | 파일 | 내용 |
|---|---|---|
| 자동 스냅샷(상위 작업) | `../numtrail_cases_v2_7.json` | 원문 substring·응답 해시·숫자 span·앵커 위치·citation_status 는 스크립트가 원문에서 계산하고 assert |
| 사람이 쓴 큐레이션 | `../build_numtrail_v2_7.py > Q` | 86개 claim 의 대상(target)·지표(metric)·단위·분모·동의어 목록. 원문에서 anchor 가 확인되지 않는 값은 `unknown` 으로 남김 |
| 공개 투영 | `src/data/public_index_v2_7.json` · `public_cases_v2_7.json` | `public_mvp` 6품목 claim 86개만. 비공개·보류 사례 0건 |
| 공개 해시 fixture | `contract/public_evidence_fixtures.json` | 응답 58·인용 112 의 SHA-256·길이·질문 slug만 (응답 원문 없음) |
| 주간 수집 | `scripts/fetch_snapshot.mjs` → `data/snapshots/{week}/manifest.json` · `observed_claims.json` · `public_excerpts.json` | 응답 SHA-256·measured_at·week_start·methodology_version·인용 도메인 + 문장·표 행 단위 관측(값·≤120자 발췌·span·앵커·응답 해시). 응답 전문 저장 안 함 |

## 재현 사슬

```
GenRank API GET /questions/{slug}/results?language=ko&week={YYYY-MM-DD}  (주 1회 scripts/fetch_snapshot.mjs, Actions Secret)
  → 응답 원문 SHA-256 + measured_at · week_start · methodology_version   (manifest)
  → scripts/lib/observe.mjs observeResponse(): 문장·표 행 단위 관측(v2.7 의미 규칙 — 조건 라벨에 분모·지표 포함, 절 간 상충 값 ambiguous) — 대상과 값이 같은 문장/행에 있을 때만 strong · 포괄 대상은 지표 어휘로 문장을 좁힘
  → 숫자 span(response_text[start:end] === raw) · quote substring assert  (build_numtrail_v2_7.py · full 모드 verify)
  → EvidenceAnchor {responseId, quoteId, start, end, text, role, relation, responseHash, table}
  → claimId = 기존 86개 보존(clm_ + sha256(questionId|modelId|metric|value|unitDenominator|quoteSpan)[:12]) · trackingKeyCanonical = questionId|modelId|target|metric|unitDenominator (+|#n) · tail_registry.json 으로 영속
  → 데이터에는 tailPath(/t/{claimId}/)만 저장, 절대주소는 앱 siteUrl() 한 곳에서 조립(빌드 env + BASE_PATH 또는 브라우저 origin)
  → 주간 추적: scripts/resolve_week.mjs(/runs 최신 주) → contract/build_numtrail_v2_7.py(기준 주) → scripts/update_weekly_tracking.mjs(전 스냅샷 주 순서 재적용 · applyWeek · updateIndexFromTags · original_value_unit_keys · originalClaim(최초 인용 원본) · methodology_by_week)
  → public_index_v2_7.json (공개 86 · weekly_tracking · value_unit_keys · original_value_unit_keys) → Next.js 정적 export(out/) → 브라우저 로컬 매칭(0콜)
```

## 재현 범위의 한계 (정직)

- 응답 원문 전문은 이용 조건상 저장소·사이트에 공개하지 않습니다. 제3자가 원문 전체를 다시 셀 수 있다고 주장하지 않습니다. 저장소 안에는 해시·길이 fixture 만 있고, 원문 대조(`response_text[start:end] === text`)는 출품자 작업 폴더의 `verify_v2_7.py` full 모드에서 수행합니다.
- 자동 검증(vitest 241 · `verify_v2_7.py` ALL PASS · 합성 E2E)은 **내부 정합성**(substring·span·수치 일치·금지 문자열 부재·enum)을 보증하며, 의미 정확성·공식 값의 진위·GenRank 페이지 실시간 일치를 보증하지 않습니다.
- 측정 주 1개(2026-12-27)뿐입니다. 주간 파이프라인은 합성 2주+3주 E2E 로만 검증했고(실제 새 주 수집 0회), 화면은 「측정 시점 고정 기록」으로 표시합니다.
- 수작업 의미 검증(지원 품목 수치 주장 60~100개)은 계획 단계입니다.
- 0콜 실측 1.4%(17/1,256)는 **보조 지표**(조건 관련 키워드 동시 검출률 · 규칙 기반 대리 지표)입니다. 62.7%(788/1,256)는 값·단위 키의 질문 간 중복 실측이며 `ambiguous_match` 발생률이 아닙니다.

## 재실행

```bash
# 상위 작업 폴더(downloads/genrank_2027) — 또는 저장소 안 numtrail_app/contract/
python3 build_numtrail_v2_7.py     # → numtrail_cases_v2_7.json · public_index_v2_7.json · schema_v2_7.json · 앱 데이터·꼬리표·registry
python3 verify_v2_7.py             # → verify_v2_7_output.txt (full 모드 · ALL PASS)
cd numtrail_app && python3 contract/verify_v2_7.py   # → contract/verify_v2_7_output.txt (fixture 해시 모드 · ALL PASS)

# 앱
npm test                           # vitest 259 PASS (7파일: matcher 127·editor 31·schema 21·tracking 19·observe 43·genrank-api 13·home-insights 5)
npm run build                      # 정적 export 107 페이지 → BUILD GUARD: PASS
npm run check:privacy              # 토큰 목록은 .local/privacy_tokens.json 또는 PRIVATE_TOKENS → PRIVACY CHECK: PASS
node scripts/check_public_repo.mjs # 공개 push 전 점검(스테이징 blob·out/ 포함) → PUBLIC REPO CHECK: PASS
node scripts/e2e_weekly.mjs        # 2주+3주 합성 E2E → docs/e2e_weekly_output.txt
```


## v2.7 보완 2 (2026-12-28) — 첫 화면 분석 카드·주간 갱신·OG 이미지의 출처

- 「이번 주 공개 숫자 86건 분석」 수치(기준 시점 81/86 · 범위·모집단 56/86 · 답변 단위 인용 69/86 · 공식 원자료 미대조 86/86 · AI 답변 표면별 숫자 수)는 모두 `src/data/public_index_v2_7.json` claim 필드 집계입니다(`tests/home-insights.test.ts` 가 81/86·56/86·69/86·86/86 을 고정).
- 「주간 갱신」의 이번 주 완료 질문 수·직전 주(2026-12-20)·다음 측정 주는 빌드 때 호출한 `GET /runs?language=ko&scope=national&weeks=2` 응답(주별 완료 기록)과 스냅샷 `weekly_tracking` 에서만 계산합니다. 키가 없는 빌드는 `snapshot-fallback` 으로 API 값을 표시하지 않고 그 사실을 화면에 적습니다.
- 「잘린 꼬리 X-ray」·「공유용 진단 카드」의 꼬리 5종 값은 예시 claim(`clm_4885d96a611b`)의 `sourceConditions`·`missingConditions`·`conditionAbsenceSentence`·`methodologyVersion`·`responseHash` 에서 그대로 가져옵니다(없는 값을 지어내지 않음).
- 페이지별 OG 이미지 99장(`public/og/{q,t,w}/…png`)은 `scripts/og_pages.py` 가 같은 공개 스냅샷 JSON 에서 생성합니다.
- 테스트: v2.7 기준 241개 → 보완 2에서 259개(7파일). 스크린샷 UI 검사 43 → 57개.
