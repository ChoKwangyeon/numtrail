import { describe, expect, it } from "vitest";
import publicIndex from "@/data/public_index_v2_7.json";
import type { PublicClaim, PublicIndex } from "@/lib/schema";
import {
  buildXray,
  cleanRawNumber,
  loadXray,
  manwonShort,
  spreadAtPyeongText,
  xrayPct,
  xrayShortName,
  xrayTierName,
  XRAY_META,
} from "@/lib/xray";

const index = publicIndex as unknown as PublicIndex;
const claims: PublicClaim[] = index.claims;
const x = buildXray(claims)!;
const qClaims = claims.filter((c) => c.questionSlug === "home-remodeling-transactional-apartment");
const pcClaims = qClaims.filter((c) => c.unitDenominator === "원/평");
const totalClaims = qClaims.filter((c) => c.unitDenominator === "원/건");

const row = (name: string) => x.models.find((m) => m.name === name)!;

describe("v4 「AI 6곳 견적 편차 X-ray」 — 실데이터 표본 (실제 스냅샷)", () => {
  it("질문·측정 주·방법론: home-remodeling-transactional-apartment · 2026-12-27 · 7.3 · GenRank.com 질문 URL", () => {
    expect(x.questionSlug).toBe("home-remodeling-transactional-apartment");
    expect(x.questionText).toBe("아파트 인테리어 평당 단가 합리적인 업체 추천해 줘");
    expect(x.week).toBe("2026-12-27");
    expect(x.methodologyVersion).toBe("7.3");
    expect(x.questionUrl).toBe("https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment");
  });

  it("AI 6곳 응답 중 평당 단가 13개(4곳) + 총 공사비 2개(1곳) · 평당 단가 미제시 2곳 · 기준 시점·범위 미복원 13/13", () => {
    expect(x.counts).toEqual({
      models: 6,
      perPyeongModels: 4,
      totalOnlyModels: 1,
      noPriceModels: 1,
      perPyeongSegments: 13,
      totalClaims: 2,
      bothMissing: 13,
    });
    expect(pcClaims).toHaveLength(13);
    expect(totalClaims).toHaveLength(2);
    expect(XRAY_META.models).toHaveLength(6);
  });

  it("모델 순서: 평당 단가 최저가 낮은 순(Claude → Google → GPT-6 → Gemini) → 총액만(Naver AI Briefing) → 가격 없음(Naver AI Tab)", () => {
    expect(x.models.map((m) => m.name)).toEqual([
      "Claude Haiku 5.5",
      "Google AI Overviews",
      "GPT-6 Luna",
      "Gemini 3.5 Flash-Lite",
      "Naver AI Briefing",
      "Naver AI Tab",
    ]);
    expect(x.models.map((m) => m.status)).toEqual([
      "per_pyeong",
      "per_pyeong",
      "per_pyeong",
      "per_pyeong",
      "total_only",
      "no_price",
    ]);
    expect(x.models.map((m) => m.shortName)).toEqual(["Claude", "Google", "GPT-6", "Gemini", "Naver Briefing", "Naver Tab"]);
  });

  it("Claude 5구간 50~250만(이상 구간 포함) · Gemini 3구간 120~250+ · GPT-6 2구간 100~200 · Google 3구간 80~250+", () => {
    const claude = row("Claude Haiku 5.5");
    expect(claude.segments.map((s) => [s.name, s.rawNumber])).toEqual([
      ["기본형", "50~80만 원"],
      ["중급형", "80~120만 원"],
      ["고급형", "120~180만 원"],
      ["프리미엄", "180만 원 이상"],
      ["올수리(턴키)", "200~250만 원"],
    ]);
    expect([claude.minWon, claude.topWon, claude.openEnded]).toEqual([500000, 2500000, true]);
    expect(claude.rangeLabel).toBe("50만 ~ 250만 원/평 (이상 구간 포함)");

    const gemini = row("Gemini 3.5 Flash-Lite");
    expect(gemini.segments.map((s) => s.rawNumber)).toEqual([
      "120만 ~ 150만 원",
      "150만 ~ 200만 원",
      "200만 ~ 250만 원 이상",
    ]);
    expect([gemini.minWon, gemini.topWon, gemini.openEnded]).toEqual([1200000, 2500000, true]);

    const gpt = row("GPT-6 Luna");
    expect(gpt.segments.map((s) => [s.name, s.rawNumber])).toEqual([
      ["32평 베이직", "약 100만 원"],
      ["마감 중심 공사", "150만~200만 원"],
    ]);
    expect([gpt.minWon, gpt.topWon, gpt.openEnded]).toEqual([1000000, 2000000, false]);
    expect(gpt.rangeLabel).toBe("100만 ~ 200만 원/평");

    const google = row("Google AI Overviews");
    expect(google.segments.map((s) => [s.name, s.rawNumber])).toEqual([
      ["부분/실속형", "80만 ~ 120만 원"],
      ["표준 전체 올수리", "150만 ~ 200만 원"],
      ["구조변경/확장형", "200만 ~ 250만 원 이상"],
    ]);
    expect([google.minWon, google.topWon, google.openEnded]).toEqual([800000, 2500000, true]);
  });

  it("평당 단가 13개 claimId 가 한 번씩 모두 들어가고 다른 질문 숫자는 섞이지 않는다 · 꼬리표 경로 포함", () => {
    const segIds = x.models.flatMap((m) => m.segments.map((s) => s.claimId)).sort();
    expect(segIds).toEqual(pcClaims.map((c) => c.claimId).sort());
    expect(new Set(segIds).size).toBe(13);
    const byId = new Map(pcClaims.map((c) => [c.claimId, c]));
    for (const m of x.models) {
      for (const s of m.segments) {
        const c = byId.get(s.claimId)!;
        expect(c.questionSlug).toBe("home-remodeling-transactional-apartment");
        expect(s.tailPath).toBe(c.tailPath);
        expect(s.tailPath).toMatch(/^\/t\/clm_[0-9a-f]{12}\/$/);
      }
    }
  });

  it("Naver AI Briefing — 평당 단가 미제시(총 공사비만 2개 · 원/건) · 억지로 평당 숫자를 만들지 않는다", () => {
    const nv = row("Naver AI Briefing");
    expect(nv.status).toBe("total_only");
    expect(nv.segments).toHaveLength(0);
    expect(nv.lanes).toBe(0);
    expect(nv.minWon).toBeNull();
    expect(nv.topWon).toBeNull();
    expect(nv.rangeLabel).toBe("평당 단가 미제시");
    expect(nv.badge).toBe("평당 단가 미제시 · 총액만 2개");
    expect(nv.totalClaims.map((t) => [t.name, t.rawNumber, t.minWon, t.maxWon])).toEqual([
      ["20평대", "20평대 약 1,500만 ~ 3,000만 원", 15000000, 30000000],
      ["30평대", "30평대 약 2,500만 ~ 5,000만 원", 25000000, 50000000],
    ]);
    expect(nv.note).toBe(
      "총 공사비 기준 — 20평대 약 1,500만 ~ 3,000만 원 · 30평대 약 2,500만 ~ 5,000만 원 (원/건 · 평당 아님)",
    );
  });

  it("Naver AI Tab — 가격 숫자 0개(언급 없음) · 95자 답변 · 숫자를 채우지 않는다", () => {
    const nt = row("Naver AI Tab");
    expect(nt.status).toBe("no_price");
    expect(nt.segments).toHaveLength(0);
    expect(nt.totalClaims).toHaveLength(0);
    expect(nt.minWon).toBeNull();
    expect(nt.topWon).toBeNull();
    expect(nt.rangeLabel).toBe("가격 숫자 없음");
    expect(nt.badge).toBe("가격 숫자 0개");
    expect(nt.note).toBe("가격 숫자 없음 — 지역을 먼저 되묻는 답변(95자)");
    expect(nt.responseChars).toBe(95);
    expect(nt.statusLabel).toBe("가격 언급 없음");
  });

  it("같은 [하한, 상한] 구간을 여러 AI 가 서로 다른 등급 이름으로 말한 그룹 3개 (80~120 · 150~200 · 200~250 이상)", () => {
    expect(x.sameRangeGroups.map((g) => g.label)).toEqual(["80만 ~ 120만", "150만 ~ 200만", "200만 ~ 250만 이상"]);
    expect(
      x.sameRangeGroups.map((g) => g.items.map((i) => `${i.shortName}:${i.tierName}`)),
    ).toEqual([
      ["Claude:중급형", "Google:부분/실속형"],
      ["Gemini:표준형", "Google:표준 전체 올수리", "GPT-6:마감 중심 공사"],
      ["Gemini:고급형", "Google:구조변경/확장형"],
    ]);
    expect(x.sameRangeGroups.every((g) => g.items.length >= 2)).toBe(true);
  });

  it("가장 낮은 구간 Claude 기본형 50~80만 · 가장 높은 구간(열린) Gemini 고급형 · Google 구조변경/확장형 250만 이상 · 닫힌 최고 Claude 올수리(턴키) 200~250", () => {
    expect(x.lowest && [x.lowest.shortName, x.lowest.name, x.lowest.rawNumber]).toEqual(["Claude", "기본형", "50~80만 원"]);
    expect(x.highestOpen.map((i) => `${i.shortName}:${i.tierName}`)).toEqual(["Gemini:고급형", "Google:구조변경/확장형"]);
    expect(x.highestOpen[0].rawNumber).toBe("200만 ~ 250만 원 이상");
    expect(x.highestClosed.map((i) => `${i.shortName}:${i.tierName}`)).toEqual(["Claude:올수리(턴키)"]);
  });

  it("편차: 50만~250만 원/평(이상) → 24평이면 1,200만~6,000만 원 · 4,800만 원 차이", () => {
    expect(x.spread).toEqual({
      minWon: 500000,
      maxWon: 2500000,
      gapWon: 2000000,
      gapAt24: 48000000,
      openEnded: true,
      pyeong: 24,
    });
    expect(spreadAtPyeongText(x.spread)).toBe("1,200만 ~ 6,000만 원");
  });

  it("구간 경계는 v4 영수증과 같은 값: 하한 최저 50만 · 하한 중앙값 150만 · 상한 중앙값 190만 · 상한 최고 250만(이상)", () => {
    expect(x.thresholds).toEqual({
      lowerMin: 500000,
      lowerMedian: 1500000,
      upperMedian: 1900000,
      upperMax: 2500000,
      upperMaxOpenEnded: true,
    });
  });

  it("출처 줄: 출처 GenRank.com · 측정일 2026-12-27 · 방법론 7.3 · 표본 AI 6곳 응답 중 평당 단가 13개(AI 4곳) + 총 공사비 2개(AI 1곳) · 가격 숫자 없음 1곳 · 공식 원자료 대조 0/13", () => {
    expect(x.sourceLine).toBe(
      "출처 GenRank.com · 측정일 2026-12-27 · 방법론 7.3 · 표본 AI 6곳 응답 중 평당 단가 13개(AI 4곳) + 총 공사비 2개(AI 1곳) · 가격 숫자 없음 1곳 · 공식 원자료 대조 0/13",
    );
  });

  it("지어낸 통계·퍼센트 없음 — X-ray 데이터 전체에 「%」·「호갱」 문구 0", () => {
    const dump = JSON.stringify(x);
    expect(dump).not.toContain("%");
    expect(dump).not.toContain("호갱");
  });

  it("같은 값이지만 막대 겹침 처리: Claude 는 프리미엄(180 이상)과 올수리(200~250)가 겹쳐 2레인 · 좌표는 0~250만 원/평 %", () => {
    const claude = row("Claude Haiku 5.5");
    expect(claude.lanes).toBe(2);
    const tier = (name: string) => claude.segments.find((s) => s.name === name)!;
    expect([tier("기본형").leftPct, tier("기본형").widthPct]).toEqual([20, 12]);
    expect([tier("프리미엄").leftPct, tier("프리미엄").widthPct]).toEqual([72, 28]);
    expect(tier("프리미엄").lane).toBe(0);
    expect(tier("올수리(턴키)").lane).toBe(1);
    const gpt = row("GPT-6 Luna");
    // 「평당 약 100만 원」 단일 값 — 최소 폭 1.2% 로 보이게
    expect(gpt.segments[0].widthPct).toBe(1.2);
    for (const m of x.models) {
      for (const s of m.segments) {
        expect(s.leftPct).toBeGreaterThanOrEqual(0);
        expect(s.leftPct + s.widthPct).toBeLessThanOrEqual(100.0001);
      }
    }
  });

  it("도우미 함수: 표기 정리 · 짧은 이름 · % 변환", () => {
    expect(cleanRawNumber("평당 120만 ~ 150만 원")).toBe("120만 ~ 150만 원");
    expect(cleanRawNumber("20평대 약 1,500만 \\~ 3,000만 원")).toBe("20평대 약 1,500만 ~ 3,000만 원");
    expect(xrayTierName("아파트 인테리어 기본형/가성비(올수리)")).toBe("기본형/가성비");
    expect(xrayTierName("아파트 인테리어 올수리(턴키)")).toBe("올수리(턴키)");
    expect(xrayShortName("Claude Haiku 5.5")).toBe("Claude");
    expect(xrayShortName("Gemini 3.5 Flash-Lite")).toBe("Gemini");
    expect(xrayShortName("GPT-6 Luna")).toBe("GPT-6");
    expect(xrayShortName("Google AI Overviews")).toBe("Google");
    expect(xrayShortName("Naver AI Briefing")).toBe("Naver Briefing");
    expect(xrayShortName("Naver AI Tab")).toBe("Naver Tab");
    expect(manwonShort(500000)).toBe("50만");
    expect(manwonShort(1900000)).toBe("190만");
    expect(xrayPct(0)).toBe(0);
    expect(xrayPct(1900000)).toBe(76);
    expect(xrayPct(2500000)).toBe(100);
    expect(xrayPct(9999999)).toBe(100);
    expect(xrayPct(-1)).toBe(0);
  });

  it("모델 6곳 모두 응답 길이(responseChars)가 기록돼 있고, 빈 입력이면 null", () => {
    expect(x.models.every((m) => m.responseChars > 0)).toBe(true);
    expect(x.models.map((m) => m.responseChars)).toEqual([1093, 1389, 1067, 2184, 668, 95]);
    expect(buildXray([])).toBeNull();
    const loaded = loadXray()!;
    expect(loaded.counts).toEqual(x.counts);
  });
});
