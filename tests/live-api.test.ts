import { describe, expect, it } from "vitest";
import publicIndex from "@/data/public_index_v2_7.json";
import type { PublicIndex } from "@/lib/schema";
import {
  claimNumbers,
  claimPresentInResponse,
  genrankLiveResultsUrl,
  genrankRelayUrl,
  liveBadgeSnapshot,
  liveCheckNote,
  LIVE_BADGE_LIVE,
  normalizeForMatch,
  runLiveCheck,
  summarizeLiveResults,
  type LiveClaimCheck,
} from "@/lib/live-api";

const index = publicIndex as unknown as PublicIndex;

const interiorClaims: LiveClaimCheck[] = index.claims
  .filter((c) => c.unitDenominator === "원/평" && c.questionSlug === "home-remodeling-transactional-apartment")
  .map((c) => ({ claimId: c.claimId, modelId: c.modelId, rawNumber: c.rawNumber }));

const models = Array.from(new Set(interiorClaims.map((c) => c.modelId)));

function liveJson(opts: { mutate?: (t: string, modelId: string) => string } = {}) {
  const responses = models.map((modelId) => {
    const raw = interiorClaims
      .filter((c) => c.modelId === modelId)
      .map((c) => c.rawNumber)
      .join(" · ");
    const body = opts.mutate ? opts.mutate(raw, modelId) : raw;
    return { model_id: modelId, status: "ok", measured_at: "2026-12-26T15:26:47.373Z", response_text: `답변: ${body}` };
  });
  return {
    week_start: "2026-12-27",
    methodology_version: "7.3",
    question: { slug: "home-remodeling-transactional-apartment", text: "아파트 인테리어 평당 단가 합리적인 업체 추천해 줘" },
    responses,
  };
}

describe("v6 런타임 API 대조 — 정규화·숫자 추출", () => {
  it("공백·평당·약·물결표 종류를 지워 비교한다", () => {
    expect(normalizeForMatch("평당 120만 ~ 150만 원")).toBe("120만~150만원");
    expect(normalizeForMatch("약 85.8㎡")).toBe("85.8㎡");
    expect(claimNumbers("평당 120만 ~ 150만 원")).toEqual(["120", "150"]);
    expect(claimNumbers("50~80만 원")).toEqual(["50", "80"]);
    expect(claimNumbers("평당 약 100만 원")).toEqual(["100"]);
    expect(claimNumbers("숫자 없음")).toEqual([]);
  });

  it("스냅샷 숫자가 응답 문장에 있으면 참 — 공백·「평당」·범위 표기가 달라도 찾는다", () => {
    expect(claimPresentInResponse("50~80만 원", "기본형 50~80만 원, 중급형 80~120만 원")).toBe(true);
    expect(claimPresentInResponse("평당 120만 ~ 150만 원", "평당 120만~150만 원 수준입니다")).toBe(true);
    expect(claimPresentInResponse("평당 약 100만 원", "32평 베이직은 평당 약 100만 원 정도")).toBe(true);
    expect(claimPresentInResponse("150만 ~ 200만 원", "150만 원대 중반")).toBe(false);
    expect(claimPresentInResponse("50~80만 원", "60~90만 원")).toBe(false);
  });
});

describe("v6 summarizeLiveResults — 응답 JSON 을 스냅샷과 대조", () => {
  it("13개 숫자가 모두 응답에 그대로 있으면 matchedClaims 13/13 · 바뀐 숫자 0건", () => {
    const s = summarizeLiveResults(liveJson(), interiorClaims);
    expect(s).not.toBeNull();
    expect(s!.week).toBe("2026-12-27");
    expect(s!.methodologyVersion).toBe("7.3");
    expect(s!.responseCount).toBe(4);
    expect(s!.okCount).toBe(4);
    expect(s!.totalClaims).toBe(13);
    expect(s!.matchedClaims).toBe(13);
    expect(s!.changedClaimCount).toBe(0);
    expect(s!.questionText).toContain("아파트 인테리어");
  });

  it("한 모델 숫자가 바뀌면 그 claim 들이 changedClaims 로 잡힌다", () => {
    const s = summarizeLiveResults(
      liveJson({
        mutate: (t, modelId) => (modelId === "anthropic/claude-haiku-5.5" ? t.replace("50~80만 원", "60~90만 원") : t),
      }),
      interiorClaims,
    );
    expect(s).not.toBeNull();
    expect(s!.matchedClaims).toBe(12);
    expect(s!.changedClaimCount).toBe(1);
    expect(s!.changedClaims[0].rawNumber).toBe("50~80만 원");
    expect(s!.changedClaims[0].modelId).toBe("anthropic/claude-haiku-5.5");
  });

  it("응답 형식이 어긋나면 null · 응답이 비면 responseCount 0", () => {
    expect(summarizeLiveResults(null, interiorClaims)).toBeNull();
    expect(summarizeLiveResults({}, interiorClaims)).toBeNull();
    expect(summarizeLiveResults({ responses: "nope" }, interiorClaims)).toBeNull();
    const empty = summarizeLiveResults({ week_start: "2026-12-27", responses: [] }, interiorClaims);
    expect(empty!.responseCount).toBe(0);
    expect(empty!.matchedClaims).toBe(0);
  });
});

describe("v6 runLiveCheck — 실행 중 클라이언트 호출 → 실시간 / 스냅샷 폴백", () => {
  const week = "2026-12-27";

  it("직접 호출 URL 은 공개 API 경로(키 없음) · Authorization 헤더를 보내지 않는다 · CORS 허용 응답이면 실시간", async () => {
    expect(genrankLiveResultsUrl("home-remodeling-transactional-apartment", week)).toBe(
      "https://www.genrank.com/api/v2/questions/home-remodeling-transactional-apartment/results?language=ko&week=2026-12-27",
    );
    expect(genrankRelayUrl("https://relay.example/", "s", week)).toBe("https://relay.example/questions/s/results?language=ko&week=2026-12-27");
    let seenUrl = "";
    let seenInit: RequestInit | undefined;
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      seenUrl = String(url);
      seenInit = init;
      // 공개 API 가 CORS 를 허용해 응답을 읽을 수 있는 경우를 흉내 낸다
      return { ok: true, status: 200, type: "cors", json: async () => liveJson() } as unknown as Response;
    }) as unknown as typeof fetch;
    const r = await runLiveCheck({ week, claims: interiorClaims, fetchImpl, relayUrl: "" });
    expect(seenUrl).toContain("https://www.genrank.com/api/v2/questions/");
    expect(seenUrl).toContain("week=2026-12-27");
    expect(seenInit?.mode).toBe("no-cors");
    const headers = (seenInit?.headers || {}) as Record<string, string>;
    expect(Object.keys(headers).map((k) => k.toLowerCase())).not.toContain("authorization");
    expect(seenInit?.credentials).toBe("omit");
    expect(r.state).toBe("live");
    expect(r.badge).toBe(LIVE_BADGE_LIVE);
    expect(r.via).toBe("direct");
    expect(r.httpStatus).toBe(200);
    expect(r.summary?.matchedClaims).toBe(13);
    expect(r.reason).toBe("");
  });

  it("GenRank API 실제처럼 no-cors opaque 응답이 오면(읽기 불가) 스냅샷 폴백 + 사유", async () => {
    let seenInit: RequestInit | undefined;
    const fetchImpl = (async (_url: string, init?: RequestInit) => {
      seenInit = init;
      return { ok: false, status: 0, type: "opaque" } as unknown as Response;
    }) as unknown as typeof fetch;
    const r = await runLiveCheck({ week, claims: interiorClaims, fetchImpl, relayUrl: "" });
    expect(seenInit?.mode).toBe("no-cors");
    expect(r.state).toBe("snapshot");
    expect(r.badge).toBe("스냅샷(2026-12-27)");
    expect(r.reason).toContain("응답을 읽을 수 없음");
    expect(liveCheckNote(r, week)).toContain("스냅샷(2026-12-27)");
  });

  it("릴레이 URL 을 주면 그 서버 경로로 같은 API 경로를 부른다(키는 서버에만)", async () => {
    let seenUrl = "";
    const fetchImpl = (async (url: string) => {
      seenUrl = String(url);
      return { ok: true, status: 200, json: async () => liveJson() } as unknown as Response;
    }) as unknown as typeof fetch;
    const r = await runLiveCheck({ week, claims: interiorClaims, fetchImpl, relayUrl: "https://relay.example" });
    expect(seenUrl).toBe("https://relay.example/questions/home-remodeling-transactional-apartment/results?language=ko&week=2026-12-27");
    expect(r.state).toBe("live");
    expect(r.via).toBe("relay");
  });

  it("HTTP 401(키 필요)이면 스냅샷 배지 + 사유를 남긴다", async () => {
    const fetchImpl = (async () =>
      ({ ok: false, status: 401, type: "cors", json: async () => ({ code: "UNAUTHORIZED" }) }) as unknown as Response) as unknown as typeof fetch;
    const r = await runLiveCheck({ week, claims: interiorClaims, fetchImpl, relayUrl: "https://relay.example" });
    expect(r.state).toBe("snapshot");
    expect(r.badge).toBe(liveBadgeSnapshot(week));
    expect(r.badge).toBe("스냅샷(2026-12-27)");
    expect(r.httpStatus).toBe(401);
    expect(r.reason).toContain("HTTP 401");
    expect(r.summary).toBeNull();
    expect(liveCheckNote(r, week)).toContain("스냅샷(2026-12-27)");
  });

  it("네트워크 차단(throw)이면 스냅샷 배지 + 차단 사유", async () => {
    const fetchImpl = (async () => {
      throw new TypeError("Failed to fetch");
    }) as unknown as typeof fetch;
    const r = await runLiveCheck({ week, claims: interiorClaims, fetchImpl, relayUrl: "" });
    expect(r.state).toBe("snapshot");
    expect(r.badge).toBe("스냅샷(2026-12-27)");
    expect(r.reason).toContain("네트워크 차단");
    expect(liveCheckNote(r, week)).toContain("스냅샷(2026-12-27)");
  });

  it("응답 0개(빈 결과)이면 실시간으로 표시하지 않고 스냅샷 폴백", async () => {
    const fetchImpl = (async () =>
      ({ ok: true, status: 200, type: "cors", json: async () => ({ week_start: "2026-12-27", responses: [] }) }) as unknown as Response) as unknown as typeof fetch;
    const r = await runLiveCheck({ week, claims: interiorClaims, fetchImpl, relayUrl: "https://relay.example" });
    expect(r.state).toBe("snapshot");
    expect(r.reason).toContain("응답 0개");
  });

  it("실시간 상태 문구 — 응답 수·정상 수·스냅샷 숫자 유지 수·바뀐 숫자 수", async () => {
    const fetchImpl = (async () =>
      ({
        ok: true,
        status: 200,
        type: "cors",
        json: async () => liveJson({ mutate: (t, m) => (m === "openai/gpt-6-luna" ? t.replace("100만 원", "110만 원") : t) }),
      }) as unknown as Response) as unknown as typeof fetch;
    const r = await runLiveCheck({ week, claims: interiorClaims, fetchImpl, relayUrl: "https://relay.example" });
    expect(r.state).toBe("live");
    const note = liveCheckNote(r, week);
    expect(note).toContain("실행 중에 확인");
    expect(note).toContain("12/13");
    expect(note).toContain("바뀐 숫자 1건");
  });
});
