import { describe, expect, it } from "vitest";
import publicIndex from "@/data/public_index_v2_7.json";
import {
  auditNumbers,
  comparePair,
  evaluateRuler,
  nearestTierNote,
  pyeongTiers,
} from "@/lib/compare";
import type { PublicClaim, PublicIndex } from "@/lib/schema";

const index = publicIndex as unknown as PublicIndex;
const claims: PublicClaim[] = index.claims;
const byId = new Map(claims.map((c) => [c.claimId, c]));

describe("숫자 비교 자격표 — 86개 공개 숫자 전수 집계 (2026-12-29 고도화 1순위)", () => {
  it("기준 시점 미복원 81 · 범위·모집단 미복원 56 · 둘 다 미복원(실제 교집합) 56 · 둘 다 복원 5", () => {
    const a = auditNumbers(claims);
    expect(a.total).toBe(86);
    expect(a.asOfMissing).toBe(81);
    expect(a.populationMissing).toBe(56);
    expect(a.bothMissing).toBe(56);
    expect(a.bothRestored).toBe(5);
    expect(a.eitherMissing).toBe(81);
    expect(a.asOfPct).toBe(94.2);
    expect(a.populationPct).toBe(65.1);
    expect(a.bothPct).toBe(65.1);
    // 실제 교집합은 경계값(51)보다 크다 — 86개에서 직접 센 값
    expect(a.bothMissing).toBeGreaterThanOrEqual(81 + 56 - 86);
    expect(a.bothMissing + a.bothRestored + (a.total - a.asOfMissing - a.bothRestored)).toBeLessThanOrEqual(a.total);
    expect(a.eitherMissing).toBe(a.asOfMissing);
  });

  it("빈 배열에서는 0으로 나누지 않는다", () => {
    const a = auditNumbers([]);
    expect(a.total).toBe(0);
    expect(a.bothPct).toBe(0);
  });
});

describe("견적 줄자 — 평당가를 AI 표의 등급 구간에 대입", () => {
  const tiers = pyeongTiers(claims);

  it("아파트 인테리어 평당 단가(원/평) claim 13개만 뽑는다 (총액 원/건 2개 제외)", () => {
    expect(tiers.length).toBe(13);
    expect(tiers.every((t) => t.min > 0)).toBe(true);
    const openEnded = tiers.filter((t) => t.openEnded).map((t) => t.claimId).sort();
    expect(openEnded).toEqual(["clm_3d404a388ccc", "clm_6ecf45bffb70", "clm_f25a49de371c"].sort());
    expect(tiers.find((t) => t.claimId === "clm_6ecf45bffb70")?.max).toBeNull();
    expect(tiers.find((t) => t.claimId === "clm_9969none")).toBeUndefined();
  });

  it("24평 · 3,000만 원 → 평당 125만 원 → Claude 표 '고급형' 과 Gemini 표 '기본형/가성비' 두 곳에만 든다", () => {
    const r = evaluateRuler(24, 3000, tiers);
    expect(r.valid).toBe(true);
    expect(r.perPyeongWon).toBe(1250000);
    expect(r.perPyeongManwon).toBe(125);
    expect(r.matches.map((m) => m.claimId).sort()).toEqual(["clm_096be62cbc8f", "clm_99d412a0045f"].sort());
    const claude = r.matches.find((m) => m.aiSurface === "Claude Haiku 5.5");
    const gemini = r.matches.find((m) => m.aiSurface === "Gemini 3.5 Flash-Lite");
    expect(claude?.target).toContain("고급형");
    expect(claude?.rawNumber).toBe("120~180만 원");
    expect(gemini?.target).toContain("기본형/가성비");
    expect(gemini?.rawNumber).toBe("평당 120만 ~ 150만 원");
  });

  it("32평 · 3,000만 원 → 평당 93.75만 원 → Claude '중급형' 과 Google '부분/실속형' (Gemini 는 최저 구간보다 아래)", () => {
    const r = evaluateRuler(32, 3000, tiers);
    expect(r.perPyeongWon).toBe(937500);
    expect(r.perPyeongManwon).toBe(93.75);
    expect(r.matches.map((m) => m.claimId).sort()).toEqual(["clm_5bae38abd62a", "clm_671f26b16c41"].sort());
    expect(r.matches.some((m) => m.aiSurface === "Gemini 3.5 Flash-Lite")).toBe(false);
    const note = nearestTierNote(937500, tiers, "Gemini 3.5 Flash-Lite");
    expect(note).toContain("기본형/가성비");
    expect(note).toContain("보다 낮음");
  });

  it("열린 구간(이상)은 위쪽이 막히지 않는다 — 250만 원/평은 프리미엄·고급형(200~250 이상) 등에도 든다", () => {
    const r = evaluateRuler(24, 6000, tiers); // 250만 원/평
    expect(r.perPyeongWon).toBe(2500000);
    const ids = r.matches.map((m) => m.claimId);
    expect(ids).toContain("clm_6ecf45bffb70"); // Claude 프리미엄(180만 원 이상)
    expect(ids).toContain("clm_f25a49de371c"); // Gemini 고급형(200~250만 원 이상) — max null 이라 250만 포함
    expect(ids).toContain("clm_3d404a388ccc"); // Google 구조변경/확장형(200~250만 원 이상)
  });

  it("0평·빈칸·음수는 안내 문구를 돌려주고 매칭하지 않는다", () => {
    for (const [py, tot] of [[0, 3000], [24, 0], [-1, 3000], [NaN, 3000], [24, NaN]] as [number, number][]) {
      const r = evaluateRuler(py, tot, tiers);
      expect(r.valid).toBe(false);
      expect(r.message).toContain("0보다 큰 숫자");
      expect(r.matches).toEqual([]);
      expect(r.perPyeongWon).toBeNull();
    }
  });
});

describe("두 숫자 자격 대조 — 비교해도 되는 숫자인가", () => {
  it("기본 쌍: Claude 고급형(120~180만) vs Gemini 기본형/가성비(120~150만) → 비교 기준 다름 (지표·대상이 다른 등급 구간)", () => {
    const a = byId.get("clm_99d412a0045f") as PublicClaim;
    const b = byId.get("clm_096be62cbc8f") as PublicClaim;
    const r = comparePair(a, b);
    expect(r.verdict).toBe("different_basis");
    expect(r.verdictLabel).toBe("비교 기준 다름");
    expect(r.differentKeys).toContain("subject");
    expect(r.rows.find((x) => x.key === "unit")?.status).toBe("match");
    expect(r.rows.find((x) => x.key === "as_of")?.status).toBe("unknown");
    expect(r.rows.find((x) => x.key === "as_of")?.a).toBe("원문에 없음");
    expect(r.reason).toContain("대상·지표");
    expect(r.ask.some((q) => q.includes("어느 시점"))).toBe(true);
    expect(r.ask.some((q) => q.includes("범위·모집단"))).toBe(true);
    expect(r.ask.some((q) => q.includes("공식 원자료"))).toBe(true);
  });

  it("같은 숫자를 두 번 골라도 기준 시점이 원문에 없으면 '비교 보류'", () => {
    const a = byId.get("clm_99d412a0045f") as PublicClaim;
    const r = comparePair(a, a);
    expect(r.verdict).toBe("hold");
    expect(r.verdictLabel).toBe("비교 보류");
    expect(r.reason).toContain("기준 시점");
    expect(r.reason).toContain("보류");
    expect(r.rows.every((x) => x.status !== "diff")).toBe(true);
  });

  it("타이어 94,000원(Naver AI Briefing) vs 55,000원(Naver AI Tab): 단위·분모는 같고 지표·범위가 달라 비교 기준 다름", () => {
    const a = byId.get("clm_4885d96a611b") as PublicClaim;
    const b = byId.get("clm_72bc10c00c12") as PublicClaim;
    const r = comparePair(a, b);
    expect(r.verdict).toBe("different_basis");
    expect(r.rows.find((x) => x.key === "unit")?.status).toBe("match");
    expect(r.rows.find((x) => x.key === "subject")?.status).toBe("diff");
    expect(r.rows.find((x) => x.key === "population")?.status).toBe("unknown");
    expect(r.reason).toContain("대상·지표");
    expect(r.differentKeys).toEqual(expect.arrayContaining(["subject"]));
  });

  it("조건이 같은 두 숫자(예: 세 AI가 같은 산후조리원 금액)는 기준 시점 미복원이라 '비교 보류' 로 떨어진다", () => {
    // 같은 지표·단위·대상 이름을 가진 claim 쌍을 실제 데이터에서 찾는다
    let pair: [PublicClaim, PublicClaim] | undefined;
    for (let i = 0; i < claims.length && !pair; i++) {
      for (let j = i + 1; j < claims.length; j++) {
        const a = claims[i];
        const b = claims[j];
        const sameMetric = a.metric.replace(/\s+/g, "") === b.metric.replace(/\s+/g, "");
        if (sameMetric && a.unitDenominator === b.unitDenominator && a.target === b.target && a.aiSurface !== b.aiSurface) {
          pair = [a, b];
          break;
        }
      }
    }
    expect(pair).toBeDefined();
    const [a, b] = pair as [PublicClaim, PublicClaim];
    const r = comparePair(a, b);
    expect(r.rows.find((x) => x.key === "unit")?.status).toBe("match");
    expect(r.rows.find((x) => x.key === "subject")?.status).toBe("match");
    if (!a.asOfLabel || !b.asOfLabel) {
      expect(["hold", "different_basis"]).toContain(r.verdict);
      expect(r.verdict).toBe("hold");
    }
  });

  it("기준 시점이 양쪽 다 적혀 있고 다르면 '비교 기준 다름'으로 판정한다", () => {
    const base = byId.get("clm_99d412a0045f") as PublicClaim;
    const a: PublicClaim = { ...base, asOfLabel: "2026-12-27", populationLabel: "전국" };
    const b: PublicClaim = { ...base, asOfLabel: "2025-01-01", populationLabel: "전국" };
    const r = comparePair(a, b);
    expect(r.verdict).toBe("different_basis");
    expect(r.rows.find((x) => x.key === "as_of")?.status).toBe("diff");
    expect(r.reason).toContain("기준 시점");
  });

  it("모든 조건이 같고 채워져 있으면 '표시된 조건 일치' — 다만 공식 원자료 미대조를 함께 말한다", () => {
    const base = byId.get("clm_99d412a0045f") as PublicClaim;
    const a: PublicClaim = { ...base, asOfLabel: "2026-12-27", populationLabel: "전국", spec: "부가세 포함" };
    const r = comparePair(a, a);
    expect(r.verdict).toBe("same_basis");
    expect(r.reason).toContain("공식 원자료");
    expect(r.reason).toContain("미대조");
  });
});
