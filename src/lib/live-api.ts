/**
 * v6 (2027-01-02) — 실행 중(런타임) GenRank.com 공개 API 확인 경로 + 스냅샷 폴백
 *
 * GenRank.com API v2 문서(https://www.genrank.com/api/v2/docs.md)는 이렇게 안내합니다.
 *   - 모든 경로는 `Authorization: Bearer <key>` 가 필요합니다(키 없이 부르면 HTTP 401).
 *   - "Call the API from a server. There are no CORS headers, so a browser cannot call it directly,
 *      and a key placed in a page would be public."
 *
 * 그래서 이 앱은 **키를 브라우저에 넣지 않습니다.** 대신 두 경로를 같은 코드로 시도합니다.
 *   1) 직접 호출(기본): 브라우저에서 공개 API 주소
 *        GET https://www.genrank.com/api/v2/questions/home-remodeling-transactional-apartment/results?language=ko&week={측정 주}
 *      를 Authorization 헤더 없이(키 0) 직접 부릅니다. 키가 필요하거나 CORS 가 막으면 실패합니다.
 *   2) 릴레이 호출(선택): 빌드 env NEXT_PUBLIC_GENRANK_RELAY 에 서버 릴레이 주소를 넣으면
 *      클라이언트가 그 서버(키는 서버에만 있음)를 통해 **같은 API 응답**을 실행 중에 받아 옵니다.
 *      (샘플 릴레이: server/genrank-relay.mjs — 환경변수 GENRANK_KEY 는 서버에만)
 *   - 응답을 읽을 수 있으면(릴레이 경유, 또는 공개 API 가 CORS 를 허용할 때) response_text 로 스냅샷 claim 숫자를 대조해
 *     "기준 시점(스냅샷) 대비 가격 변화"를 계산합니다. 하나라도 바뀌면 changedClaimCount 로 표시합니다.
 *   - GenRank API v2 는 CORS 헤더가 없어(문서: "a browser cannot call it directly") 브라우저에 「no-cors」 프로브로만 닿습니다.
 *     no-cors 응답은 내용을 읽을 수 없는 opaque 라서, 직접 호출 경로는 **요청은 실제로 보내되 대조는 못 하므로** 스냅샷으로 폴백합니다.
 *   - 실패(401 · CORS 로 응답 읽기 불가 · 타임아웃 · 형식 오류)하면 **빌드 스냅샷으로 폴백**하고 배지를
 *        실시간                     ← 응답으로 대조 성공(릴레이 · CORS 허용 시)
 *        스냅샷(YYYY-MM-DD)         ← 빌드 스냅샷 사용(실패 사유를 함께 표시)
 *     로 보여 줍니다. (직접 cors 요청은 브라우저 콘솔에 CORS 오류를 남기므로 no-cors 프로브를 쓴다.)
 *
 * 순수 함수(요약·대조·상태 문구)와 fetch 한 곳(runLiveCheck)만 둔다 — 단위 테스트 tests/live-api.test.ts.
 * 주의: 응답 원문(response_text)은 화면·저장소에 남기지 않고, 대조 결과(개수·차이 여부)만 쓴다.
 */

export const GENRANK_LIVE_API_BASE = "https://www.genrank.com/api/v2";
export const GENRANK_LIVE_QUESTION_SLUG = "home-remodeling-transactional-apartment";
export const GENRANK_API_DOCS_URL = "https://www.genrank.com/api/v2/docs.md";
/** 실시간 확인 제한 시간(ms) — 넘으면 중단하고 스냅샷 배지 유지 */
export const LIVE_CHECK_TIMEOUT_MS = 4000;
/** 선택: 서버 릴레이 주소(빌드 때 NEXT_PUBLIC_GENRANK_RELAY 로 넣는다 — 키는 서버에만) */
export const GENRANK_RELAY_URL: string = (process.env.NEXT_PUBLIC_GENRANK_RELAY || "").trim().replace(/\/+$/, "");

export const LIVE_BADGE_LIVE = "실시간";
export function liveBadgeSnapshot(week: string): string {
  return `스냅샷(${week})`;
}

/** 직접 호출하는 공개 API 경로(키 없음) — 화면·README·테스트가 같은 문자열을 쓴다 */
export function genrankLiveResultsPath(slug: string, week: string): string {
  return `/questions/${slug}/results?language=ko&week=${encodeURIComponent(week)}`;
}
export function genrankLiveResultsUrl(slug: string, week: string, base: string = GENRANK_LIVE_API_BASE): string {
  return `${base.replace(/\/+$/, "")}${genrankLiveResultsPath(slug, week)}`;
}
/** 릴레이(서버)는 같은 경로를 그대로 중계한다: {릴레이 주소}/questions/{slug}/results?language=ko&week=... */
export function genrankRelayUrl(relayBase: string, slug: string, week: string): string {
  return `${relayBase.replace(/\/+$/, "")}${genrankLiveResultsPath(slug, week)}`;
}

/* ── 응답 대조(순수 함수) ──────────────────────────────────────────────── */

export interface LiveClaimCheck {
  claimId: string;
  modelId: string;
  rawNumber: string;
}

export interface LiveChangedClaim {
  claimId: string;
  modelId: string;
  rawNumber: string;
}

export interface LiveCheckSummary {
  week: string | null;
  methodologyVersion: string | null;
  questionText: string | null;
  responseCount: number;
  okCount: number;
  modelIds: string[];
  /** 스냅샷 숫자가 라이브 응답에 그대로 있던 claim 수 */
  matchedClaims: number;
  /** 대조한 스냅샷 claim 수 */
  totalClaims: number;
  /** 라이브 응답에서 찾지 못한(=숫자가 바뀌었거나 응답이 없는) claim */
  changedClaims: LiveChangedClaim[];
  changedClaimCount: number;
}

/** 대조용 정규화 — 공백·「평당」 접두어·물결표/하이픈 종류·「약」을 지운다 */
export function normalizeForMatch(text: string): string {
  return String(text ?? "")
    .replace(/\s+/g, "")
    .replace(/[~∼～\-–—]/g, "~")
    .replace(/평당/g, "")
    .replace(/약/g, "");
}

/** rawNumber 에서 숫자 묶음만 뽑는다(예: "평당 120만 ~ 150만 원" → ["120","150"]) */
export function claimNumbers(rawNumber: string): string[] {
  const s = normalizeForMatch(rawNumber);
  const out: string[] = [];
  const re = /\d+(?:\.\d+)?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s)) !== null) out.push(m[0]);
  return out;
}

/**
 * 스냅샷 숫자(rawNumber)가 라이브 응답 문장에 그대로 있는지 본다.
 * - 숫자 묶음을 응답 정규화 문자열에서 순서대로 찾는다(범위면 두 숫자가 24자 안에 이어져야 한다).
 * - 예: "50~80만 원" → "50~80만" 이 응답에 있어야 참. "평당 120만 ~ 150만 원" → "120만~150만".
 */
export function claimPresentInResponse(rawNumber: string, responseText: string): boolean {
  const nums = claimNumbers(rawNumber);
  if (nums.length === 0) return false;
  const hay = normalizeForMatch(responseText);
  let from = 0;
  for (let i = 0; i < nums.length; i++) {
    const n = nums[i];
    const re = new RegExp(`${n.replace(".", "\\.")}만?`, "g");
    re.lastIndex = from;
    const m = re.exec(hay);
    if (!m) return false;
    if (i > 0 && m.index - from > 24) return false;
    from = m.index + m[0].length;
  }
  return true;
}

interface RawResponseLike {
  model_id?: unknown;
  status?: unknown;
  response_text?: unknown;
}

/** API 응답 JSON 을 대조 요약으로 바꾼다 — 형식이 어긋나면 null(→ 스냅샷 폴백) */
export function summarizeLiveResults(json: unknown, claims: LiveClaimCheck[]): LiveCheckSummary | null {
  if (!json || typeof json !== "object") return null;
  const root = json as Record<string, unknown>;
  const responsesRaw = root.responses;
  if (!Array.isArray(responsesRaw)) return null;
  const responses = responsesRaw as RawResponseLike[];
  const byModel = new Map<string, RawResponseLike[]>();
  for (const r of responses) {
    const id = typeof r?.model_id === "string" ? r.model_id : "";
    if (!id) continue;
    const list = byModel.get(id) ?? [];
    list.push(r);
    byModel.set(id, list);
  }
  const textFor = (modelId: string): string => {
    const list = byModel.get(modelId) ?? [];
    // 정상(status ok/없음) 응답을 먼저, 없으면 첫 응답
    const ok = list.find((r) => !r.status || String(r.status).toLowerCase() === "ok") ?? list[0];
    return ok && typeof ok.response_text === "string" ? ok.response_text : "";
  };
  const okCount = responses.filter((r) => !r.status || String(r.status).toLowerCase() === "ok").length;

  let matchedClaims = 0;
  const changedClaims: LiveChangedClaim[] = [];
  for (const c of claims) {
    const text = textFor(c.modelId);
    if (text && claimPresentInResponse(c.rawNumber, text)) matchedClaims += 1;
    else changedClaims.push({ claimId: c.claimId, modelId: c.modelId, rawNumber: c.rawNumber });
  }

  const q = (root.question && typeof root.question === "object" ? (root.question as Record<string, unknown>) : {}) as Record<string, unknown>;
  return {
    week: typeof root.week_start === "string" ? root.week_start : null,
    methodologyVersion: typeof root.methodology_version === "string" ? root.methodology_version : null,
    questionText: typeof q.text === "string" ? q.text : null,
    responseCount: responses.length,
    okCount,
    modelIds: Array.from(byModel.keys()),
    matchedClaims,
    totalClaims: claims.length,
    changedClaims,
    changedClaimCount: changedClaims.length,
  };
}

/* ── 상태 결과 ─────────────────────────────────────────────────────────── */

export type LiveState = "checking" | "live" | "snapshot";

export interface LiveCheckResult {
  state: "live" | "snapshot";
  /** 상태 배지 글자: 「실시간」 또는 「스냅샷(2026-12-27)」 */
  badge: string;
  /** 스냅샷 측정 주 */
  week: string;
  summary: LiveCheckSummary | null;
  /** 실패 사유(성공이면 빈 문자열) */
  reason: string;
  httpStatus: number | null;
  /** 호출 경로: 릴레이 서버 / 브라우저 직접(키 없음) */
  via: "relay" | "direct";
}

export function snapshotResult(week: string, reason: string, opts: { httpStatus?: number | null; via?: "relay" | "direct" } = {}): LiveCheckResult {
  return {
    state: "snapshot",
    badge: liveBadgeSnapshot(week),
    week,
    summary: null,
    reason,
    httpStatus: opts.httpStatus ?? null,
    via: opts.via ?? "direct",
  };
}

export function liveResult(week: string, summary: LiveCheckSummary, via: "relay" | "direct"): LiveCheckResult {
  return {
    state: "live",
    badge: LIVE_BADGE_LIVE,
    week: summary.week || week,
    summary,
    reason: "",
    httpStatus: 200,
    via,
  };
}

/** 상태 배지 아래 한 줄 설명 — 실패 사유를 그대로 적는다(지어내지 않음) */
export function liveCheckNote(r: LiveCheckResult | null, week: string, relayConfigured = false): string {
  if (!r || r.state === "snapshot") {
    if (r && r.reason) {
      return `${r.reason} → 스냅샷(${week})으로 표시`;
    }
    return `실시간 확인 전 — 스냅샷(${week}) 표시 중`;
  }
  const s = r.summary;
  const base = `GenRank.com 공개 API 응답으로 실행 중에 확인 — 응답 ${s?.responseCount ?? 0}개(정상 ${s?.okCount ?? 0}) · 스냅샷 숫자 ${s?.matchedClaims ?? 0}/${s?.totalClaims ?? 0} 그대로`;
  if (s && s.changedClaimCount > 0) return `${base} · 바뀐 숫자 ${s.changedClaimCount}건 감지`;
  const how = relayConfigured ? "서버 릴레이 경유 · 키는 서버에만" : "브라우저 직접 호출 · 키 없음";
  return `${base} · ${how}`;
}

/* ── 런타임 호출(브라우저) ─────────────────────────────────────────────── */

export interface RunLiveCheckOptions {
  week: string;
  claims: LiveClaimCheck[];
  slug?: string;
  relayUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/**
 * 실행 중(런타임)에 공개 GenRank.com API 를 호출해 응답을 대조한다.
 *  - relayUrl 이 있으면 릴레이(서버, 키는 서버에만) 경유 mode:"cors" 로 응답 JSON 을 읽어 대조한다.
 *  - 없으면 브라우저에서 직접(키 없음) mode:"no-cors" 프로브를 보낸다 — GenRank API v2 는 CORS 헤더가 없어 응답이
 *    opaque(읽기 불가)이므로, 읽을 수 없으면 스냅샷 폴백 사유를 남긴다. (CORS 허용 응답이면 그대로 대조한다.)
 *  - Authorization 헤더를 절대 넣지 않는다(브라우저 번들에 키 0).
 *  - 실패하면 던지지 않고 snapshotResult(사유 포함)를 돌려준다 — 화면은 스냅샷으로 계속 동작.
 */
export async function runLiveCheck(opts: RunLiveCheckOptions): Promise<LiveCheckResult> {
  const slug = opts.slug || GENRANK_LIVE_QUESTION_SLUG;
  const relay = (opts.relayUrl ?? GENRANK_RELAY_URL).replace(/\/+$/, "");
  const via: "relay" | "direct" = relay ? "relay" : "direct";
  const url = relay ? genrankRelayUrl(relay, slug, opts.week) : genrankLiveResultsUrl(slug, opts.week);
  const fetchImpl = opts.fetchImpl || (typeof fetch !== "undefined" ? fetch : undefined);
  if (!fetchImpl) return snapshotResult(opts.week, "fetch 를 쓸 수 없는 환경", { via });
  const timeoutMs = opts.timeoutMs ?? LIVE_CHECK_TIMEOUT_MS;
  const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ac ? setTimeout(() => ac.abort("timeout"), timeoutMs) : null;
  try {
    const res = await fetchImpl(url, {
      method: "GET",
      mode: via === "relay" ? "cors" : "no-cors",
      credentials: "omit",
      cache: "no-store",
      headers: { Accept: "application/json" },
      ...(ac ? { signal: ac.signal } : {}),
    });
    // no-cors 프로브의 opaque 응답(읽기 불가) — 요청은 실제로 GenRank.com 에 닿았지만 내용을 읽을 수 없다.
    if (res.type === "opaque" || res.type === "opaqueredirect") {
      const why =
        res.status === 0
          ? "브라우저 직접 호출 응답을 읽을 수 없음(CORS 없음·키는 서버에만)"
          : `HTTP ${res.status} — 응답을 읽을 수 없음`;
      return snapshotResult(opts.week, why, { httpStatus: res.status || null, via });
    }
    if (!res.ok) {
      const why =
        res.status === 401
          ? "HTTP 401 — 이 API 는 서버에서 키와 함께 불러야 합니다"
          : res.status === 403
            ? "HTTP 403 — 호출 거부"
            : res.status === 429
              ? "HTTP 429 — 호출 한도"
              : `HTTP ${res.status} — 응답 오류`;
      return snapshotResult(opts.week, why, { httpStatus: res.status, via });
    }
    let json: unknown = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    const summary = summarizeLiveResults(json, opts.claims);
    if (!summary) return snapshotResult(opts.week, "응답 형식이 예상과 다릅니다", { httpStatus: res.status, via });
    if (summary.responseCount === 0) return snapshotResult(opts.week, "응답 0개(빈 결과)", { httpStatus: res.status, via });
    return liveResult(opts.week, summary, via);
  } catch (e) {
    const aborted = ac?.signal.aborted && ac.signal.reason === "timeout";
    const msg = aborted
      ? `응답 시간 초과(${Math.round(timeoutMs / 1000)}초)`
      : via === "direct"
        ? "네트워크 차단 — 브라우저에서 GenRank.com API 에 닿지 못했습니다"
        : `릴레이 응답 실패 — ${e && (e as Error).message ? (e as Error).message : "네트워크 오류"}`;
    return snapshotResult(opts.week, msg, { via });
  } finally {
    if (timer) clearTimeout(timer);
  }
}
