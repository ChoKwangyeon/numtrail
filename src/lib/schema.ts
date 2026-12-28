/**
 * 숫자꼬리(NumTrail) v2.5 공개 데이터 계약 — 단일 기준(schema_v2_7.json)과 같은 값을 유지한다.
 * 공개 스키마 예시도 이 타입·런타임 검증 대상이다 (tests/schema.test.ts).
 *
 * v2.3 변경:
 *  - claim.tailUrl(절대주소) 삭제 → tailPath("/t/{claimId}/")만 저장. 절대주소는 siteUrl() 한 곳에서 조립.
 *  - claim.trackingKeyCanonical — 주간 추적·claimId 영속화 키(tail_registry.json).
 *  - TailTag: tailPath·claimSnapshot·trackingComparison (측정 시점 고정 기록).
 *  - assertNoFalseAbsence: 허용 템플릿을 뺀 나머지 문장의 출처 부재 단정을 잡는 일반 규칙.
 */

export const FIELDS_5 = ["target", "metric", "unit_denominator", "as_of", "population"] as const;
export type Field5 = (typeof FIELDS_5)[number];

export const CONDITION_STATUSES = [
  "source_restored",
  "user_provided",
  "officially_verified",
  "unknown",
  "not_applicable",
] as const;
export type ConditionStatus = (typeof CONDITION_STATUSES)[number];

export const MATCH_STATES = ["exact_match", "partial_match", "ambiguous_match", "no_match"] as const;
export type MatchState = (typeof MATCH_STATES)[number];

export const TAIL_STATUSES = [
  "present",
  "value_changed",
  "conditions_changed",
  "not_found",
  "ambiguous",
  "not_checked",
] as const;
export type TailStatus = (typeof TAIL_STATUSES)[number];

export const TAIL_STATUS_ALIASES: Record<string, TailStatus> = {
  changed: "value_changed",
  disappeared: "not_found",
  model_changed: "ambiguous",
  not_tracked: "not_checked",
};

export const TAIL_STATUS_LABEL: Record<TailStatus, string> = {
  present: "이번 주 답변에 남아 있음",
  value_changed: "같은 대상·지표에서 값이 바뀜",
  conditions_changed: "같은 값이지만 조건이 바뀜",
  not_found: "이번 주 답변에는 없음",
  ambiguous: "여러 후보 중 어느 것인지 확정하지 못함",
  not_checked: "아직 확인하지 않음",
};

export const ANCHOR_ROLES = ["target", "metric", "unit_denominator", "as_of", "population"] as const;
export type AnchorRole = (typeof ANCHOR_ROLES)[number];

export const ANCHOR_RELATIONS = [
  "same_sentence",
  "same_paragraph",
  "same_row",
  "table_header",
  "same_response",
] as const;
export type AnchorRelation = (typeof ANCHOR_RELATIONS)[number];

export const CITATION_STATUSES = ["direct_confirmed", "answer_level", "unresolved", "none"] as const;
export type CitationStatus = (typeof CITATION_STATUSES)[number];

export const CITATION_STATUS_LABEL: Record<CitationStatus, string> = {
  direct_confirmed: "이 문장의 출처: URL",
  unresolved: "원출처 연결 미확인",
  answer_level: "이 답변의 인용 목록",
  none: "이 답변은 인용 URL을 반환하지 않았음",
};

export const OFFICIAL_CHECK_LABEL: Record<string, string> = {
  not_performed: "공식 원자료 미대조",
  verified_match: "공식 문서와 일치",
  verified_difference: "공식 문서와 차이",
  not_found: "공식 원자료 미발견",
};

export interface AnchorTable {
  tableId: string;
  headerQuoteId: string | null;
  rowIndex: number;
  colIndex: number;
  colHeader: string | null;
  rowFirstCell: string;
}

export interface EvidenceAnchor {
  responseId: string;
  quoteId: string;
  start: number;
  end: number;
  text: string;
  role: AnchorRole;
  relation: AnchorRelation;
  responseHash: string;
  table?: AnchorTable;
}

export interface ConditionSlot {
  field: Field5;
  label: string;
  value: string | null;
  status: ConditionStatus;
  anchorRef: { kind: "evidence_anchor"; role: AnchorRole } | { kind: "question_text"; text: string } | null;
  note?: string;
}

export interface AbsenceStatement {
  text: string;
  scope: "quote" | "response";
}

export interface PublicClaim {
  claimId: string;
  evidenceId: string;
  quoteId: string;
  caseId: string;
  questionSlug: string;
  questionText: string;
  questionId: string;
  genrankQuestionUrl: string;
  aiSurface: string;
  modelId: string;
  measuredAt: string;
  measuredWeek: string;
  methodologyVersion: string;
  responseId: string;
  responseHash: string;
  rawNumber: string;
  normalizedValue: number | null;
  min: number | null;
  max: number | null;
  unit: string;
  unitDenominator: string;
  valueKey: string;
  target: string;
  targetAliases: string[];
  targetGeneric: string[];
  metric: string;
  metricClass: string;
  metricKey: string;
  metricAliases: string[];
  populationLabel: string | null;
  asOfLabel: string | null;
  spec: string | null;
  publicExcerpt: string;
  visibility: string;
  citationStatus: CitationStatus;
  officialSourceCheck: string;
  valueSpan: { start: number; end: number };
  quoteSpan: { start: number; end: number };
  sourceConditions: string[];
  missingConditions: string[];
  checklist: string[];
  conditionStatus: string;
  evidenceAnchors: EvidenceAnchor[];
  sentenceCore: string;
  conditionAbsenceSentence: string;
  officialNote: string;
  citationSentence: string;
  citationAbsenceScope: "quote" | "response" | null;
  sourceLine: string;
  /** "/t/{claimId}/" 경로만 저장한다. 절대주소는 siteUrl() 한 곳에서 조립. */
  tailPath: string;
  copySentence: string;
  absenceStatements: AbsenceStatement[];
  targetEvidence?: { kind: string; text: string; questionId: string } | null;
  trackingKeyCanonical?: string;
  /** v2.4: 이 claim 이 처음 측정된 주와 원래 evidenceId/quoteId (주간 갱신 뒤에도 최초 인용 기록을 보존) */
  firstMeasuredWeek?: string;
  firstEvidenceId?: string;
  firstQuoteId?: string;
  /** v2.6: 최초 인용 숫자 표현·값 키 — 값이 바뀐 주 뒤에 화면에 최초↔최신 값을 함께 표시한다 */
  firstRawNumber?: string;
  firstValueKey?: string;
  /** v2.7: 최초 인용 원본 스냅샷 — 최초 인용 키 입력은 이 원본을 근거로 보여 준다(최신 인용과 분리) */
  originalClaim?: PublicClaim | null;
}

export interface PublicIndex {
  schema_version: string;
  service_name: string;
  generated_for_week: string;
  methodology_version: string;
  visibility_policy: string;
  scope: { cases: number; questions: number; claims: number; sample_text: string };
  fields: string[];
  value_unit_keys: Record<string, string[]>;
  /** v2.6: 최초 인용(기준 주) 값·단위 키 — 주간 갱신 뒤에도 교열기 검색이 최초 인용 값을 찾는다 */
  original_value_unit_keys?: Record<string, string[]>;
  target_lexicon: string[];
  generic_target_lexicon: string[];
  metric_lexicon: string[];
  surface_names: string[];
  synonym_policy: {
    rule: string;
    approved_synonyms: string[][];
    explicitly_not_synonyms: string[][];
  };
  claims: PublicClaim[];
  site_origin_default: string;
  site_origin?: { env: string; base_path_env?: string; default: string; tail_path_template: string; policy: string };
  weekly_tracking?: {
    status: string;
    measured_weeks: string[];
    week_count: number;
    comparison_available: boolean;
    honest_label: string;
    /** v2.4: 가장 최근 측정 주 */
    latest_week?: string;
  };
  /** v2.6: 주별 방법론 버전(최신 주의 방법론 버전을 methodology_version 에 반영) */
  methodology_by_week?: Record<string, string>;
  toast_copy: string;
  no_match: { checklist_intro: string; copy_note: string; rule: string; user_condition_prefix?: string };
  tail_statuses: string[];
  tail_status_aliases: Record<string, string>;
  contract_ref: string;
}

/** v2.4: 새 측정 주에서 관측한 값·원문 발췌·앵커(원문 전문은 저장하지 않는다) */
export interface WeekEvidence {
  rawNumber: string;
  normalizedValue: number | null;
  min: number | null;
  max: number | null;
  unit: string;
  valueKey: string;
  /** ≤120자 발췌 — valueSpan 을 포함한다 */
  excerpt: string;
  /** 응답 안 문장(또는 표 행)의 범위 */
  sentenceSpan: { start: number; end: number };
  quoteSpan: { start: number; end: number };
  valueSpan: { start: number; end: number };
  anchors: EvidenceAnchor[];
  responseHash: string;
  citationStatus: CitationStatus;
  /** v2.7: 이 문장(없으면 응답 전체)의 실제 인용 번호 — [1] 하드코딩 제거 */
  citationNumbers?: string[];
}

export interface TailTagWeek {
  week: string;
  status: TailStatus;
  measuredAt: string | null;
  methodologyVersion: string | null;
  evidenceId: string | null;
  quoteId: string | null;
  valueSpan: { start: number; end: number } | null;
  note: string;
  /** v2.4: 이 주에 관측한 값·발췌·앵커 (관측이 있었던 주에만) */
  evidence?: WeekEvidence | null;
  /** v2.4: 이 주 응답 수집 자체가 없었는지(미수집·실패) */
  source?: "collected" | "response_missing" | "not_collected" | null;
}

export interface TailTag {
  tagId: string;
  claimId: string;
  evidenceId: string;
  caseId: string;
  questionSlug: string;
  questionText: string;
  genrankQuestionUrl: string;
  aiSurface: string;
  modelId: string;
  measuredAt: string;
  measuredWeek: string;
  methodologyVersion: string;
  responseId: string;
  responseHash: string;
  target: string;
  metric: string;
  rawNumber: string;
  normalizedValue: number | null;
  min: number | null;
  max: number | null;
  unit: string;
  unitDenominator: string;
  valueKey: string;
  trackingKey: Record<string, unknown>;
  trackingKeyCanonical?: string;
  firstSeenWeek: string;
  /** v2.4: 마지막으로 관측 목록에 등장한 주 */
  lastSeenWeek?: string;
  weeks: TailTagWeek[];
  weekCount?: number;
  latestStatus: TailStatus;
  trackingComparison?: string;
  trackingNote?: string;
  statusEnum: string[];
  statusAliases: Record<string, string>;
  tailPath: string;
  note: string;
  officialSourceCheck: string;
  citationStatus: CitationStatus;
  visibility: string;
  claimSnapshot?: Partial<PublicClaim>;
}

const CLAIM_REQUIRED = [
  "claimId", "evidenceId", "quoteId", "caseId", "questionSlug", "aiSurface", "modelId", "measuredAt",
  "measuredWeek", "methodologyVersion", "responseId", "responseHash", "rawNumber", "unit",
  "unitDenominator", "target", "targetAliases", "metric", "metricClass", "metricAliases",
  "publicExcerpt", "visibility", "citationStatus", "officialSourceCheck", "evidenceAnchors",
  "sourceConditions", "missingConditions", "sentenceCore", "conditionAbsenceSentence",
  "citationSentence", "sourceLine", "tailPath", "copySentence",
] as const;

const CLAIM_ID_RE = /^clm_[0-9a-f]{12}$/;
const TAIL_PATH_RE = /^\/t\/clm_[0-9a-f]{12}\/$/;
export const FORBIDDEN_PLACEHOLDER_HOST = "numtrail.example";

export class ContractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContractError";
  }
}

export function validateAnchor(a: EvidenceAnchor, responseText?: string): void {
  for (const k of ["responseId", "quoteId", "start", "end", "text", "role", "relation", "responseHash"] as const) {
    if (a[k] === undefined || a[k] === null) throw new ContractError(`anchor missing ${k}`);
  }
  if (!Number.isInteger(a.start) || !Number.isInteger(a.end) || a.start < 0 || a.end <= a.start) {
    throw new ContractError(`anchor span invalid: ${a.start}-${a.end}`);
  }
  if (!(ANCHOR_ROLES as readonly string[]).includes(a.role)) throw new ContractError(`anchor role: ${a.role}`);
  if (!(ANCHOR_RELATIONS as readonly string[]).includes(a.relation)) throw new ContractError(`anchor relation: ${a.relation}`);
  if (typeof a.responseHash !== "string" || a.responseHash.length !== 64) throw new ContractError("responseHash must be sha256 hex");
  if (responseText !== undefined && responseText.slice(a.start, a.end) !== a.text) {
    throw new ContractError(`anchor span mismatch ${a.quoteId} [${a.start}:${a.end}] ${JSON.stringify(a.text)}`);
  }
  if (a.relation === "table_header") {
    if (!a.table || a.table.colIndex === undefined || a.table.colIndex === null) {
      throw new ContractError("table_header anchor requires table.colIndex");
    }
  }
}

export function validateClaim(c: PublicClaim, responseText?: string): void {
  for (const k of CLAIM_REQUIRED) {
    if (!(k in (c as unknown as Record<string, unknown>))) throw new ContractError(`claim ${c.claimId ?? "?"} missing ${k}`);
  }
  if (!CLAIM_ID_RE.test(c.claimId)) throw new ContractError(`claimId format: ${c.claimId}`);
  if (c.visibility !== "public") throw new ContractError(`public index claim must have visibility=public: ${c.claimId}`);
  if (!c.publicExcerpt || c.publicExcerpt.length > 120) throw new ContractError(`publicExcerpt > 120: ${c.claimId}`);
  if (c.publicExcerpt.length > 0 && !c.rawNumber) throw new ContractError(`rawNumber missing: ${c.claimId}`);
  if (!(CITATION_STATUSES as readonly string[]).includes(c.citationStatus)) throw new ContractError(`citationStatus: ${c.citationStatus}`);
  if (!TAIL_PATH_RE.test(c.tailPath) || c.tailPath !== `/t/${c.claimId}/`) {
    throw new ContractError(`tailPath must be /t/${c.claimId}/: ${c.tailPath}`);
  }
  if ("tailUrl" in (c as unknown as Record<string, unknown>)) throw new ContractError(`tailUrl must not be stored in data: ${c.claimId}`);
  if (!new RegExp(`꼬리표: ${c.tailPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(c.copySentence)) {
    throw new ContractError(`copySentence lacks path tail link: ${c.claimId}`);
  }
  if (/꼬리표:\s*https?:\/\//.test(c.copySentence)) throw new ContractError(`copySentence must not embed absolute tail origin: ${c.claimId}`);
  if (c.copySentence.includes(FORBIDDEN_PLACEHOLDER_HOST)) throw new ContractError(`placeholder host in copySentence: ${c.claimId}`);
  if (!c.copySentence.includes("출처: GenRank.com")) throw new ContractError(`copySentence lacks GenRank source: ${c.claimId}`);
  if (!(FIELDS_5 as readonly Field5[]).every((f) => c.evidenceAnchors.some((a) => a.role === f) || f === "as_of" || f === "population" || f === "metric" || f === "target")) {
    throw new ContractError("anchor role set invalid");
  }
  for (const a of c.evidenceAnchors) validateAnchor(a, responseText);
  if (c.citationStatus !== "none") {
    assertNoFalseAbsence(c.copySentence, c.citationStatus);
  }
  if (/사용자가\s*확인한\s*조건/.test(c.copySentence)) throw new ContractError(`user condition phrase: ${c.claimId}`);
}

// ── 거짓 '부재' 단정 차단 (v2.3 — 허용 템플릿 제외 일반 규칙) ──────────────────
/** 계약이 허용한 부재·인용 문장 템플릿(빌더가 citationStatus 에 따라 만드는 문장) */
const APPROVED_ABSENCE_TEMPLATES: RegExp[] = [
  /인용 번호 \[[0-9,\s]+\]이 있으나,?\s*이 숫자와 연결된 출처인지는 확인하지 못했습니다\.?/g,
  /이 답변에는 출처 표시가 있으나,?\s*이 숫자와 연결된 출처인지는 확인하지 못했습니다\.?/g,
  /이 답변의 인용 목록은 있으나 이 숫자의 출처는 문장에 표시되지 않았습니다\.?/g,
  /공식 원자료는 아직 대조하지 않았습니다\.?/g,
  /이 문장에는 출처 URL이 표시되어 있습니다\.?/g,
];
const ABSENCE_SUBJECT = /(출처|인용|링크|source|citation|url)/i;
// v2.4: '출처 미기재 / 불명 / 미상 / 밝히지 않았습니다 / 알 수 없습니다 / 표기·제시·언급 없음' 변형까지 잡는다.
const ABSENCE_NEGATION =
  /(없(습니다|다|어요|음|는|었|고|이)|적혀\s*있지\s*않|적혀있지\s*않|표시(?:되|돼|되어|된)?\s*(?:있지|지)\s*않|나와\s*있지\s*않|확인(?:할\s*수|되지|하지)\s*(?:없|못|않)|제공(?:되지|되지\s*않|하지)\s*(?:않|않았)|존재하지\s*않|반환하지\s*않|찾을\s*수\s*없|드러나지\s*않|명시(?:되|돼|되어|된)?\s*(?:있지|지)\s*않|기재(?:되|돼|되어|된)?\s*(?:있지|지)\s*않|언급(?:되|돼|되어|된)?\s*(?:있지|지)\s*않|언급(?:이|도)?\s*없|제시(?:되|돼|되어|된)?\s*(?:있지|지)\s*않|제시하지\s*않|표기(?:되|돼|되어|된)?\s*(?:있지|지)\s*않|남아\s*있지\s*않|나타나지\s*않|빠져\s*있|누락(?:됐|되었|된)?|미기재|미상|불명|불분명|밝히지\s*않|알\s*수\s*없|없이|없는)/;

export function stripApprovedAbsenceTemplates(sentence: string): string {
  let s = sentence;
  for (const re of APPROVED_ABSENCE_TEMPLATES) s = s.replace(re, " ");
  return s;
}

/** citationStatus !== 'none' 이면 '출처가 없다'류 단정을 쓸 수 없다. 허용 템플릿을 뺀 문장에서 잡는다. */
export function assertNoFalseAbsence(sentence: string, citationStatus: CitationStatus): void {
  if (citationStatus === "none") return;
  const stripped = stripApprovedAbsenceTemplates(sentence);
  const sentences = stripped.split(/(?<=[.!?])\s+|\n+/);
  for (const sent of sentences) {
    if (ABSENCE_SUBJECT.test(sent) && ABSENCE_NEGATION.test(sent)) {
      throw new ContractError(`FALSE ABSENCE (citationStatus=${citationStatus}): ${sent.slice(0, 80)}`);
    }
  }
}

export const PUBLIC_SLUG_ALLOWLIST = new Set([
  "tires-offer-value-price-ko",
  "logistics-moving-transactional-small-moving",
  "logistics-moving-transactional-packing-moving",
  "home-remodeling-transactional-apartment",
  "care-postpartum-transactional-general",
  "events-wedding-transactional-sdme-package",
  "air-purifiers-offer-value-money-ko",
  "home-air-best-large-space",
]);

export function validatePublicIndex(index: PublicIndex): void {
  if (index.schema_version !== "2.7") throw new ContractError("schema_version must be 2.7");
  if (index.claims.length < 60 || index.claims.length > 100) throw new ContractError(`public claims 60~100 expected: ${index.claims.length}`);
  const ids = new Set<string>();
  for (const c of index.claims) {
    validateClaim(c);
    if (ids.has(c.claimId)) throw new ContractError(`duplicate claimId: ${c.claimId}`);
    ids.add(c.claimId);
    if (!PUBLIC_SLUG_ALLOWLIST.has(c.questionSlug)) throw new ContractError(`non-public slug in index: ${c.questionSlug}`);
    if (c.visibility !== "public") throw new ContractError("visibility must be public");
  }
  for (const [key, arr] of Object.entries(index.value_unit_keys)) {
    for (const id of arr) if (!ids.has(id)) throw new ContractError(`value_unit_keys references unknown claim ${id} (${key})`);
  }
}

export function formatDecimal(n: number): string {
  return Number.isInteger(n) ? String(n) : String(n);
}
