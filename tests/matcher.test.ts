import { describe, expect, it } from "vitest";
import publicIndex from "./fixtures/base_public_index_v2_7.json";
import publicCases from "./fixtures/base_public_cases_v2_7.json";
import { extractNumericTokens } from "@/lib/normalize";
import { evaluatePicked, matchSentence } from "@/lib/matcher";
import type { PublicIndex } from "@/lib/schema";

const index = publicIndex as unknown as PublicIndex;
const examples = (publicCases as { editor_examples: { id: string; input_sentence: string }[] }).editor_examples;

function stateOf(sentence: string) {
  return matchSentence(index, sentence).state;
}
function token0(sentence: string) {
  return matchSentence(index, sentence).tokens[0];
}

describe("한국어 숫자·단위 정규화", () => {
  it("복합 금액: 5만 3천 원 → 53000원", () => {
    const t = extractNumericTokens("원룸 이사 단순 용달은 평균 5만 3천 원입니다.");
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ kind: "point", value: 53000, unit: "원", key: "point:53000|원" });
  });
  it("94,000원 → 94000원", () => {
    const t = extractNumericTokens("금호 솔루스 TA21은 94,000원입니다.");
    expect(t[0]).toMatchObject({ value: 94000, unit: "원" });
  });
  it("300만 원 → 3000000원, 11만 8천 원 → 118000원, 19만7천 원 → 197000원", () => {
    expect(extractNumericTokens("300만 원")[0]).toMatchObject({ value: 3000000, unit: "원" });
    expect(extractNumericTokens("11만 8천 원")[0]).toMatchObject({ value: 118000, unit: "원" });
    expect(extractNumericTokens("19만7천 원")[0]).toMatchObject({ value: 197000, unit: "원" });
  });
  it("범위: 40~55만원 → 400000..550000원", () => {
    const t = extractNumericTokens("수도권 원룸 포장이사는 40~55만원 정도입니다.");
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ kind: "range", min: 400000, max: 550000, unit: "원", key: "range:400000|550000|원" });
  });
  it("범위: 16~27㎡, 약 10만 원에서 20만 원", () => {
    expect(extractNumericTokens("적정 청정 공간 16~27㎡")[0]).toMatchObject({ min: 16, max: 27, unit: "㎡" });
    expect(extractNumericTokens("차이가 약 10만 원에서 20만 원")[0]).toMatchObject({ min: 100000, max: 200000, unit: "원" });
  });
  it("규격 205/55R16 과 시점 2026년 9월은 값+단위 토큰이 아니다", () => {
    expect(extractNumericTokens("규격 205/55R16입니다.")).toHaveLength(0);
    const t = extractNumericTokens("2026년 9월 기준 300만 원입니다.");
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ value: 3000000, unit: "원" });
  });
  it("47.3점 → 47.3점, 2.4배 → 2.4배", () => {
    expect(extractNumericTokens("아에로멕시코는 47.3점입니다.")[0]).toMatchObject({ value: 47.3, unit: "점" });
    expect(extractNumericTokens("약 2.4배")[0]).toMatchObject({ value: 2.4, unit: "배" });
  });
});

describe("자유 입력 매칭 회귀 테스트 (양성 + 음성 20건+)", () => {
  // ── 양성 (exact_match) ──────────────────────────────────────────────
  it("양성 1: 가성비 타이어로 금호 솔루스 TA21은 94,000원입니다. → exact_match · c03-q03", () => {
    const r = matchSentence(index, "가성비 타이어로 금호 솔루스 TA21은 94,000원입니다.");
    expect(r.state).toBe("exact_match");
    expect(r.tokens[0].selected?.claim.evidenceId).toBe("c03-q03");
    expect(r.tokens[0].selected?.claim.citationStatus).toBe("answer_level");
  });
  it("양성 2: 원룸 이사 단순 용달은 평균 5만 3천 원입니다. → exact_match · c05-q01", () => {
    const r = matchSentence(index, "원룸 이사 단순 용달은 평균 5만 3천 원입니다.");
    expect(r.state).toBe("exact_match");
    expect(r.tokens[0].selected?.claim.evidenceId).toBe("c05-q01");
  });
  it("양성 3: 산후조리원 2주 평균은 371만 원입니다. → exact_match · c08-q06(전국 평균 열)", () => {
    const r = matchSentence(index, "산후조리원 2주 평균은 371만 원입니다.");
    expect(r.state).toBe("exact_match");
    const c = r.tokens[0].selected!.claim;
    expect(c.evidenceId).toBe("c08-q06");
    expect(c.populationLabel).toBe("전국");
  });
  it("양성 4: 샤오미 공기청정기 4 컴팩트 사용면적은 48㎡입니다. → exact_match · c10-q01 (c10-q02 중복 합침)", () => {
    const r = matchSentence(index, "샤오미 공기청정기 4 컴팩트 사용면적은 48㎡입니다.");
    expect(r.state).toBe("exact_match");
    expect(r.tokens[0].selected?.claim.evidenceId).toBe("c10-q01");
    expect(r.tokens[0].selected?.mergedEvidenceIds.sort()).toEqual(["c10-q01", "c10-q02"]);
  });
  it("양성 5: 샤오미 공기청정기 4 컴팩트는 48㎡입니다.(지표 미표기) → exact_match", () => {
    const r = matchSentence(index, "샤오미 공기청정기 4 컴팩트는 48㎡입니다.");
    expect(r.state).toBe("exact_match");
    expect(r.tokens[0].selected?.claim.evidenceId).toBe("c10-q01");
    expect(r.tokens[0].metricInputKind).toBeNull();
  });
  it("양성 6: 산후조리원 서울 일반실 평균 478만 원입니다. → exact_match · 서울 일반실 열(2열)", () => {
    const r = matchSentence(index, "산후조리원 서울 일반실 평균 478만 원입니다.");
    expect(r.state).toBe("exact_match");
    const c = r.tokens[0].selected!.claim;
    expect(c.evidenceId).toBe("c08-q06");
    expect(c.rawNumber).toBe("478만 원");
    expect(c.populationLabel).toBe("서울 일반실");
    const th = c.evidenceAnchors.filter((a) => a.relation === "table_header");
    expect(th.every((a) => a.table?.colIndex === 2)).toBe(true);
  });
  it("양성 7: 금호 솔루스 TA21 55,000원입니다. → exact_match (같은 응답 c03-q01·c03-q02 합침)", () => {
    const r = matchSentence(index, "금호 솔루스 TA21 55,000원입니다.");
    expect(r.state).toBe("exact_match");
    expect(r.tokens[0].selected?.claim.evidenceId).toBe("c03-q01");
    expect(r.tokens[0].selected?.mergedEvidenceIds.sort()).toEqual(["c03-q01", "c03-q02"]);
  });
  it("양성 8: 스드메 수도권 중간값은 330만 원입니다. → exact_match · c09-q02", () => {
    const r = matchSentence(index, "스드메 수도권 중간값은 330만 원입니다.");
    expect(r.state).toBe("exact_match");
    expect(r.tokens[0].selected?.claim.evidenceId).toBe("c09-q02");
  });
  it("양성 9(다중 숫자): 94,000원과 48㎡ 두 문장 → 두 토큰 모두 exact_match", () => {
    const r = matchSentence(index, "가성비 타이어로 금호 솔루스 TA21은 94,000원이고, 샤오미 공기청정기 4 컴팩트는 48㎡입니다.");
    expect(r.tokens).toHaveLength(2);
    expect(r.tokens.map((t) => t.state)).toEqual(["exact_match", "exact_match"]);
    expect(r.state).toBe("exact_match");
    expect(r.tokens.map((t) => t.selected?.claim.evidenceId).sort()).toEqual(["c03-q03", "c10-q01"]);
  });

  // ── 부분 일치 / 확인 요청 (partial_match) ─────────────────────────────
  it("음성 1(지표 동의어 미확인): 샤오미 공기청정기 4 컴팩트는 청정면적이 48㎡입니다. → partial_match + 확인 질문", () => {
    const r = matchSentence(index, "샤오미 공기청정기 4 컴팩트는 청정면적이 48㎡입니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("metric_needs_confirmation");
    expect(r.tokens[0].metricConfirmation).toBe("원문은 '사용면적'입니다. 같은 뜻으로 쓰셨나요?");
    expect(r.tokens[0].candidates).toHaveLength(1);
  });
  it("음성 2(포괄 명칭): 공기청정기 청정면적은 48㎡입니다. → partial_match (target_generic)", () => {
    const r = matchSentence(index, "공기청정기 청정면적은 48㎡입니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("target_generic");
  });
  it("음성 3(포괄 명칭): 타이어 가격은 94,000원입니다. → partial_match (target_generic)", () => {
    const r = matchSentence(index, "타이어 가격은 94,000원입니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("target_generic");
  });
  it("음성 4(표 열 불일치): 산후조리원 전국 평균은 478만 원입니다. → partial_match (population_needs_confirmation)", () => {
    const r = matchSentence(index, "산후조리원 전국 평균은 478만 원입니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("population_needs_confirmation");
    expect(r.tokens[0].selected?.claim.populationLabel).toBe("서울 일반실");
  });
  it("음성 5(다른 모델 혼입): GPT-6 Luna는 금호 솔루스 TA21을 94,000원이라고 했습니다. → partial_match (surface_mismatch)", () => {
    const r = matchSentence(index, "GPT-6 Luna는 금호 솔루스 TA21을 94,000원이라고 했습니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("surface_mismatch");
    expect(r.tokens[0].surfaceMismatch).toBe("GPT-6 Luna");
  });
  it("양성 10(지표 미표기): 샤오미 공기청정기 4 컴팩트는 48㎡입니다. 에서 '청정면적'만 뺀 문장은 exact_match", () => {
    expect(stateOf("샤오미 공기청정기 4 컴팩트는 48㎡입니다.")).toBe("exact_match");
  });

  // ── 후보 복수 (ambiguous_match) ────────────────────────────────────────
  it("음성 6(후보 2): 스드메 전국 중간값은 300만 원입니다. → ambiguous_match (c09-q03·c09-q04)", () => {
    const r = matchSentence(index, "스드메 전국 중간값은 300만 원입니다.");
    expect(r.state).toBe("ambiguous_match");
    expect(r.tokens[0].candidates).toHaveLength(2);
    expect(r.tokens[0].candidates.map((c) => c.claim.evidenceId).sort()).toEqual(["c09-q03", "c09-q04"]);
    expect(r.tokens[0].selected).toBeNull();
  });
  it("음성 7(후보 복수): 원룸 이사 50만 원입니다. → ambiguous_match", () => {
    const r = matchSentence(index, "원룸 이사 50만 원입니다.");
    expect(r.state).toBe("ambiguous_match");
    expect(r.tokens[0].candidates.length).toBeGreaterThanOrEqual(2);
  });
  it("음성 8(후보 복수): 산후조리원 2주 평균은 436만 원입니다. → ambiguous_match", () => {
    const r = matchSentence(index, "산후조리원 2주 평균은 436만 원입니다.");
    expect(r.state).toBe("ambiguous_match");
    expect(r.tokens[0].candidates.length).toBeGreaterThanOrEqual(2);
  });

  // ── 근거 없음 (no_match) ───────────────────────────────────────────────
  it("음성 9(대상 불일치): 이사 비용은 300만 원입니다. → no_match (target_mismatch)", () => {
    const r = matchSentence(index, "이사 비용은 300만 원입니다.");
    expect(r.state).toBe("no_match");
    expect(r.tokens[0].reason).toBe("target_mismatch");
    expect(r.tokens[0].candidates).toHaveLength(0);
  });
  it("음성 10: 제 아이폰은 120만 원입니다. → no_match (no_value_in_public_index)", () => {
    const r = matchSentence(index, "제 아이폰은 120만 원입니다.");
    expect(r.state).toBe("no_match");
    expect(r.tokens[0].reason).toBe("no_value_in_public_index");
  });
  it("음성 11(internal_only 차단): 아에로멕시코는 47.3점입니다. → no_match", () => {
    const r = matchSentence(index, "아에로멕시코는 47.3점입니다.");
    expect(r.state).toBe("no_match");
    expect(r.tokens[0].reason).toBe("no_value_in_public_index");
  });
  it("음성 12(숫자 없음): 요즘 물가가 너무 비싸요. → no_match (no_numeric_token) + 체크리스트", () => {
    const r = matchSentence(index, "요즘 물가가 너무 비싸요.");
    expect(r.state).toBe("no_match");
    expect(r.tokens[0].reason).toBe("no_numeric_token");
    expect(r.checklist.length).toBe(4);
  });
  it("음성 13(규격만 있는 문장): 규격 205/55R16입니다. → no_match (no_numeric_token)", () => {
    expect(token0("규격 205/55R16입니다.").reason).toBe("no_numeric_token");
  });
  it("음성 14(다중 숫자 중 하나만 색인): 94,000원과 120만 원입니다. → 전체 partial_match", () => {
    const r = matchSentence(index, "금호 솔루스 TA21은 94,000원이고 제 아이폰은 120만 원입니다.");
    expect(r.tokens.map((t) => t.state)).toEqual(["exact_match", "no_match"]);
    expect(r.state).toBe("partial_match");
  });
  it("no_match 에서도 체크리스트 안내 문구는 일반 조건 항목임을 명시한다", () => {
    const r = matchSentence(index, "제 아이폰은 120만 원입니다.");
    expect(r.checklistIntro).toBe("아래 항목은 입력하신 숫자를 인용할 때 확인할 수 있는 일반적인 조건입니다.");
    expect(r.noMatchNote).toBe("GenRank 근거 없음 · 사용자 입력");
  });
});

describe("첫 화면 예시 칩 4개의 판정 상태 (v2.2 정정 기대값)", () => {
  const byId = Object.fromEntries(examples.map((e) => [e.id, e.input_sentence]));
  it("ex-tire-94000 → exact_match", () => {
    const r = matchSentence(index, byId["ex-tire-94000"]);
    expect(r.state).toBe("exact_match");
    expect(r.tokens[0].selected?.claim.evidenceId).toBe("c03-q03");
  });
  it("ex-sdme-300 → ambiguous_match (후보 2개)", () => {
    const r = matchSentence(index, byId["ex-sdme-300"]);
    expect(r.state).toBe("ambiguous_match");
    expect(r.tokens[0].candidates.map((c) => c.claim.evidenceId).sort()).toEqual(["c09-q03", "c09-q04"]);
  });
  it("ex-postpartum-371 → exact_match", () => {
    const r = matchSentence(index, byId["ex-postpartum-371"]);
    expect(r.state).toBe("exact_match");
    expect(r.tokens[0].selected?.claim.evidenceId).toBe("c08-q06");
  });
  it("ex-air-48 → partial_match (지표명 확인 질문)", () => {
    const r = matchSentence(index, byId["ex-air-48"]);
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("metric_needs_confirmation");
    expect(r.tokens[0].metricConfirmation).toContain("사용면적");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// v2.3 — 4차 QA 「§3-3」 9문장 회귀 테스트 + 정규화 5종 + 절(span) 귀속
// ─────────────────────────────────────────────────────────────────────────────
describe("v2.3 §3-3 회귀 9문장 — exact_match 오판 차단", () => {
  it("1) 규격 205/55R16 이 원문에 없는 94,000원 → exact 금지 · partial · 조건 이름 표시", () => {
    const r = matchSentence(index, "금호 솔루스 TA21 규격 205/55R16의 가격은 94,000원입니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("input_condition_not_in_source");
    expect(r.tokens[0].message).toContain("205/55R16");
    expect(r.tokens[0].message).toContain("원문에 없습니다");
  });
  it("2) 부정문 '…은 94,000원이 아닙니다.' → exact 금지 · partial(negation_detected)", () => {
    const r = matchSentence(index, "금호 솔루스 TA21은 94,000원이 아닙니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("negation_detected");
  });
  it("3) 입력에만 있는 규격+장착비 포함 → exact 금지 · partial · 두 조건 모두 표시", () => {
    const r = matchSentence(index, "금호 솔루스 TA21 205/55R16은 장착비 포함 94,000원입니다");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("input_condition_not_in_source");
    expect(r.tokens[0].message).toContain("205/55R16");
    expect(r.tokens[0].message).toContain("장착비 포함");
  });
  it("4) '최저'를 '판매가'가 덮지 않는다 → partial(metric_needs_confirmation) · 지표 '최저'", () => {
    const r = matchSentence(index, "산후조리원 2주 최저 판매가는 371만 원입니다");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("metric_needs_confirmation");
    expect(r.tokens[0].message).toContain("'최저'");
  });
  it("5) 대상 어휘가 없는 '제 월급은 300만 원입니다' → no_match · 다른 품목 후보 0 · 스드메 언급 없음", () => {
    const r = matchSentence(index, "제 월급은 300만 원입니다");
    expect(r.state).toBe("no_match");
    expect(r.tokens[0].reason).toBe("target_missing");
    expect(r.tokens[0].candidates).toHaveLength(0);
    expect(r.tokens[0].message).not.toContain("스드메");
    expect(r.tokens[0].message).toContain("다른 품목");
  });
  it("6) 2024년 서울 기준 TA21 94,000원 → exact 금지 · partial (시점·모집단이 원문에 없음)", () => {
    const r = matchSentence(index, "2024년 서울에서 TA21은 94,000원이었습니다");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("input_condition_not_in_source");
    expect(r.tokens[0].message).toContain("2024년");
    expect(r.tokens[0].message).toContain("서울");
  });
  it("7) 어휘 없는 대상 '제 아이폰 케이스는 94,000원입니다' → no_match(target_missing)", () => {
    const r = matchSentence(index, "제 아이폰 케이스는 94,000원입니다");
    expect(r.state).toBe("no_match");
    expect(r.tokens[0].reason).toBe("target_missing");
    expect(r.tokens[0].candidates).toHaveLength(0);
  });
  it("8) '48m²' 토큰 인식 → no_numeric_token 아님 · 공기청정기 4 컴팩트는 48m² → partial(target_generic)", () => {
    const r = matchSentence(index, "공기청정기 4 컴팩트는 48m²입니다");
    expect(r.tokens[0].reason).not.toBe("no_numeric_token");
    expect(r.tokens[0].token.unit).toBe("㎡");
    expect(r.tokens[0].token.value).toBe(48);
    expect(r.state).toBe("partial_match");
  });
  it("9) 'TA21 평균 가격은 94,000원입니다' → '21 평' 오인 없음 · 토큰은 94,000원 1개 · partial(지표 확인)", () => {
    const r = matchSentence(index, "TA21 평균 가격은 94,000원입니다");
    expect(r.tokens).toHaveLength(1);
    expect(r.tokens[0].token.value).toBe(94000);
    expect(r.tokens[0].token.unit).toBe("원");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("metric_needs_confirmation");
  });
});

describe("v2.3 숫자 정규화 5종 (4차 QA 재현 버그)", () => {
  it("1억 2천만 원 → 120,000,000원 (v2.2: 100,002,000)", () => {
    const t = extractNumericTokens("1억 2천만 원");
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ value: 120000000, unit: "원", key: "point:120000000|원" });
  });
  it("-94,000원 → 음수 유지 (-94000) · 공개 색인 조회 no_match", () => {
    const t = extractNumericTokens("-94,000원");
    expect(t[0]).toMatchObject({ value: -94000, negative: true, key: "point:-94000|원" });
    const r = matchSentence(index, "금호 솔루스 TA21은 -94,000원입니다.");
    expect(r.state).toBe("no_match");
    expect(r.tokens[0].reason).toBe("no_value_in_public_index");
  });
  it("48m² → 48㎡ 토큰 (m2·m^2·제곱미터도)", () => {
    expect(extractNumericTokens("48m²")[0]).toMatchObject({ value: 48, unit: "㎡" });
    expect(extractNumericTokens("48 m^2")[0]).toMatchObject({ value: 48, unit: "㎡" });
  });
  it("1㎡~2평 → 혼합 단위 범위를 합치지 않고 두 토큰으로 분리", () => {
    const t = extractNumericTokens("1㎡~2평");
    expect(t).toHaveLength(2);
    expect(t.map((x) => x.unit)).toEqual(["㎡", "평"]);
    expect(t.map((x) => x.value)).toEqual([1, 2]);
  });
  it("'TA21 평균'의 '평'을 면적 단위로 오인하지 않는다", () => {
    const t = extractNumericTokens("TA21 평균 가격은 94,000원입니다");
    expect(t).toHaveLength(1);
    expect(t[0].unit).toBe("원");
  });
  it("94,000원대 → approx 표시 · 원문이 어림형('…대')이 아닌 숫자(55,000원)는 partial", () => {
    expect(extractNumericTokens("94,000원대")[0]).toMatchObject({ value: 94000, approx: true });
    // v2.7: 94,000원 원문은 '94,000원 수준' 이라는 어림 표현을 쓰므로 '94,000원대' 입력이 통과한다(어림 역전 수정)
    expect(matchSentence(index, "금호 솔루스 TA21은 94,000원대입니다.").state).toBe("exact_match");
    // 어림 표현이 없는 원문 숫자는 어림 입력을 partial 로 내린다
    const r = matchSentence(index, "금호 솔루스 TA21은 55,000원대입니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("approx_value_needs_confirmation");
  });
  it("원문이 '11만 원대'인 숫자는 같은 어림 표현일 때 exact", () => {
    const r = matchSentence(index, "샤오미 공기청정기 4 컴팩트는 11만 원대입니다.");
    expect(r.state).toBe("exact_match");
    expect(r.tokens[0].selected?.claim.evidenceId).toBe("c10-q03");
  });
  it("48m² 로 쓴 공기청정기 사용면적 문장은 exact_match", () => {
    const r = matchSentence(index, "샤오미 공기청정기 4 컴팩트는 48m²입니다.");
    expect(r.state).toBe("exact_match");
    expect(r.tokens[0].selected?.claim.evidenceId).toBe("c10-q01");
  });
});

describe("v2.3 절(span) 단위 귀속 · 의미 단위 병합", () => {
  it("한 문장의 두 숫자는 각자의 절에서 대상·지표를 판정한다", () => {
    const r = matchSentence(index, "가성비 타이어로 금호 솔루스 TA21은 94,000원이고, 샤오미 공기청정기 4 컴팩트는 48㎡입니다.");
    expect(r.tokens).toHaveLength(2);
    expect(r.tokens[0].clauseText).not.toBe(r.tokens[1].clauseText);
    expect(r.tokens[0].clauseText).toContain("TA21");
    expect(r.tokens[0].clauseText).not.toContain("샤오미");
    expect(r.tokens[1].clauseText).toContain("샤오미");
    expect(r.tokens[1].clauseText).not.toContain("TA21");
  });
  it("다른 응답의 같은 값이라도 지표 분류가 다르면 합치지 않고 후보로 남긴다 (원룸 이사 50만 원 → 3후보)", () => {
    const r = matchSentence(index, "원룸 이사 50만 원입니다.");
    expect(r.state).toBe("ambiguous_match");
    expect(r.tokens[0].candidates.length).toBeGreaterThanOrEqual(3);
  });
  it("같은 응답·같은 대상·같은 지표 분류·같은 값만 하나로 합친다 (55,000원 · 48㎡)", () => {
    const a = matchSentence(index, "금호 솔루스 TA21 55,000원입니다.");
    expect(a.tokens[0].selected?.mergedEvidenceIds.sort()).toEqual(["c03-q01", "c03-q02"]);
    const b = matchSentence(index, "샤오미 공기청정기 4 컴팩트 사용면적은 48㎡입니다.");
    expect(b.tokens[0].selected?.mergedEvidenceIds.sort()).toEqual(["c10-q01", "c10-q02"]);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// v2.4 — 5차 QA 「의미 귀속 오류」 반례 회귀 (실제 86-claim 색인 기준)
// ─────────────────────────────────────────────────────────────────────────────
describe("v2.4 5차 QA 반례 — 비교·수량 분모·제외·한정어·문맥 절 (exact 금지)", () => {
  it("1) '94,000원 미만' → partial(bound_needs_confirmation)", () => {
    const r = matchSentence(index, "금호 솔루스 TA21은 94,000원 미만입니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("bound_needs_confirmation");
    expect(r.tokens[0].message).toContain("미만");
  });
  it("2) '94,000원보다 싸야 합니다' → partial(bound_needs_confirmation)", () => {
    const r = matchSentence(index, "금호 솔루스 TA21은 94,000원보다 싸야 합니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("bound_needs_confirmation");
  });
  it("3) '공식 정가는 94,000원' → partial(qualifier_needs_confirmation)", () => {
    const r = matchSentence(index, "금호 솔루스 TA21 공식 정가는 94,000원입니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("qualifier_needs_confirmation");
    expect(r.tokens[0].message).toContain("정가");
  });
  it("4) '4개에 94,000원' · 'TA21 4개에 94,000원' → partial(unit_denominator_needs_confirmation)", () => {
    for (const s of ["금호 솔루스 TA21은 4개에 94,000원입니다.", "금호 솔루스 TA21 4개에 94,000원입니다."]) {
      const r = matchSentence(index, s);
      expect(r.state, s).toBe("partial_match");
      expect(r.tokens[0].reason, s).toBe("unit_denominator_needs_confirmation");
      expect(r.tokens[0].message, s).toContain("4개");
    }
  });
  it("5) 'TA21을 제외한 타이어는 94,000원' → partial(exclusion_detected)", () => {
    const r = matchSentence(index, "금호 솔루스 TA21을 제외한 타이어는 94,000원입니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("exclusion_detected");
  });
  it("6) '신품이 아닌 중고가 94,000원' → partial (부정 또는 한정어)", () => {
    const r = matchSentence(index, "금호 솔루스 TA21은 신품이 아닌 중고가 94,000원입니다.");
    expect(r.state).toBe("partial_match");
    expect(["negation_detected", "qualifier_needs_confirmation"]).toContain(r.tokens[0].reason);
  });
  it("7) '205/55R16 기준, …94,000원' — 쉼표 앞 절의 규격 조건이 사라지지 않는다", () => {
    const r = matchSentence(index, "205/55R16 기준, 금호 솔루스 TA21은 94,000원입니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("input_condition_not_in_source");
    expect(r.tokens[0].message).toContain("205/55R16");
  });
  it("8) '2024년 서울 기준, …94,000원' — 쉼표 앞 절의 시점·지역 조건이 사라지지 않는다", () => {
    const r = matchSentence(index, "2024년 서울 기준, 금호 솔루스 TA21은 94,000원입니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("input_condition_not_in_source");
    expect(r.tokens[0].message).toContain("2024년");
    expect(r.tokens[0].message).toContain("서울");
  });
  it("9) '…94,000원이며 장착비 포함입니다' — 연결어미 뒤 절의 조건이 사라지지 않는다", () => {
    const r = matchSentence(index, "금호 솔루스 TA21은 94,000원이며 장착비 포함입니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("input_condition_not_in_source");
    expect(r.tokens[0].message).toContain("장착비 포함");
  });
  it("10) '…라는 말이 있지만, 사실이 아닙니다' — 뒤 절의 부정이 사라지지 않는다", () => {
    const r = matchSentence(index, "금호 솔루스 TA21은 94,000원이라는 말이 있지만, 사실이 아닙니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("negation_detected");
  });
  it("11) '산후조리원 1주 평균은 371만 원' — 원문 원/2주와 기간 분모가 다르면 partial", () => {
    const r = matchSentence(index, "산후조리원 1주 평균은 371만 원입니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("unit_denominator_needs_confirmation");
    expect(r.tokens[0].message).toContain("2주");
  });
  it("12) 'TA21, 94,000원입니다' — 쉼표 앞 절의 대상을 잇는다 → exact", () => {
    const r = matchSentence(index, "금호 솔루스 TA21, 94,000원입니다.");
    expect(r.state).toBe("exact_match");
    expect(r.tokens[0].selected?.claim.evidenceId).toBe("c03-q03");
  });
  it("13) 'TA21은 가성비가 좋습니다. 가격은 94,000원입니다.' — 앞 문장의 대상을 잇는다 → exact", () => {
    const r = matchSentence(index, "금호 솔루스 TA21은 가성비가 좋습니다. 가격은 94,000원입니다.");
    expect(r.state).toBe("exact_match");
    expect(r.tokens[0].selected?.claim.evidenceId).toBe("c03-q03");
  });
  it("14) '9만4000원' → 94,000원으로 읽어 exact_match", () => {
    const r = matchSentence(index, "금호 솔루스 TA21은 9만4000원입니다.");
    expect(r.state).toBe("exact_match");
    expect(r.tokens[0].token.value).toBe(94000);
    expect(r.tokens[0].selected?.claim.evidenceId).toBe("c03-q03");
  });
  it("15) 'TA21 - 94,000원' — 21~94,000 범위로 오인하지 않고 94,000원 토큰 → exact", () => {
    const r = matchSentence(index, "금호 솔루스 TA21 - 94,000원");
    expect(r.tokens).toHaveLength(1);
    expect(r.tokens[0].token.value).toBe(94000);
    expect(r.state).toBe("exact_match");
  });
  it("16) 원문 한정어와 같은 말이면 통과한다 — '공식몰 정가' 55만9천 원 · '공회원 할인가' 49만9천 원", () => {
    const a = matchSentence(index, "위닉스 타워 프라임 플러스 공식몰 정가는 55만9천 원입니다");
    expect(a.state).toBe("exact_match");
    expect(a.tokens[0].selected?.claim.evidenceId).toBe("c10-q06");
    const b = matchSentence(index, "위닉스 타워 프라임 플러스 공회원 할인가는 49만9천 원입니다");
    expect(b.state).toBe("exact_match");
  });
  it("17) 원문이 '50만원 이상'인 숫자는 '이상' 표현을 통과한다 (candidate ambiguous 유지, bound 오판 없음)", () => {
    const r = matchSentence(index, "원룸 이사 포장이사는 50만 원 이상입니다.");
    expect(r.tokens[0].reason).not.toBe("bound_needs_confirmation");
  });
  it("18) 문맥 절을 붙여도 숫자가 있는 다른 절의 조건은 끌어오지 않는다 — 두 숫자 모두 exact 유지", () => {
    const r = matchSentence(index, "가성비 타이어로 금호 솔루스 TA21은 94,000원이고, 샤오미 공기청정기 4 컴팩트는 48㎡입니다.");
    expect(r.tokens.map((t) => t.state)).toEqual(["exact_match", "exact_match"]);
    expect(r.tokens[0].clauseText).not.toContain("샤오미");
    expect(r.tokens[1].clauseText).not.toContain("TA21");
  });
});

describe("v2.4 숫자 정규화 재현 버그 5종", () => {
  it("9만4000원 → 94,000원 (v2.3: 4,000원)", () => {
    expect(extractNumericTokens("9만4000원")[0]).toMatchObject({ value: 94000, unit: "원", key: "point:94000|원" });
  });
  it("TA21 - 94,000원 → 범위가 아니라 94,000원 토큰 하나", () => {
    const t = extractNumericTokens("TA21 - 94,000원");
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ kind: "point", value: 94000 });
  });
  it("-1~2㎡ → 범위 부호 유지 (min -1, max 2) · v2.3: 1~2㎡", () => {
    expect(extractNumericTokens("-1~2㎡")[0]).toMatchObject({ kind: "range", min: -1, max: 2, unit: "㎡", negative: true });
  });
  it("10.001㎡ → 10.001㎡ (v2.3: 10㎡) — 소수 정밀도 유지", () => {
    expect(extractNumericTokens("10.001㎡")[0]).toMatchObject({ value: 10.001, unit: "㎡" });
  });
  it("1,2원 → 12원 아님 (3자리 묶음만 천 단위 쉼표) — 2원 토큰", () => {
    const t = extractNumericTokens("1,2원");
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ value: 2, unit: "원", raw: "2원" });
    expect(extractNumericTokens("1,234원")[0]).toMatchObject({ value: 1234, unit: "원" });
  });
});

describe("v2.4 후보 선택 뒤 재검사 · 의미 단위 키(모집단·단위분모·지표명)", () => {
  it("후보를 고른 뒤에도 절의 지표 검사가 다시 실행된다 (스드메 300만 원 + 최저 → 고른 후보도 partial)", () => {
    const r = matchSentence(index, "스드메 전국 최저 300만 원입니다.");
    // 최저(min) 지표로 후보를 먼저 거르고 남는 후보가 없으면 ambiguous
    expect(["ambiguous_match", "partial_match"]).toContain(r.state);
    if (r.state === "ambiguous_match") {
      const picked = evaluatePicked(index, "스드메 전국 최저 300만 원입니다.", 0, r.tokens[0].candidates[0].claim.claimId);
      expect(picked?.state).toBe("partial_match");
      expect(picked?.reason).toBe("metric_needs_confirmation");
    }
  });
  it("후보 선택 재검사: 부정문에서 후보를 골라도 exact 로 올리지 않는다", () => {
    const input = "스드메 전국 중간값은 300만 원이 아닙니다.";
    const r = matchSentence(index, input);
    expect(r.state).toBe("ambiguous_match");
    const picked = evaluatePicked(index, input, 0, r.tokens[0].candidates[0].claim.claimId);
    expect(picked?.state).toBe("partial_match");
    expect(picked?.reason).toBe("negation_detected");
  });
  it("같은 응답 중복 조각은 지표명·모집단명이 같은 뜻일 때만 합친다 (55,000원 c03-q01·q02 · 48㎡ c10-q01·q02)", () => {
    const a = matchSentence(index, "금호 솔루스 TA21 55,000원입니다.");
    expect(a.tokens[0].selected?.mergedEvidenceIds.sort()).toEqual(["c03-q01", "c03-q02"]);
    const b = matchSentence(index, "샤오미 공기청정기 4 컴팩트 사용면적은 48㎡입니다.");
    expect(b.tokens[0].selected?.mergedEvidenceIds.sort()).toEqual(["c10-q01", "c10-q02"]);
  });
  it("모집단·지표명이 다른 같은 값은 합치지 않는다 (신규 키가 후보를 갈라놓는지 단위 검사)", () => {
    // 같은 응답·같은 대상·같은 값이지만 모집단이 다른 가상 후보를 직접 만들어 확인한다
    const base = index.claims.find((c) => c.evidenceId === "c10-q01" && c.rawNumber === "48㎡")!;
    const fake = { ...base, claimId: "clm_000000000001", populationLabel: "서울 강남", metricKey: "서울 기준" } as typeof base;
    const fakeIndex = { ...index, claims: [...index.claims, fake], value_unit_keys: { ...index.value_unit_keys, "point:48|㎡": [...(index.value_unit_keys["point:48|㎡"] ?? []), fake.claimId] } };
    const r = matchSentence(fakeIndex as unknown as PublicIndex, "샤오미 공기청정기 4 컴팩트 사용면적은 48㎡입니다.");
    expect(r.state).toBe("ambiguous_match");
    expect(r.tokens[0].candidates.length).toBeGreaterThanOrEqual(2);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// v2.5 — 6차 QA 「변형 반례·정규화」 전수 회귀 (ChatGPT·Claude 재현 케이스)
// ─────────────────────────────────────────────────────────────────────────────
describe("v2.5 6차 QA 변형 반례 — 수량·의미·대상 경계·문장 경계·기간 (exact 금지)", () => {
  it("1) 수량 변형: '4개 94,000원' · '4개당' · '네 개에' · '4짝에' · '한 세트' → partial(unit_denominator_needs_confirmation)", () => {
    for (const s of [
      "금호 솔루스 TA21은 4개 94,000원입니다.",
      "금호 솔루스 TA21은 4개당 94,000원입니다.",
      "금호 솔루스 TA21은 네 개에 94,000원입니다.",
      "금호 솔루스 TA21은 4짝에 94,000원입니다.",
      "금호 솔루스 TA21은 한 세트에 94,000원입니다.",
    ]) {
      const r = matchSentence(index, s);
      expect(r.state, s).toBe("partial_match");
      expect(r.tokens[0].reason, s).toBe("unit_denominator_needs_confirmation");
    }
  });
  it("2) 의미 변형: '94,000원 할인 중' → qualifier · '올랐습니다' → trend · '부터 시작'·'이내' → bound", () => {
    const a = matchSentence(index, "금호 솔루스 TA21은 94,000원 할인 중입니다.");
    expect(a.state).toBe("partial_match");
    expect(a.tokens[0].reason).toBe("qualifier_needs_confirmation");
    const b = matchSentence(index, "금호 솔루스 TA21은 94,000원에서 올랐습니다.");
    expect(b.state).toBe("partial_match");
    expect(b.tokens[0].reason).toBe("trend_needs_confirmation");
    const c = matchSentence(index, "금호 솔루스 TA21은 94,000원부터 시작합니다.");
    expect(c.state).toBe("partial_match");
    expect(c.tokens[0].reason).toBe("bound_needs_confirmation");
    const d = matchSentence(index, "금호 솔루스 TA21은 94,000원 이내입니다.");
    expect(d.state).toBe("partial_match");
    expect(d.tokens[0].reason).toBe("bound_needs_confirmation");
  });
  it("3) 다른 제품·비교: '넥센 AU5는 TA21과 달리 94,000원' · 'TA21과 다른 제품을 비교하면 다른 제품은 94,000원' → partial(other_target_needs_confirmation)", () => {
    for (const s of [
      "넥센 AU5는 TA21과 달리 94,000원입니다.",
      "TA21과 다른 제품을 비교하면 다른 제품은 94,000원입니다.",
    ]) {
      const r = matchSentence(index, s);
      expect(r.state, s).toBe("partial_match");
      expect(r.tokens[0].reason, s).toBe("other_target_needs_confirmation");
    }
  });
  it("4) 부분 모델번호 'TA210은 94,000원입니다.' → exact 금지 · no_match (TA21 부분 문자열 오매칭 0)", () => {
    const r = matchSentence(index, "TA210은 94,000원입니다.");
    expect(r.state).toBe("no_match");
    expect(r.tokens[0].state).toBe("no_match");
  });
  it("5) 문장 경계: '…94,000원입니다. 사실이 아닙니다.' → partial(negation_detected)", () => {
    for (const s of ["금호 솔루스 TA21은 94,000원입니다. 사실이 아닙니다.", "TA21의 가격은 94,000원입니다. 사실이 아닙니다."]) {
      const r = matchSentence(index, s);
      expect(r.state, s).toBe("partial_match");
      expect(r.tokens[0].reason, s).toBe("negation_detected");
    }
  });
  it("6) 문장 경계: '…94,000원입니다. 장착비 포함입니다.' → partial(input_condition_not_in_source)", () => {
    const r = matchSentence(index, "금호 솔루스 TA21은 94,000원입니다. 장착비 포함입니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("input_condition_not_in_source");
    expect(r.tokens[0].message).toContain("장착비 포함");
  });
  it("7) 기간 변형: '산후조리원 일주일 평균' · '한 달 평균' → partial(unit_denominator_needs_confirmation)", () => {
    for (const s of ["산후조리원 일주일 평균은 371만 원입니다.", "산후조리원 한 달 평균은 371만 원입니다."]) {
      const r = matchSentence(index, s);
      expect(r.state, s).toBe("partial_match");
      expect(r.tokens[0].reason, s).toBe("unit_denominator_needs_confirmation");
    }
  });
  it("8) '보기 어렵습니다' → negation_detected · '부산 기준입니다' → input_condition_not_in_source", () => {
    const a = matchSentence(index, "TA21은 94,000원이라고 보기 어렵습니다.");
    expect(a.state).toBe("partial_match");
    expect(a.tokens[0].reason).toBe("negation_detected");
    const b = matchSentence(index, "금호 솔루스 TA21 가격은 94,000원, 부산 기준입니다.");
    expect(b.state).toBe("partial_match");
    expect(b.tokens[0].reason).toBe("input_condition_not_in_source");
    expect(b.tokens[0].message).toContain("부산");
  });
  it("9) 모집단 여러 개 중 하나만 맞으면 통과 금지: '산후조리원 전국 및 서울 평균은 371만 원' → partial(population_needs_confirmation)", () => {
    const r = matchSentence(index, "산후조리원 전국 및 서울 평균은 371만 원입니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("population_needs_confirmation");
  });
  it("10) 과잉 partial 회귀 없음: '…94,000원이며 재고가 많지 않습니다' → exact (재고 부정문은 값 부정이 아님)", () => {
    const r = matchSentence(index, "금호 솔루스 TA21 가격은 94,000원이며 재고가 많지 않습니다.");
    expect(r.state).toBe("exact_match");
  });
  it("11) 과잉 확인 회귀 없음: '12월 27일에 조회한 TA21 가격은 94,000원' · 'TA21 장점은 94,000원이라는 가격' → exact ('27일'·'21 장'을 기간·수량으로 오인하지 않는다)", () => {
    const a = matchSentence(index, "12월 27일에 조회한 TA21 가격은 94,000원입니다.");
    expect(a.state).toBe("exact_match");
    const b = matchSentence(index, "TA21 장점은 94,000원이라는 가격입니다.");
    expect(b.state).toBe("exact_match");
  });
  it("12) 앞 문장의 AI 표면: 'GPT-6 Luna가 TA21을 추천합니다. 가격은 94,000원입니다.' → partial(surface_mismatch)", () => {
    const r = matchSentence(index, "GPT-6 Luna가 TA21을 추천합니다. 가격은 94,000원입니다.");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("surface_mismatch");
  });
});

describe("v2.5 금액 읽기·원문 span 회귀", () => {
  it("'TA21 9만4000원' → 94,021원이 아니라 94,000원 토큰 하나로 읽는다", () => {
    const t = extractNumericTokens("금호 솔루스 TA21 9만4000원입니다.");
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ kind: "point", value: 94000, unit: "원", raw: "9만4000원" });
    expect(matchSentence(index, "금호 솔루스 TA21 9만4000원입니다.").state).toBe("exact_match");
  });
  it("'9만 4,000원' · '9만 4천원' · '9.4만 원' → 모두 94,000원", () => {
    for (const s of ["9만 4,000원", "9만 4천원", "9.4만 원"]) {
      expect(extractNumericTokens(s)[0], s).toMatchObject({ kind: "point", value: 94000, unit: "원" });
    }
    for (const s of ["금호 솔루스 TA21은 9만 4,000원입니다.", "금호 솔루스 TA21은 9만 4천원입니다.", "금호 솔루스 TA21은 9.4만 원입니다."]) {
      expect(matchSentence(index, s).state, s).toBe("exact_match");
    }
  });
  it("백슬래시 이스케이프 범위 '11\\~13만원' — 토큰 start/end/raw 가 원문 기준으로 정확히 맞는다(단위 글자 누락 0)", () => {
    const input = "금호 솔루스 TA21은 11\\~13만원입니다.";
    const t = extractNumericTokens(input);
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ kind: "range", min: 110000, max: 130000, unit: "원", key: "range:110000|130000|원" });
    expect(t[0].raw).toBe("11\\~13만원");
    expect(input.slice(t[0].start, t[0].end)).toBe(t[0].raw);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// v2.6 — 7차 QA 「대상 오귀속 · 금액 경계 회귀 · 과잉 partial」 전수 회귀
// ─────────────────────────────────────────────────────────────────────────────
describe("v2.6 7차 QA 변형 반례 — 다른 제품 실명·다른 AI 이름·한정어·불특정 수량·범위·지난 시점 (exact 금지)", () => {
  it("1) 다른 제품 실명·모델명 비교 5종 → partial(other_target_needs_confirmation)", () => {
    for (const s of [
      "TA21과 넥센 AU5 중 AU5는 94,000원",
      "TA21은 품절이고, 넥센 AU5는 94,000원입니다",
      "TA21은 품절입니다. 넥센 AU5는 94,000원입니다",
      "넥센 AU5와 TA21 중 AU5가 94,000원입니다",
      "TA21 대신 산 넥센 AU5는 94,000원입니다",
      "TA21과 금호 KU50 중 KU50은 94,000원입니다",
      "TA21은 품절입니다. 한국 키너지는 94,000원입니다",
    ]) {
      const r = matchSentence(index, s);
      expect(r.state, s).toBe("partial_match");
      expect(r.tokens[0].reason, s).toBe("other_target_needs_confirmation");
    }
  });
  it("2) 다른 AI 이름: 'ChatGPT는 TA21을 94,000원이라고 했습니다' · '제미나이가…' → partial(surface_mismatch)", () => {
    for (const s of ["ChatGPT는 TA21을 94,000원이라고 했습니다", "제미나이가 금호 솔루스 TA21을 94,000원이라고 했습니다", "클로드가 TA21 94,000원이라고 했습니다"]) {
      const r = matchSentence(index, s);
      expect(r.state, s).toBe("partial_match");
      expect(r.tokens[0].reason, s).toBe("surface_mismatch");
    }
  });
  it("3) '쿠폰 적용가' → qualifier · '두세 개'·'몇 개' → unit_denominator · '특실' → qualifier", () => {
    const a = matchSentence(index, "TA21 94,000원 쿠폰 적용가");
    expect(a.state).toBe("partial_match");
    expect(a.tokens[0].reason).toBe("qualifier_needs_confirmation");
    for (const s of ["TA21 두세 개 94,000원", "금호 솔루스 TA21은 몇 개에 94,000원입니다.", "금호 솔루스 TA21은 여러 개 94,000원입니다."]) {
      const r = matchSentence(index, s);
      expect(r.state, s).toBe("partial_match");
      expect(r.tokens[0].reason, s).toBe("unit_denominator_needs_confirmation");
    }
    const b = matchSentence(index, "산후조리원 특실 평균 371만 원");
    expect(b.state).toBe("partial_match");
    expect(b.tokens[0].reason).toBe("qualifier_needs_confirmation");
  });
  it("4) '최소 94,000원'·'94,000원 넘습니다' → bound · '공임 94,000원'·'월 렌탈료 94,000원' → metric", () => {
    for (const s of ["금호 솔루스 TA21은 최소 94,000원입니다.", "금호 솔루스 TA21은 94,000원 넘습니다.", "금호 솔루스 TA21은 적어도 94,000원입니다."]) {
      const r = matchSentence(index, s);
      expect(r.state, s).toBe("partial_match");
      expect(r.tokens[0].reason, s).toBe("bound_needs_confirmation");
    }
    for (const s of ["TA21의 공임은 94,000원입니다", "금호 솔루스 TA21 월 렌탈료 94,000원입니다"]) {
      const r = matchSentence(index, s);
      expect(r.state, s).toBe("partial_match");
      expect(r.tokens[0].reason, s).toBe("metric_needs_confirmation");
    }
  });
  it("5) '예전에 94,000원이었습니다'·'지난해 94,000원이었지만' → trend", () => {
    for (const s of ["TA21은 예전에 94,000원이었습니다", "금호 솔루스 TA21은 지난해 94,000원이었지만 지금은 다릅니다"]) {
      const r = matchSentence(index, s);
      expect(r.state, s).toBe("partial_match");
      expect(r.tokens[0].reason, s).toBe("trend_needs_confirmation");
    }
  });
  it("6) 'TA21은 94,000원입니다. 실제 가격은 110,000원입니다.' → 첫 숫자 partial(conflicting_value_needs_confirmation)", () => {
    const r = matchSentence(index, "TA21은 94,000원입니다. 실제 가격은 110,000원입니다.");
    expect(r.tokens[0].state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("conflicting_value_needs_confirmation");
  });
});

describe("v2.6 금액 경계 회귀 — 가격은94,000원·약94,000원이 0원으로 잘리지 않는다", () => {
  it("'TA21 가격은94,000원' → 94,000원 토큰 · exact_match", () => {
    const t = extractNumericTokens("TA21 가격은94,000원입니다.");
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ value: 94000, unit: "원" });
    const r = matchSentence(index, "TA21 가격은94,000원입니다.");
    expect(r.state).toBe("exact_match");
    expect(r.tokens[0].token.value).toBe(94000);
  });
  it("'약94,000원' → 94,000원 토큰(약 포함 raw) · 원문 '94,000원 수준' 과 같은 어림 표현이라 'TA21은 약94,000원입니다.' → exact · 어림 표현 없는 원문은 partial", () => {
    const t = extractNumericTokens("약94,000원");
    expect(t[0]).toMatchObject({ value: 94000, unit: "원", raw: "약94,000원", approx: true });
    // v2.7: 원문 발췌가 '94,000원 수준' 이므로 약 입력이 partial 이던 역전(비-약 입력만 exact)을 고쳤다
    const r = matchSentence(index, "금호 솔루스 TA21은 약94,000원입니다.");
    expect(r.state).toBe("exact_match");
    expect(r.tokens[0].token.value).toBe(94000);
    const p = matchSentence(index, "금호 솔루스 TA21은 약 55,000원입니다.");
    expect(p.state).toBe("partial_match");
    expect(p.tokens[0].reason).toBe("approx_value_needs_confirmation");
  });
  it("'약300만원'·'총371만원'·'₩94,000' 인식 · '9만 4천 원에서 11만 원' → 94,000~110,000원", () => {
    expect(extractNumericTokens("약300만원")[0]).toMatchObject({ value: 3000000, unit: "원", approx: true });
    expect(extractNumericTokens("총371만원")[0]).toMatchObject({ value: 3710000, unit: "원" });
    expect(extractNumericTokens("₩94,000")[0]).toMatchObject({ value: 94000, unit: "원" });
    const r = extractNumericTokens("9만 4천 원에서 11만 원");
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ kind: "range", min: 94000, max: 110000, unit: "원" });
  });
  it("'TA2194,000원' 처럼 모델번호에 붙은 금액 조각은 0원 토큰을 만들지 않는다", () => {
    const t = extractNumericTokens("TA2194,000원");
    expect(t.some((x) => x.value === 0)).toBe(false);
  });
  it("과잉 partial 완화: 앞뒤 무관한 문장은 조건으로 끌어오지 않는다", () => {
    expect(matchSentence(index, "요즘 물가가 많이 올랐습니다. TA21은 94,000원입니다.").state).toBe("exact_match");
    expect(matchSentence(index, "금호 솔루스 TA21은 94,000원입니다. 서울에 사는 분께 추천합니다.").state).toBe("exact_match");
  });
});

describe("v2.7 8차 QA 회귀 — 문맥 극성 · 주어 귀속 · 정식 표면명 · 어림 역전 · 절 충돌 · 전각 숫자", () => {
  const mt = (s: string) => matchSentence(index, s);
  const negative = [
    "TA21은 94,000원이라고 오해했습니다",
    "TA21은 94,000원이라는 건 사실과 다릅니다",
    "TA21은 94,000원도 안 됩니다",
    "TA21은 94,000원이라는 말은 가짜입니다",
    "TA21은 94,000원이라는 말이 있지만, 사실이 아닙니다.",
    "TA21 가격이 94,000원이라는 주장은 허위입니다",
  ];
  for (const s of negative) {
    it(`부정·반박·전언 → partial(negation_detected): ${s}`, () => {
      const r = mt(s);
      expect(r.state).toBe("partial_match");
      expect(r.tokens[0].reason).toBe("negation_detected");
    });
  }
  const otherSubject = [
    "TA21과 한국 벤투스 중 벤투스가 94,000원입니다",
    "TA21은 품절이고, 쿠퍼 타이어는 94,000원입니다",
  ];
  for (const s of otherSubject) {
    it(`다른 주어·다른 브랜드 → partial(other_target_needs_confirmation): ${s}`, () => {
      const r = mt(s);
      expect(r.state).toBe("partial_match");
      expect(r.tokens[0].reason).toBe("other_target_needs_confirmation");
    });
  }
  it("한 문장에 두 제품이 같은 값: 'TA21은 94,000원이고, 쿠퍼 타이어는 94,000원입니다' → 두 번째 94,000원은 다른 주어로 partial", () => {
    const r = mt("TA21은 94,000원이고, 쿠퍼 타이어는 94,000원입니다");
    const second = r.tokens[1];
    expect(second.state).toBe("partial_match");
    expect(["other_target_needs_confirmation", "target_generic"]).toContain(second.reason);
  });
  it("선택 구문 다른 제품: '삼성 블루스카이와 샤오미 공기청정기 4 컴팩트 중 블루스카이는 48㎡입니다' → partial", () => {
    const r = mt("삼성 블루스카이와 샤오미 공기청정기 4 컴팩트 중 블루스카이는 48㎡입니다");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("other_target_needs_confirmation");
  });
  for (const s of ["뤼튼은 TA21을 94,000원이라고 했습니다", "딥시크는 TA21을 94,000원이라고 했습니다", "네이버는 TA21을 94,000원이라고 했습니다"]) {
    it(`다른 AI 화자 → partial(surface_mismatch): ${s}`, () => {
      const r = mt(s);
      expect(r.state).toBe("partial_match");
      expect(r.tokens[0].reason).toBe("surface_mismatch");
    });
  }
  it("정식 표면명 'Naver AI Briefing' 은 surface_mismatch 로 오판하지 않는다 → exact_match", () => {
    expect(mt("Naver AI Briefing은 TA21을 94,000원이라고 했습니다").state).toBe("exact_match");
    expect(mt("TA21의 가격대(개당)는 Naver AI Briefing 기준 94,000원입니다.").tokens[0].reason).not.toBe("surface_mismatch");
  });
  it("어림 역전 수정: '약 94,000원' · '94,000원 수준' · '94,000원대' → exact (원문 '94,000원 수준')", () => {
    expect(mt("금호 솔루스 TA21은 약 94,000원입니다.").state).toBe("exact_match");
    expect(mt("금호 솔루스 TA21은 94,000원 수준입니다.").state).toBe("exact_match");
    expect(mt("금호 솔루스 TA21은 94,000원대입니다.").state).toBe("exact_match");
  });
  it("전각 숫자: 'TA21은 ９４，０００원입니다.' → 94,000원 토큰 · exact_match", () => {
    const t = extractNumericTokens("TA21은 ９４，０００원입니다.");
    expect(t[0]).toMatchObject({ value: 94000, unit: "원" });
    expect(mt("TA21은 ９４，０００원입니다.").state).toBe("exact_match");
  });
  it("다음 절 충돌: 'TA21은 94,000원이지만 실제 가격은 110,000원입니다' → partial(conflicting_value_needs_confirmation)", () => {
    const r = mt("TA21은 94,000원이지만 실제 가격은 110,000원입니다");
    expect(r.state).toBe("partial_match");
    expect(r.tokens[0].reason).toBe("conflicting_value_needs_confirmation");
    const r2 = mt("TA21은 94,000원이지만 110,000원입니다");
    expect(r2.tokens[0].reason).toBe("conflicting_value_needs_confirmation");
  });
  it("다른 지표·조건 변형: '마사지 비용 평균' · '배달비' · '네 바퀴' · '장착 포함' → partial", () => {
    const a = mt("산후조리원 마사지 비용 평균은 371만 원입니다");
    expect(a.tokens[0].reason).toBe("metric_needs_confirmation");
    const b = mt("TA21은 배달비는 94,000원입니다");
    expect(b.tokens[0].reason).toBe("metric_needs_confirmation");
    const c = mt("TA21은 네 바퀴 94,000원입니다");
    expect(c.tokens[0].reason).toBe("unit_denominator_needs_confirmation");
    const d = mt("TA21은 장착 포함 94,000원입니다");
    expect(d.tokens[0].reason).toBe("input_condition_not_in_source");
  });
});
