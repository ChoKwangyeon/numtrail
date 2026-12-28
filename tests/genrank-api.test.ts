import { describe, it, expect } from "vitest";
import {
  GENRANK_API_BASE_DEFAULT,
  GENRANK_API_DOCS_URL,
  addDaysIso,
  collectBuildProvenance,
  createGenrankClient,
  genrankApiBase,
  genrankQuestionPageUrl,
  genrankQuestionResultsPath,
  genrankRunsPath,
  latestCompletedWeek,
  pickCompletedRun,
  sha256Hex,
  summarizeRunsWeeks,
} from "../genrank-api.mjs";

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (name: string) => headers[name.toLowerCase()] ?? null,
    },
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

describe("GenRank.com API v2 클라이언트 (저장소 루트 genrank-api.mjs)", () => {
  it("기본 base 와 엔드포인트 경로 — /runs · /questions/{slug}/results", () => {
    expect(GENRANK_API_BASE_DEFAULT).toBe("https://www.genrank.com/api/v2");
    expect(genrankApiBase({})).toBe("https://www.genrank.com/api/v2");
    expect(genrankApiBase({ GENRANK_API_BASE: "https://www.genrank.com/api/v2/" })).toBe("https://www.genrank.com/api/v2");
    expect(genrankRunsPath({ weeks: 2 })).toBe("/runs?language=ko&scope=national&weeks=2");
    expect(genrankRunsPath({ weeks: 4 })).toBe("/runs?language=ko&scope=national&weeks=4");
    expect(genrankQuestionResultsPath("tires-offer-value-price-ko", "2026-12-27")).toBe(
      "/questions/tires-offer-value-price-ko/results?language=ko&week=2026-12-27",
    );
    expect(genrankQuestionResultsPath("a b", "2026-12-27")).toBe("/questions/a%20b/results?language=ko&week=2026-12-27");
    expect(genrankQuestionPageUrl("tires-offer-value-price-ko")).toBe(
      "https://www.genrank.com/ko-kr/q/tires-offer-value-price-ko",
    );
    expect(GENRANK_API_DOCS_URL).toBe("https://www.genrank.com/api/v2/docs.md");
  });

  it("sha256Hex 는 응답 텍스트 해시를 hex 로 돌려준다", () => {
    expect(sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("Authorization: Bearer 헤더로 base+path 를 호출하고 quota 헤더를 읽는다", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetchImpl = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return jsonResponse({ runs: [] }, 200, { "x-quota-remaining": "87", "x-quota-limit": "100" });
    }) as unknown as typeof fetch;
    const client = createGenrankClient({ key: "test-key", fetchImpl, minGapMs: 0 });
    const r = await client.runs(2);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://www.genrank.com/api/v2/runs?language=ko&scope=national&weeks=2");
    expect((calls[0].init.headers as Record<string, string>).Authorization).toBe("Bearer test-key");
    expect(r.quota.remainingDay).toBe(87);
    expect(r.quota.limitDay).toBe(100);
    expect(client.callCount).toBe(1);

    await client.questionResults("tires-offer-value-price-ko", "2026-12-27");
    expect(calls[1].url).toBe(
      "https://www.genrank.com/api/v2/questions/tires-offer-value-price-ko/results?language=ko&week=2026-12-27",
    );
  });

  it("키가 없으면 호출하지 않고 오류를 낸다", async () => {
    const client = createGenrankClient({ key: "", fetchImpl: (async () => jsonResponse({})) as unknown as typeof fetch, minGapMs: 0 });
    await expect(client.runs(2)).rejects.toThrow(/GENRANK_KEY/);
  });

  it("429 는 Retry-After(초)만큼 기다렸다 다시 시도한다", async () => {
    let n = 0;
    const sleeps: number[] = [];
    const fetchImpl = (async () => {
      n += 1;
      if (n === 1) return jsonResponse({ error: "rate" }, 429, { "retry-after": "2" });
      return jsonResponse({ runs: [{ week_start: "2026-12-27", status: "completed" }] });
    }) as unknown as typeof fetch;
    const client = createGenrankClient({
      key: "k",
      fetchImpl,
      minGapMs: 0,
      tries: 3,
      sleep: async (ms: number) => {
        sleeps.push(ms);
      },
    });
    const r = await client.runs(2);
    expect(n).toBe(2);
    expect(sleeps).toContain(2000);
    expect(r.json.runs[0].status).toBe("completed");
  });

  it("5xx 가 계속되면 tries 후 GenrankApiError 를 던진다", async () => {
    let n = 0;
    const fetchImpl = (async () => {
      n += 1;
      return jsonResponse({ error: "down" }, 503);
    }) as unknown as typeof fetch;
    const client = createGenrankClient({ key: "k", fetchImpl, minGapMs: 0, tries: 2, sleep: async () => {} });
    await expect(client.runs(2)).rejects.toThrow(/HTTP 503/);
    expect(n).toBe(2);
  });

  it("pickCompletedRun — 같은 주에 failed 실행이 먼저 있어도 완료된 실행을 고른다", () => {
    const runs = {
      runs: [
        { week_start: "2026-12-27", status: "failed", questions_total: 3 },
        { week_start: "2026-12-27", status: "completed", questions_total: 500, questions_completed: 500 },
        { week_start: "2026-12-20", status: "completed" },
      ],
    };
    const run = pickCompletedRun(runs, "2026-12-27");
    expect(run?.status).toBe("completed");
    expect(run?.questions_completed).toBe(500);
    expect(pickCompletedRun(runs, "2027-01-03")).toBeNull();
    expect(latestCompletedWeek(runs)).toBe("2026-12-27");
  });

  it("collectBuildProvenance — 키가 없으면 snapshot-fallback 을 돌려주고 호출 0회", async () => {
    const p = await collectBuildProvenance({ env: {}, siteWeek: "2026-12-27", questionSlug: "tires-offer-value-price-ko" });
    expect(p.mode).toBe("snapshot-fallback");
    expect(p.reason).toContain("GENRANK_KEY");
    expect(p.calls).toHaveLength(0);
    expect(p.apiBase).toBe("https://www.genrank.com/api/v2");
  });

  it("collectBuildProvenance — 빌드 시 /runs 와 /questions/{slug}/results 를 호출해 응답 해시를 대조하고, 응답 원문·키는 내보내지 않는다", async () => {
    const secretText = "가성비 타이어로 금호 솔루스 TA21은 94,000원 수준입니다.";
    const secretHash = sha256Hex(secretText);
    const urls: string[] = [];
    const fetchImpl = (async (url: string) => {
      urls.push(url);
      if (url.includes("/runs")) {
        return jsonResponse(
          {
            runs: [
              { week_start: "2026-12-27", status: "failed", questions_total: 3 },
              {
                week_start: "2026-12-27",
                status: "completed",
                questions_total: 500,
                questions_completed: 500,
                id: "run-1",
              },
            ],
          },
          200,
          { "x-quota-remaining": "95", "x-quota-limit": "100" },
        );
      }
      return jsonResponse({
        week_start: "2026-12-27",
        methodology_version: "7.3",
        question: { slug: "tires-offer-value-price-ko", text: "가성비 좋은 타이어는?" },
        responses: [
          { model_id: "model-a", status: "ok", measured_at: "2026-12-26T15:22:40Z", response_text: secretText },
          { model_id: "model-b", status: "ok", measured_at: "2026-12-26T15:22:40Z", response_text: "다른 답변" },
        ],
      });
    }) as unknown as typeof fetch;

    const p = await collectBuildProvenance({
      key: "super-secret-key",
      fetchImpl,
      siteWeek: "2026-12-27",
      questionSlug: "tires-offer-value-price-ko",
      snapshotHashes: { "model-a": secretHash },
      minGapMs: 0,
    });
    expect(p.mode).toBe("live");
    expect(urls).toEqual([
      "https://www.genrank.com/api/v2/runs?language=ko&scope=national&weeks=2",
      "https://www.genrank.com/api/v2/questions/tires-offer-value-price-ko/results?language=ko&week=2026-12-27",
    ]);
    expect(p.calls).toHaveLength(2);
    expect(p.calls[0].status).toBe(200);
    expect(p.runs?.status).toBe("completed");
    expect(p.runs?.questionsCompleted).toBe(500);
    expect(p.question?.text).toBe("가성비 좋은 타이어는?");
    expect(p.question?.methodologyVersion).toBe("7.3");
    expect(p.hashCompared).toBe(1);
    expect(p.hashMatched).toBe(1);
    expect(p.hashChecks[0].responseSha256).toBe(secretHash);
    const serialized = JSON.stringify(p);
    expect(serialized).not.toContain(secretText);
    expect(serialized).not.toContain("super-secret-key");
  });

  it("collectBuildProvenance — API 가 실패하면 snapshot-fallback 으로 돌려주고 빌드를 멈추지 않는다", async () => {
    const fetchImpl = (async () => jsonResponse({ error: "unauthorized", code: "UNAUTHORIZED" }, 401)) as unknown as typeof fetch;
    const p = await collectBuildProvenance({
      key: "bad-key",
      fetchImpl,
      siteWeek: "2026-12-27",
      questionSlug: "tires-offer-value-price-ko",
      minGapMs: 0,
    });
    expect(p.mode).toBe("snapshot-fallback");
    expect(p.reason).toContain("401");
    expect(p.runsWeeks).toEqual([]);
    expect(p.apiMeta).toBeNull();
  });

  it("summarizeRunsWeeks — /runs 2주 응답을 주별로 묶고, 같은 주의 failed 실행 뒤에 completed 실행이 있으면 completed 를 고른다", () => {
    const weeks = summarizeRunsWeeks({
      runs: [
        { week_start: "2026-12-27", status: "failed", questions_total: 3, questions_completed: 0 },
        { week_start: "2026-12-27", status: "completed", questions_total: 500, questions_completed: 500, completed_at: "2026-12-27T13:15:17Z" },
        { week_start: "2026-12-27", status: "completed", questions_total: 2939, questions_completed: 2939, completed_at: "2026-12-26T16:29:18Z" },
        { week_start: "2026-12-20", status: "completed", questions_total: 2938, questions_completed: 2938, completed_at: "2026-12-19T16:32:51Z" },
      ],
    });
    expect(weeks.map((w) => w.week)).toEqual(["2026-12-27", "2026-12-20"]);
    expect(weeks[0].completed).toBe(true);
    expect(weeks[0].completedRuns).toBe(2);
    expect(weeks[0].failedRuns).toBe(1);
    expect(weeks[0].questionsCompleted).toBe(500);
    expect(weeks[0].questionsTotal).toBe(500);
    expect(weeks[1].completed).toBe(true);
    expect(weeks[1].questionsTotal).toBe(2938);
  });

  it("addDaysIso — 날짜에 일수를 더한다(월 경계·연 경계)", () => {
    expect(addDaysIso("2026-12-27", 7)).toBe("2027-01-03");
    expect(addDaysIso("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysIso("2026-02-27", 3)).toBe("2026-03-02");
    expect(addDaysIso("", 7)).toBeNull();
  });

  it("collectBuildProvenance — /runs 응답의 주별 기록·meta 와 질문 응답 모델 수를 함께 담는다(응답 원문·키 없음)", async () => {
    const fetchImpl = (async (url: string) => {
      if (url.includes("/runs")) {
        return jsonResponse({
          meta: { api_version: "v2", language: "ko", scope: "national", methodology_version: "7.3", generated_at: "2026-12-28T09:35:23Z" },
          runs: [
            { week_start: "2026-12-27", status: "completed", questions_total: 500, questions_completed: 500, completed_at: "2026-12-27T13:15:17Z" },
            { week_start: "2026-12-20", status: "completed", questions_total: 2938, questions_completed: 2938, completed_at: "2026-12-19T16:32:51Z" },
          ],
        });
      }
      return jsonResponse({
        week_start: "2026-12-27",
        methodology_version: "7.3",
        question: { slug: "tires-offer-value-price-ko", text: "가성비 좋은 타이어는?" },
        responses: [
          { model_id: "m1", status: "ok", response_text: "a" },
          { model_id: "m2", status: "ok", response_text: "b" },
          { model_id: "m3", status: "failed", response_text: "" },
        ],
      });
    }) as unknown as typeof fetch;
    const p = await collectBuildProvenance({
      key: "k",
      fetchImpl,
      siteWeek: "2026-12-27",
      questionSlug: "tires-offer-value-price-ko",
      snapshotHashes: {},
      minGapMs: 0,
    });
    expect(p.mode).toBe("live");
    expect(p.runsWeeks.map((w) => w.week)).toEqual(["2026-12-27", "2026-12-20"]);
    expect(p.apiMeta?.apiVersion).toBe("v2");
    expect(p.apiMeta?.methodologyVersion).toBe("7.3");
    expect(p.question?.responseCount).toBe(3);
    expect(p.question?.responseModelCount).toBe(3);
    expect(p.question?.responseOkCount).toBe(2);
    expect(p.latestCompletedWeek).toBe("2026-12-27");
  });
});
