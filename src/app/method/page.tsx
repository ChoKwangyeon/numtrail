import type { Metadata } from "next";
import Link from "next/link";
import publicIndex from "@/data/public_index_v2_7.json";
import type { PublicIndex } from "@/lib/schema";

const index = publicIndex as unknown as PublicIndex;

export const metadata: Metadata = {
  title: "방법론·출처·한계",
  description:
    "숫자꼬리의 데이터 출처(GenRank.com), 정적 스냅샷 구조, 자유 입력 매칭 판정 순서, 조건 3분리, 인용 상태 4단계, 0콜 실측(보조 지표), 공식 원출처 대조 현황(not_performed), 정정 기록.",
  alternates: { canonical: "/method/" },
  openGraph: {
    title: "방법론·출처·한계 — 숫자꼬리 NumTrail",
    description: "판정 순서 19단계 · 조건 3분리 · 인용 상태 4단계 · 공식 원출처 대조 0건 · 정정 기록(corr-13~45)",
    url: "/method/",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "숫자꼬리 방법론·출처·한계" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "방법론·출처·한계 — 숫자꼬리 NumTrail",
    description: "판정 순서 19단계 · 조건 3분리 · 인용 상태 4단계 · 공식 원출처 대조 0건 · 정정 기록(corr-13~45)",
    images: ["/og.png"],
  },
};

const CORRECTIONS = [
  ["corr-13", "자유 입력 매칭 판정 순서·기대값", "exact_match 는 단일 후보 + 대상 specific + 지표 동의어 검증 통과일 때만. 300만 원(후보 2) → ambiguous_match, '청정면적 48㎡' → partial_match(지표 확인 질문), '이사 300만 원' → no_match."],
  ["corr-14", "사용자 입력 조건 분리", "sourceConditions(원문) / userConditions(사용자 직접 입력) / missingConditions(원문 미기재) 3분리 + 상태 5종. 사용자 조건은 별도 문장으로만 붙이며 원문 조건으로 세탁하지 않습니다."],
  ["corr-15", "꼬리표 claimId 분리·상태 6종", "claimId = clm_ + sha256(questionId|modelId|metric|value|unitDenominator|quoteSpan)[:12]. 숫자 주장마다 꼬리표가 따로 있고, 추적 키에 대상·모델·지표·단위·분모를 포함합니다."],
  ["corr-16", "EvidenceAnchor 원문 위치·표 열 귀속", "response_text[start:end] === text 전수 assert. same_sentence 는 실제 문장 경계 검사, 표 앵커는 같은 열 머리글 검사(1열 전국 평균 = 371만 원, 2열 서울 일반실 = 478만 원)."],
  ["corr-17", "거짓 '부재' 단정 제거", "citationStatus !== none 이면 '출처는 … 적혀 있지 않습니다' 문장을 쓸 수 없습니다(빌드 실패). 인용 번호 [1]이 있는 답변은 '인용 번호 [1]이 있으나 … 확인하지 못했습니다'로 씁니다."],
  ["corr-18", "공개 전용 색인 빌드", "공개 교열기·색인·앱에는 MVP 6품목의 숫자 86개만 포함합니다. 원자료 미확인·숨김 사례는 색인·번들·sitemap·HTML 어디에도 없습니다."],
  ["corr-19", "문서·JSON 정합성 12건", "공식 대조 순위 단일화(1 스드메 → 2 공기청정기 → 3 산후조리원), 5필드 값 구조화, 표 머리글 조각 분리(number_claim/supporting_evidence), 공기청정기 비교 판정 보류(condition_missing) 등."],
  ["corr-20", "보조 지표 강등·표현 정정", "1.4% 는 조건 관련 키워드 동시 검출률이라는 보조 지표(규칙 기반 대리 지표). 62.7% 는 값·단위 키의 질문 간 중복 실측이며 ambiguous_match 발생률이 아닙니다."],
  ["corr-25", "매칭 의미 귀속 수정(v2.4)", "94,000원 미만·보다 싸야·공식 정가·4개에·제외한·중고가가 exact_match 이던 문제와, 쉼표·연결어미 절 너머 조건·부정이 사라지던 문제를 고쳤습니다. 문맥 절·앞 문장 대상 이어받기, 범위·비교/수량·기간 분모/한정어/제외 검사, 9만4000원·TA21 - 94,000원·-1~2㎡·10.001㎡·1,2원 정규화 수정, 후보 선택 뒤 재검사."],
  ["corr-26", "주간 추적 허위 생존 판정·갱신 사슬(v2.4)", "응답 전체 문자열 검사를 문장·표 행 단위 관측으로 바꿨습니다. 관측 없음·응답 누락은 not_checked 로 구분하고, trackingKey 를 5필드로 줄여 조건이 바뀌어도 같은 주장을 잇습니다. 새 주 evidence(발췌·위치·앵커·해시)를 누적하고 색인 claim 을 다시 만들며, 꼬리표 페이지의 기준 인용은 최초 인용(claimSnapshot)으로 고정합니다."],
  ["corr-27", "공개 저장소 원문 경계(v2.4)", "contract/api_scan/results(응답 원문 3.0MB)를 저장소에서 제거하고 해시·span·발췌만 있는 fixture 로 저장소 안 검증을 바꿨습니다. check_privacy·check_public_repo 가 response_text 를 검사합니다."],
  ["corr-28", "basePath·거짓 부재·저장·모바일 마감(v2.4)", "SITE_URL 경로와 BASE_PATH 중복(/repo/repo) 제거·BASE_PATH 만일 때 경로 인정·정적 링크 basePath·/my 복사 버튼·deploy.yml. 거짓 부재 검사는 사용자 조건 문장을 붙이기 전 문장에만 적용하고 출처 미기재/불명/미상 변형을 막습니다. 문장 전문 저장 경로 삭제(꼬리표 ID만). 배지·입력칸 중복 정리, 짧게 복사, canonical·og:image."],
  ["corr-29", "토큰 목록 분리·하드코딩 제거(v2.5)", "점검 스크립트의 검사 목록을 코드에 두지 않고 환경변수 PRIVATE_TOKENS 또는 저장소 밖(미추적 .local) 파일에서 읽습니다(목록이 없으면 안내 후 중단). 이메일·전화 패턴 검사를 문서·스크립트 전체로 넓혔습니다."],
  ["corr-30", "exact_match 변형·정규화 수정(v2.5)", "4개·네 개·4짝·한 세트, 할인 중, 올랐습니다, 부터 시작·이내, ~과 달리·다른 제품, TA210, 다음 문장의 '사실이 아닙니다'·'장착비 포함입니다', 일주일·한 달 평균, 보기 어렵습니다, 부산 기준, 전국 및 서울 평균이 exact_match 이던 문제를 고쳤습니다. 9만4000원→94,000원, 9만 4,000원·9만 4천원·9.4만 원→94,000원, 12월 27일·21 장 과잉 확인 제거, 재고 부정문은 그대로 통과, 11\~13만원 원문 span 일치."],
  ["corr-31", "주간 관측 귀속·조건 승계·실패 응답(v2.5)", "같은 문장의 다른 제품·같은 표 행의 다른 열·장착비·TA210 숫자를 present 로 오판하던 문제를 절·셀 단위 귀속과 표 머리글 같은 열·캡션 대상으로 고쳤습니다. 조건은 값이 있는 문장·표 열에서만 확인하고, conditions_changed 로 확인되지 않은 조건은 승계하지 않고 비우며 조건 부재 문장을 다시 만듭니다. 실패 응답은 텍스트가 있어도 not_checked 입니다."],
  ["corr-32", "c09-q09 저장 값 정정(v2.5)", "스드메 12월 특별가 '약 87만 원에서 142만 원'의 저장 값 880000 을 870000 으로 고치고 valueKey 870000~1420000|원 으로 다시 계산했습니다(첫 배포 전이라 claimId·주소도 함께 다시 발급)."],
  ["corr-33", "주간 E2E·CI 검증 범위 정리(v2.5)", "워크플로를 테스트 → 개인정보·공개 저장소 → 빌드 → 계약 검증 순서로 바꾸고, 테스트가 원문 없는 저장소(fixture)에서도 돌게 했습니다. 주간 E2E 는 갱신 뒤 npm test·개인정보·공개 저장소·빌드·계약 검증까지 실행합니다."],
  ["corr-34", "주간 관측 값·조건 동시 변화·열별 머리글(v2.6)", "값이 바뀐 후보 분기에서도 조건 검사를 수행해 사라진 조건(예: 전국)이 최신 claim 에 승계되지 않습니다. 표 조건은 값 셀과 같은 열 머리글만 보고(전 열 합치기 금지), 수량·기간·범위·다른 지표(공임)·다른 제품 실명·복수 값은 present 로 오판하지 않습니다."],
  ["corr-35", "자유 입력 귀속·금액 경계 회귀(v2.6)", "다른 제품 실명·다른 AI 이름(ChatGPT)·쿠폰 적용가·두세 개·최소/넘습니다·공임/렌탈료·예전/작년·특실·충돌 값 진술은 확인 필요로 내리고, 금액 앞 경계는 영문·숫자·소수점만 막아 '가격은94,000원'·'약94,000원'이 0원으로 잘리지 않게 고쳤습니다. 앞뒤 무관한 문장은 조건으로 끌어오지 않습니다."],
  ["corr-36", "새 주 진입 시 첫 화면 예시 칩·인용 문장(v2.6)", "값이 바뀐 주 뒤에도 최초 인용 값·단위 키(original_value_unit_keys)와 최초 인용 값(firstRawNumber)을 함께 검색·표시해 예시 칩이 근거 없음이 되지 않습니다. 인용 번호만 있는 답(unresolved)은 문장을 유지하고, 생성 문장은 '…라고 적었습니다'로 씁니다. 주별 방법론 버전을 동기화합니다."],
  ["corr-37", "공개 검사·토큰 로더 보강(v2.6)", "공개 저장소 점검이 스테이징 blob(git show :path)과 정적 빌드 out/ 도 검사하고, 토큰 목록의 공백 구분을 토큰별로 나누며, 환경변수 이름 참조 허용 파일에 resolve_week.mjs 를 포함합니다."],
  ["corr-38", "버전·문서·스크린샷 동기화(v2.6)", "앱·스냅샷 버전을 그때 최신(0.2.6 계열)으로 전 페이지 푸터·방법론·색인에 맞추고, README API 경로 표(/runs · /questions/{slug}/results 등)와 docs/data-provenance.md 를 그 버전 검증 수치로 갱신하고, 스크린샷 19장·흐름 GIF 를 새로 만들었습니다."],
  ["corr-39", "관측기·교열기 회귀 테스트 편입(v2.6)", "7차 QA 반례를 tests/matcher.test.ts·tests/observe.test.ts·tests/tracking.test.ts 에 상설 회귀 테스트로 넣었습니다(총 213개)."],
  ["corr-40", "최초 인용 ↔ 최신 인용 분리·실제 인용 번호(v2.7)", "최초 인용 키(original_value_unit_keys)로 찾은 값이 최신 claim(410만 원)을 exact_match 로 돌려주던 버그를 고쳤습니다. 현재 키(값·단위 키 일치 재검사)와 최초 인용 원본(claimSnapshot)을 분리하고, 최초 값 입력은 확인 필요(value_changed_since_first)로 최초 인용 기준 문장만 만듭니다. 인용 문장은 응답의 실제 인용 번호([2, 3] 등)를 쓰고 번호를 모르면 [1] 을 단정하지 않습니다. 사례 페이지 방법론은 그 주의 methodology_by_week 를 따릅니다."],
  ["corr-41", "분모·지표 승계 차단·절 간 상층 값(v2.7)", "관측기 조건 라벨에 분모(2주·개당·평당·본당)·지표 핵심어(평균·최저·최대·범위·평당·비율·시작가·총공사비·차이)를 포함해, 분모가 사라진 값 문장이 missingConditions [] 로 통과하지 않게 했습니다. 새 주에서 사라진 분모·지표는 claim.metric·unitDenominator 에서도 갱신합니다('전국 평균 (2주 기준)' → '평균'). 표 머리글 전 우 합침(join)을 제거하고, 같은 대상의 다른 절·문장에 다른 값이 있으면 present 대신 ambiguous 로 둡니다."],
  ["corr-42", "주어 귀속·문맥 극성·표면명·어림 역전(v2.7)", "'94,000원이라고 오해했습니다'·'사실과 다릅니다'·'가짜입니다'·'안 됩니다' 같은 반박·부정, '쿠퍼 타이어는 94,000원'·'A와 B 중 B가 94,000원' 같은 다른 주어, '뤼튼·딥시크·네이버는' 같은 다른 AI 화자, 다른 브랜드(벤투스·쿠퍼·블루스카이)·지표(마사지·배달비)·조건(네 바퀴·장착 포함)·다음 절 충돌을 확인 필요로 내립니다. 정식 표면명('Naver AI Briefing') 오판과 원문 '94,000원 수준'·'약 94,000원' 역전, 전각 숫자(９４，０００원) 미인식을 고쳤습니다."],
  ["corr-43", "공개 검사·배포 파이프라인·공개 발췌 계약(v2.7)", "배포·주간 워크플로가 빌드 뒤 out/ 에 대해 개인정보·공개 저장소 검사를 다시 돌립니다. 공개 검사는 .svg 도 읽고, 저장소 하위 폴더에서도 git toplevel 기준 스테이징 blob 을 검사하며 읽기 실패를 통과시키지 않습니다. 환경변수 이름 참조는 이름으로 분리해 README 오탐을 없앴습니다. 사례 페이지 발췌는 public_excerpt(120자 계약)로 렌더합니다."],
  ["corr-44", "버전·문서·증빙 동기화(v2.7)", "verify_v2_7.py·build_numtrail_v2_7.py·schema_v2_7.json·v2.7 데이터·v0.2.7 푸터·스냅샷 v2.7 로 버전과 문서(README·CHANGELOG·data-provenance·official-source-checks·/method)를 맞췄습니다."],
];

export default function MethodPage() {
  return (
    <article className="page">
      <p className="muted">방법론 · 출처 · 한계 · 정정 기록 · 측정 주 {index.generated_for_week} · 방법론 {index.methodology_version} · 스냅샷 v2.7</p>
      <h1>방법론·출처 — 숫자가 어디서 왔고, 어디까지 확인했나</h1>
      <p>
        숫자꼬리(NumTrail)는 <strong>GenRank.com</strong>이 공개한 질문 답변 스냅샷에서 숫자와 조건을 추출해, 인용할 때 빠지기 쉬운
        조건을 함께 보여 주는 정적 웹앱입니다. 자체 서버 API·프록시는 없고, 브라우저에서는 공개 정적 색인으로 문장을 대조합니다. 첫 화면에서는 공개 GenRank.com API 를 키 없이 실행 중에 한 번 직접 호출해 스냅샷 숫자와 대조를 시도하고(배지: 실시간 / 스냅샷), 실패하면 빌드 스냅샷으로 폴백합니다(키 비노출).
      </p>
      <div className="callout">
        출처: GenRank.com · 측정 주 {index.generated_for_week} · 방법론 {index.methodology_version} · 6개 품목 · 숫자 {index.claims.length}개 · 질문 {index.scope.questions}개. 이 앱은
        GenRank.com API를 주 1회 호출해 만든 저장본(정적 스냅샷)으로 동작하며, 방문 시에는 키 없이 공개 API 실시간 확인을 한 번 시도하고 실패하면 스냅샷으로 폴백합니다.
      </div>

      <h2>1. 첫 화면의 판정 순서 (19단계 고정)</h2>
      <ol>
        <li>문장에서 숫자+단위 토큰 추출 — 복합 금액(1억 2천만 원=120,000,000원 · 9만4000원=94,000원 · 9만 4,000원=94,000원 · 9만 4천원=94,000원 · 9.4만 원=94,000원), 음수 부호 유지(-94,000원 · 범위 -1~2㎡), m²/㎡ 인식, 혼합 단위 범위(1㎡~2평)는 두 토큰으로 분리, &lsquo;평균&rsquo;의 &lsquo;평&rsquo;을 면적 단위로 오인하지 않음, 천 단위 쉼표는 3자리 묶음만(1,2원→2원), 글자 뒤 하이픈을 범위로 오인하지 않음(TA21 - 94,000원→94,000원), <strong>금액 앞 경계는 영문·숫자·소수점만 막는다</strong>(가격은94,000원·약94,000원 인식 · TA21 9만4000원→94,021원 아님), 전각 숫자·쉼표(９４，０００원→94,000원), 백슬래시 이스케이프(11\~13만원)는 원문 위치 지도(map)로 원문 span 보존. 숫자가 없으면 no_match.</li>
        <li>숫자마다 문장부호·연결어미로 나눈 <strong>절(span)</strong> 안에서 판정합니다. 숫자 절 앞뒤에 쉼표·연결어미로 이어진 <strong>숫자 없는 절(문맥 절)</strong>과 <strong>앞뒤 숫자 없는 문장</strong>을 붙여 조건·부정을 버리지 않습니다(&lsquo;205/55R16 기준, …&rsquo; · &lsquo;…이며 장착비 포함입니다&rsquo; · &lsquo;…입니다. 사실이 아닙니다.&rsquo; · &lsquo;…입니다. 장착비 포함입니다.&rsquo; · &lsquo;GPT-6 Luna가 추천합니다. 가격은 94,000원입니다.&rsquo;). 숫자가 있는 다른 절·문장의 조건은 붙이지 않습니다.</li>
        <li>공개 색인에서 (정규화 값, 단위) 키로 후보 claim 검색. 범위는 (min,max,단위) 키만 대조. 후보 0개 → no_match.</li>
        <li>문맥 절에 대상 어휘가 하나도 없으면 no_match(target_missing) — 다른 품목의 숫자를 대신 권하지 않습니다. 대상 어휘는 <strong>별칭 경계</strong>로 판정합니다(TA21 은 TA210 에 걸리지 않음). 불일치 후보를 제거하고 남은 0개면 no_match(target_mismatch).</li>
        <li>의미 단위 키(responseId+target+metricClass+metricKey+valueKey+asOfLabel+spec+populationLabel+unitDenominator)가 모두 같은 후보만 하나로 합칩니다. 같은 응답의 중복 조각은 지표명·모집단명이 서로 같은 뜻일 때만 합칩니다.</li>
        <li>후보가 2개 이상이면 절의 통계 지표(평균·최저·중간값·면적 등)로 먼저 걸러 1개만 남으면 그 후보로 진행하고, 그래도 2개 이상이면 ambiguous_match — 사용자가 고르기 전에는 교열문을 만들지 않습니다. 사용자가 고른 뒤에도 아래 검사를 다시 실행합니다.</li>
        <li>절의 대상이 포괄 명칭뿐이면 partial_match(target_generic). 다른 제품·비교 표현(다른 제품·타 제품·~과 달리·타사)이면 partial_match(other_target_needs_confirmation).</li>
        <li>문맥 절(앞뒤 숫자 없는 문장 포함)에 다른 AI 답변 이름이 있으면 partial_match(surface_mismatch).</li>
        <li>문맥 절의 지표 어휘를 <strong>모두</strong> 검사합니다. 평균·최저·중간값·평당·면적 같은 통계 종류가 원문과 다르거나 동의어 미확인(청정면적↔사용면적)이면 partial_match + 확인 질문. &lsquo;판매가&rsquo; 같은 포괄 어휘가 &lsquo;최저&rsquo;를 덮지 않습니다.</li>
        <li>자기 절의 부정 표현(아닙니다·아니라·아닌·않습니다·틀렸·어렵 등)이 있으면 exact_match 를 막고 partial_match(negation_detected) 후 확인 질문을 냅니다. 옆 절·앞뒤 문장의 부정은 <strong>값을 가리킬 때만</strong>(사실·말·것·값·가격·숫자·정도·보기 어렵·그렇지 않습니다) 부정으로 봅니다 — &lsquo;재고가 많지 않습니다&rsquo; 같은 별개 진술은 통과합니다.</li>
        <li><strong>범위·비교 표현</strong>(미만·이하·초과·이상·보다·넘게·넘는·이내·부터)이 원문 숫자 표현·지표에 없으면 partial_match(bound_needs_confirmation). 예: 94,000원 미만 / 94,000원보다 싸야 / 94,000원부터 시작 / 94,000원 이내. 값 변화·추세(올랐습니다·오른·인상·상승·하락·내렸·떨어·변동)가 원문에 없으면 partial_match(trend_needs_confirmation). 원문이 &lsquo;50만원 이상&rsquo;이면 통과.</li>
        <li><strong>수량·기간 분모</strong>(4개·4개당·네 개·4짝·한 세트…, 1주·일주일·한 달·1개월·1일·하루…)가 원문 unitDenominator 와 <strong>수량값·단위까지</strong> 다르면 partial_match(unit_denominator_needs_confirmation). 예: 4개에 94,000원 / 산후조리원 일주일·한 달 평균 vs 원문 원/2주. 날짜의 &lsquo;27일&rsquo;(12월 27일)·&lsquo;21 장&rsquo;(TA21 장점)은 수량·기간으로 보지 않습니다.</li>
        <li><strong>가격·상품 상태 한정어</strong>(정가·공식 정가·할인가·회원가·특별가·행사가·소비자가·출고가·도매가·중고·신품·리퍼·면세·할인·세일·특가·쿠폰가 등)가 원문 지표·숫자 표현에 없으면 partial_match(qualifier_needs_confirmation). 예: 공식 정가는 94,000원 / 94,000원 할인 중.</li>
        <li><strong>제외 표현</strong>(제외한·제외하고·빼고·말고·이외·외에)이 있으면 partial_match(exclusion_detected). 예: TA21을 제외한 타이어는 94,000원.</li>
        <li>문맥 절의 범위·모집단 어휘(전국·서울·경기·인천·부산·대구·광주…·수도권·민간·공공 등)를 원문 populationLabel 과 대조. 검출된 모집단이 여러 개면 <strong>모두</strong> 맞아야 통과합니다(예: &lsquo;전국 및 서울 평균&rsquo; → 전국 열 하나만 맞으면 partial_match(population_needs_confirmation)). 원문에 없으면 input_condition_not_in_source.</li>
        <li>문맥 절에만 있는 규격(205/55R16 등)·시점(2024년 등)·부가 조건(장착비 포함/별도·VAT·배송비 등)이 원문 근거에 없으면 partial_match + &ldquo;이 조건은 원문에 없습니다: …&rdquo;. 부가 조건은 포함/별도 접미사를 벗긴 핵심 어휘만으로 일치라 하지 않으며, 원문에 반대 옵션이 있으면 condition_conflict. 원문 기준 시점과 정규화 값이 다르면 time_needs_confirmation.</li>
        <li>&lsquo;94,000원대&rsquo;·&lsquo;…정도/가량/내외&rsquo; 같은 어림 표현은 원문 숫자 표현이 같은 어림형일 때만 exact_match.</li>
        <li>1~17을 모두 통과(단일 후보 + 대상 구체 일치·경계 통과 + 다른 제품·추세·부정·비교·분모·한정어·제외·모집단 전체 일치·입력 전용 조건·근사 불일치 없음)일 때만 exact_match.</li>
        <li>4상태와 무관하게 조건 체크리스트와 직접 채우기·복사는 항상 동작합니다.</li>
      </ol>
      <p className="small">
        체크리스트 문구는 &ldquo;아래 항목은 입력하신 숫자를 인용할 때 확인할 수 있는 일반적인 조건입니다&rdquo;로 고정했습니다. 이는 모든
        입력에서 필요한 조건을 자동으로 식별한다는 뜻이 아닙니다. no_match 복사문에는 GenRank 출처·꼬리표를 붙이지 않고 &lsquo;GenRank 근거
        없음 · 사용자 입력&rsquo; 라벨만 붙입니다.
      </p>

      <h2>2. 조건 3분리 — 조건 세탁 금지</h2>
      <table>
        <thead>
          <tr>
            <th>구분</th>
            <th>뜻</th>
            <th>화면 표시</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>sourceConditions</td>
            <td>AI 원문(같은 응답)의 문장·표 머리글·같은 행에서 복원된 조건</td>
            <td>원문에서 복원</td>
          </tr>
          <tr>
            <td>userConditions</td>
            <td>사용자가 직접 입력한 조건. 원문인 척하지 않음</td>
            <td>사용자 직접 입력 · &ldquo;아래 조건은 작성자가 덧붙인 것이며 AI 답변에는 없습니다: …&rdquo; 별도 문장</td>
          </tr>
          <tr>
            <td>missingConditions</td>
            <td>원문에도 없는 미기재 조건</td>
            <td>원문에 없음 · 아래 선반(&lsquo;떨어지는 숫자&rsquo;)에서 직접 채우기</td>
          </tr>
        </tbody>
      </table>
      <p className="small">
        조건 상태 5종: source_restored · user_provided · officially_verified · unknown · not_applicable. 예: 금호 솔루스 TA21 94,000원에는
        규격 205/55R16·장착비 별도를 붙이지 않습니다(그 조건은 55,000원 쪽 행의 조건).
      </p>

      <h2>3. 인용 상태 4단계 · 공식 원자료 대조</h2>
      <ul>
        <li><strong>direct_confirmed</strong> — 문장 안에 출처 URL이 직접 표기되고 같은 답변 citations[]에 같은 경로 URL이 있으며 범위 초과 [n]이 없을 때만(또는 사람 대조). 현재 공개 86개 claim 중 0건입니다.</li>
        <li><strong>unresolved</strong> — 문장에 출처명·[n] 인용 번호가 있으나 문장↔URL 직접 연결이 확인되지 않음. &lsquo;인용 번호 [n]이 있으나, 이 숫자와 연결된 출처인지는 확인하지 못했습니다&rsquo;로 표시합니다.</li>
        <li><strong>answer_level</strong> — 답변 전체의 인용 목록에는 있으나 문장 단위 표지가 없음. &lsquo;이 답변의 인용 목록은 있으나 이 숫자의 출처는 문장에 표시되지 않았습니다&rsquo;로 표시합니다.</li>
        <li><strong>none</strong> — citations[]가 빈 배열일 때만 &lsquo;이 답변은 인용 URL을 반환하지 않았습니다&rsquo;.</li>
      </ul>
      <div className="callout">
        공식 원출처 대조는 <strong>아직 하지 않았습니다(not_performed · 0건)</strong>. 대조 우선순위는 단일 기준으로{" "}
        <strong>1 스드메(한국소비자원 참가격) → 2 공기청정기(제조사 공식 사양) → 3 산후조리원(한국소비자원)</strong> 입니다. 대조 전에는
        &lsquo;공식 문서와 일치&rsquo; 같은 단정 문장을 쓰지 않습니다.
      </div>

      <h2>4. 0콜 실측 — 1.4%는 보조 지표입니다</h2>
      <p>
        같은 주 43개 질문의 답변에서 단위 붙은 수치 표현 <strong>1,256개</strong>를 뽑아, 세 종류의 조건 관련 키워드(기간·시점 / 범위·지역·모집단 /
        산출 기준·조건)가 같은 문장에 함께 검출된 것은 <strong>17개(1.4%)</strong>였습니다. 문단 단위로 넓힌 검출 비율은 104개(8.3%,
        상한 아님), 금액(원 계열)만 보면 345개 중 7개(2.0%)입니다.
      </p>
      <p className="small">
        이 수치는 <strong>규칙 기반 대리 지표</strong>(의미 판정 아님)이며 서비스의 메인 발견이 아닌 보조 지표입니다. 표 머리글 미반영, 정규식
        미검출(205/55R16·중간가격), 무관 단어 통과, 분모 포함, 귀속 미검사, 복합 금액 오추출의 한계가 있습니다. 지표 품목 수치 주장 60~100개에
        대한 수작업 의미 검증을 계획하고 있습니다.
      </p>
      <h3>색인 실측 — 62.7%의 뜻</h3>
      <p>
        정규화 값+단위 검색 키 463개 중 125개(27.0%)가 2개 이상 질문에 등장하고, 그 키에 속한 토큰이 788개(1,256개 중 62.7%)입니다. 이
        62.7%는 <strong>값·단위 키의 질문 간 중복 실측</strong>이며, ambiguous_match 가 실제로 발생한 비율이 아닙니다. 그래서 대상·지표·표 열
        문맥을 검증합니다.
      </p>

      <h2>5. 정적 스냅샷 · 주 1회 GitHub Actions · 쿼터</h2>
      <p>
        사이트는 정적 HTML/JSON만 제공합니다(서버 API 0, 브라우저 번들에 키 없음). GitHub Actions가 주 1회 월요일 03:00 KST에{" "}
        <code>/runs</code> 1콜로 새 주 완료를 확인하고, 공개 질문의 결과를 GET으로 받아 응답 SHA-256·measured_at·week_start·
        methodology_version·발췌 위치를 manifest에 기록한 뒤 검증·커밋합니다. 키는 GitHub Actions Secret에만 둡니다.
      </p>
      <p className="small">
        한 주 수집은 질문 수 + 확인 1~2콜(약 10콜 안팎)로 부하가 낮지만, &lsquo;쿼터 위험 0&rsquo;이라고 단정하지 않습니다. 분당 한도·429·Retry-After에
        대응해 호출 간격·재시도 상한을 두고, 일부 실패 시 그 주의 새 스냅샷을 배포하지 않고 직전 주 스냅샷(이전 주 저장본 배지)을
        유지합니다. 1/19 이후에는 주간 수집을 중지하고 마지막 상태만 남깁니다.
      </p>
      <p className="small">
        <strong>주간 생존 판정의 현재 상태:</strong> 측정 주가 {index.weekly_tracking?.measured_weeks?.join(", ") ?? index.generated_for_week} (
        {index.weekly_tracking?.week_count ?? 1}개)이므로 화면에는 {index.weekly_tracking?.week_count && index.weekly_tracking.week_count >= 2 ? "주간 생존 기록" : "'주간 생존 기록'이 아니라 '측정 시점 고정 기록'"}으로 표시합니다.
        워크플로는 /runs 로 완료된 최신 주를 판별하고, 저장소 안(contract/)에서 기준 주 색인을 재빌드한 뒤 scripts/update_weekly_tracking.mjs 가
        data/snapshots/*/observed_claims.json 을 주 순서로 다시 적용합니다. 관측은 응답 전체가 아니라 문장·표 행 단위(scripts/lib/observe.mjs)이며,
        관측 없음·응답 누락은 not_checked, 관측은 있는데 대상·값이 없을 때만 not_found 입니다.
      </p>

      <h2>6. 화면·데이터의 정직한 한계</h2>
      <ul>
        <li>지금 지원 범위는 <strong>6개 품목(타이어·원룸 이사·인테리어·산후조리원·스드메·공기청정기)의 숫자 {index.claims.length}개</strong>입니다. 전체 질문을 자동 교열한다는 인상은 주지 않습니다.</li>
        <li>원문에 없는 조건을 채워 넣지 않습니다. 사용자 입력 조건은 별도 문장으로만 붙습니다.</li>
        <li>꼬리표는 숫자 주장 단위 claimId 로 발급되며, 데이터에는 /t/&#123;claimId&#125;/ 경로만 저장합니다. 복사할 때 브라우저가 현재 페이지 origin 으로 절대주소를 조립합니다. 측정 주 1개뿐이라 주간 생존 비교는 아직 결과가 없습니다.</li>
        <li>꼬리표 파일럿: 4주 연속 스냅샷이 있는 질문은 2개(토큰이 있는 질문 1개, home-air-best-heating)뿐이며 12-20→12-27 생존 5/24(20.8%)는 표본이 작아 홍보 수치가 아닙니다.</li>
        <li>측정 주({index.generated_for_week})는 GenRank가 답변을 측정한 주이지 가격·공식 통계의 조사 시점이 아닙니다. 5필드의 as_of(자료 기준 시점)와 구분합니다.</li>
        <li>2027-01-19 이후: 마지막 확인은 2027-01-17 측정 주 주간 추적 종료까지이며, 이후 답변에서의 존재 여부는 확인하지 않습니다.</li>
      </ul>

      <h2>7. 표본 · citations 통계</h2>
      <p className="small">
        최신 주 질문 43개 · 답변 258개 · 인용 1,262건 · 고유 도메인 478개. 표본 43문항의 citations[] 1,262건 중 GenRank.com 링크가 31회(2.46%)
        포함됐습니다. 수치 토큰이 있는 질문은 43개 중 41개입니다. 전체 6,551문항이 아닙니다.
      </p>

      <h2>8. 정정 기록 (v2.2 · v2.3 · v2.4 · v2.5 · v2.6 · v2.7)</h2>
      <ul>
        {CORRECTIONS.map(([id, title, body]) => (
          <li key={id}>
            <strong>{id} · {title}</strong> — {body}
          </li>
        ))}
      </ul>
      <p className="small">
        v2.1 이전 초안 단계 정정(corr-01~12)은 저장소의 사례 JSON에 감사용으로 보존되어 있습니다. 공개 화면의 CHANGELOG는 배포 이후 값·해석이
        바뀐 변경만 기록합니다.
      </p>

      <h2>9. 라이선스 · AI 사용 범위</h2>
      <p className="small">
        코드는 MIT. <code>data/</code>의 답변 발췌(public_excerpt)는 &ldquo;출처: GenRank.com&rdquo; 표시가 필요하며 MIT 라이선스 대상이 아닙니다.
        문구·교열문 작성에 AI 도구를 사용했고, 실측 수치·원문 substring·앵커 위치는 자동 검증(assert)으로 확인했습니다. 검증은 내부
        정합성(파일 존재·substring·수치 일치·금지 문자열 부재)을 보증하며 의미 정확성이나 공식 값의 진위를 보증하지 않습니다.
      </p>
      <p className="small">
        <Link href="/">← 교열기로 돌아가기</Link>
      </p>
    </article>
  );
}
