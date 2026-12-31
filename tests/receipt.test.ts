import { describe, expect, it } from "vitest";
import publicIndex from "@/data/public_index_v2_7.json";
import { pyeongTiers } from "@/lib/compare";
import type { PublicClaim, PublicIndex } from "@/lib/schema";
import {
  buildReceiptModel,
  buildReceiptStats,
  diagnoseQuote,
  formatNumber,
  manwonText,
  negotiationLine,
  receiptSerial,
  receiptText,
  shortAi,
  shortTierName,
  signedManwon,
} from "@/lib/receipt";

const index = publicIndex as unknown as PublicIndex;
const claims: PublicClaim[] = index.claims;
const tiers = pyeongTiers(claims);
const stats = buildReceiptStats(claims)!;

describe("v4 시세 통계 — AI 4곳 평당 단가 13개에서만 계산 (실제 스냅샷)", () => {
  it("표본: AI 4곳 · 평당 단가 13개 · 기준 시점·범위 둘 다 원문에 없음 13/13 · 측정일 2026-12-27 · 방법론 7.3", () => {
    expect(stats).not.toBeNull();
    expect(stats.n).toBe(13);
    expect(stats.aiCount).toBe(4);
    expect(stats.bothMissing).toBe(13);
    expect(stats.week).toBe("2026-12-27");
    expect(stats.measuredDate).toBe("2026-12-27");
    expect(stats.methodologyVersion).toBe("7.3");
    expect(stats.questionUrl).toBe("https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment");
  });

  it("하한: 최저 50만 원/평(Claude 기본형) · 13개 중앙값 150만 원/평", () => {
    expect(stats.lowerMin).toBe(500000);
    expect(stats.lowerMedian).toBe(1500000);
    expect(stats.lowerMinLabel).toContain("Claude");
    expect(stats.lowerMinLabel).toContain("기본형");
    expect(stats.lowerMinLabel).toContain("50~80만 원");
    // 13개 하한을 직접 정렬해 중앙값이 7번째 값인지 확인
    const lowers = tiers.map((t) => t.min).sort((a, b) => a - b);
    expect(lowers).toHaveLength(13);
    expect(lowers[6]).toBe(stats.lowerMedian);
    expect(lowers[0]).toBe(stats.lowerMin);
    expect(lowers[12]).toBe(2000000);
  });

  it("상한: 상한 있는 12개 중앙값 190만 원/평 · 최고 250만 원/평 이상(3개 구간)", () => {
    expect(stats.upperCount).toBe(12);
    expect(stats.upperMedian).toBe(1900000);
    expect(stats.upperMax).toBe(2500000);
    expect(stats.upperMaxOpenEnded).toBe(true);
    expect(stats.upperMaxCount).toBe(3);
    expect(stats.upperMaxLabels).toEqual(
      expect.arrayContaining(["Claude 올수리(턴키)", "Gemini 고급형", "Google 구조변경/확장형"]),
    );
    const uppers = tiers
      .map((t) => t.max)
      .filter((m): m is number => m !== null)
      .sort((a, b) => a - b);
    expect(uppers).toHaveLength(12);
    expect((uppers[5] + uppers[6]) / 2).toBe(stats.upperMedian);
    expect(uppers[11]).toBe(stats.upperMax);
  });
});

describe("v4 영수증 진단 — 24평 3,000만 원(평당 125만 원) 기준", () => {
  const diag = diagnoseQuote(24, 3000, 1250000, stats, tiers)!;

  it("평당 125만 원 → 하한 중앙값(150만)보다 낮음 · 지수 83 · 중앙값 대비 −25만 원/평 → 24평 600만 원 낮음", () => {
    expect(diag.verdict).toBe("below_lower_median");
    expect(diag.verdictLabel).toContain("150만 원/평");
    expect(diag.verdictShort).toBe("하한 중앙값 아래");
    expect(diag.index).toBe(83);
    expect(diag.deltaWon).toBe(-250000);
    expect(diag.deltaAtPyeongWon).toBe(-6000000);
  });

  it("드는 AI 표 구간 2/13곳 — Claude 고급형(120~180만) · Gemini 기본형/가성비(120~150만)", () => {
    expect(diag.matches).toHaveLength(2);
    const names = diag.matches.map((m) => `${shortAi(m.aiSurface)} ${shortTierName(m.target)}`);
    expect(names).toEqual(["Claude 고급형", "Gemini 기본형/가성비"]);
    expect(diag.lowerBelowCount).toBe(6);
  });

  it("영수증 번호 NT-261227-24-125", () => {
    expect(diag.serial).toBe("NT-261227-24-125");
    expect(receiptSerial("2026-12-27", 24, 1250000)).toBe("NT-261227-24-125");
  });

  it("다섯 구간 판정: 상한 초과 / 상위 / 중간 / 하한 중앙값 아래 / 하한 최저 아래", () => {
    // 24평 기준: 6,120만 → 255만(상한 초과) · 4,800만 → 200만(상위) · 3,600만 → 150만(중간) · 1,200만 → 50만(하한 중앙값 아래) · 960만 → 40만(하한 최저 아래)
    expect(diagnoseQuote(24, 6120, 2550000, stats, tiers)!.verdict).toBe("above_max");
    expect(diagnoseQuote(24, 6000, 2500000, stats, tiers)!.verdict).toBe("above_upper_median");
    expect(diagnoseQuote(24, 4800, 2000000, stats, tiers)!.verdict).toBe("above_upper_median");
    expect(diagnoseQuote(24, 3600, 1500000, stats, tiers)!.verdict).toBe("mid");
    expect(diagnoseQuote(24, 1200, 500000, stats, tiers)!.verdict).toBe("below_lower_median");
    expect(diagnoseQuote(24, 960, 400000, stats, tiers)!.verdict).toBe("below_min");
    expect(diagnoseQuote(24, 6120, 2550000, stats, tiers)!.index).toBe(170);
    expect(diagnoseQuote(24, 960, 400000, stats, tiers)!.index).toBe(27);
  });

  it("0 이하 입력이면 진단 없음", () => {
    expect(diagnoseQuote(0, 3000, 1250000, stats, tiers)).toBeNull();
    expect(diagnoseQuote(24, 0, 1250000, stats, tiers)).toBeNull();
    expect(diagnoseQuote(24, 3000, 0, stats, tiers)).toBeNull();
    expect(diagnoseQuote(Number.NaN, 3000, 1250000, stats, tiers)).toBeNull();
  });
});

describe("v4 영수증 모델 · 복사 텍스트", () => {
  const diag = diagnoseQuote(24, 3000, 1250000, stats, tiers)!;
  const model = buildReceiptModel(diag, stats);

  it("영수증 줄: 평수·총 견적·평당가 / 하한 중앙값 150만·하한 최저 50만·상한 중앙값 190만·상한 최고 250만 원 이상", () => {
    expect(model.items.map((r) => r.value)).toEqual(["24평", "3,000만 원", "125만 원/평"]);
    expect(model.market.map((r) => r.value)).toEqual(["150만 원/평", "50만 원/평", "190만 원/평", "250만 원/평 이상"]);
    expect(model.compare[0]).toMatchObject({ label: "하한 중앙값 대비", value: "−25만 원/평" });
    expect(model.compare[1]).toMatchObject({ label: "24평 환산", value: "−600만 원 낮음" });
    expect(model.compare[2]).toMatchObject({ label: "드는 AI 구간", value: "2 / 13곳" });
    expect(model.matches).toEqual(["Claude 고급형 120~180만 원", "Gemini 기본형/가성비 120만 ~ 150만 원"]);
    expect(model.index).toBe(83);
    expect(model.indexUnit).toBe("100 = 하한 중앙값");
    expect(model.indexFormula).toContain("150만 원/평");
  });

  it("카드 하단에 출처·측정일·표본 수·공식 원자료 대조 0/13 을 정직하게 적는다", () => {
    expect(model.footer[0]).toBe("출처 GenRank.com · 측정일 2026-12-27 · 방법론 7.3");
    expect(model.footer[1]).toBe("표본 AI 4곳 평당 단가 13개 · 공식 원자료 대조 0/13(전부 미대조)");
    expect(model.footer[2]).toContain("사실 판정이 아니라");
  });

  it("복사용 텍스트에 번호·항목·출처·면책이 모두 들어가고 지어낸 「호갱 %」 통계는 없다", () => {
    const txt = receiptText(model);
    expect(txt).toContain("No. NT-261227-24-125");
    expect(txt).toContain("하한 중앙값  150만 원/평");
    expect(txt).toContain("거품·호갱 지수  83");
    expect(txt).toContain("판정  하한 중앙값(150만 원/평)보다 낮음");
    expect(txt).toContain("출처 GenRank.com · 측정일 2026-12-27");
    expect(txt).toContain("표본 AI 4곳 평당 단가 13개");
    expect(txt).not.toMatch(/호갱\s*\d+\s*%/);
    expect(txt).not.toMatch(/\d+%\s*(가|이)\s*호갱/);
  });
});

describe("v4 정중한 네고 1줄 — 위치에 맞는 문구 · 줄바꿈 없음", () => {
  const base = { name: "A업체", pyeong: 24, totalManwon: 3000 };

  it("하한 중앙값 아래(24평 3,000만 → 평당 125만): 적정·저렴 확인 + 포함 범위 질문", () => {
    const diag = diagnoseQuote(24, 3000, 1250000, stats, tiers)!;
    const n = negotiationLine({ ...base, perPyeongWon: 1250000, diag, stats });
    expect(n.tone).toBe("below_lower_median");
    expect(n.toneLabel).toContain("적정·저렴");
    expect(n.text).toContain("A업체 사장님, 24평 3,000만 원(평당 125만 원)");
    expect(n.text).toContain("하한 중앙값(150만 원/평)보다 낮아");
    expect(n.text).toContain("철거·전기·도배·주방·욕실·창호");
    expect(n.text).toContain("부가세·폐기물 처리비");
    expect(n.text).not.toContain("\n");
  });

  it("상한 초과(평당 255만): 13개 상한 250만 원 이상을 근거로 정중한 조율 요청", () => {
    const diag = diagnoseQuote(24, 6120, 2550000, stats, tiers)!;
    const n = negotiationLine({ ...base, totalManwon: 6120, perPyeongWon: 2550000, diag, stats });
    expect(n.tone).toBe("above_max");
    expect(n.toneLabel).toContain("조율 요청");
    expect(n.text).toContain("상한이 평당 250만 원 이상이었는데");
    expect(n.text).toContain("평당 255만 원");
    expect(n.text).toContain("조정 가능한 부분");
    expect(n.text).not.toContain("\n");
  });

  it("상위 구간(평당 200만)·중간 구간(평당 150만)·하한 최저 아래(평당 40만)도 각각 다른 문구", () => {
    const up = diagnoseQuote(24, 4800, 2000000, stats, tiers)!;
    const upLine = negotiationLine({ ...base, totalManwon: 4800, perPyeongWon: 2000000, diag: up, stats });
    expect(upLine.tone).toBe("above_upper_median");
    expect(upLine.text).toContain("상한 중앙값이 평당 190만 원");
    expect(upLine.text).toContain("평당 200만 원");

    const mid = diagnoseQuote(24, 3600, 1500000, stats, tiers)!;
    const midLine = negotiationLine({ ...base, totalManwon: 3600, perPyeongWon: 1500000, diag: mid, stats });
    expect(midLine.tone).toBe("mid");
    expect(midLine.text).toContain("하한 중앙값 150만 원과 상한 중앙값 190만 원 사이");

    const low = diagnoseQuote(24, 960, 400000, stats, tiers)!;
    const lowLine = negotiationLine({ ...base, totalManwon: 960, perPyeongWon: 400000, diag: low, stats });
    expect(lowLine.tone).toBe("below_min");
    expect(lowLine.text).toContain("하한 최저(50만 원/평)보다 낮아서");
    expect(lowLine.text).toContain("빠진 부분은 없는지");
  });

  it("업체 이름이 없으면 「사장님,」으로 시작하고, 모든 문구는 한 줄이다", () => {
    for (const [total, pp] of [
      [6120, 2550000],
      [4800, 2000000],
      [3600, 1500000],
      [3000, 1250000],
      [960, 400000],
    ]) {
      const diag = diagnoseQuote(24, total, pp, stats, tiers)!;
      const n = negotiationLine({ pyeong: 24, totalManwon: total, perPyeongWon: pp, diag, stats });
      expect(n.text.startsWith("사장님,")).toBe(true);
      expect(n.text).not.toContain("\n");
      expect(n.text.length).toBeLessThan(260);
      expect(n.text).not.toContain("  ");
    }
  });
});

describe("v4 숫자 서식", () => {
  it("manwonText · signedManwon · formatNumber", () => {
    expect(manwonText(1250000)).toBe("125만 원");
    expect(manwonText(937500)).toBe("93.8만 원");
    expect(manwonText(1500000)).toBe("150만 원");
    expect(signedManwon(-250000)).toBe("−25만 원");
    expect(signedManwon(500000)).toBe("+50만 원");
    expect(signedManwon(0)).toBe("0만 원");
    expect(formatNumber(24.5)).toBe("24.5");
  });
});
