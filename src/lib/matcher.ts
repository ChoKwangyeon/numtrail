/**
 * 자유 입력 매칭 엔진 (v2.5) — schema_v2_7.json > match_decision_order 19단계 고정
 * 브라우저 로컬 0콜. 공개 색인(public_index_v2_7.json)만 사용한다.
 *
 * v2.3 수정 (4차 QA 치명 #2):
 *  - 숫자마다 절(clause) 단위로 귀속: 절 안에서만 대상·지표·표면·범위·시점·규격·부정을 판정
 *  - 부정문 / 입력 전용 규격·시점·부가 조건 / 근사('원대') / 지표 종류 불일치 → exact_match 금지
 *  - 절에 대상 어휘가 없으면 no_match(target_missing) — 다른 품목의 숫자를 권하지 않는다
 *
 * v2.4 수정 (5차 QA 치명 #1 — 의미 귀속 오류):
 *  - 문맥 절(context clause): 숫자 절 옆에 쉼표·연결어미로 이어진 '숫자 없는 절'을 붙여
 *    앞·뒤 절의 조건·부정을 버리지 않는다. ('205/55R16 기준, …94,000원' · '…이며 장착비 포함입니다' ·
 *    '…라는 말이 있지만, 사실이 아닙니다')
 *  - 앞 문장 대상 이어받기: 숫자 절에 대상이 없고, 바로 앞 문장에 숫자가 없으며 대상 어휘가 있으면 그 대상을 잇는다.
 *  - 같은 대상·숫자 나열('TA21, 94,000원')은 쉼표 앞 절의 대상을 잇는다.
 *  - 새 의미 검사: 범위·비교 표현(미만·이상·보다…), 수량·기간 분모(4개에·1주 vs 원/2주),
 *    가격·상품 상태 한정어(정가·할인가·중고·신품…), 제외 표현(제외한·빼고…) → exact 금지, partial + 확인 질문
 *  - groupSemantic 키에 populationLabel·unitDenominator·metricKey 추가.
 *    같은 응답 중복 조각은 '같은 값·같은 단위·같은 지표 분류'이고 지표명/모집단명 어휘가 겹칠 때만 합친다.
 *  - 후보 복수 시 절의 지표로 먼저 걸러 1개만 남으면 그 후보로 진행. 후보를 사용자가 고른 뒤에도 같은 검사를 다시 실행한다.
 *  - sourceHasExtra(): 포함/별도 접미사를 벗긴 핵심 어휘만으로 일치 판정하지 않는다(반대 옵션이면 conflict).
 *
 * v2.5 수정 (6차 QA 치명 — 변형·정규화 오류 전수):
 *  - 대상 별칭 경계 검사: TA21 이 TA210 에, 짧은 별칭이 긴 모델명 안에 부분 문자열로 걸리지 않는다.
 *  - 다른 제품·비교 표현(다른 제품·타 제품·~과 달리) → other_target_needs_confirmation.
 *  - 문맥에 앞뒤 문장(숫자 없는 문장)까지 포함: '…입니다. 사실이 아닙니다.' · '…입니다. 장착비 포함입니다.' · 'GPT-6 Luna가 …합니다. 가격은 94,000원입니다.'
 *  - 부정은 **값을 부정하는 부정**만(재고가 많지 않습니다 같은 별개 진술은 통과). '보기 어렵습니다' 추가.
 *  - 추세(올랐습니다·인상·하락) → trend_needs_confirmation. '부터 시작'·'이내'는 범위 표현, '할인 중'은 한정어.
 *  - 수량: 한글 수사(네 개·한 세트)·짝 추가, 숫자를 뗀 단위 단순 포함이 아니라 **수량값·단위 동등성**을 비교(4개 vs 원/개 → partial).
 *  - 기간: 일주일·한 달 같은 한글 기간을 정규화해 원문 분모(2주)와 비교. 날짜의 '27일'(12월 27일)은 기간에서 제외.
 *  - 모집단: 검출된 여러 모집단이 **모두** 원문 표 열과 맞아야 통과(하나만 맞으면 통과하던 pops.some 제거).
 *  - 기준 시점: 연도만 같은 경우를 통과시키던 양방향 startsWith 제거 — 정규화 값이 같을 때만.
 * v2.6 수정 (7차 QA 치명 — 대상 오귀속·금액 경계 회귀):
 *  - 금액 앞 경계는 영문·숫자·쉼표·소수점만 막는다 — '가격은94,000원'·'약94,000원' 이 0원으로 잘리지 않는다.
 *  - 다른 제품 실명(넥센 AU5·금호 KU50·한국 키너지)과 모델명 토큰을 매처에서도 거른다(other_target_needs_confirmation).
 *  - AI 이름 별칭(ChatGPT·GPT·제미나이·Gemini·클로드·Claude·그록·Grok·코파일럿·퍼플렉시티…)을 surface_mismatch 로 거른다.
 *  - '쿠폰 적용가' 한정어 · 불특정 수량(두세 개·몇 개·여러 개) · '최소·적어도·넘습니다' 범위 · 지난 시점(예전·이전·작년…) ·
 *    다른 지표(공임·렌탈료) · 객실 유형(특실·일반실) · 다음 문장의 실제값 진술('실제 가격은 110,000원입니다')을 partial 로 내린다.
 *  - 과잉 partial 완화: 앞뒤 '숫자 없는 문장'은 값을 가리키거나 조건(부가 조건·기준)을 말할 때만 조건 검사에 포함한다
 *    ('요즘 물가가 많이 올랐습니다.' · '서울에 사는 분께 추천합니다.' 는 조건으로 끌어오지 않는다).
 */
import {
  extractNumericTokens,
  extractSentenceConditions,
  type NumToken,
  type SentenceConditions,
} from "./normalize";
import { clausesOf, type ClauseSegment } from "./clause";
import type { MatchState, PublicClaim, PublicIndex } from "./schema";

export type TargetMatch = "specific" | "generic" | "none";

export interface Candidate {
  claim: PublicClaim;
  /** 같은 의미 단위로 합쳐진 claim 들 (대표 claim 포함) */
  members: PublicClaim[];
  mergedEvidenceIds: string[];
  mergedClaimIds: string[];
  targetMatch: TargetMatch;
  /** v2.7: 현재 값인지(최신 인용) 최초 인용 원본인지 */
  origin?: "current" | "original";
  /** v2.7: 이 claim 의 현재 색인 값(최초 인용 후보일 때 안내용) */
  currentClaim?: PublicClaim;
}

export interface TokenResult {
  token: NumToken;
  state: MatchState;
  reason: string;
  message: string;
  candidates: Candidate[];
  selected: Candidate | null;
  metricConfirmation: string | null;
  surfaceMismatch: string | null;
  metricInputKind: string | null;
  /** 판정에 쓴 절(span) — 화면 상세에만 표시 */
  clauseText: string | null;
  /** v2.4: 문맥으로 붙인 옆 절(숫자 없는 절)까지 포함한 판정 범위 텍스트 */
  contextText?: string | null;
}

export interface ChecklistItem {
  label: string;
  present: boolean;
  value: string;
}

export interface MatcherResult {
  input: string;
  state: MatchState;
  tokens: TokenResult[];
  checklist: ChecklistItem[];
  checklistIntro: string;
  noMatchNote: string;
  indexScopeText: string;
  sentenceConditions: SentenceConditions;
}

interface MetricTerm {
  term: string;
  kind: string;
}

// 긴 어휘 우선. '청정면적' 과 '사용면적' 은 의도적으로 다른 kind 다 (동의어 미확인 → partial_match).
const METRIC_TERMS: MetricTerm[] = [
  { term: "적정 청정 공간", kind: "area_clean" },
  { term: "청정면적", kind: "area_clean" },
  { term: "청정 면적", kind: "area_clean" },
  { term: "청정 공간", kind: "area_clean" },
  { term: "사용면적", kind: "area_use" },
  { term: "사용 면적", kind: "area_use" },
  { term: "총공사비", kind: "total_cost" },
  { term: "총 공사비", kind: "total_cost" },
  { term: "마사지 비용", kind: "other_metric" },
  { term: "마사지", kind: "other_metric" },
  { term: "배달비", kind: "other_metric" },
  { term: "월 렌탈료", kind: "other_metric" },
  { term: "렌탈료", kind: "other_metric" },
  { term: "공임", kind: "other_metric" },
  { term: "교체비", kind: "other_metric" },
  { term: "평당 단가", kind: "per_pyeong" },
  { term: "회원 할인가", kind: "price_any" },
  { term: "중간가격", kind: "median" },
  { term: "중간값", kind: "median" },
  { term: "중앙값", kind: "median" },
  { term: "평균가", kind: "avg" },
  { term: "평균 가격", kind: "avg" },
  { term: "평균", kind: "avg" },
  { term: "최저가", kind: "min" },
  { term: "최저", kind: "min" },
  { term: "최대", kind: "max" },
  { term: "최고", kind: "max" },
  { term: "가격대", kind: "price_any" },
  { term: "판매가", kind: "price_any" },
  { term: "상품 가격", kind: "price_any" },
  { term: "검색 가격", kind: "price_any" },
  { term: "정가", kind: "price_any" },
  { term: "할인가", kind: "price_any" },
  { term: "시작가", kind: "price_any" },
  { term: "평당", kind: "per_pyeong" },
  { term: "가격", kind: "price_any" },
  { term: "면적", kind: "area_generic" },
  { term: "비율", kind: "ratio" },
];

/** 통계 종류(포괄 '가격' 어휘보다 우선하는 지표) */
const SPECIFIC_METRIC_KINDS = new Set(["avg", "median", "min", "max", "per_pyeong", "total_cost", "ratio", "area_use", "area_clean", "other_metric"]);

const POP_TERMS = [
  "서울 일반실", "서울 강남", "민간 일반실", "공공산후조리원", "10km 이내", "같은 시·군·구 내",
  "비수도권", "수도권", "전국", "서울", "인천", "경기", "강남", "민간", "공공", "평일", "주말",
  // v2.5: 주요 지역(원문에 없는 지역 조건 — 예: '부산 기준입니다' — 도 모집단 조건으로 잡는다)
  "부산", "대구", "대전", "울산", "세종", "광주", "경북", "경남", "전북", "전남", "충북", "충남", "강원", "제주",
];

// ── v2.4 의미 한정어 사전 ────────────────────────────────────────────────
/** 범위·비교 표현 — 원문 숫자 표현에도 같은 말이 있을 때만 통과(c05-q03 '50만원 이상' 등) */
const BOUND_WORDS = ["미만의", "이하의", "이상의", "이하", "초과", "이상", "미만", "넘게", "넘는", "넘습니다", "넘어", "넘지", "보다", "이내", "부터", "최소", "최대", "적어도"];
/** 어림 표현 — 원문에 없으면 확인 질문 */
const APPROX_WORDS = ["정도", "가량", "내외", "약간", "수준"];
/** v2.6: 가격·상품 상태 한정어 — 원문 지표·숫자 표현에 같은 말이 있을 때만 통과 */
const QUALIFIER_TERMS = [
  "공식몰 정가", "공식 정가", "회원 할인가", "회원가", "소비자가", "출고가", "도매가", "할인가", "특별가", "행사가", "정가",
  "중고품", "중고", "신품", "새 제품", "리퍼비시", "리퍼", "개봉", "면세",
  // v2.5: '할인 중'·'세일'·'특가'·'쿠폰가' — 원문 지표·숫자에 같은 말이 없으면 한정어
  "할인", "세일", "특가", "쿠폰가",
  // v2.6: '쿠폰 적용가' · 객실 유형(특실·1인실…) — 원문에 같은 말이 없으면 한정어
  "쿠폰 적용가", "쿠폰적용가", "쿠폰 적용", "쿠폰적용", "쿠폰", "특실", "일반실", "VIP실", "1인실", "2인실", "다인실",
];
/** v2.5: 가격 변화·추세 서술 — 원문 숫자 표현·지표에 없으면 확인 질문 */
const TREND_WORDS = ["올랐", "오른", "인상", "상승", "하락", "내렸", "내린", "떨어", "변동", "싸졌", "비싸졌", "급등", "급락",
  // v2.6: 지난 시점·과거 시점 표현(단순 '-이었습니다' 는 추세로 보지 않는다 — 연도·기준 시점 검사에서 따로 본다)
  "예전", "이전에", "과거", "작년", "지난해", "지난달", "한때", "지난 주", "지난주"];
/** 제외 표현 — 이 숫자가 가리키는 대상·집단에서 빠진다는 뜻이므로 원문 대조 없이 확인 질문 */
const EXCLUSION_WORDS = ["제외한", "제외하고", "제외", "빼고", "말고", "대신", "이외", "외에"];
/** v2.5: 다른 제품·비교 대상 서술 — 이 숫자가 이 대상의 값이 아니다 */
const OTHER_TARGET_RE = /(?:과|와)\s*달리|다른\s*(?:제품|모델|브랜드|상품|타이어|제조사)|타\s*(?:제품|모델|브랜드|사)|타사/;
/** v2.6: 모델명 토큰(영문 2자+ + 숫자) — 색인에 없는 다른 제품 실명(넥센 AU5·금호 KU50 등)을 거른다 */
const OTHER_MODEL_RE = /[A-Za-z]{2,}\s*-?\s*\d+[A-Za-z0-9+]*/g;
/** v2.6: 다른 제품 브랜드명(원문에 없는 경쟁 제품) */
const OTHER_BRAND_TERMS = ["키너지", "한국타이어", "넥센", "엔페라", "엔프리즈", "미쉐린", "콘티넨탈", "피렐리", "브리지스톤", "굿이어", "던롭", "요코하마", "위닉스", "샤오미", "다이슨", "쿠쿠", "퓨리케어", "비스포크",
  // v2.7: 금지어 목록 밖에서 재현된 다른 제품·브랜드 실명
  "벤투스", "쿠퍼", "블루스카이"];
/** v2.6: AI 답변 이름 별칭 — 실제 표면 이름 6개 외에 사람들이 쓰는 이름을 surface_mismatch 로 거른다 */
const AI_SURFACE_HINTS = ["chatgpt", "챗지피티", "제미나이", "gemini", "클로드", "claude", "그록", "grok", "코파일럿", "copilot", "퍼플렉시티", "perplexity", "gpt", "naver ai", "네이버 ai", "google ai", "구글 ai",
  // v2.7: 다른 AI 서비스 이름·'네이버는' 같은 화자 귀속
  "뤼튼", "딥시크", "deepseek", "wrtn", "llama", "네이버는", "네이버가"];
/** v2.6: 다음 문장·다음 절에서 다른 실제값을 말할 때 쓰는 대조 표지 */
const CONFLICT_VALUE_RE = /(실제|진짜|정확|정정|현재|지금은|지금|다만|하지만|그러나|반면|반대로|바뀐|인상|인하|올랐|내렸|아닌)/;
/** v2.5: 문맥 절의 부정이 '값·주장'을 부정할 때만 값을 부정하는 말로 본다(재고 부정문은 통과) */
const VALUE_REF_RE = /(사실|말|것|주장|얘기|이야기|그렇|그게|그건|그것|이건|이것|저건|값|가격|숫자|금액|비용|기준|내용|보기|정도|정확|맞지)/;

/** 수량 단위(개당·건당 분모가 바뀌는 말) — v2.5: 경계·'짝' 추가, 뒤 낱말(장점 등) 오인 방지 */
const QTY_UNIT = "개|세트|박스|병|건|회|벌|종|장|조각|켤레|쌍|짝|팩|묶음|롤|입|통|봉|대|본|바퀴";
const QTY_FOLLOW = "(?=$|[\\s,.!?;:()\\[\\]]|에|당|씩|짜리|기준|정도|분|만|의|도|는|은|이|가|를|을|로|와|과|나)";
const QUANTITY_RE = new RegExp(`(?<![A-Za-z0-9])(\\d+)\\s*(${QTY_UNIT})${QTY_FOLLOW}`, "g");
const KOREAN_NUM: Record<string, number> = { 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10 };
const KOREAN_QUANTITY_RE = new RegExp(`(?<![A-Za-z0-9가-힣])(${Object.keys(KOREAN_NUM).join("|")})\\s*(${QTY_UNIT})${QTY_FOLLOW}`, "g");
// v2.6: 불특정 복수 수량('두세 개'·'몇 개'·'여러 개'·'수 개') — qty=-1 로 수량 불일치 처리
const INDEFINITE_QUANTITY_RE = new RegExp(`(?<![A-Za-z0-9가-힣])(두세|두\\s*세|몇|여러|수|약간의?)\\s*(${QTY_UNIT})${QTY_FOLLOW}`, "g");
/** 기간 분모 — v2.5: 경계 추가, 한글 기간(일주일·한 달…) 별도 */
const PERIOD_UNIT = "개월|달|주일|주|일|년|시간";
const PERIOD_FOLLOW = "(?=$|[\\s,.!?;:()\\[\\]]|에|당|씩|짜리|기준|정도|분|만|의|도|는|은|이|가|를|을|로|와|과|나)";
const PERIOD_WORD_RE = new RegExp(`(?<![A-Za-z0-9])(\\d+)\\s*(${PERIOD_UNIT})${PERIOD_FOLLOW}`, "g");
const KOREAN_PERIOD_RE = /(?<![A-Za-z0-9가-힣])(일주일|이주일|한\s*주일|한\s*주|두\s*주|세\s*주|한\s*달|두\s*달|세\s*달|하루|이틀|사흘|한\s*해|일\s*년|이\s*년)/g;
const KOREAN_PERIOD_MAP: [RegExp, number, string][] = [
  [/^일주일$/, 1, "주"], [/^이주일$/, 2, "주"], [/^한\s*주일$/, 1, "주"], [/^한\s*주$/, 1, "주"], [/^두\s*주$/, 2, "주"], [/^세\s*주$/, 3, "주"],
  [/^한\s*달$/, 1, "개월"], [/^두\s*달$/, 2, "개월"], [/^세\s*달$/, 3, "개월"],
  [/^하루$/, 1, "일"], [/^이틀$/, 2, "일"], [/^사흘$/, 3, "일"], [/^한\s*해$/, 1, "년"], [/^일\s*년$/, 1, "년"], [/^이\s*년$/, 2, "년"],
];

const TARGET_HINT_LABEL: Record<string, string> = {
  target_mismatch: "대상 불일치",
  target_missing: "절에 대상 없음",
  no_value_in_public_index: "공개 색인에 없는 숫자",
  no_numeric_token: "숫자 없음",
};

export function normText(s: string): string {
  return s.toLowerCase().replace(/[\s\u00b7·,.'"“”‘’()\[\]{}<>「」『』:;!?~∼\-–—/\\]/g, "");
}

function normCompact(s: string): string {
  return s.toLowerCase().replace(/\s+/g, "");
}

/** 절 안의 지표 어휘 전부 (긴 어휘가 짧은 어휘를 포함하면 긴 것만 남긴다) */
export function detectMetrics(input: string): MetricTerm[] {
  const n = normText(input);
  const found: MetricTerm[] = [];
  const sorted = [...METRIC_TERMS].sort((a, b) => normText(b.term).length - normText(a.term).length);
  for (const mt of sorted) {
    const tn = normText(mt.term);
    if (!n.includes(tn)) continue;
    // 이미 찾은 더 긴 어휘에 포함된 짧은 어휘는 건너뛴다 (예: '중간가격' 안의 '가격')
    if (found.some((f) => normText(f.term).includes(tn))) continue;
    found.push(mt);
  }
  return found;
}

/** 대표 지표 어휘 — 통계 종류(평균·최저·중간값·면적 등)를 포괄 '가격'보다 우선 */
export function detectMetric(input: string): MetricTerm | null {
  const all = detectMetrics(input);
  if (all.length === 0) return null;
  const specific = all.find((m) => SPECIFIC_METRIC_KINDS.has(m.kind));
  return specific ?? all[0];
}

export function detectSurfaces(input: string, surfaces: string[]): string[] {
  const n = normText(input);
  return surfaces.filter((s) => n.includes(normText(s)));
}

export function detectPopulations(input: string): string[] {
  const n = normText(input);
  const found: string[] = [];
  const sorted = [...POP_TERMS].sort((a, b) => b.length - a.length);
  for (const p of sorted) {
    const pn = normText(p);
    if (!n.includes(pn)) continue;
    // 더 긴 어휘에 포함된 짧은 어휘는 건너뛴다 (예: '서울 일반실' 안의 '서울')
    if (found.some((f) => normText(f).includes(pn))) continue;
    found.push(p);
  }
  return found;
}

export function compatibleMetric(inputKind: string, claimClass: string): boolean {
  switch (inputKind) {
    case "price_any":
      return claimClass.startsWith("price_");
    case "avg":
      return claimClass === "price_avg";
    case "median":
      return claimClass === "price_median";
    case "min":
      return claimClass === "price_min";
    case "max":
      return claimClass === "price_max";
    case "area_use":
      return claimClass === "area_use";
    case "area_clean":
      return claimClass === "area_clean";
    case "area_generic":
      return claimClass === "area_use" || claimClass === "area_clean";
    case "per_pyeong":
      return claimClass === "per_pyeong";
    case "total_cost":
      return claimClass === "total_cost";
    case "ratio":
      return claimClass === "ratio";
    case "other_metric":
      // v2.6: 공임·렌탈료·교체비 같은 다른 지표는 이 숫자의 지표가 아니다
      return false;
    default:
      return true;
  }
}

// ── 절 안의 조건 추출 ───────────────────────────────────────────────
const SPEC_RE = /\b\d{3}\s*\/\s*\d{2}\s*[Rr]\s*\d{2}\b/g;
const PERIOD_RE = /(19|20)\d{2}\s*년(?:\s*\d{1,2}\s*월)?/g;
const RELATIVE_PERIOD_RE = /(올해|작년|재작년|현재|최근|이번\s*주|지난\s*주)\s*(?:기준)?/g;
const EXTRA_RES: RegExp[] = [
  /(장착비|장착\s*비용|장착\s*여부)\s*(포함|별도|미포함|제외)?/g,
  // v2.7: '장착 포함' · '배달비 …'
  /장착\s*(포함|별도|미포함|제외)/g,
  /(배달비|배달\s*비용)\s*(포함|별도|미포함|제외)?/g,
  /(VAT|부가세)\s*(포함|별도|제외)?/gi,
  /(배송비|설치비|철거비|운반비|샷시|에어컨|몰딩)\s*(포함|별도|제외)?/g,
  /(10km\s*이내|평일|주말)\s*(?:기준)?/g,
];

function pad2(n: string): string {
  return n.padStart(2, "0").replace(/\s+/g, "");
}

function normPeriod(p: string): string {
  return p.replace(/\s+/g, "").replace(/년(\d)월/, "년0$1월").replace(/(\d{4})년(\d{1,2})월/, (_m, y, mo) => `${y}년${pad2(mo)}월`);
}

export interface ClauseConditions {
  specs: string[];
  periods: string[];
  extras: string[];
}

export function extractClauseConditions(clause: string): ClauseConditions {
  const specs = Array.from(new Set((clause.match(SPEC_RE) ?? []).map((s) => s.replace(/\s+/g, "").toUpperCase())));
  const periods = new Set<string>();
  for (const m of clause.matchAll(PERIOD_RE)) periods.add(normPeriod(m[0]));
  for (const m of clause.matchAll(RELATIVE_PERIOD_RE)) periods.add(m[1].replace(/\s+/g, ""));
  const extras = new Set<string>();
  for (const re of EXTRA_RES) {
    re.lastIndex = 0;
    for (const m of clause.matchAll(re)) {
      const phrase = (m[0] || "").replace(/\s+/g, " ").trim();
      if (phrase) extras.add(phrase);
    }
  }
  return { specs, periods: Array.from(periods), extras: Array.from(extras) };
}

const NEGATION_RE = /(아닙|아닌|아니(?:라|다|었|에|면|고|며)|않(?:습|았|는|다|음|고|은|지|았|으면)|못하|틀렸|틀린|잘못|거짓|오류|아님|반대|어렵|오해|착각|혼동|오인|잘못\s*(?:알|인|된)|사실과\s*다[르릅]|사실이\s*아니|가짜|허위|낚시|루머|오정보|안\s*됩|안\s*돼|안\s*된|못\s*됩)/;

/** v2.4: 부정 표현은 절 안 어디에 있든(숫자 앞·뒤, 문맥 절 포함) 부정으로 본다 */
export function clauseHasNegation(clause: string, _tokenStartInClause?: number, _tokenEndInClause?: number): boolean {
  return NEGATION_RE.test(clause);
}

/** 원문 근거 텍스트(같은 응답 안) — 조건이 원문에 있었는지 대조하는 데만 쓴다 */
function claimSourceBlob(c: PublicClaim): string {
  return [
    ...c.sourceConditions,
    c.populationLabel ?? "",
    c.metric,
    c.metricKey ?? "",
    ...(c.metricAliases ?? []),
    c.asOfLabel ?? "",
    c.spec ?? "",
    c.target,
  ].join(" ");
}

/** 한정어·범위 표현 대조용 — 원문의 숫자 표현·지표·조건 이름 전체 */
function claimSearchText(c: PublicClaim): string {
  return [
    c.rawNumber,
    c.metric,
    c.metricKey ?? "",
    ...(c.metricAliases ?? []),
    c.populationLabel ?? "",
    c.spec ?? "",
    c.unitDenominator,
    c.sentenceCore,
    ...c.sourceConditions,
  ].join(" ");
}

function sourceHasSpec(c: PublicClaim, spec: string): boolean {
  const blob = claimSourceBlob(c).toUpperCase().replace(/\s+/g, "");
  return blob.includes(spec.toUpperCase()) || (c.spec ?? "").toUpperCase().replace(/\s+/g, "") === spec.toUpperCase();
}

export type ExtraMatch = "match" | "conflict" | "absent";

/**
 * v2.4: 부가 조건(장착비 포함/별도 등) 대조 — 접미사(포함·별도)를 벗긴 핵심 어휘만으로 일치라 하지 않는다.
 * 원문에 반대 옵션이 적혀 있으면 conflict.
 */
export function sourceHasExtra(c: PublicClaim, extra: string): ExtraMatch {
  const blob = normCompact(claimSourceBlob(c));
  const ex = normCompact(extra);
  if (!ex) return "match";
  if (blob.includes(ex)) return "match";
  const optMatch = ex.match(/(미포함|포함|별도|제외)$/);
  const core = optMatch ? ex.slice(0, -optMatch[1].length) : ex;
  if (core.length < 2) return "absent";
  const idx = blob.indexOf(core);
  if (idx < 0) return "absent";
  if (!optMatch) return "match";
  const opt = optMatch[1];
  const around = blob.slice(idx + core.length, idx + core.length + 4);
  if (around.startsWith(opt)) return "match";
  const opposite: Record<string, string[]> = { 포함: ["별도", "미포함", "제외"], 별도: ["포함"], 제외: ["포함"], 미포함: ["포함"] };
  if ((opposite[opt] ?? []).some((o) => around.startsWith(o))) return "conflict";
  // 원문에 핵심 어휘가 옵션 없이만 적혀 있으면 포함/별도 여부는 확인되지 않은 조건이다
  return "absent";
}

function periodMatchesClaim(c: PublicClaim, period: string): boolean {
  if (!c.asOfLabel) return false;
  // v2.5: 연도만 같은 경우(startsWith)를 통과시키지 않는다 — 정규화 값이 같을 때만.
  return normPeriod(c.asOfLabel) === normPeriod(period);
}

/** 공백을 보존한 느슨한 정규화 — ASCII 경계 검사를 하기 위해(TA21 vs TA210) */
function normLoose(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\.,·'"“”‘’()\[\]{}<>「」『』:;!?~∼\-–—/\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** 별칭이 경계 안에서만 일치하는지 — 별칭이 ASCII 영숫자로 시작/끝나면 이웃 글자도 ASCII 영숫자면 안 된다 */
function aliasFoundIn(haystackLoose: string, alias: string): boolean {
  const a = normLoose(alias);
  if (!a) return false;
  let from = 0;
  while (from <= haystackLoose.length - a.length) {
    const i = haystackLoose.indexOf(a, from);
    if (i < 0) return false;
    const before = i > 0 ? haystackLoose[i - 1] : "";
    const after = i + a.length < haystackLoose.length ? haystackLoose[i + a.length] : "";
    const firstOk = !/[a-z0-9]/.test(a[0]) || !/[a-z0-9]/.test(before);
    const lastOk = !/[a-z0-9]/.test(a[a.length - 1]) || !/[a-z0-9]/.test(after);
    if (firstOk && lastOk) return true;
    from = i + 1;
  }
  return false;
}

function targetMatchFor(claim: PublicClaim, inputRaw: string): TargetMatch {
  const hay = normLoose(inputRaw);
  const aliases = [claim.target, ...claim.targetAliases]
    .filter((a) => normLoose(a).length >= 2)
    .sort((a, b) => normLoose(b).length - normLoose(a).length);
  for (const a of aliases) if (aliasFoundIn(hay, a)) return "specific";
  for (const g of claim.targetGeneric.filter((x) => normLoose(x).length >= 2)) {
    if (aliasFoundIn(hay, g)) return "generic";
  }
  return "none";
}

function anyTargetLexiconInInput(index: PublicIndex, inputRaw: string): boolean {
  const hay = normLoose(inputRaw);
  const terms = [...index.target_lexicon, ...index.generic_target_lexicon].filter((x) => normLoose(x).length >= 2);
  return terms.some((t) => aliasFoundIn(hay, t));
}

// ── v2.6: 다른 제품 실명·모델명·AI 이름 거르기 ─────────────────────────────────
function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** ASCII 경계를 지키며 자기 별칭만 지워 다른 제품 실명·모델명을 찾는다 */
function stripAliasTokens(text: string, alias: string): string {
  const esc = escapeRegExp(alias);
  const pre = /^[A-Za-z0-9]/.test(alias) ? "(?<![A-Za-z0-9])" : "";
  const post = /[A-Za-z0-9]$/.test(alias) ? "(?![A-Za-z0-9])" : "";
  return text.replace(new RegExp(pre + esc + post, "gi"), " ");
}

/** 다른 AI 답변 이름이 문장에 있는데 이 숫자의 측정 답변 표면이 아닐 때 그 이름 */
function otherSurfaceHint(text: string, members: PublicClaim[], surfaceNames: string[]): string | null {
  let t = text.toLowerCase();
  // v2.7: 정식 표면명('Naver AI Briefing' 등)을 먼저 모두 지운 뒤 별칭을 본다 — 자기 정식 표면명이
  //       별칭 'naver ai' 로 다시 걸려 surface_mismatch 로 오판되던 버그 수정
  const allNames = Array.from(new Set(surfaceNames.filter(Boolean).map((s) => s.toLowerCase()))).sort((a, b) => b.length - a.length);
  for (const sl of allNames) t = t.split(sl).join(" ");
  for (const h of AI_SURFACE_HINTS) {
    if (t.includes(h)) return h === "gpt" ? "GPT" : h.replace(/[는가]$/, "") || h;
  }
  void members;
  return null;
}

/** 다른 제품 실명(모델명 토큰·경쟁 브랜드·색인 모델명)이 문장에 있을 때 그 이름 */
function otherTargetSignal(text: string, claim: PublicClaim, index: PublicIndex | null): string | null {
  let t = text;
  const ownAliases = [claim.target, ...claim.targetAliases].filter((a) => a && a.length >= 2).sort((a, b) => b.length - a.length);
  for (const a of ownAliases) t = stripAliasTokens(t, a);
  for (const s of index?.surface_names ?? []) if (s) t = t.split(new RegExp(escapeRegExp(s), "gi")).join(" ");
  // 경쟁 브랜드(한국 키너지 등) — 자기 이름·지표·조건 어휘 안에 들어 있으면 제외
  const ownBlob = normText([claim.target, claim.metric, claim.populationLabel ?? "", claim.spec ?? "", ...claim.targetAliases, ...(claim.metricAliases ?? [])].join(" "));
  const loose = normLoose(t);
  for (const b of OTHER_BRAND_TERMS) {
    const bn = normText(b);
    if (!bn || ownBlob.includes(bn)) continue;
    if (aliasFoundIn(loose, b)) return b;
  }
  // 영문+숫자 모델명 토큰(AU5·KU50·TA210 등)
  const m = t.match(OTHER_MODEL_RE);
  if (m && m.length > 0) return m[0].trim();
  // 색인에 있는 다른 모델명 토큰
  for (const term of index?.target_lexicon ?? []) {
    if (!/[0-9]/.test(term) || !/[A-Za-z0-9]/.test(term)) continue;
    const tn = normText(term);
    if (!tn || ownBlob.includes(tn)) continue;
    if (aliasFoundIn(loose, term)) return term;
  }
  return null;
}

function hasApproxMarker(raw: string): boolean {
  const s = (raw || "").trim();
  return /(약|대략|가량|정도|내외)/.test(s) || /대$/.test(s);
}

/** v2.7: 원문 claim 이 어림 표현을 쓰는지 — rawNumber 뿐 아니라 생성 문장·공개 발췌에서 숫자 표현 주변도 본다('94,000원 수준') */
function claimHasApprox(c: PublicClaim): boolean {
  if (hasApproxMarker(c.rawNumber || "")) return true;
  const raw = c.rawNumber || "";
  if (!raw) return false;
  const blob = [c.sentenceCore || "", c.publicExcerpt || "", ...(c.sourceConditions ?? [])].join(" ");
  let from = 0;
  while (from < blob.length) {
    const i = blob.indexOf(raw, from);
    if (i < 0) break;
    const around = blob.slice(Math.max(0, i - 4), i + raw.length + 8);
    if (/(약|대략|약간|가량|정도|내외|수준)/.test(around)) return true;
    from = i + raw.length;
  }
  return false;
}

/** v2.7: 다른 AI 서비스 화자(네이버는·뤼튼은 등) — 주어 검사 전에 걸러 표면 불일치로 본다 */
const OTHER_SPEAKER_RE = /(뤼튼|딥시크|deepseek|wrtn|네이버는|네이버가|카카오는|카카오가|구글은|구글이|빙은|빙이)/i;

/**
 * v2.7: 문맥 극성·주어 귀속 검사 — 숫자 절의 주어가 이 claim 의 대상이 아닌 다른 제품·명사일 때
 * '쿠퍼 타이어는 94,000원' · 'TA21과 한국 벤투스 중 벤투스가 94,000원' · '배달비는 94,000원' ·
 * '뤼튼은 … 94,000원' 을 exact 로 통과시키지 않는다.
 */
function otherSubjectSignal(ctx: TokenContext, token: NumToken, claim: PublicClaim, index: PublicIndex | null): string | null {
  const localStart = token.start - ctx.ownClause.start;
  if (localStart <= 0) return null;
  const prefix = ctx.ownText.slice(0, localStart);
  const tokens = prefix.split(/\s+/).filter(Boolean);
  let subjectPhrase = "";
  // 1) 'A와 B 중 B가 …' 선택 구문: '중' 이 독립된 낱말일 때만 (중간값·중급형 오인 금지)
  let midIdx = -1;
  for (let i = tokens.length - 1; i >= 0; i--) {
    if (tokens[i].replace(/[,.!?;:()\[\]{}"'“”‘’]/g, "") === "중") {
      midIdx = i;
      break;
    }
  }
  if (midIdx >= 0 && midIdx + 1 < tokens.length) {
    const after = tokens.slice(midIdx + 1).join(" ").replace(/[,.!?;:()\[\]{}"'“”‘’]/g, " ").trim();
    if (after) subjectPhrase = after;
  }
  // 2) 숫자 앞의 마지막 주어 토큰(…은/는/이/가) — 절 시작부터 주어 토큰까지를 주어 구로 본다
  //    ('샤오미 공기청정기 4 컴팩트는' 같은 다단어 별칭·'쿠퍼 타이어는' 같은 미등록 제품명)
  if (!subjectPhrase) {
    let foundIdx = -1;
    for (let i = tokens.length - 1; i >= 0; i--) {
      const w = tokens[i].replace(/[,.!?;:()\[\]{}"'“”‘’]/g, "");
      if (!w) continue;
      if (!/(은|는|이|가)$/.test(w) || /[㎡%원점배]$/.test(w)) continue;
      const stem = w.replace(/(은|는|이|가)$/, "");
      if (stem.length < 2) continue;
      if (/^[\d,.]+$/.test(stem)) continue; // 숫자 값은 주어가 아니다
      foundIdx = i;
      break;
    }
    if (foundIdx >= 0) {
      const startIdx = Math.max(0, foundIdx - 5);
      subjectPhrase = tokens.slice(startIdx, foundIdx + 1).join(" ");
    }
  }
  if (!subjectPhrase) return null;
  const sp = normLoose(subjectPhrase);
  // 자기 대상 별칭·표면 이름은 정상
  for (const a of [claim.target, ...claim.targetAliases, ...claim.targetGeneric]) {
    if (a && a.length >= 2 && aliasFoundIn(sp, a)) return null;
  }
  for (const s of index?.surface_names ?? []) if (s && aliasFoundIn(sp, s)) return null;
  // 주어 구를 낱말로 나눠 — 모든 낱말이 값·지표·조건·한정어 어휘면 정상(가격은·평균은·전국 평균은·중고가는 …)
  const words = subjectPhrase
    .split(/\s+/)
    .map((w) => w.replace(/(은|는|이|가)$/, "").replace(/[,.!?;:()\[\]{}"'“”‘’]/g, "").trim())
    .filter((w) => w.length >= 1);
  const allowed: string[] = [
    ...POP_TERMS, ...METRIC_TERMS.map((m) => m.term), ...QUALIFIER_TERMS, ...APPROX_WORDS, ...BOUND_WORDS, ...TREND_WORDS, ...EXCLUSION_WORDS,
    "값", "숫자", "금액", "비용", "요금", "가격", "가격대", "수준", "평균", "최저", "최고", "최대", "최소", "범위", "시작가", "단가", "시세", "견적", "총액", "합계", "차이", "비율", "평당", "수치", "통계", "자료", "답변", "문장", "질문", "내용", "기준", "때", "경우",
    "타이어", "공기청정기", "산후조리원", "스드메", "원룸 이사", "아파트 인테리어", "조리원",
  ].map((w) => normText(w)).filter((w) => w.length >= 2);
  const unknown = words.filter((w) => {
    if (w.length < 2 || /^[\d,.]+$/.test(w)) return false;
    const wf = normText(w);
    return !allowed.some((a) => a && (wf === a || wf.includes(a)));
  });
  if (unknown.length === 0) return null;
  return subjectPhrase.replace(/(은|는|이|가)\s*$/, "").replace(/[,.!?;:()\[\]{}"'“”‘’]/g, "").trim() || subjectPhrase.trim();
}

function pickPrimary(claims: PublicClaim[]): PublicClaim {
  const score = (c: PublicClaim) =>
    (c.evidenceAnchors.some((a) => a.role === "metric") ? 4 : 0) +
    (c.sourceConditions.some((s) => s.startsWith("지표")) ? 2 : 0) +
    c.evidenceAnchors.length;
  return [...claims].sort((a, b) => score(b) - score(a) || a.claimId.localeCompare(b.claimId))[0];
}

/** v2.7: claim 의 현재 값·단위 키 — lookupClaims·evaluateCandidate 키 일치 재검사에 쓴다 */
function valueKeyOfClaim(c: PublicClaim): string {
  if (c.min !== null && c.min !== undefined && c.max !== null && c.max !== undefined) return `range:${c.min}|${c.max}|${c.unit}`;
  if (c.normalizedValue !== null && c.normalizedValue !== undefined) return `point:${c.normalizedValue}|${c.unit}`;
  const head = String(c.valueKey ?? "").split("|")[0];
  if (head.includes("~")) return `range:${head.replace("~", "|")}|${c.unit}`;
  return `point:${head}|${c.unit}`;
}

interface LookupHit {
  claim: PublicClaim;
  origin: "current" | "original";
  currentClaim: PublicClaim;
}

/**
 * v2.7: 최초 인용 키(original_value_unit_keys)와 최신 인용 키(value_unit_keys)를 분리한다.
 *  - 현재 키: claim 의 현재 값·단위 키가 token.key 와 실제로 같은 claim 만 돌려준다.
 *  - 최초 키: 현재 값이 token.key 와 다른 claim 은 최초 인용 원본(claim.originalClaim = claimSnapshot)을
 *            origin:'original' 후보로 돌려준다 — 최초 값 입력이 최신 값(410만 원)을 exact 로 돌려주던 버그 차단.
 */
function lookupClaims(index: PublicIndex, token: NumToken): LookupHit[] {
  const byId = new Map(index.claims.map((c) => [c.claimId, c]));
  const hits: LookupHit[] = [];
  const seenCurrent = new Set<string>();
  for (const id of index.value_unit_keys[token.key] ?? []) {
    const c = byId.get(id);
    if (!c) continue;
    if (valueKeyOfClaim(c) !== token.key) continue; // 키 일치 재검사
    hits.push({ claim: c, origin: "current", currentClaim: c });
    seenCurrent.add(id);
  }
  const hist = index.original_value_unit_keys ?? {};
  for (const id of hist[token.key] ?? []) {
    if (seenCurrent.has(id)) continue;
    const cur = byId.get(id);
    if (!cur) continue;
    if (valueKeyOfClaim(cur) === token.key) continue;
    const orig = cur.originalClaim;
    if (orig && orig.claimId === cur.claimId && valueKeyOfClaim(orig) === token.key) {
      hits.push({ claim: orig, origin: "original", currentClaim: cur });
    } else {
      // 최초 인용 스냅샷이 없으면 현재 claim 으로 historical 임을 표시만 남긴다(evaluateCandidate 가 partial 로 내린다)
      hits.push({ claim: cur, origin: "original", currentClaim: cur });
    }
  }
  return hits;
}

interface Grouped {
  claim: PublicClaim;
  members: PublicClaim[];
  mergedEvidenceIds: string[];
  mergedClaimIds: string[];
}

function labelTokens(s: string | null | undefined): string[] {
  return (s ?? "")
    .toLowerCase()
    .split(/[^0-9a-z가-힣]+/)
    .filter((t) => t.length >= 2);
}

/** 지표명·모집단명 두 라벨이 같은 뜻으로 볼 수 있는지 (같음 · 한쪽 없음 · 포함 · 공통 어휘 절반 이상) */
function labelsCompatible(a: string | null | undefined, b: string | null | undefined): boolean {
  const na = normText(a ?? "");
  const nb = normText(b ?? "");
  if (!na || !nb) return true;
  if (na === nb || na.includes(nb) || nb.includes(na)) return true;
  const ta = labelTokens(a);
  const tb = labelTokens(b);
  if (ta.length === 0 || tb.length === 0) return true;
  const setB = new Set(tb);
  const overlap = ta.filter((t) => setB.has(t)).length;
  const minLen = Math.min(ta.length, tb.length);
  return overlap >= 2 && overlap / minLen >= 0.5;
}

/** 의미 단위 엄격 키 — responseId + target + metricClass + metricKey + valueKey + asOf + spec + populationLabel + unitDenominator */
function semanticKey(c: PublicClaim): string {
  return [
    c.responseId,
    c.target,
    c.metricClass,
    c.metricKey ?? "-",
    c.valueKey,
    c.asOfLabel ?? "-",
    c.spec ?? "-",
    c.populationLabel ?? "-",
    c.unitDenominator,
  ].join("|");
}

/** 같은 응답 안 중복 조각 후보 키 — 조건·지표명만 빼고 나머지가 같을 때 */
function duplicateFragmentKey(c: PublicClaim): string {
  return [c.responseId, c.target, c.metricClass, c.valueKey, c.asOfLabel ?? "-", c.spec ?? "-", c.unitDenominator].join("|");
}

/**
 * 의미 단위 중복 제거 (v2.4)
 *  1) semanticKey 가 같으면 합친다.
 *  2) 물리적으로 나뉜 같은 응답의 중복 조각(같은 응답·대상·지표 분류·값·단위·시점·규격)은
 *     지표명(metricKey)·모집단명(populationLabel)이 서로 같은 뜻으로 볼 수 있을 때만 합친다.
 *     어휘가 겹치지 않으면 다른 숫자 주장으로 남겨 후보(ambiguous_match)로 보여 준다.
 */
function groupSemantic(claims: PublicClaim[]): Grouped[] {
  const map = new Map<string, PublicClaim[]>();
  for (const c of claims) {
    const k = semanticKey(c);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(c);
  }
  const buckets: { dupKey: string; arr: PublicClaim[] }[] = [];
  for (const arr of map.values()) {
    const dupKey = duplicateFragmentKey(arr[0]);
    const bucket = buckets.find(
      (b) =>
        b.dupKey === dupKey &&
        labelsCompatible(b.arr[0].metricKey, arr[0].metricKey) &&
        labelsCompatible(b.arr[0].populationLabel, arr[0].populationLabel),
    );
    if (bucket) bucket.arr.push(...arr);
    else buckets.push({ dupKey, arr: [...arr] });
  }
  const out: Grouped[] = [];
  for (const b of buckets) {
    const arr = b.arr;
    const primary = pickPrimary(arr);
    out.push({
      claim: primary,
      members: arr,
      mergedEvidenceIds: Array.from(new Set(arr.map((x) => x.evidenceId))),
      mergedClaimIds: arr.map((x) => x.claimId),
    });
  }
  // 대표 응답 순서 결정적 정렬: measuredAt, evidenceId
  out.sort((a, b) =>
    a.claim.measuredAt === b.claim.measuredAt
      ? a.claim.evidenceId.localeCompare(b.claim.evidenceId)
      : a.claim.measuredAt.localeCompare(b.claim.measuredAt),
  );
  return out;
}

function emptyResult(token: NumToken, clauseText: string | null): TokenResult {
  return {
    token,
    state: "no_match",
    reason: "",
    message: "",
    candidates: [],
    selected: null,
    metricConfirmation: null,
    surfaceMismatch: null,
    metricInputKind: null,
    clauseText,
    contextText: clauseText,
  };
}

// ── v2.5 문맥 절(옆 절 · 앞뒤 문장 · 앞 문장 대상 이어받기) ─────────────────────────────
interface TokenContext {
  ownClause: ClauseSegment;
  ownText: string;
  clauseCtxText: string; // 숫자 절 + 옆에 붙은 숫자 없는 절 (앞뒤)
  condText: string; // 조건·부정 탐색용: 같은 문장 문맥 절 + 값을 가리키거나 조건을 말하는 앞뒤 문장
  surfaceText: string; // v2.6: AI 표면 이름 탐색용: 앞뒤 숫자 없는 문장 포함
  targetText: string; // 대상 탐색용: 앞쪽 문맥 절 + 숫자 절 (+ 앞 문장)
  adjacentClauses: string[]; // condText 중 숫자 절을 뺀 문맥 절·문장 조각들(부정 귀속 판단용)
  usedPrevSentence: boolean;
  /** v2.6: 바로 다음 문장이 같은 단위의 다른 값을 '실제 가격' 등으로 말할 때 */
  conflictNext: { key: string; text: string } | null;
}

/** v2.6: 앞뒤 숫자 없는 문장을 조건 검사에 포함할지 — 값을 가리키거나(사실·값·가격·기준…) 부가 조건을 말할 때만 */
function isValueRelatedAdjacentSentence(s: string): boolean {
  if (!s) return false;
  if (VALUE_REF_RE.test(s)) return true;
  for (const re of EXTRA_RES) {
    re.lastIndex = 0;
    if (re.test(s)) return true;
  }
  // '… 기준입니다'·'… 포함입니다' 처럼 조건 문구로 끝나는 짧은 문장
  if (/(?:기준|평균|포함|별도|제외|미포함|한정|적용)(?:입니다|이다|이에요)?\s*[.!?]?\s*$/.test(s.trim())) return true;
  // 짧은 부정 문장('아닙니다.' 등)
  if (/^(그렇지|사실은|사실이|전혀)?\s*(아닙니다|아니에요|아니야|아니라|아니고|아님|틀렸습니다|틀렸다|거짓입니다)\s*[.!?]?$/.test(s.trim())) return true;
  return false;
}

function buildContext(input: string, token: NumToken, tokens: NumToken[], index: PublicIndex): TokenContext {
  const clauses = clausesOf(input);
  let idx = 0;
  for (let i = 0; i < clauses.length; i++) {
    if (clauses[i].start <= token.start && token.start < clauses[i].end) {
      idx = i;
      break;
    }
  }
  const hasNum = (c: ClauseSegment) => tokens.some((t) => t.start >= c.start && t.start < c.end);
  const hasNumIn = (a: number, b: number) => tokens.some((t) => t.start >= a && t.start < b);
  let l = idx;
  while (l - 1 >= 0) {
    const sep = clauses[l].sepBefore;
    if (sep !== "comma" && sep !== "connector") break;
    if (hasNum(clauses[l - 1])) break;
    l--;
  }
  let r = idx;
  while (r + 1 < clauses.length) {
    const sep = clauses[r + 1].sepBefore;
    if (sep !== "comma" && sep !== "connector") break;
    if (hasNum(clauses[r + 1])) break;
    r++;
  }
  const ownStart = clauses[idx].start;
  const ownEnd = clauses[idx].end;
  const ownText = input.slice(ownStart, ownEnd);
  const clauseCtxText = input.slice(clauses[l].start, clauses[r].end);
  let targetText = input.slice(clauses[l].start, ownEnd);

  // v2.5: 앞뒤 문장(숫자가 없는 문장)도 문맥으로 본다 — '…입니다. 사실이 아닙니다.' · '…입니다. 장착비 포함입니다.'
  let prevSentText = "";
  const prevSep = clauses[l].sepBefore;
  if (l > 0 && (prevSep === "sentence" || prevSep === "newline")) {
    let j = l - 1;
    while (j > 0 && clauses[j].sepBefore !== "sentence" && clauses[j].sepBefore !== "newline") j--;
    const pStart = clauses[j].start;
    const pEnd = clauses[l - 1].end;
    if (!hasNumIn(pStart, pEnd)) prevSentText = input.slice(pStart, pEnd).trim();
  }
  let nextSentText = "";
  let nStart = -1;
  let nEnd = -1;
  if (r + 1 < clauses.length) {
    const nextSep = clauses[r + 1].sepBefore;
    if (nextSep === "sentence" || nextSep === "newline") {
      let j = r + 1;
      while (j + 1 < clauses.length && clauses[j + 1].sepBefore !== "sentence" && clauses[j + 1].sepBefore !== "newline") j++;
      nStart = clauses[r + 1].start;
      nEnd = clauses[j].end;
      if (!hasNumIn(nStart, nEnd)) nextSentText = input.slice(nStart, nEnd).trim();
    }
  }

  const adjacentClauses: string[] = [];
  if (prevSentText && isValueRelatedAdjacentSentence(prevSentText)) adjacentClauses.push(prevSentText);
  for (let k = l; k <= r; k++) if (k !== idx) adjacentClauses.push(input.slice(clauses[k].start, clauses[k].end));
  if (nextSentText && isValueRelatedAdjacentSentence(nextSentText)) adjacentClauses.push(nextSentText);
  // v2.6: 앞뒤 문장 중 값을 가리키거나 조건을 말하는 문장만 조건 검사에 포함한다(과잉 partial 완화)
  const adjForCond = [prevSentText, nextSentText].filter((s) => s && isValueRelatedAdjacentSentence(s));
  const condText = [clauseCtxText, ...adjForCond].filter(Boolean).join(" ");
  // v2.5: 표면 이름 검사는 앞뒤 문장까지 넓게 본다
  const surfaceText = [prevSentText, clauseCtxText, nextSentText].filter(Boolean).join(" ");

  // v2.6: 다음 문장이 같은 단위의 다른 값을 '실제 가격'·'하지만' 등으로 말하면 충돌 후보
  let conflictNext: { key: string; text: string } | null = null;
  const nextSpanText = nStart >= 0 ? input.slice(nStart, nEnd).trim() : "";
  if (nextSpanText && CONFLICT_VALUE_RE.test(nextSpanText)) {
    const other = tokens.find(
      (tk) => tk !== token && tk.start >= nStart && tk.end <= nEnd && tk.unit === token.unit && tk.key !== token.key,
    );
    if (other) conflictNext = { key: other.key, text: nextSpanText };
  }
  // v2.7: 바로 다음 절(같은 문장, '이지만/하지만/실제 …')이 같은 단위의 다른 값을 말해도 충돌
  if (!conflictNext && r + 1 < clauses.length) {
    const nc = clauses[r + 1];
    const ncText = input.slice(nc.start, nc.end);
    const sameSentence = nc.sepBefore === "comma" || nc.sepBefore === "connector" || nc.sepBefore === "semicolon";
    const contrastConnector = /(이지만|하지만|그런데|반면에|반면)\s*$/.test(input.slice(Math.max(0, nc.start - 6), nc.start));
    if (sameSentence && (CONFLICT_VALUE_RE.test(ncText) || contrastConnector)) {
      const other = tokens.find((tk) => tk !== token && tk.start >= nc.start && tk.end <= nc.end && tk.unit === token.unit && tk.key !== token.key);
      if (other) conflictNext = { key: other.key, text: ncText.trim() };
    }
  }

  let usedPrevSentence = false;
  if (!anyTargetLexiconInInput(index, targetText) && prevSentText && anyTargetLexiconInInput(index, prevSentText)) {
    targetText = `${prevSentText} ${targetText}`;
    usedPrevSentence = true;
  }
  return { ownClause: clauses[idx], ownText, clauseCtxText, condText, surfaceText, targetText, adjacentClauses, usedPrevSentence, conflictNext };
}

/** v2.5: 값을 부정하는 부정인지 — 자기 절의 부정은 전부, 옆 절·문장의 부정은 값·주장을 가리킬 때만 */
function hasValueNegation(ctx: TokenContext): boolean {
  if (NEGATION_RE.test(ctx.ownText)) return true;
  for (const t of ctx.adjacentClauses) {
    if (!NEGATION_RE.test(t)) continue;
    const compact = t.replace(/\s+/g, " ").trim();
    if (VALUE_REF_RE.test(compact)) return true;
    const bare = compact.replace(/[\s.,!?;:()"'“”‘’]/g, "");
    if (bare.length <= 14 && /^(그렇지|사실은|사실이|전혀)?(아닙니다|아니에요|아니야|아니라|아니고|아님|틀렸습니다|틀렸다|거짓입니다)$/.test(bare)) return true;
  }
  return false;
}

function matchAllWords(text: string, words: string[]): string[] {
  const t = text.toLowerCase();
  const found: string[] = [];
  const sorted = [...words].sort((a, b) => b.length - a.length);
  for (const w of sorted) {
    if (!t.includes(w.toLowerCase())) continue;
    if (found.some((f) => f.toLowerCase().includes(w.toLowerCase()))) continue;
    found.push(w);
  }
  return found;
}

interface QtyWord {
  qty: number;
  unit: string;
  raw: string;
}
interface PeriodWord {
  n: number;
  unit: string; // 주 | 개월 | 일 | 년 | 시간
  raw: string;
}
interface DenomInfo {
  quantities: QtyWord[];
  periods: PeriodWord[];
}

function normPeriodUnit(u: string): string {
  if (u === "달") return "개월";
  if (u === "주일") return "주";
  return u;
}

function extractDenominatorWords(text: string): DenomInfo {
  const quantities: QtyWord[] = [];
  const seenQ = new Set<string>();
  QUANTITY_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = QUANTITY_RE.exec(text)) !== null) {
    const q = parseInt(m[1], 10);
    const raw = m[0].replace(/\s+/g, " ").trim();
    const key = `${q}|${m[2]}`;
    if (!seenQ.has(key)) {
      seenQ.add(key);
      quantities.push({ qty: q, unit: m[2], raw });
    }
  }
  KOREAN_QUANTITY_RE.lastIndex = 0;
  while ((m = KOREAN_QUANTITY_RE.exec(text)) !== null) {
    const q = KOREAN_NUM[m[1]];
    const raw = m[0].replace(/\s+/g, " ").trim();
    const key = `${q}|${m[2]}`;
    if (!seenQ.has(key)) {
      seenQ.add(key);
      quantities.push({ qty: q, unit: m[2], raw });
    }
  }
  // v2.6: 불특정 복수 수량('두세 개'·'몇 개'·'여러 개') — 수량값 미상(-1) → 원문 분모와 다르면 partial
  INDEFINITE_QUANTITY_RE.lastIndex = 0;
  while ((m = INDEFINITE_QUANTITY_RE.exec(text)) !== null) {
    const raw = m[0].replace(/\s+/g, " ").trim();
    const key = `-1|${m[2]}`;
    if (!seenQ.has(key)) {
      seenQ.add(key);
      quantities.push({ qty: -1, unit: m[2], raw });
    }
  }
  const periods: PeriodWord[] = [];
  const seenP = new Set<string>();
  PERIOD_WORD_RE.lastIndex = 0;
  while ((m = PERIOD_WORD_RE.exec(text)) !== null) {
    const nStr = m[1];
    const u = normPeriodUnit(m[2]);
    if (u === "년" && nStr.length >= 3) continue; // 2024년 같은 연도는 기간 분모가 아니다
    // v2.5: 날짜의 '27일'(12월 27일 · 2026년 12월 27일)은 기간에서 제외
    if (u === "일") {
      const before = text.slice(Math.max(0, m.index - 6), m.index);
      if (/\d{1,2}\s*월\s*$/.test(before)) continue;
    }
    const key = `${parseInt(nStr, 10)}${u}`;
    if (!seenP.has(key)) {
      seenP.add(key);
      periods.push({ n: parseInt(nStr, 10), unit: u, raw: m[0].replace(/\s+/g, " ").trim() });
    }
  }
  KOREAN_PERIOD_RE.lastIndex = 0;
  while ((m = KOREAN_PERIOD_RE.exec(text)) !== null) {
    for (const [re, n, unit] of KOREAN_PERIOD_MAP) {
      if (!re.test(m[1])) continue;
      const key = `${n}${unit}`;
      if (!seenP.has(key)) {
        seenP.add(key);
        periods.push({ n, unit, raw: m[0].replace(/\s+/g, " ").trim() });
      }
      break;
    }
  }
  return { quantities, periods };
}

function claimPeriods(c: PublicClaim): string[] {
  const out: string[] = [];
  PERIOD_WORD_RE.lastIndex = 0;
  const src = c.unitDenominator ?? "";
  let m: RegExpExecArray | null;
  while ((m = PERIOD_WORD_RE.exec(src)) !== null) out.push(`${parseInt(m[1], 10)}${normPeriodUnit(m[2])}`);
  return out;
}

/** v2.5: 입력 수량이 원문 단위·분모와 같은 수량·같은 단위인지(숫자를 뗀 단위 포함 검사 금지) */
function quantityCompatible(c: PublicClaim, q: QtyWord): boolean {
  const ud = (c.unitDenominator ?? "").replace(/\s+/g, "");
  const m = ud.match(/\/(\d+)?([가-힣]+)/);
  if (!m) return false;
  const cQty = m[1] ? parseInt(m[1], 10) : 1;
  const cUnit = m[2];
  const sameUnit = cUnit === q.unit || (q.unit === "짝" && cUnit === "쌍") || (cUnit === "쌍" && q.unit === "짝");
  return sameUnit && cQty === q.qty;
}

// ── 후보 하나에 대한 판정 (7~18단계) — 후보 선택 뒤에도 같은 함수를 다시 돌린다 ──
function evaluateCandidate(
  token: NumToken,
  ctx: TokenContext,
  cand: Candidate,
  candidates: Candidate[],
  base: TokenResult,
  surfaceNames: string[],
  index: PublicIndex | null,
): TokenResult {
  const claim = cand.claim;
  const members = cand.members;

  // step 7: target specific (절에 포괄 명칭만)
  if (cand.targetMatch === "generic") {
    return {
      ...base,
      state: "partial_match",
      reason: "target_generic",
      message: `대상이 포괄 명칭뿐입니다. 원문의 대상은 '${claim.target}'이고 지표는 '${claim.metric}'입니다. 이 숫자가 맞나요?`,
      candidates,
      selected: cand,
    };
  }
  if (cand.targetMatch === "none") {
    return {
      ...base,
      reason: "target_missing",
      message: "이 절의 대상과 이 숫자의 대상을 확인하지 못했습니다. 다른 품목의 숫자를 대신 권하지 않습니다.",
    };
  }

  // step 7a (v2.7): 값·단위 키 일치 재검사 — 입력 값(token.key)이 이 claim 의 현재 값·단위 키와 다르면 exact 금지
  if (valueKeyOfClaim(claim) !== token.key) {
    const cur = cand.currentClaim ?? claim;
    return {
      ...base,
      state: "partial_match",
      reason: "value_changed_since_first",
      message: `이 값('${token.raw}')은 이 꼬리표의 이번 주 값('${cur.rawNumber}', ${cur.measuredWeek} 주)과 다릅니다. 최초 인용 값은 '${cur.firstRawNumber ?? claim.rawNumber}'(${cur.firstMeasuredWeek ?? claim.measuredWeek} 주)입니다. 최초 인용 기준으로 다시 찾아 주세요.`,
      candidates,
      selected: null,
    };
  }
  // step 7a-2 (v2.7): 최초 인용 값으로 찾은 경우 — 최신 값과 분리해 확인을 받는다(최신 claim 을 exact 로 돌려주지 않는다)
  if (cand.origin === "original") {
    const cur = cand.currentClaim ?? claim;
    return {
      ...base,
      state: "partial_match",
      reason: "value_changed_since_first",
      message: `이 값('${claim.rawNumber}')은 최초 인용(${claim.measuredWeek} 주) 값입니다. 이번 주 저장 답변에서는 '${cur.rawNumber}'(${cur.measuredWeek} 주)로 바뀌었습니다. 확인하면 최초 인용 기준 문장으로 교열합니다.`,
      candidates,
      selected: cand,
    };
  }

  // step 7b (v2.5): 다른 제품·비교 대상 서술 — 이 숫자가 이 대상의 값이 아니다
  if (OTHER_TARGET_RE.test(ctx.condText)) {
    return {
      ...base,
      state: "partial_match",
      reason: "other_target_needs_confirmation",
      message: "문장이 다른 제품·모델과 비교하거나 다른 제품의 값을 말하고 있습니다. 이 숫자가 문장의 대상과 같은지 확인이 필요합니다.",
      candidates,
      selected: cand,
    };
  }
  // step 7c (v2.6): 다른 제품 실명(넥센 AU5·금호 KU50·한국 키너지) · 모델명 토큰 — 이 숫자가 이 대상의 값이 아니다
  const otherSig = otherTargetSignal(ctx.condText, claim, index);
  if (otherSig) {
    return {
      ...base,
      state: "partial_match",
      reason: "other_target_needs_confirmation",
      message: `문장에 다른 제품·모델 이름('${otherSig}')이 있습니다. 이 숫자가 '${claim.target}'의 값인지 확인이 필요합니다.`,
      candidates,
      selected: cand,
    };
  }

  // step 8: surface check (앞뒤 숫자 없는 문장까지 · v2.6 AI 이름 별칭 포함)
  const surfaces = detectSurfaces(ctx.surfaceText, surfaceNames).filter((s) => !members.some((m) => m.aiSurface === s));
  const otherSurface = surfaces.length === 0 ? otherSurfaceHint(ctx.surfaceText, members, surfaceNames) : null;
  if ((surfaces.length > 0 && !members.some((m) => m.aiSurface === surfaces[0])) || otherSurface) {
    const shown = surfaces[0] ?? otherSurface ?? "";
    return {
      ...base,
      state: "partial_match",
      reason: "surface_mismatch",
      message: `문장은 ${shown}의 답변을 말하지만, 이 숫자의 GenRank 측정 답변은 ${claim.aiSurface}입니다.`,
      candidates,
      selected: cand,
      surfaceMismatch: shown,
    };
  }

  // step 9: metric check — 문맥 절(앞뒤 숫자 없는 문장 포함)의 지표 어휘 전부 검사 (통계 종류가 우선)
  const metrics = detectMetrics(ctx.condText);
  if (metrics.length > 0) {
    const specific = metrics.filter((m) => SPECIFIC_METRIC_KINDS.has(m.kind));
    const generic = metrics.filter((m) => !SPECIFIC_METRIC_KINDS.has(m.kind));
    const badSpecific = specific.filter((m) => !members.some((x) => compatibleMetric(m.kind, x.metricClass)));
    const badGeneric = specific.length === 0 ? generic.filter((m) => !members.some((x) => compatibleMetric(m.kind, x.metricClass))) : [];
    const bad = badSpecific.length > 0 ? badSpecific : badGeneric;
    if (bad.length > 0) {
      const t = bad.find((m) => SPECIFIC_METRIC_KINDS.has(m.kind)) ?? bad[0];
      base.metricInputKind = t.kind;
      const unverified =
        (t.kind === "area_clean" && members.every((x) => x.metricClass === "area_use")) ||
        (t.kind === "area_use" && members.every((x) => x.metricClass === "area_clean"));
      const msg = unverified
        ? `원문은 '${claim.metric}'입니다. 같은 뜻으로 쓰셨나요?`
        : `원문의 지표는 '${claim.metric}'입니다. 문장의 '${t.term}'와 다릅니다. 이 기준으로 보시겠습니까?`;
      return {
        ...base,
        state: "partial_match",
        reason: "metric_needs_confirmation",
        message: msg,
        candidates,
        selected: cand,
        metricConfirmation: msg,
      };
    }
    const rep = metrics.find((m) => SPECIFIC_METRIC_KINDS.has(m.kind)) ?? metrics[0];
    base.metricInputKind = rep.kind;
  }

  // step 10: negation — 값을 부정하는 부정문이면 exact 금지 (문맥 절·앞뒤 문장 포함 · 재고 부정문은 통과)
  if (hasValueNegation(ctx)) {
    return {
      ...base,
      state: "partial_match",
      reason: "negation_detected",
      message: "부정문('…이 아닙니다' 등)입니다. 원문의 숫자가 이 문장의 사실과 맞는지 확인한 뒤 교열문을 만듭니다. 원문 근거를 확인하시겠습니까?",
      candidates,
      selected: cand,
    };
  }

  const search = claimSearchText(claim).toLowerCase();

  // step 11: 범위·비교 표현 (미만·이상·초과·보다·이내·부터 …) — 원문 숫자 표현에 같은 말이 있을 때만 통과
  const bounds = matchAllWords(ctx.condText, BOUND_WORDS);
  const badBounds = bounds.filter((w) => !search.includes(w.toLowerCase()));
  if (badBounds.length > 0) {
    return {
      ...base,
      state: "partial_match",
      reason: "bound_needs_confirmation",
      message: `문장은 '${badBounds[0]}' 같은 범위·비교 표현을 씁니다. 원문 숫자 표현은 '${claim.rawNumber}'(지표 '${claim.metric}')입니다. 같은 뜻인지 확인하시겠습니까?`,
      candidates,
      selected: cand,
    };
  }
  // step 11b (v2.5): 가격 변화·추세 서술(올랐습니다·인상·하락 …) — 원문에 없으면 확인 질문
  const trends = matchAllWords(ctx.condText, TREND_WORDS);
  const badTrends = trends.filter((w) => !search.includes(w.toLowerCase()));
  if (badTrends.length > 0) {
    return {
      ...base,
      state: "partial_match",
      reason: "trend_needs_confirmation",
      message: `문장은 '${badTrends[0]}' 같은 값 변화·추세를 말합니다. 원문 숫자 표현은 '${claim.rawNumber}'입니다. 같은 시점의 값인지 확인하시겠습니까?`,
      candidates,
      selected: cand,
    };
  }
  // step 11c (v2.6): 다음 문장이 같은 단위의 다른 값을 '실제 가격은 …' 등으로 말하면 확인 질문
  if (ctx.conflictNext) {
    return {
      ...base,
      state: "partial_match",
      reason: "conflicting_value_needs_confirmation",
      message: `바로 다음 문장이 다른 값('${ctx.conflictNext.text.slice(0, 40)}')을 말합니다. 앞 숫자('${claim.rawNumber}')와 어떤 관계인지 확인이 필요합니다.`,
      candidates,
      selected: cand,
    };
  }

  // step 12: 수량·기간 분모 — '4개에'·'네 개'·'한 세트'·'4짝', '1주·일주일·한 달 평균' vs 원문 unitDenominator
  const denom = extractDenominatorWords(ctx.condText);
  if (denom.quantities.length > 0) {
    const badQty = denom.quantities.find((q) => !members.some((m) => quantityCompatible(m, q)));
    if (badQty) {
      return {
        ...base,
        state: "partial_match",
        reason: "unit_denominator_needs_confirmation",
        message: `문장은 '${badQty.raw}' 기준입니다. 원문의 단위·분모는 '${claim.unitDenominator}'(숫자 표현 '${claim.rawNumber}')입니다. 같은 단위인지 확인하시겠습니까?`,
        candidates,
        selected: cand,
      };
    }
  }
  if (denom.periods.length > 0) {
    const cps = claimPeriods(claim);
    const badPeriod = denom.periods.find((p) => !cps.includes(`${p.n}${p.unit}`));
    if (badPeriod) {
      return {
        ...base,
        state: "partial_match",
        reason: "unit_denominator_needs_confirmation",
        message: `문장은 '${badPeriod.raw}' 기준입니다. 원문의 단위·분모는 '${claim.unitDenominator}'입니다. 같은 기간 기준인지 확인하시겠습니까?`,
        candidates,
        selected: cand,
      };
    }
  }

  // step 13: 가격·상품 상태 한정어 (정가·할인가·중고·신품 …) — 원문 지표·표현에 같은 말이 있을 때만 통과
  const quals = matchAllWords(ctx.condText, QUALIFIER_TERMS);
  const badQual = quals.filter((q) => !q.toLowerCase().split(/\s+/).every((w) => search.includes(w)));
  if (badQual.length > 0) {
    return {
      ...base,
      state: "partial_match",
      reason: "qualifier_needs_confirmation",
      message: `문장은 '${badQual[0]}' 기준입니다. 원문의 지표는 '${claim.metric}'(숫자 표현 '${claim.rawNumber}')입니다. 같은 기준인지 확인하시겠습니까?`,
      candidates,
      selected: cand,
    };
  }

  // step 14: 제외 표현 (제외한·빼고·말고 …)
  const excl = matchAllWords(ctx.condText, EXCLUSION_WORDS);
  if (excl.length > 0 && !search.includes(excl[0].toLowerCase())) {
    return {
      ...base,
      state: "partial_match",
      reason: "exclusion_detected",
      message: `문장에 제외 표현('${excl[0]}')이 있습니다. 이 숫자가 제외된 대상·집단을 가리킬 수 있어 원문 숫자('${claim.rawNumber}')와 같은 뜻인지 확인이 필요합니다.`,
      candidates,
      selected: cand,
    };
  }

  // step 14b (v2.7): 문맥 극성·주어 귀속 — 숫자 절의 주어가 다른 제품·명사면 이 숫자가 이 대상의 값이 아니다
  const otherSubject = otherSubjectSignal(ctx, token, claim, index);
  if (otherSubject) {
    return {
      ...base,
      state: "partial_match",
      reason: "other_target_needs_confirmation",
      message: `문장의 주어 '${otherSubject}'가 이 숫자의 대상 '${claim.target}'과 다릅니다. 이 숫자가 '${claim.target}'의 값인지 확인이 필요합니다.`,
      candidates,
      selected: cand,
    };
  }
  // step 14c (v2.7): 다른 AI 서비스 화자(뤼튼은·딥시크는·네이버는 …) — 표면 불일치로 본다
  const otherSpeaker = (ctx.surfaceText.match(OTHER_SPEAKER_RE) ?? [])[0];
  if (otherSpeaker) {
    return {
      ...base,
      state: "partial_match",
      reason: "surface_mismatch",
      message: `문장은 ${otherSpeaker.replace(/(은|는|가|이)$/, "")}의 답변을 말하지만, 이 숫자의 GenRank 측정 답변은 ${claim.aiSurface}입니다.`,
      candidates,
      selected: cand,
      surfaceMismatch: otherSpeaker,
    };
  }

  // step 15~16: 범위·모집단 + 입력 전용 조건(규격·시점·부가 조건)
  const inputOnly: string[] = [];
  const conds = extractClauseConditions(ctx.condText);

  const pops = detectPopulations(ctx.condText);
  if (pops.length > 0) {
    const withPop = members.filter((m) => m.populationLabel);
    if (withPop.length === 0) {
      inputOnly.push(`범위·모집단 ${pops.join(", ")}`);
    } else {
      // v2.5: 검출된 모집단이 여러 개면 **모두** 원문 표 열과 맞아야 한다(하나만 맞으면 통과하던 some 제거)
      const compatible = (p: string) =>
        withPop.some((m) => {
          const labelNorm = normText(m.populationLabel ?? "");
          return labelNorm.includes(normText(p)) || normText(p).includes(labelNorm);
        });
      const badPop = pops.find((p) => !compatible(p));
      if (badPop) {
        const msg = `원문의 범위·표 열은 '${withPop[0].populationLabel}'입니다. 문장의 '${badPop}' 기준과 다릅니다. 이 기준으로 보시겠습니까?`;
        return {
          ...base,
          state: "partial_match",
          reason: "population_needs_confirmation",
          message: msg,
          candidates,
          selected: cand,
        };
      }
    }
  }

  if (conds.specs.length > 0) {
    const missing = conds.specs.filter((sp) => !members.some((m) => sourceHasSpec(m, sp)));
    for (const sp of missing) inputOnly.push(`규격 ${sp}`);
  }
  if (conds.periods.length > 0) {
    const missingPeriod = conds.periods.filter((p) => !members.some((m) => periodMatchesClaim(m, p)));
    if (missingPeriod.length > 0) {
      const anyAsOf = members.find((m) => m.asOfLabel);
      if (anyAsOf) {
        return {
          ...base,
          state: "partial_match",
          reason: "time_needs_confirmation",
          message: `원문의 기준 시점은 '${anyAsOf.asOfLabel}'입니다. 문장의 '${missingPeriod.join(", ")}'와 다릅니다. 이 기준으로 보시겠습니까?`,
          candidates,
          selected: cand,
        };
      }
      for (const p of missingPeriod) inputOnly.push(`시점 ${p}`);
    }
  }
  if (conds.extras.length > 0) {
    const conflicts: string[] = [];
    const missingExtra: string[] = [];
    for (const e of conds.extras) {
      const r = members.reduce<ExtraMatch>((best, m) => {
        const v = sourceHasExtra(m, e);
        if (v === "match") return "match";
        if (v === "conflict" && best !== "match") return "conflict";
        return best;
      }, "absent");
      if (r === "conflict") conflicts.push(e);
      else if (r === "absent") missingExtra.push(e);
    }
    if (conflicts.length > 0) {
      return {
        ...base,
        state: "partial_match",
        reason: "condition_conflict",
        message: `문장의 조건 '${conflicts.join(", ")}'이 원문의 조건 표기와 반대입니다(원문 근거: ${members.map((m) => [...m.sourceConditions, m.populationLabel ?? ""].join(" ")).join(" / ").slice(0, 80)}). 확인 후 교열문을 만드세요.`,
        candidates,
        selected: cand,
      };
    }
    for (const e of missingExtra) inputOnly.push(e);
  }
  if (inputOnly.length > 0) {
    return {
      ...base,
      state: "partial_match",
      reason: "input_condition_not_in_source",
      message: `이 조건은 원문에 없습니다: ${inputOnly.join(", ")}. 원문 근거에 이 조건이 적혀 있지 않습니다.`,
      candidates,
      selected: cand,
    };
  }

  // step 17: 근사('원대'·'정도') — 입력이 어림 표현이면 원문도 어림 표현일 때만 exact
  const approxInText = matchAllWords(ctx.condText, APPROX_WORDS);
  if (token.approx && !members.some((m) => claimHasApprox(m))) {
    return {
      ...base,
      state: "partial_match",
      reason: "approx_value_needs_confirmation",
      message: `'${token.raw}'는 어림 표현('약·원대')입니다. 원문의 숫자 표현은 '${claim.rawNumber}'입니다. 같은 값인지 확인하시겠습니까?`,
      candidates,
      selected: cand,
    };
  }
  const badApprox = approxInText.filter((w) => !search.includes(w));
  if (badApprox.length > 0) {
    return {
      ...base,
      state: "partial_match",
      reason: "approx_value_needs_confirmation",
      message: `문장에 어림 표현('${badApprox[0]}')이 있습니다. 원문 숫자 표현은 '${claim.rawNumber}'입니다. 같은 값인지 확인하시겠습니까?`,
      candidates,
      selected: cand,
    };
  }

  // step 18: exact
  return {
    ...base,
    state: "exact_match",
    reason: "single_candidate_target_specific",
    message: "근거를 찾았습니다. 교열 문장과 꼬리까지 복사할 수 있습니다.",
    candidates,
    selected: cand,
  };
}

function matchToken(index: PublicIndex, input: string, token: NumToken, allTokens: NumToken[]): TokenResult {
  const ctx = buildContext(input, token, allTokens, index);
  const clause = ctx.ownClause ? input.slice(ctx.ownClause.start, ctx.ownClause.end) : input;
  const base = emptyResult(token, clause);
  base.contextText = ctx.clauseCtxText;

  // step 3: value+unit lookup
  const found = lookupClaims(index, token);
  if (found.length === 0) {
    return {
      ...base,
      reason: "no_value_in_public_index",
      message: "이 숫자(값+단위)는 공개 색인에서 찾지 못했습니다. 지금은 6개 품목의 숫자 86개만 확인합니다.",
    };
  }

  // step 4: target filter (문맥 절 + 앞 문장 대상 이어받기 · v2.5 별칭 경계 검사)
  const targetRaw = ctx.targetText;
  const hasAnyTarget = anyTargetLexiconInInput(index, targetRaw);
  if (!hasAnyTarget) {
    return {
      ...base,
      reason: "target_missing",
      message:
        "이 절에는 대상(어떤 품목·제품의 숫자인지)이 없어 근거를 확인할 수 없습니다. 다른 품목의 숫자를 대신 권하지 않습니다. 대상 이름을 함께 적어 주세요.",
    };
  }
  const withTarget = found.map((h) => ({ c: h.claim, tm: targetMatchFor(h.claim, targetRaw), h }));
  const kept = withTarget.filter((x) => x.tm !== "none");
  if (kept.length === 0) {
    return {
      ...base,
      reason: "target_mismatch",
      message: "이 숫자는 절의 대상과 맞지 않습니다. 다른 품목의 숫자를 대신 권하지 않습니다. 아래 체크리스트로 문장의 조건을 확인해 보세요.",
    };
  }

  // step 5: 의미 단위 중복 제거
  const grouped = groupSemantic(kept.map((x) => x.c));
  const hitMeta = new Map<string, LookupHit>();
  for (const x of kept) hitMeta.set(`${x.c.claimId}|${valueKeyOfClaim(x.c)}`, x.h);
  let candidates: Candidate[] = grouped.map((g) => {
    const h = hitMeta.get(`${g.claim.claimId}|${valueKeyOfClaim(g.claim)}`);
    return {
      ...g,
      targetMatch: targetMatchFor(g.claim, targetRaw),
      origin: h?.origin ?? "current",
      currentClaim: h?.currentClaim ?? g.claim,
    };
  });

  // step 6: multiple candidates — 절의 통계 지표로 먼저 걸러 1개만 남으면 그 후보로 진행
  if (candidates.length > 1) {
    const metrics = detectMetrics(ctx.clauseCtxText);
    const specific = metrics.filter((m) => SPECIFIC_METRIC_KINDS.has(m.kind));
    if (specific.length > 0) {
      const filtered = candidates.filter((c) => specific.every((m) => c.members.some((x) => compatibleMetric(m.kind, x.metricClass))));
      if (filtered.length === 1) candidates = filtered;
    }
  }
  if (candidates.length > 1) {
    return {
      ...base,
      state: "ambiguous_match",
      reason: "multiple_candidates",
      message: `같은 값·단위의 후보가 ${candidates.length}개(다른 AI 답변 또는 다른 대상·지표)입니다. 어느 답변의 숫자인지 고르기 전에는 교열문을 만들지 않습니다.`,
      candidates,
    };
  }
  const cand = candidates[0];
  return evaluateCandidate(token, ctx, cand, candidates, base, index.surface_names, index);
}

/**
 * v2.4: 후보를 사용자가 고른 뒤에도 같은 의미 검사(7~18단계)를 다시 실행한다.
 * 고른 후보가 절의 지표·부정·비교·분모·한정어 검사에서 걸리면 exact_match 로 올리지 않는다.
 */
export function evaluatePicked(index: PublicIndex, input: string, tokenIndex: number, claimId: string): TokenResult | null {
  const tokens = extractNumericTokens(input);
  const token = tokens[tokenIndex];
  if (!token) return null;
  const ctx = buildContext(input, token, tokens, index);
  const clause = ctx.ownClause ? input.slice(ctx.ownClause.start, ctx.ownClause.end) : input;
  const base = emptyResult(token, clause);
  base.contextText = ctx.clauseCtxText;
  const found = lookupClaims(index, token);
  const targetRaw = ctx.targetText;
  const keptPicks = found.filter((h) => targetMatchFor(h.claim, targetRaw) !== "none");
  const grouped = groupSemantic(keptPicks.map((h) => h.claim));
  const hitMeta = new Map<string, LookupHit>();
  for (const h of keptPicks) hitMeta.set(`${h.claim.claimId}|${valueKeyOfClaim(h.claim)}`, h);
  const candidates: Candidate[] = grouped.map((g) => {
    const h = hitMeta.get(`${g.claim.claimId}|${valueKeyOfClaim(g.claim)}`);
    return {
      ...g,
      targetMatch: targetMatchFor(g.claim, targetRaw),
      origin: h?.origin ?? "current",
      currentClaim: h?.currentClaim ?? g.claim,
    };
  });
  const picked = candidates.find((c) => c.mergedClaimIds.includes(claimId) || c.claim.claimId === claimId);
  if (!picked) return null;
  // 고른 claim 이 대표가 아니어도 그 claim 의 멤버 그룹으로 검사한다
  return evaluateCandidate(token, ctx, picked, candidates, base, index.surface_names, index);
}

function buildChecklist(index: PublicIndex, tokens: TokenResult[], cond: SentenceConditions): ChecklistItem[] {
  const sel = tokens.find((t) => t.selected)?.selected;
  if (sel && sel.claim.checklist && sel.claim.checklist.length > 0) {
    return sel.claim.checklist.map((label) => ({ label, present: false, value: "" }));
  }
  return [
    { label: "기간·시점", present: cond.period.length > 0, value: cond.period.join(", ") },
    { label: "범위·모집단", present: cond.scope.length > 0, value: cond.scope.join(", ") },
    { label: "산출 기준·조건", present: cond.basis.length > 0, value: cond.basis.join(", ") },
    { label: "단위·분모", present: cond.units.length > 0, value: Array.from(new Set(tokens.map((t) => t.token.unit))).join(", ") },
  ];
}

export function matchSentence(index: PublicIndex, input: string): MatcherResult {
  const tokens = extractNumericTokens(input);
  const cond = extractSentenceConditions(input, tokens);
  const checklistIntro = index.no_match.checklist_intro;
  const noMatchNote = index.no_match.copy_note;
  const indexScopeText = index.scope.sample_text;
  if (tokens.length === 0) {
    const results: TokenResult[] = [{
      token: { raw: "", start: 0, end: 0, kind: "point", unit: "원", unitRaw: "", key: "" },
      state: "no_match",
      reason: "no_numeric_token",
      message: "문장에서 숫자+단위를 찾지 못했습니다. 아래 체크리스트로 인용할 조건을 확인해 보세요.",
      candidates: [],
      selected: null,
      metricConfirmation: null,
      surfaceMismatch: null,
      metricInputKind: null,
      clauseText: null,
      contextText: null,
    }];
    const items: ChecklistItem[] = [
      { label: "기간·시점", present: cond.period.length > 0, value: cond.period.join(", ") },
      { label: "범위·모집단", present: cond.scope.length > 0, value: cond.scope.join(", ") },
      { label: "산출 기준·조건", present: cond.basis.length > 0, value: cond.basis.join(", ") },
      { label: "단위·분모", present: false, value: "" },
    ];
    return { input, state: "no_match", tokens: results, checklist: items, checklistIntro, noMatchNote, indexScopeText, sentenceConditions: cond };
  }
  const tokenResults = tokens.map((t) => matchToken(index, input, t, tokens));
  let state: MatchState;
  if (tokenResults.every((t) => t.state === "exact_match")) state = "exact_match";
  else if (tokenResults.some((t) => t.state === "ambiguous_match")) state = "ambiguous_match";
  else if (tokenResults.some((t) => t.state === "partial_match")) state = "partial_match";
  else if (tokenResults.some((t) => t.state === "exact_match" || t.state === "partial_match" || t.state === "ambiguous_match")) state = "partial_match";
  else state = "no_match";
  // mixed exact + no_match(예: 두 숫자 중 하나만 색인에 있음) → partial_match 로 표시 (전체 exact 아님)
  if (tokenResults.some((t) => t.state === "no_match") && tokenResults.some((t) => t.state !== "no_match")) state = "partial_match";
  const checklist = buildChecklist(index, tokenResults, cond);
  return { input, state, tokens: tokenResults, checklist, checklistIntro, noMatchNote, indexScopeText, sentenceConditions: cond };
}

export { TARGET_HINT_LABEL };
