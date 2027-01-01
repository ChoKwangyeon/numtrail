import { describe, expect, it } from "vitest";
import publicIndex from "@/data/public_index_v2_7.json";
import { pyeongTiers } from "@/lib/compare";
import type { PublicClaim, PublicIndex } from "@/lib/schema";
import {
  addSavedQuote,
  auditInterior,
  baselineDeltaText,
  CONFIRM_QUESTIONS,
  evaluateQuote,
  formatManwon,
  kakaoOneLine,
  labelFlip,
  MAX_SAVED_QUOTES,
  parseSavedQuotes,
  questionsText,
  rangeAtPyeong,
  removeSavedQuote,
  rulerLayout,
  sameWordGap,
  savedBaselineDeltas,
  savedGap,
  savedQuoteRows,
  serializeSavedQuotes,
  shortTierName,
  tiersByAi,
} from "@/lib/quote-v3";

const index = publicIndex as unknown as PublicIndex;
const claims: PublicClaim[] = index.claims;
const tiers = pyeongTiers(claims);

describe("v3 「인테리어 견적 줄자」 — 평당 단가 13개 전수 집계 (실제 스냅샷)", () => {
  it("평당 단가 claim 13개 전부 기준 시점·범위가 원문에 없고, 하한 50만 ~ 상한 250만(이상)", () => {
    const a = auditInterior(claims);
    expect(a.total).toBe(13);
    expect(a.asOfMissing).toBe(13);
    expect(a.populationMissing).toBe(13);
    expect(a.bothMissing).toBe(13);
    expect(a.minPerPyeongWon).toBe(500000);
    expect(a.maxPerPyeongWon).toBe(2500000);
    expect(a.maxOpenEnded).toBe(true);
    expect(a.week).toBe("2026-12-27");
    expect(a.methodologyVersion).toBe("7.3");
    expect(a.questionUrl).toBe("https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment");
    expect(a.minLabel).toContain("50~80");
    expect(a.maxLabel).toContain("250만");
  });

  it("24평 기준 AI 평당 단가 범위 → 1,200만 ~ 6,000만 원 · 차이 4,800만 원", () => {
    const r = rangeAtPyeong(24, auditInterior(claims));
    expect(r.lowWon).toBe(12000000);
    expect(r.highWon).toBe(60000000);
    expect(r.gapWon).toBe(48000000);
    expect(formatManwon(r.gapWon)).toBe("4,800만 원");
  });

  it("같은 「기본형」도 Claude 50만 vs Gemini 120만 → 평당 70만 원 → 24평 1,680만 원 차이", () => {
    const g = sameWordGap(claims);
    expect(g).not.toBeNull();
    expect(g!.low.aiSurface).toBe("Claude Haiku 5.5");
    expect(g!.high.aiSurface).toBe("Gemini 3.5 Flash-Lite");
    expect(g!.low.min).toBe(500000);
    expect(g!.high.min).toBe(1200000);
    expect(g!.gapPerPyeongWon).toBe(700000);
    expect(g!.gapAt24).toBe(16800000);
    expect(formatManwon(g!.gapAt24)).toBe("1,680만 원");
  });
});

describe("v3 견적 읽기 — 평수·총액 → 평당가 → AI 표 등급", () => {
  it("24평 · 3,000만 원 → 평당 125만 원 → Claude 고급형 + Gemini 기본형/가성비 두 곳", () => {
    const r = evaluateQuote(24, 3000, tiers);
    expect(r.valid).toBe(true);
    expect(r.perPyeongWon).toBe(1250000);
    expect(r.perPyeongManwon).toBe(125);
    expect(r.matches.map((m) => m.claimId).sort()).toEqual(["clm_096be62cbc8f", "clm_99d412a0045f"].sort());
    const flip = labelFlip(r.matches);
    expect(flip).not.toBeNull();
    expect(shortTierName(flip!.a.target)).toBe("고급형");
    expect(shortTierName(flip!.b.target)).toBe("기본형/가성비");
    expect(flip!.a.aiSurface).not.toBe(flip!.b.aiSurface);
  });

  it("비교 AI 필터 — Claude만 고르면 Claude 구간 1개, Gemini만 고르면 Gemini 구간 1개", () => {
    const c = evaluateQuote(24, 3000, tiers, "Claude Haiku 5.5");
    expect(c.matches.length).toBe(1);
    expect(c.perAi.length).toBe(1);
    const g = evaluateQuote(24, 3000, tiers, "Gemini 3.5 Flash-Lite");
    expect(g.matches.length).toBe(1);
    expect(shortTierName(g.matches[0].target)).toBe("기본형/가성비");
    const google = evaluateQuote(24, 3000, tiers, "Google AI Overviews");
    expect(google.matches.length).toBe(0);
    expect(google.perAi[0].note.length).toBeGreaterThan(0);
  });

  it("평당가가 어느 구간에도 안 들면 matches 0 · AI마다 가장 가까운 구간 안내", () => {
    const r = evaluateQuote(24, 500, tiers); // 평당 20.8만 원 — 어느 구간보다 낮음
    expect(r.valid).toBe(true);
    expect(r.matches.length).toBe(0);
    expect(r.perAi.length).toBe(4);
    expect(r.perAi.every((p) => p.note.includes("낮음"))).toBe(true);
    expect(labelFlip(r.matches)).toBeNull();
  });

  it("빈칸·0평은 valid=false 와 안내 문구 (빈 결과 상태)", () => {
    const r = evaluateQuote(0, 3000, tiers);
    expect(r.valid).toBe(false);
    expect(r.message).toContain("0보다 큰");
    expect(r.perPyeongWon).toBeNull();
    const r2 = evaluateQuote(24, Number.NaN, tiers);
    expect(r2.valid).toBe(false);
  });

  it("AI 4곳 · tiersByAi 합 13개", () => {
    const by = tiersByAi(tiers);
    expect(by.length).toBe(4);
    expect(by.reduce((n, b) => n + b.tiers.length, 0)).toBe(13);
    expect(by.map((b) => b.ai)).toEqual(["Claude Haiku 5.5", "Gemini 3.5 Flash-Lite", "Google AI Overviews", "GPT-6 Luna"]);
  });
});

describe("v3 업체 확인 질문 · 카톡 한 줄", () => {
  it("확인 질문 5개 — 기준 시점·범위·포함 범위·추가 비용·단가 변동, why 에 13/13 근거", () => {
    expect(CONFIRM_QUESTIONS.length).toBe(5);
    expect(CONFIRM_QUESTIONS[0].text).toContain("몇 월 기준");
    expect(CONFIRM_QUESTIONS[0].why).toContain("13/13");
    expect(CONFIRM_QUESTIONS[1].text).toContain("지역");
    expect(CONFIRM_QUESTIONS[2].text).toContain("포함 범위");
    expect(questionsText({})).toContain("1. 이 견적은");
    expect(questionsText({ as_of: true, extras: true }).split("\n").length).toBe(2);
    expect(questionsText({ as_of: true })).not.toContain("포함 범위는");
  });

  it("카톡 한 줄 — 줄바꿈 없이 평수·총액·평당가·네 가지 질문이 한 줄에 들어간다", () => {
    const line = kakaoOneLine({ pyeong: 24, totalManwon: 3000, perPyeongManwon: 125, name: "A업체" });
    expect(line.includes("\n")).toBe(false);
    expect(line).toContain("A업체 24평 3,000만 원");
    expect(line).toContain("평당 125만 원");
    expect(line).toContain("① 몇 월 기준");
    expect(line).toContain("④ 부가세");
    const noName = kakaoOneLine({ pyeong: 32, totalManwon: 4000, perPyeongManwon: 125 });
    expect(noName.startsWith("안녕하세요, 32평")).toBe(true);
  });
});

describe("v3 내 견적 저장 · 비교함 (localStorage 직렬화)", () => {
  it("저장 2건 → 평당가 오름차순 · 가장 싼 곳과 비싼 곳 차이(같은 평수면 총액 차이도)", () => {
    let list = addSavedQuote([], { name: "A업체", pyeong: 24, totalManwon: 3000 }, new Date("2026-12-30T00:00:00Z")).list;
    list = addSavedQuote(list, { name: "B업체", pyeong: 24, totalManwon: 3480 }, new Date("2026-12-30T00:01:00Z")).list;
    expect(list.length).toBe(2);
    const rows = savedQuoteRows(list, tiers);
    expect(rows[0].perPyeongWon).toBe(1250000);
    expect(rows[1].perPyeongWon).toBe(1450000);
    expect(rows[1].grades["Claude Haiku 5.5"]).toBe("고급형");
    expect(rows[1].grades["Gemini 3.5 Flash-Lite"]).toBe("기본형/가성비");
    const gap = savedGap(rows);
    expect(gap).not.toBeNull();
    expect(gap!.gapPerPyeongWon).toBe(200000);
    expect(gap!.samePyeong).toBe(true);
    expect(gap!.gapAtPyeongWon).toBe(4800000);
    expect(gap!.cheapestId).toBe(list[0].id);
    expect(gap!.priciestId).toBe(list[1].id);
  });

  it("평수가 다르면 평당가 차이만 · 총액 차이는 null", () => {
    let list = addSavedQuote([], { pyeong: 24, totalManwon: 3000 }).list;
    list = addSavedQuote(list, { pyeong: 32, totalManwon: 4800 }).list;
    const gap = savedGap(savedQuoteRows(list, tiers));
    expect(gap!.samePyeong).toBe(false);
    expect(gap!.gapAtPyeongWon).toBeNull();
    expect(gap!.gapPerPyeongWon).toBe(250000);
  });

  it("이름이 비면 「견적 N」 · 최대 5곳(v6) · 6번째는 안내 오류 · 삭제", () => {
    expect(MAX_SAVED_QUOTES).toBe(5);
    let list = [];
    for (let i = 0; i < MAX_SAVED_QUOTES; i++) {
      list = addSavedQuote(list, { pyeong: 24, totalManwon: 3000 + i * 100 }).list;
    }
    expect(list[0].name).toBe("견적 1");
    const over = addSavedQuote(list, { pyeong: 24, totalManwon: 4000 });
    expect(over.saved).toBeNull();
    expect(over.error).toContain("최대 5곳");
    const removed = removeSavedQuote(list, list[1].id);
    expect(removed.length).toBe(MAX_SAVED_QUOTES - 1);
    const bad = addSavedQuote(list, { pyeong: 0, totalManwon: 3000 });
    expect(bad.saved).toBeNull();
    expect(bad.error.length).toBeGreaterThan(3);
  });

  it("직렬화·복원 — 깨진 값·0평·음수는 버리고, 최대 5개만", () => {
    let list = addSavedQuote([], { name: "A", pyeong: 24, totalManwon: 3000 }).list;
    const raw = serializeSavedQuotes(list);
    expect(parseSavedQuotes(raw)).toEqual(list);
    expect(parseSavedQuotes(null)).toEqual([]);
    expect(parseSavedQuotes("{broken")).toEqual([]);
    expect(parseSavedQuotes(JSON.stringify([{ pyeong: 0, totalManwon: 3000 }, { pyeong: 24, totalManwon: 3000 }]))).toHaveLength(1);
    const many = Array.from({ length: 9 }, (_, i) => ({ id: `q${i}`, name: `N${i}`, pyeong: 24, totalManwon: 3000, savedAt: "" }));
    expect(parseSavedQuotes(JSON.stringify(many)).length).toBe(MAX_SAVED_QUOTES);
  });

  it("v6 기준 시점 대비 가격 변화 — 첫 저장 견적이 기준 · 이후 저장 견적의 평당가 증감(원/평 · %)", () => {
    let list = addSavedQuote([], { name: "A업체", pyeong: 24, totalManwon: 3000 }, new Date("2027-01-02T00:00:00Z")).list;
    list = addSavedQuote(list, { name: "B업체", pyeong: 24, totalManwon: 3600 }, new Date("2027-01-02T01:00:00Z")).list;
    list = addSavedQuote(list, { name: "C업체", pyeong: 24, totalManwon: 2520 }, new Date("2027-01-02T02:00:00Z")).list;
    const rows = savedQuoteRows(list, tiers);
    const d = savedBaselineDeltas(rows);
    expect(d.map((x) => x.isBaseline)).toEqual([true, false, false]);
    expect(d[0].deltaPerPyeongWon).toBe(0);
    expect(d[0].deltaPct).toBe(0);
    expect(d[1].deltaPerPyeongWon).toBe(250000); // 150만 − 125만
    expect(d[1].deltaPct).toBe(20);
    expect(d[2].deltaPerPyeongWon).toBe(-200000); // 105만 − 125만
    expect(d[2].deltaPct).toBe(-16);
    expect(baselineDeltaText(d[0])).toBe("기준");
    expect(baselineDeltaText(d[1])).toBe("+25만/평 (+20%)");
    expect(baselineDeltaText(d[2])).toBe("−20만/평 (−16%)");
    expect(savedBaselineDeltas([])).toEqual([]);
  });
});

describe("v3 줄자 그림 배치 — 겹치는 구간은 다음 레인", () => {
  it("Claude 는 2레인(프리미엄 180만 이상 · 올수리 200~250만 겹침), 나머지 3곳은 1레인", () => {
    const layout = rulerLayout(tiers);
    const byAi = Object.fromEntries(layout.map((r) => [r.ai, r]));
    expect(byAi["Claude Haiku 5.5"].lanes).toBe(2);
    expect(byAi["Gemini 3.5 Flash-Lite"].lanes).toBe(1);
    expect(byAi["Google AI Overviews"].lanes).toBe(1);
    expect(byAi["GPT-6 Luna"].lanes).toBe(1);
    const claudeItems = byAi["Claude Haiku 5.5"].items;
    expect(claudeItems.length).toBe(5);
    expect(claudeItems.find((i) => i.name === "프리미엄")!.lane).toBe(0);
    expect(claudeItems.find((i) => i.name.includes("올수리"))!.lane).toBe(1);
    expect(claudeItems.every((i) => i.minManwon >= 50 && i.minManwon <= 250)).toBe(true);
    expect(claudeItems.find((i) => i.name === "프리미엄")!.openEnded).toBe(true);
    expect(claudeItems.find((i) => i.name === "프리미엄")!.maxManwon).toBeNull();
  });
});
