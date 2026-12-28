import { describe, it, expect } from "vitest";
import {
  buildAnalysis,
  buildFindings,
  buildLiveStats,
  buildQuestionExamples,
  buildWeeklySummary,
  nextMondayNineKst,
  shortMissingLabel,
} from "../src/lib/genrank-build";
import indexJson from "../src/data/public_index_v2_7.json";

const idx = indexJson as unknown as {
  claims: { questionSlug: string; questionText: string; missingConditions: string[]; citationStatus: string; officialSourceCheck: string; aiSurface: string; genrankQuestionUrl: string; tailPath: string; claimId: string }[];
  surface_names: string[];
  generated_for_week: string;
  weekly_tracking?: { week_count?: number };
};

function fakeProv(over: Record<string, unknown> = {}) {
  return {
    mode: "snapshot-fallback",
    reason: "test",
    apiBase: "https://www.genrank.com/api/v2",
    docsUrl: "https://www.genrank.com/api/v2/docs.md",
    endpoints: { runs: "/runs?language=ko&scope=national&weeks={weeks}", questionResults: "/questions/{slug}/results?language=ko&week={YYYY-MM-DD}" },
    fetchedAt: "2026-12-28 19:00:00 KST",
    calls: [],
    runs: null,
    runsWeeks: [],
    apiMeta: null,
    latestCompletedWeek: null,
    question: null,
    hashChecks: [],
    hashMatched: 0,
    hashCompared: 0,
    ...over,
  } as unknown as Parameters<typeof buildWeeklySummary>[0];
}

describe("첫 화면 분석 카드 — 이번 주 공개 숫자 86건 (실제 스냅샷 계산)", () => {
  it("4개 막대 수치가 색인 claim 필드 집계와 일치하고, 기준 주(2026-12-27)에서는 81/56/69/86 이다", () => {
    const claims = idx.claims;
    const total = claims.length;
    const a = buildAnalysis();
    expect(a.stats.totalClaims).toBe(total);
    expect(a.stats.questionCount).toBe(new Set(claims.map((c) => c.questionSlug)).size);
    expect(a.stats.surfaceCount).toBe(idx.surface_names.length);
    const by = Object.fromEntries(a.rows.map((r) => [r.key, r]));
    const expAsOf = claims.filter((c) => c.missingConditions.some((m) => m.startsWith("기준 시점"))).length;
    const expPop = claims.filter((c) => c.missingConditions.some((m) => m.startsWith("범위·모집단"))).length;
    const expAns = claims.filter((c) => c.citationStatus === "answer_level").length;
    const expOff = claims.filter((c) => c.officialSourceCheck === "not_performed").length;
    expect(by.as_of.count).toBe(expAsOf);
    expect(by.population.count).toBe(expPop);
    expect(by.citation.count).toBe(expAns);
    expect(by.official.count).toBe(expOff);
    for (const r of a.rows) {
      expect(r.total).toBe(total);
      expect(r.pct).toBe(Math.round((r.count / total) * 100));
      expect(r.warn.length).toBeGreaterThan(5);
    }
    // AI 답변 표면별 합 = 전체 claim
    expect(a.stats.surfaces.reduce((n, s) => n + s.count, 0)).toBe(total);
    expect(a.stats.surfaces.map((s) => s.name)).toEqual(idx.surface_names);
    // 기준 주 스냅샷(2026-12-27 · 1주)의 고정 수치 — 주간 갱신 E2E 에서는 값이 바뀌므로 기준 주에서만 고정
    if (idx.generated_for_week === "2026-12-27" && (idx.weekly_tracking?.week_count ?? 1) === 1) {
      expect(total).toBe(86);
      expect([by.as_of.count, by.population.count, by.citation.count, by.official.count]).toEqual([81, 56, 69, 86]);
      expect([by.as_of.pct, by.population.pct, by.citation.pct, by.official.pct]).toEqual([94, 65, 80, 100]);
      expect(a.stats.questionCount).toBe(7);
      expect(a.stats.surfaceCount).toBe(6);
    }
  });

  it("질문별 대표 사례 — 질문 수와 합이 색인과 같고, 각각 꼬리표 경로(/t/clm_…/)·GenRank 원문 링크·괄호 뗀 빠진 꼬리", () => {
    const ex = buildQuestionExamples();
    const slugs = new Set(idx.claims.map((c) => c.questionSlug));
    expect(ex).toHaveLength(slugs.size);
    expect(ex.reduce((n, e) => n + e.claimCount, 0)).toBe(idx.claims.length);
    for (const e of ex) {
      expect(e.rep.tailPath).toMatch(/^\/t\/clm_[0-9a-f]{12}\/$/);
      expect(e.genrankUrl).toMatch(/^https:\/\/www\.genrank\.com\/ko-kr\/q\//);
      for (const m of e.rep.missing) expect(m).not.toContain("(");
    }
    expect(shortMissingLabel("기준 시점(as_of)")).toBe("기준 시점");
    expect(shortMissingLabel("범위·모집단(population)")).toBe("범위·모집단");
    // 대표는 빠진 꼬리가 가장 많은 claim — 질문 안 최대 missing 수와 같아야 한다
    for (const e of ex) {
      const maxMissing = Math.max(...idx.claims.filter((c) => c.questionSlug === e.slug).map((c) => c.missingConditions.length));
      expect(e.rep.missing.length).toBe(maxMissing);
    }
  });

  it("주간 갱신 요약 — 스냅샷 기준(키 없는 빌드)은 기준 주 + 7일 예상, live 면 /runs 2주에서 이전 주를 찾는다", () => {
    const siteWeek = idx.generated_for_week;
    const d = (s: string, days: number) => new Date(new Date(`${s}T00:00:00Z`).getTime() + days * 86400000).toISOString().slice(0, 10);
    const nextWeek = d(siteWeek, 7);
    const prevWeek = d(siteWeek, -7);
    const fallback = buildWeeklySummary(fakeProv(), new Date("2026-12-28T10:17:00Z"));
    expect(fallback.mode).toBe("snapshot-fallback");
    expect(fallback.siteWeek).toBe(siteWeek);
    expect(fallback.nextWeek).toBe(nextWeek);
    expect(fallback.nextWeekIsEstimate).toBe(true);
    expect(fallback.liveCurrent).toBeNull();
    expect(fallback.livePrevious).toBeNull();
    expect(fallback.icsPath).toBe("/numtrail-weekly.ics");
    expect(fallback.nextReminder.date).toBe("2027-01-04");

    const live = buildWeeklySummary(
      fakeProv({
        mode: "live",
        latestCompletedWeek: siteWeek,
        runs: { week: siteWeek, status: "completed", questionsCompleted: 500, questionsTotal: 500, runId: "r1", completedAt: "2026-12-27T13:15:17Z" },
        runsWeeks: [
          { week: siteWeek, completed: true, status: "completed", questionsCompleted: 500, questionsTotal: 500, completedAt: "2026-12-27T13:15:17Z", completedRuns: 2, failedRuns: 1 },
          { week: prevWeek, completed: true, status: "completed", questionsCompleted: 2938, questionsTotal: 2938, completedAt: "2026-12-19T16:32:51Z", completedRuns: 1, failedRuns: 0 },
        ],
        apiMeta: { apiVersion: "v2", language: "ko", scope: "national", methodologyVersion: "7.3", generatedAt: "2026-12-28T09:35:23Z" },
      }),
      new Date("2026-12-28T10:17:00Z"),
    );
    expect(live.mode).toBe("live");
    expect(live.liveCurrent?.questionsCompleted).toBe(500);
    expect(live.livePrevious?.week).toBe(prevWeek);
    expect(live.livePrevious?.questionsTotal).toBe(2938);
    expect(live.liveWeeksObserved).toEqual([siteWeek, prevWeek]);
    expect(live.nextWeek).toBe(nextWeek);
    expect(live.nextWeekIsEstimate).toBe(false);
  });

  it("nextMondayNineKst — 다음 월요일 09:00 KST (월요일 9시 이전이면 같은 날, 지나면 다음 주)", () => {
    expect(nextMondayNineKst(new Date("2026-12-28T10:17:00Z")).date).toBe("2027-01-04");
    expect(nextMondayNineKst(new Date("2026-12-27T23:00:00Z")).date).toBe("2026-12-28"); // 일요일 10:00 KST → 다음 날 월요일
    expect(nextMondayNineKst(new Date("2026-12-27T23:59:00Z")).date).toBe("2026-12-28"); // 월요일 08:59 KST → 같은 날 09:00
    expect(nextMondayNineKst(new Date("2026-12-28T00:30:00Z")).date).toBe("2027-01-04"); // 월요일 09:30 KST → 이미 지남
  });

  it("buildLiveStats — 키 없는 빌드는 API 값(null)을 지어내지 않는다", () => {
    const s = buildLiveStats(fakeProv());
    expect(s.mode).toBe("snapshot-fallback");
    expect(s.questionResponseCount).toBeNull();
    expect(s.currentWeekQuestionsCompleted).toBeNull();
  });

  it("데이터 옆 GenRank.com 링크 — 막대 4개·발견 카드 4개·공개 숫자 86건의 출처 질문 URL 이 모두 GenRank.com 질문 페이지다", () => {
    const a = buildAnalysis();
    const urlRe = /^https:\/\/www\.genrank\.com\/ko-kr\/q\/[a-z0-9-]+$/;
    expect(a.stats.genrankSiteUrl).toBe("https://www.genrank.com/");
    expect(a.stats.topQuestion.url).toMatch(urlRe);
    expect(a.stats.topQuestion.total).toBe(idx.claims.filter((c) => c.questionSlug === a.stats.topQuestion.slug).length);
    expect(a.stats.topQuestion.count).toBe(a.stats.topQuestion.total);
    expect(a.stats.topQuestion.count).toBe(Math.max(...idx.claims.reduce((m, c) => { m.set(c.questionSlug, (m.get(c.questionSlug) ?? 0) + 1); return m; }, new Map<string, number>()).values()));
    const slugs = new Set(idx.claims.map((c) => c.questionSlug));
    for (const r of a.rows) {
      expect(r.sourceQuestion.url).toMatch(urlRe);
      expect(slugs.has(r.sourceQuestion.slug)).toBe(true);
      expect(r.sourceQuestion.count).toBeGreaterThan(0);
      expect(r.sourceQuestion.count).toBeLessThanOrEqual(r.count);
      expect(r.sourceQuestion.total).toBe(idx.claims.filter((c) => c.questionSlug === r.sourceQuestion.slug).length);
    }
    const findings = buildFindings();
    expect(findings).toHaveLength(4);
    for (const f of findings) {
      expect(f.sourceQuestion.url).toMatch(urlRe);
      expect(f.sourceQuestion.count).toBeGreaterThan(0);
    }
    // 첫 발견(기준 시점 미복원)의 원문 질문은 그 조건이 가장 많은 질문이고, count 는 그 질문 안에서의 해당 숫자 수다
    const asOfInTop = idx.claims.filter(
      (c) => c.questionSlug === findings[0].sourceQuestion.slug && c.missingConditions.some((m) => m.startsWith("기준 시점")),
    ).length;
    expect(findings[0].sourceQuestion.count).toBe(asOfInTop);
    expect(asOfInTop).toBeGreaterThan(0);
    expect(asOfInTop).toBeLessThanOrEqual(findings[0].sourceQuestion.total);
  });
});
