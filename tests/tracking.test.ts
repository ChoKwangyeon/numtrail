import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import publicIndex from "./fixtures/base_public_index_v2_7.json";
import type { PublicClaim, PublicIndex, TailTag } from "@/lib/schema";
// @ts-ignore — 순수 ESM 스크립트(scripts/lib/tracking.mjs)를 그대로 검증한다
import { applyWeek, statusFor, trackingKeyOf, newClaimId, updateIndexFromTags, TAIL_LABEL, citationSentenceFor } from "../scripts/lib/tracking.mjs";
import { matchSentence } from "@/lib/matcher";

const index = publicIndex as unknown as PublicIndex;
const byQuote = (q: string, raw: string) => index.claims.find((c) => c.quoteId === q && c.rawNumber === raw)!;

// v2.5: 기준 주 꼬리표·레지스트리 고정 fixture(운영 public/t·tail_registry 는 verify 가 검사)
function loadTags(): Record<string, TailTag> {
  return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), "tests/fixtures/base_tail_tags_v2_7.json"), "utf-8")) as Record<string, TailTag>;
}
function loadRegistry() {
  return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), "tests/fixtures/base_tail_registry_v2_7.json"), "utf-8")) as {
    entries: Record<string, { claimId: string; firstSeenWeek: string; lastSeenWeek: string }>;
    generated_for_week: string;
    base_week: string;
  };
}

const WEEK2 = "2027-01-03";
const WEEK3 = "2027-01-10";

function evidenceFor(claim: PublicClaim, week: string, rawNumber: string, valueKey: string, text: string) {
  const vs = text.indexOf(rawNumber);
  const anchorText = claim.target;
  const ts = text.indexOf(anchorText);
  return {
    responseId: `${claim.questionSlug}:${claim.modelId}:${week}`,
    quoteId: `w${week.replace(/-/g, "")}-${claim.evidenceId}`,
    rawNumber,
    normalizedValue: valueKey.includes("~") ? null : Number(valueKey.split("|")[0]),
    min: valueKey.includes("~") ? Number(valueKey.split("~")[0]) : null,
    max: valueKey.includes("~") ? Number(valueKey.split("~")[1].split("|")[0]) : null,
    unit: claim.unit,
    valueKey,
    approx: false,
    excerpt: text,
    excerptSpan: { start: 0, end: text.length },
    sentenceSpan: { start: 0, end: text.length },
    quoteSpan: { start: 0, end: text.length },
    valueSpan: { start: vs, end: vs + rawNumber.length },
    anchors: [
      { responseId: `${claim.questionSlug}:${claim.modelId}:${week}`, quoteId: `w${week.replace(/-/g, "")}-${claim.evidenceId}`, start: ts, end: ts + anchorText.length, text: anchorText, role: "target", relation: "same_sentence", responseHash: "a".repeat(64) },
      { responseId: `${claim.questionSlug}:${claim.modelId}:${week}`, quoteId: `w${week.replace(/-/g, "")}-${claim.evidenceId}`, start: vs, end: vs + rawNumber.length, text: rawNumber, role: "unit_denominator", relation: "same_sentence", responseHash: "a".repeat(64) },
    ],
    responseHash: "a".repeat(64),
    citationStatus: claim.citationStatus,
  };
}

function obsPresent(tag: TailTag, week: string) {
  const raw = tag.rawNumber;
  const text = `${tag.target}은 ${raw}입니다.`;
  return {
    trackingKeyCanonical: tag.trackingKeyCanonical,
    questionId: tag.trackingKey.questionId,
    modelId: tag.modelId,
    target: tag.target,
    metric: tag.metric,
    responseStatus: "ok",
    measuredAt: `${week} 00:10:00 KST`,
    methodologyVersion: "7.3",
    targetMentioned: true,
    valueFound: true,
    conditionChanged: false,
    missingConditions: [],
    candidateValues: [],
    observed: evidenceFor(tag.claimSnapshot as PublicClaim, week, raw, tag.valueKey, text),
  };
}

describe("v2.4 주간 꼬리표 추적 — 5필드 trackingKey · 상태 6종 · not_checked 구분 · evidence 누적", () => {
  const tags = loadTags();
  const registry = loadRegistry();

  it("trackingKey 는 questionId|modelId|target|metric|unitDenominator (5필드) 로 결정적이다", () => {
    for (const c of index.claims) {
      expect(trackingKeyOf(c)).toBe(c.trackingKeyCanonical!.replace(/\|#\d+$/, ""));
      expect(trackingKeyOf(c).split("|").length).toBe(5);
    }
    const c = byQuote("c03-q03", "94,000원");
    expect(trackingKeyOf(c)).toBe(c.trackingKeyCanonical);
    expect(trackingKeyOf(c)).toContain("금호 솔루스 TA21");
  });

  it("base 기준 주 기록: 86개 모두 weeks 1개(present) · weekCount 1 · 측정 시점 고정 기록 · 상태 메모에 영문 코드 0", () => {
    for (const c of index.claims) {
      const tag = tags[c.claimId];
      expect(tag.weeks.length).toBe(1);
      expect(tag.weeks[0].week).toBe("2026-12-27");
      expect(tag.weeks[0].status).toBe("present");
      expect(tag.weekCount).toBe(1);
      expect(tag.trackingComparison).toBe("single_week_no_comparison");
      for (const code of ["present", "value_changed", "conditions_changed", "not_found", "ambiguous", "not_checked"]) {
        expect(tag.trackingNote).not.toContain(code);
      }
    }
  });

  it("새 주 관측: present · value_changed(claimId 불변·evidence 누적) · conditions_changed · not_found · ambiguous", () => {
    const present = byQuote("c03-q03", "94,000원");
    const changed = byQuote("c08-q06", "약 371만 원");
    const conds = byQuote("c09-q03", "300만 원");
    const ambiguousObs = byQuote("c10-q01", "48㎡");
    const absent = byQuote("c05-q01", "5만 3천 원");
    const missingResp = byQuote("c03-q01", "5만 5천 원");

    const observed = [
      obsPresent(tags[present.claimId], WEEK2),
      { ...obsPresent(tags[changed.claimId], WEEK2), observed: evidenceFor(changed, WEEK2, "410만 원", "4100000|원", `산후조리원 ${changed.target} 410만 원`), valueFound: false, candidateValues: ["point:4100000|원"] },
      { ...obsPresent(tags[conds.claimId], WEEK2), conditionChanged: true, missingConditions: ["2026년 9월"] },
      { ...obsPresent(tags[ambiguousObs.claimId], WEEK2), valueFound: false, candidateValues: ["point:48|㎡", "point:52|㎡"], observed: null },
      { ...obsPresent(tags[absent.claimId], WEEK2), targetMentioned: false, valueFound: false, candidateValues: [], observed: null },
      { ...obsPresent(tags[missingResp.claimId], WEEK2), responseStatus: "missing", targetMentioned: false, valueFound: false, candidateValues: [], observed: null },
    ];

    const before = JSON.parse(JSON.stringify(tags));
    const res = applyWeek({ tags, registry, week: WEEK2, observedClaims: observed });
    const out = res.tags as Record<string, TailTag>;
    expect(Object.keys(out).length).toBe(86);
    // 원본 불변
    expect(JSON.stringify(tags)).toBe(JSON.stringify(before));

    const tPresent = out[present.claimId];
    expect(tPresent.weeks.map((w) => w.status)).toEqual(["present", "present"]);
    expect(tPresent.weeks[1].evidence?.rawNumber).toBe("94,000원");
    expect(tPresent.trackingComparison).toBe("computed");
    expect(tPresent.trackingNote).toContain(TAIL_LABEL.present);
    for (const code of ["present", "value_changed", "conditions_changed", "not_found", "ambiguous", "not_checked"]) {
      expect(tPresent.trackingNote).not.toContain(code);
    }

    const tChanged = out[changed.claimId];
    expect(tChanged.claimId).toBe(changed.claimId);
    expect(tChanged.weeks.map((w) => w.status)).toEqual(["present", "value_changed"]);
    expect(tChanged.weeks[1].evidence?.rawNumber).toBe("410만 원");
    expect(tChanged.weeks[0].evidence).toBeNull();
    expect(tChanged.weeks[0].week).toBe("2026-12-27");
    // 최초 인용 스냅샷은 바뀌지 않는다
    expect(tChanged.claimSnapshot?.rawNumber).toBe("약 371만 원");

    const tConds = out[conds.claimId];
    expect(tConds.weeks.map((w) => w.status)).toEqual(["present", "conditions_changed"]);
    expect(tConds.weeks[1].note).toContain("2026년 9월");

    expect(out[ambiguousObs.claimId].latestStatus).toBe("ambiguous");
    expect(out[ambiguousObs.claimId].weeks[1].evidence).toBeNull();

    // 관측에 대상이 없다고 나온 경우만 not_found
    expect(out[absent.claimId].latestStatus).toBe("not_found");
    expect(out[absent.claimId].weeks.map((w) => w.status)).toEqual(["present", "not_found"]);

    // 응답 누락은 not_found 아니라 not_checked
    expect(out[missingResp.claimId].latestStatus).toBe("not_checked");
    expect(out[missingResp.claimId].weeks[1].source).toBe("response_missing");

    // 이번 주 관측 목록에 아예 없는 꼬리표도 not_checked (v2.3: not_found 오판)
    const other = byQuote("c03-q02", "55,000원");
    expect(out[other.claimId].latestStatus).toBe("not_checked");
  });

  it("관측이 null(그 주 미수집)이거나 빈 배열이면 전부 not_checked — not_found 가 아니다", () => {
    for (const observedClaims of [null, []]) {
      const res = applyWeek({ tags, registry, week: WEEK2, observedClaims });
      const out = res.tags as Record<string, TailTag>;
      const c = byQuote("c03-q03", "94,000원");
      expect(out[c.claimId].latestStatus).toBe("not_checked");
      expect(out[c.claimId].weeks.map((w) => w.status)).toEqual(["present", "not_checked"]);
      expect(out[c.claimId].weeks[1].source).toBe("not_collected");
    }
  });

  it("registry 에 없는 새 trackingKey 는 큐레이션된 claim 관측일 때만 새 claimId 를 발급한다", () => {
    const base = byQuote("c03-q03", "94,000원");
    const fresh = { ...base, metric: "새 지표(테스트)", target: "새 대상(테스트)" } as unknown as PublicClaim;
    fresh.trackingKeyCanonical = trackingKeyOf(fresh);
    const res = applyWeek({ tags, registry, week: WEEK2, observedClaims: [fresh] });
    const out = res.tags as Record<string, TailTag>;
    const key = fresh.trackingKeyCanonical!;
    const entry = res.registry.entries[key];
    expect(entry).toBeTruthy();
    expect(entry.claimId).toBe(newClaimId(key, WEEK2));
    expect(out[entry.claimId]).toBeTruthy();
    expect(out[entry.claimId].tailPath).toBe(`/t/${entry.claimId}/`);
    expect(out[entry.claimId].firstSeenWeek).toBe(WEEK2);
    expect(out[base.claimId].claimId).toBe(base.claimId);
  });

  it("statusFor: 응답 누락 not_checked · 대상 미등장 not_found · 값 바뀜 value_changed · 조건 바뀜 conditions_changed", () => {
    const c = byQuote("c03-q03", "94,000원");
    const tag = tags[c.claimId];
    expect(statusFor(tag, { responseStatus: "missing" }).status).toBe("not_checked");
    expect(statusFor(tag, { responseStatus: "ok", targetMentioned: false }).status).toBe("not_found");
    expect(statusFor(tag, { responseStatus: "ok", targetMentioned: true, valueFound: true }).status).toBe("present");
    expect(statusFor(tag, { responseStatus: "ok", targetMentioned: true, valueFound: true, conditionChanged: true, missingConditions: ["전국"] }).status).toBe("conditions_changed");
    expect(statusFor(tag, { responseStatus: "ok", targetMentioned: true, valueFound: false, candidateValues: ["point:99000|원"] }).status).toBe("value_changed");
    expect(statusFor(tag, { responseStatus: "ok", targetMentioned: true, valueFound: false, candidateValues: ["point:99000|원", "point:88000|원"] }).status).toBe("ambiguous");
    expect(statusFor(tag, { responseStatus: "ok", targetMentioned: true, valueFound: false, candidateValues: [] }).status).toBe("not_found");
    expect(statusFor(tag, null).status).toBe("not_checked");
  });
});

describe("v2.4 색인 주간 갱신 — 최신 evidence 로 claim 재구성 · claimId·tailPath 유지 · 최초 인용 보존", () => {
  const tags = loadTags();
  const registry = loadRegistry();

  it("value_changed 주가 들어오면 공개 색인 claim 이 새 값·새 발췌·새 앵커로 바뀌고, 최초 인용은 first* 에 남는다", () => {
    const changed = byQuote("c08-q06", "약 371만 원");
    const wk2 = [
      {
        ...obsPresent(tags[changed.claimId], WEEK2),
        valueFound: false,
        candidateValues: ["point:4100000|원"],
        observed: evidenceFor(changed, WEEK2, "410만 원", "4100000|원", `산후조리원 ${changed.target} 410만 원`),
      },
    ];
    const a1 = applyWeek({ tags, registry, week: WEEK2, observedClaims: wk2 });
    const r1 = updateIndexFromTags(index, a1.tags, registry.base_week);
    const updated = (r1.index.claims as PublicClaim[]).find((c) => c.claimId === changed.claimId)!;
    expect(updated.claimId).toBe(changed.claimId);
    expect(updated.tailPath).toBe(changed.tailPath);
    expect(updated.rawNumber).toBe("410만 원");
    expect(updated.valueKey).toBe("4100000|원");
    expect(updated.normalizedValue).toBe(4100000);
    expect(updated.measuredWeek).toBe(WEEK2);
    expect(updated.firstMeasuredWeek).toBe("2026-12-27");
    expect(updated.firstEvidenceId).toBe("c08-q06");
    expect(updated.publicExcerpt).toContain("410만 원");
    expect(updated.publicExcerpt.length).toBeLessThanOrEqual(120);
    expect(updated.responseHash).toBe("a".repeat(64));
    expect(updated.evidenceAnchors.length).toBeGreaterThanOrEqual(2);
    expect(updated.evidenceAnchors.every((x) => x.responseHash === "a".repeat(64))).toBe(true);
    expect(updated.copySentence).toContain("출처: GenRank.com");
    expect(updated.copySentence).toContain(`꼬리표: ${changed.tailPath}`);
    expect(updated.copySentence).not.toMatch(/출처는\s*(이\s*)?답변에\s*적혀\s*있지\s*않습니다/);
    // value_unit_keys 재구성: 새 키에 claim 이 있고, 371만 원 키에서는 빠진다
    const vuk = r1.index.value_unit_keys as Record<string, string[]>;
    expect(vuk["point:4100000|원"]).toContain(changed.claimId);
    expect(vuk["point:3710000|원"] ?? []).not.toContain(changed.claimId);
    expect(r1.index.generated_for_week).toBe(WEEK2);
    expect(r1.index.weekly_tracking.week_count).toBe(2);
    expect(r1.index.weekly_tracking.comparison_available).toBe(true);
    expect(r1.index.weekly_tracking.honest_label).toBe("주간 생존 기록");
    // 꼬리표의 최초 인용 스냅샷은 그대로
    expect((a1.tags as Record<string, TailTag>)[changed.claimId].claimSnapshot?.rawNumber).toBe("약 371만 원");
  });

  it("not_found·not_checked 주는 색인 값을 바꾸지 않는다 (꼬리표 기록에만 남는다)", () => {
    const absent = byQuote("c05-q01", "5만 3천 원");
    const wk2 = [{ ...obsPresent(tags[absent.claimId], WEEK2), responseStatus: "missing", targetMentioned: false, valueFound: false, candidateValues: [], observed: null }];
    const a1 = applyWeek({ tags, registry, week: WEEK2, observedClaims: wk2 });
    const r1 = updateIndexFromTags(index, a1.tags, registry.base_week);
    const c = (r1.index.claims as PublicClaim[]).find((x) => x.claimId === absent.claimId)!;
    expect(c.rawNumber).toBe("5만 3천 원");
    expect(c.measuredWeek).toBe("2026-12-27");
    expect(r1.updatedClaimIds).toEqual([]);
  });

  it("2주 연속(3주차 포함) 재적용: 과거 주 기록이 남고 마지막 해석 주의 값이 색인에 반영된다", () => {
    const changed = byQuote("c08-q06", "약 371만 원");
    const wk2 = [
      {
        ...obsPresent(tags[changed.claimId], WEEK2),
        valueFound: false,
        candidateValues: ["point:4100000|원"],
        observed: evidenceFor(changed, WEEK2, "410만 원", "4100000|원", `산후조리원 ${changed.target} 410만 원`),
      },
    ];
    const a1 = applyWeek({ tags, registry, week: WEEK2, observedClaims: wk2 });
    const wk3 = [
      {
        ...obsPresent((a1.tags as Record<string, TailTag>)[changed.claimId], WEEK3),
        valueFound: false,
        candidateValues: ["point:4300000|원"],
        observed: evidenceFor(changed, WEEK3, "430만 원", "4300000|원", `산후조리원 ${changed.target} 430만 원`),
      },
    ];
    const a2 = applyWeek({ tags: a1.tags, registry: a1.registry, week: WEEK3, observedClaims: wk3 });
    const t = (a2.tags as Record<string, TailTag>)[changed.claimId];
    expect(t.weeks.map((w) => [w.week, w.status])).toEqual([
      ["2026-12-27", "present"],
      [WEEK2, "value_changed"],
      [WEEK3, "value_changed"],
    ]);
    const r = updateIndexFromTags(index, a2.tags, registry.base_week);
    const c = (r.index.claims as PublicClaim[]).find((x) => x.claimId === changed.claimId)!;
    expect(c.rawNumber).toBe("430만 원");
    expect(c.measuredWeek).toBe(WEEK3);
    expect(c.firstMeasuredWeek).toBe("2026-12-27");
    expect(r.index.weekly_tracking.measured_weeks).toEqual(["2026-12-27", WEEK2, WEEK3]);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// v2.5 — 6차 QA: conditions_changed 뒤 이전 주 조건 승계 금지 · 조건 부재 문장 재생성
// ─────────────────────────────────────────────────────────────────────────────
describe("v2.5 색인 주간 갱신 — 확인되지 않은 조건은 승계하지 않고 unknown 으로 초기화", () => {
  const tags = loadTags();
  const registry = loadRegistry();

  it("conditions_changed(전국 사라짐) → 갱신 claim 에 populationLabel null · sourceConditions 에서 전국 제거 · 문장에 '전국 평균' 단정 0 · 부재 문장 재생성", () => {
    const changed = byQuote("c08-q06", "약 371만 원");
    const week2 = [
      {
        ...obsPresent(tags[changed.claimId], WEEK2),
        conditionChanged: true,
        missingConditions: ["전국"],
      },
    ];
    const a1 = applyWeek({ tags, registry, week: WEEK2, observedClaims: week2 });
    expect((a1.tags as Record<string, TailTag>)[changed.claimId].weeks[1].missingConditions).toEqual(["전국"]);
    const r1 = updateIndexFromTags(index, a1.tags, registry.base_week);
    const updated = (r1.index.claims as PublicClaim[]).find((c) => c.claimId === changed.claimId)!;
    expect(updated.populationLabel).toBeNull();
    expect(updated.sourceConditions.some((s) => s.includes("전국"))).toBe(false);
    expect(updated.sourceConditions.some((s) => s.startsWith("범위·모집단(population)"))).toBe(false);
    expect(updated.missingConditions.some((m) => m.includes("전국") && m.includes("확인되지 않음"))).toBe(true);
    expect(updated.conditionStatus).toBe("condition_missing");
    expect(updated.sentenceCore).not.toContain("전국");
    expect(updated.sentenceCore).toContain("평균 (2주 기준)");
    expect(updated.copySentence).not.toContain("전국 평균");
    expect(updated.conditionAbsenceSentence).toContain("확인되지 않은 조건: 전국");
    expect(updated.conditionAbsenceSentence.length).toBeGreaterThan(0);
    // 최초 인용(기준 주) 의 전국 조건은 claimSnapshot 에 그대로 남는다
    expect((a1.tags as Record<string, TailTag>)[changed.claimId].claimSnapshot?.populationLabel).toBe("전국");
  });

  it("present 로 갱신된 주에서도 원문에 없는 조건 안내 문장이 사라지지 않는다 (타이어 규격·장착비·조회 시점)", () => {
    const tire = byQuote("c03-q03", "94,000원");
    const week2 = [obsPresent(tags[tire.claimId], WEEK2)];
    const a1 = applyWeek({ tags, registry, week: WEEK2, observedClaims: week2 });
    const r1 = updateIndexFromTags(index, a1.tags, registry.base_week);
    const updated = (r1.index.claims as PublicClaim[]).find((c) => c.claimId === tire.claimId)!;
    expect(updated.conditionAbsenceSentence).toContain("타이어 규격");
    expect(updated.conditionAbsenceSentence).toContain("장착비 포함 여부");
    expect(updated.conditionAbsenceSentence).toContain("조회 시점");
    expect(updated.conditionAbsenceSentence).toContain("이번 주 답변의 이 문장에");
    expect(updated.copySentence).toContain(updated.conditionAbsenceSentence);
    // 조건이 모두 확인된 주(누락 없음)는 기존 populationLabel 을 유지한다
    const pp = byQuote("c08-q06", "약 371만 원");
    const wk = [obsPresent(tags[pp.claimId], WEEK2)];
    const a2 = applyWeek({ tags, registry, week: WEEK2, observedClaims: wk });
    const r2 = updateIndexFromTags(index, a2.tags, registry.base_week);
    const up2 = (r2.index.claims as PublicClaim[]).find((c) => c.claimId === pp.claimId)!;
    expect(up2.populationLabel).toBe("전국");
    expect(up2.sentenceCore).toContain("전국 평균");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// v2.6 — 7차 QA: 값+조건 동시 변화 승계 금지 · 최초 인용 키 보존 · 방법론 동기화 · 인용 문장
// ─────────────────────────────────────────────────────────────────────────────
describe("v2.6 주간 갱신 — 새 주가 들어와도 예시 칩·인용 문장이 깨지지 않는다", () => {
  const tags = loadTags();
  const registry = loadRegistry();

  it("값과 조건이 함께 바뀐 주: missingConditions ['전국'] 로 populationLabel null · '전국' 승계 0 · 문장 '적었습니다'", () => {
    const changed = byQuote("c08-q06", "약 371만 원");
    const week2 = [
      {
        ...obsPresent(tags[changed.claimId], WEEK2),
        valueFound: false,
        candidateValues: ["point:4100000|원"],
        conditionChanged: true,
        missingConditions: ["전국"],
        observed: evidenceFor(changed, WEEK2, "410만 원", "4100000|원", `산후조리원 평균 (2주 기준)은 410만 원입니다.`),
      },
    ];
    const a1 = applyWeek({ tags, registry, week: WEEK2, observedClaims: week2 });
    const r1 = updateIndexFromTags(index, a1.tags, registry.base_week);
    const updated = (r1.index.claims as PublicClaim[]).find((c) => c.claimId === changed.claimId)!;
    expect(updated.rawNumber).toBe("410만 원");
    expect(updated.populationLabel).toBeNull();
    expect(updated.sourceConditions.some((s) => s.includes("전국"))).toBe(false);
    expect(updated.sentenceCore).not.toContain("전국");
    expect(updated.sentenceCore).toContain("적었습니다");
    expect(updated.sentenceCore).toContain("410만 원");
    expect(updated.copySentence).not.toContain("전국 평균");
    // 최초 인용 값 보존
    expect(updated.firstMeasuredWeek).toBe("2026-12-27");
    expect(updated.firstRawNumber).toBe("약 371만 원");
  });

  it("값이 바뀐 주 뒤에도 최초 인용 키(original_value_unit_keys)로 예시 칩 4개가 모두 검색된다 (근거 없음 0)", () => {
    const changed = byQuote("c08-q06", "약 371만 원");
    const week2 = [
      {
        ...obsPresent(tags[changed.claimId], WEEK2),
        valueFound: false,
        candidateValues: ["point:4100000|원"],
        conditionChanged: true,
        missingConditions: ["전국"],
        observed: evidenceFor(changed, WEEK2, "410만 원", "4100000|원", `산후조리원 평균 (2주 기준)은 410만 원입니다.`),
      },
    ];
    const a1 = applyWeek({ tags, registry, week: WEEK2, observedClaims: week2 });
    const r1 = updateIndexFromTags(index, a1.tags, registry.base_week);
    const updatedIndex = r1.index as unknown as PublicIndex;
    expect((updatedIndex.original_value_unit_keys ?? {})["point:3710000|원"]).toContain(changed.claimId);
    expect((updatedIndex.value_unit_keys["point:3710000|원"] ?? []).includes(changed.claimId)).toBe(false);
    const exampleInputs = [
      "가성비 타이어로 금호 솔루스 TA21은 94,000원입니다.",
      "스드메 전국 중간값은 300만 원입니다.",
      "산후조리원 2주 평균은 371만 원입니다.",
      "샤오미 공기청정기 4 컴팩트는 청정면적이 48㎡입니다.",
    ];
    for (const s of exampleInputs) {
      const res = matchSentence(updatedIndex, s);
      expect(res.state, s).not.toBe("no_match");
      expect(res.tokens[0].state, s).not.toBe("no_match");
    }
    // v2.7: 최초 값으로 찾은 결과는 최신 claim(410만 원)이 아니라 최초 인용 원본(약 371만 원)을 근거로 보여 준다 — 확인(partial)
    const hit = matchSentence(updatedIndex, "산후조리원 2주 평균은 371만 원입니다.");
    expect(hit.state).toBe("partial_match");
    expect(hit.tokens[0].reason).toBe("value_changed_since_first");
    expect(hit.tokens[0].selected?.claim.claimId).toBe(changed.claimId);
    expect(hit.tokens[0].selected?.claim.rawNumber).toBe("약 371만 원");
    expect(hit.tokens[0].selected?.claim.measuredWeek).toBe("2026-12-27");
    // 최신 값 입력은 현재 claim(410만 원)으로 exact 가 아니다 — 현재 키는 410만 원만 찾는다
    const cur = matchSentence(updatedIndex, "산후조리원 평균은 410만 원입니다.");
    expect(cur.state).toBe("exact_match");
    expect(cur.tokens[0].selected?.claim.rawNumber).toBe("410만 원");
    expect(cur.tokens[0].selected?.claim.measuredWeek).toBe(WEEK2);
  });

  it("methodology_version 정합성: 주 2 관측 방법론 7.4 → 색인 methodology_version 7.4 · methodology_by_week 기록", () => {
    const changed = byQuote("c08-q06", "약 371만 원");
    const week2 = [{ ...obsPresent(tags[changed.claimId], WEEK2), methodologyVersion: "7.4" }];
    const a1 = applyWeek({ tags, registry, week: WEEK2, observedClaims: week2 });
    const r1 = updateIndexFromTags(index, a1.tags, registry.base_week);
    expect(r1.index.methodology_version).toBe("7.4");
    expect(r1.index.methodology_by_week).toEqual({ "2026-12-27": "7.3", [WEEK2]: "7.4" });
    const c = (r1.index.claims as PublicClaim[]).find((x) => x.claimId === changed.claimId)!;
    expect(c.methodologyVersion).toBe("7.4");
  });

  it("citationSentenceFor 4단계 · '약' 보존: unresolved 는 실제 인용 번호 사용(없으면 [1] 단정 금지) · 371만 원은 '약 371만 원' 으로 적었습니다", () => {
    expect(citationSentenceFor("none")).toContain("인용 URL을 반환하지 않았습니다");
    expect(citationSentenceFor("unresolved")).toContain("인용 번호 표기가 있으나");
    expect(citationSentenceFor("unresolved")).not.toContain("[1]");
    expect(citationSentenceFor("unresolved", ["2", "3"])).toContain("인용 번호 [2, 3]이 있으나");
    expect(citationSentenceFor("unresolved", ["2"])).toContain("인용 번호 [2]가 있으나");
    expect(citationSentenceFor("direct_confirmed")).toContain("출처 URL이 표시");
    expect(citationSentenceFor("answer_level")).toContain("인용 목록은 있으나");
    const changed = byQuote("c08-q06", "약 371만 원");
    const week2 = [{ ...obsPresent(tags[changed.claimId], WEEK2) }];
    const a1 = applyWeek({ tags, registry, week: WEEK2, observedClaims: week2 });
    const r1 = updateIndexFromTags(index, a1.tags, registry.base_week);
    const updated = (r1.index.claims as PublicClaim[]).find((c) => c.claimId === changed.claimId)!;
    expect(updated.rawNumber).toBe("약 371만 원");
    expect(updated.sentenceCore).toContain("약 371만 원");
    // 기준 주 인용 상태(answer_level)가 유지되면 문장도 그대로
    expect(updated.citationStatus).toBe("answer_level");
    expect(updated.citationSentence).toBe("이 답변의 인용 목록은 있으나 이 숫자의 출처는 문장에 표시되지 않았습니다.");
  });
});

describe("v2.7 주간 갱신 — 분모·지표 소실 시 claim.metric·unitDenominator 갱신 · 최초 인용 원본(originalClaim) 분리", () => {
  const tags = loadTags();
  const registry = loadRegistry();
  const pp371 = byQuote("c08-q06", "약 371만 원");
  const tire = byQuote("c03-q03", "94,000원");

  it("missingConditions ['2주'] → metric '전국 평균' · unitDenominator '원' · metricAliases 에서 '2주 평균' 제거 · sentenceCore '(2주 기준)' 0 · 부재 문장에 2주", () => {
    const o = {
      ...obsPresent(tags[pp371.claimId], WEEK2),
      conditionChanged: true,
      missingConditions: ["2주"],
      observed: evidenceFor(pp371, WEEK2, "약 371만 원", "3710000|원", "산후조리원 전국 평균은 약 371만 원입니다."),
    };
    const a1 = applyWeek({ tags, registry, week: WEEK2, observedClaims: [o] });
    const r = updateIndexFromTags(index, a1.tags, registry.base_week);
    const c = (r.index.claims as PublicClaim[]).find((x) => x.claimId === pp371.claimId)!;
    expect(c.metric).toBe("전국 평균");
    expect(c.unitDenominator).toBe("원");
    expect(c.metricAliases).not.toContain("2주 평균");
    expect(c.metricAliases).toContain("전국 평균");
    expect(c.populationLabel).toBe("전국");
    expect(c.sentenceCore).toContain("'전국 평균'");
    expect(c.sentenceCore + c.copySentence).not.toContain("2주 기준");
    expect(c.conditionAbsenceSentence).toContain("2주");
    expect(c.conditionStatus).toBe("condition_missing");
    expect(c.metricKey).toBe("평균");
  });

  it("missingConditions ['전국','2주'] → metric '평균' · populationLabel null · unitDenominator '원' · aliases ['평균'] · 문장에 '전국'·'(2주 기준)' 0", () => {
    const o = {
      ...obsPresent(tags[pp371.claimId], WEEK2),
      conditionChanged: true,
      missingConditions: ["전국", "2주"],
      observed: evidenceFor(pp371, WEEK2, "약 371만 원", "3710000|원", "산후조리원 평균은 약 371만 원입니다."),
    };
    const a1 = applyWeek({ tags, registry, week: WEEK2, observedClaims: [o] });
    const r = updateIndexFromTags(index, a1.tags, registry.base_week);
    const c = (r.index.claims as PublicClaim[]).find((x) => x.claimId === pp371.claimId)!;
    expect(c.metric).toBe("평균");
    expect(c.populationLabel).toBeNull();
    expect(c.unitDenominator).toBe("원");
    expect(c.metricKey).toBe("평균");
    expect(c.metricAliases).toEqual(["평균"]);
    expect(c.sentenceCore).toContain("'평균'");
    expect(c.sentenceCore).not.toContain("전국");
    expect(c.sentenceCore).not.toContain("2주");
    expect(c.copySentence).not.toContain("2주 기준");
    expect(c.copySentence).toContain("확인되지 않은 조건: 전국, 2주");
  });

  it("missingConditions ['개당'] → 지표 '가격대 (개당)' → '가격대' · unitDenominator '원/개' → '원'", () => {
    const o = {
      ...obsPresent(tags[tire.claimId], WEEK2),
      conditionChanged: true,
      missingConditions: ["개당"],
      observed: evidenceFor(tire, WEEK2, "94,000원", "94000|원", "금호 솔루스 TA21 가격대는 94,000원입니다."),
    };
    const a1 = applyWeek({ tags, registry, week: WEEK2, observedClaims: [o] });
    const r = updateIndexFromTags(index, a1.tags, registry.base_week);
    const c = (r.index.claims as PublicClaim[]).find((x) => x.claimId === tire.claimId)!;
    expect(c.metric).toBe("가격대");
    expect(c.unitDenominator).toBe("원");
    expect(c.metricAliases).not.toContain("개당");
    expect(c.sentenceCore).toContain("'가격대'");
    expect(c.sentenceCore).not.toContain("개당");
  });

  it("값이 바뀐 주의 색인 claim 은 최초 인용 원본(originalClaim = claimSnapshot)을 따로 보존한다", () => {
    const changed = byQuote("c08-q06", "약 371만 원");
    const wk2 = [
      {
        ...obsPresent(tags[changed.claimId], WEEK2),
        valueFound: false,
        observed: evidenceFor(changed, WEEK2, "410만 원", "4100000|원", "산후조리원 전국 평균은 410만 원입니다."),
        candidateValues: ["point:4100000|원"],
        conditionChanged: false,
        missingConditions: [],
      },
    ];
    const a1 = applyWeek({ tags, registry, week: WEEK2, observedClaims: wk2 });
    const r = updateIndexFromTags(index, a1.tags, registry.base_week);
    const c = (r.index.claims as PublicClaim[]).find((x) => x.claimId === changed.claimId)!;
    expect(c.rawNumber).toBe("410만 원");
    expect(c.originalClaim?.rawNumber).toBe("약 371만 원");
    expect(c.originalClaim?.measuredWeek).toBe("2026-12-27");
    expect(c.originalClaim?.claimId).toBe(changed.claimId);
    expect(c.originalClaim?.originalClaim).toBeUndefined();
  });
});
