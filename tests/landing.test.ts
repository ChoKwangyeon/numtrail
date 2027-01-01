import { describe, expect, it } from "vitest";
import publicIndex from "@/data/public_index_v2_7.json";
import type { PublicIndex } from "@/lib/schema";
import {
  BRANDS,
  CATEGORIES,
  PYEONG_LIST,
  SCOPES,
  WEEK,
  genrankQuestionUrl,
  getBrand,
  getCategory,
  getScope,
  landingPaths,
  summarizeBrand,
  summarizeCategory,
  summarizePyeong,
  v6LandingPaths,
} from "@/lib/landing";

const index = publicIndex as unknown as PublicIndex;

describe("v5 품목(카테고리)별 페이지 — /c/{slug}/", () => {
  it("품목 6개가 모두 1개 이상의 GenRank 질문과 공개 숫자를 가진다 (총 86개 전수)", () => {
    expect(CATEGORIES.map((c) => c.slug)).toEqual(["interior", "moving", "postpartum", "sdme", "air-purifier", "tires"]);
    const sums = CATEGORIES.map((c) => summarizeCategory(c).claimCount);
    expect(sums.reduce((a, b) => a + b, 0)).toBe(index.claims.length);
    expect(sums.every((n) => n > 0)).toBe(true);
  });

  it("아파트 인테리어 — 숫자 15개(AI 5곳) · 질문 1개 · 기준 시점 미복원 15/15", () => {
    const s = summarizeCategory(getCategory("interior")!);
    expect(s.claimCount).toBe(15);
    expect(s.questionCount).toBe(1);
    expect(s.aiCount).toBe(5);
    expect(s.asOfMissing).toBe(15);
    expect(s.week).toBe(WEEK);
    expect(s.questions[0].url).toBe("https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment");
  });

  it("공기청정기 — 질문 2개(가성비 · 거실용 대형)를 한 품목 페이지에 모은다", () => {
    const s = summarizeCategory(getCategory("air-purifier")!);
    expect(s.questionCount).toBe(2);
    expect(s.def.questionSlugs).toEqual(["air-purifiers-offer-value-money-ko", "home-air-best-large-space"]);
    expect(s.claimCount).toBe(12);
  });

  it("질문 원문 URL 은 실제 GenRank.com 질문 페이지 형식(/ko-kr/q/{slug})", () => {
    for (const slug of ["tires-offer-value-price-ko", "events-wedding-transactional-sdme-package"]) {
      expect(genrankQuestionUrl(slug)).toBe(`https://www.genrank.com/ko-kr/q/${slug}`);
    }
    for (const c of index.claims) {
      expect(c.genrankQuestionUrl).toMatch(/^https:\/\/www\.genrank\.com\/ko-kr\/q\/[a-z0-9-]+$/);
    }
  });
});

describe("v5 평수별 페이지 — /p/{n}/", () => {
  it("평수 7개(10·15·20·24·30·32·34) · 평당 단가 13개(AI 4곳)에서 계산", () => {
    expect([...PYEONG_LIST]).toEqual([10, 15, 20, 24, 30, 32, 34]);
    const s = summarizePyeong(24);
    expect(s.n).toBe(13);
    expect(s.aiCount).toBe(4);
    expect(s.minPerPyeongManwon).toBe(50);
    expect(s.maxPerPyeongManwon).toBe(250);
    expect(s.bothMissing).toBe(13);
  });

  it("24평 — 1,200만 ~ 6,000만 원 · 4,800만 원 차이 · 같은 '기본형'도 1,680만 원 차이", () => {
    const s = summarizePyeong(24);
    expect(s.lowManwon).toBe(1200);
    expect(s.highManwon).toBe(6000);
    expect(s.gapManwon).toBe(4800);
    expect(s.sameWord?.gapPerPyeongManwon).toBe(70);
    expect(s.sameWord?.gapManwon).toBe(1680);
    expect(s.questionUrl).toBe("https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment");
  });

  it("기준 3선 — 하한 최저 50만(지수 33) · 하한 중앙값 150만(지수 100) · 상한 중앙값 190만(지수 127) at 24평", () => {
    const s = summarizePyeong(24);
    expect(s.examples.map((e) => [e.perPyeongWon, e.totalManwon, e.index])).toEqual([
      [500000, 1200, 33],
      [1500000, 3600, 100],
      [1900000, 4560, 127],
    ]);
  });

  it("평수가 2배면 총액·차이도 2배(산술) — 10평 500만~2,500만 · 2,000만 차이", () => {
    const s = summarizePyeong(10);
    expect(s.lowManwon).toBe(500);
    expect(s.highManwon).toBe(2500);
    expect(s.gapManwon).toBe(2000);
    expect(s.sameWord?.gapManwon).toBe(700);
  });
});

describe("v5 브랜드별 페이지 — /b/{slug}/", () => {
  it("브랜드 4개(금호 · 넥센 · 샤오미 · 위닉스)가 모두 공개 숫자를 가진다", () => {
    expect(BRANDS.map((b) => b.slug)).toEqual(["kumho", "nexen", "xiaomi", "winix"]);
    for (const b of BRANDS) expect(summarizeBrand(b).claims.length).toBeGreaterThan(0);
  });

  it("금호타이어 — 제품 3개(TA21 · 마제스티9 · TA51+) · 숫자 5개 · 질문 1개(타이어)", () => {
    const s = summarizeBrand(getBrand("kumho")!);
    expect(s.targets.map((t) => t.target)).toEqual(["금호 솔루스 TA21", "금호 마제스티9", "금호 솔루스 어드밴스 TA51+"]);
    expect(s.claims.length).toBe(5);
    expect(s.questionUrls[0].url).toBe("https://www.genrank.com/ko-kr/q/tires-offer-value-price-ko");
  });

  it("위닉스 — 한 제품(타워 프라임 플러스)에 청정 면적 3개(85.8 · 122.1 · 116.3㎡)와 가격 2개", () => {
    const s = summarizeBrand(getBrand("winix")!);
    expect(s.targets.length).toBe(1);
    expect(s.claims.map((c) => c.rawNumber).join(" | ")).toContain("85.8㎡");
    expect(s.claims.map((c) => c.rawNumber).join(" | ")).toContain("122.1㎡");
    expect(s.claims.length).toBe(5);
  });
});

describe("v5 개별 페이지 주소 목록", () => {
  it("landingPaths — 품목 6 · 평수 7 · 브랜드 4 (17개) · 모두 겹치지 않는다", () => {
    const p = landingPaths();
    expect(p.categories.length).toBe(6);
    expect(p.pyeongs.length).toBe(7);
    expect(p.brands.length).toBe(4);
    const all = [...p.categories, ...p.pyeongs, ...p.brands];
    expect(new Set(all).size).toBe(17);
    expect(p.pyeongs).toContain("/p/24/");
    expect(p.categories).toContain("/c/interior/");
    expect(p.brands).toContain("/b/kumho/");
  });
});

describe("v6 개별 페이지 주소 목록 — /py/{n}/ · /scope/{slug}/", () => {
  it("평수 7개(/py/10/ … /py/34/) · 공정 5개(주방·욕실·도배·마루·전체 올수리) · 기존 /p/ 와 겹치지 않는다", () => {
    const v6 = v6LandingPaths();
    expect(v6.pyPyeongs.length).toBe(7);
    expect(v6.scopes.length).toBe(5);
    expect(v6.pyPyeongs).toContain("/py/24/");
    expect(v6.pyPyeongs).toContain("/py/32/");
    expect(v6.scopes).toContain("/scope/kitchen/");
    expect(v6.scopes).toContain("/scope/bath/");
    const all = [...v6.pyPyeongs, ...v6.scopes];
    expect(new Set(all).size).toBe(12);
    for (const s of SCOPES) {
      expect(s.lead.length).toBeGreaterThan(20);
      expect(s.processIds.length).toBeGreaterThanOrEqual(4);
    }
    expect(getScope("kitchen")?.ko).toBe("주방");
  });
});
