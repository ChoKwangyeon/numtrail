import type { AnchorRelation, AnchorRole, MatchState } from "./schema";

/** 화면에는 한국어 라벨만 노출한다. 영문 enum 코드는 상세(details)의 작은 글씨로만 쓴다. */
export const STATE_LABEL: Record<MatchState, string> = {
  exact_match: "근거 찾음 · 저장 답변과 일치",
  partial_match: "확인 필요",
  ambiguous_match: "후보 선택",
  no_match: "근거 없음",
};

export const STATE_CODE: Record<MatchState, string> = {
  exact_match: "exact_match",
  partial_match: "partial_match",
  ambiguous_match: "ambiguous_match",
  no_match: "no_match",
};

export const ROLE_LABEL: Record<AnchorRole, string> = {
  target: "대상",
  metric: "지표",
  unit_denominator: "단위·분모",
  as_of: "기준 시점",
  population: "범위·모집단",
};

export const RELATION_LABEL: Record<AnchorRelation, string> = {
  same_sentence: "같은 문장",
  same_paragraph: "같은 문단(다른 문장)",
  same_row: "같은 표 행",
  table_header: "표 머리글(같은 열)",
  same_response: "같은 응답의 다른 조각",
};

export const FIELD_SHORT: Record<string, string> = {
  target: "대상",
  metric: "지표",
  unit_denominator: "단위·분모",
  as_of: "기준 시점",
  population: "범위·모집단",
};

export const FIELD_KEY: Record<string, string> = {
  target: "target",
  metric: "metric",
  unit_denominator: "unit_denominator",
  as_of: "as_of",
  population: "population",
};

export const REASON_LABEL: Record<string, string> = {
  single_candidate_target_specific: "단일 후보 · 대상 구체 일치",
  multiple_candidates: "후보 2개 이상",
  target_generic: "대상이 포괄 명칭뿐",
  target_missing: "절에 대상 어휘 없음",
  target_mismatch: "대상 불일치",
  surface_mismatch: "AI 답변 이름 불일치",
  metric_needs_confirmation: "지표 확인 필요",
  negation_detected: "부정문 — 확인 필요",
  population_needs_confirmation: "범위·표 열 확인 필요",
  input_condition_not_in_source: "원문에 없는 조건",
  time_needs_confirmation: "기준 시점 확인 필요",
  approx_value_needs_confirmation: "어림 표현 — 확인 필요",
  no_value_in_public_index: "공개 색인에 없는 값",
  no_numeric_token: "숫자 없음",
  // v2.4에서 추가된 사유(v2.4 화면 라벨 누락 — v2.5에서 보완)
  bound_needs_confirmation: "범위·비교 표현 확인 필요",
  unit_denominator_needs_confirmation: "수량·기간 분모 확인 필요",
  qualifier_needs_confirmation: "가격·상태 한정어 확인 필요",
  exclusion_detected: "제외 표현 — 확인 필요",
  condition_conflict: "원문 조건과 반대 — 확인 필요",
  // v2.5 추가
  other_target_needs_confirmation: "다른 제품·비교 대상 — 확인 필요",
  trend_needs_confirmation: "값 변화·추세 표현 — 확인 필요",
  // v2.6 추가
  conflicting_value_needs_confirmation: "다른 값 진술 — 확인 필요",
  // v2.7 추가 — 최초 인용과 최신 인용 분리
  value_changed_since_first: "최초 인용과 이번 주 값이 다름 — 확인 필요",
};
