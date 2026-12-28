/**
 * GenRank.com API v2 클라이언트 — 저장소 루트의 단일 구현 (2026-12-28, v2.7 보완)
 *
 * GenRank.com API 를 "실제로" 호출하는 코드는 이 파일 하나뿐이고, 두 곳에서 쓴다.
 *   1) 앱 빌드(Next.js 정적 export, `next build`) — src/lib/genrank-build.ts → src/app/page.tsx
 *      빌드 러너에서 GET /runs 와 GET /questions/{slug}/results 를 호출해
 *      측정 주 완료 상태·질문 원문·응답 해시를 확인하고, 그 결과를 첫 HTML 에 적는다.
 *      (브라우저는 이 파일을 import 하지 않는다 → API 키가 브라우저 번들에 들어가지 않는다.)
 *   2) 주간 수집 스크립트 — scripts/fetch_snapshot.mjs · scripts/resolve_week.mjs
 *      GitHub Actions weekly-snapshot.yml 에서 같은 엔드포인트로 새 주 스냅샷을 수집한다.
 *
 * 실제 호출하는 엔드포인트 (BASE = https://www.genrank.com/api/v2):
 *   GET /runs?language=ko&scope=national&weeks={2|4}             완료된 측정 주 확인
 *   GET /questions/{slug}/results?language=ko&week={YYYY-MM-DD}  질문 1개의 그 주 답변·인용
 * 인증: Authorization: Bearer <GENRANK_KEY> — 키는 서버(빌드 러너·Actions Secret)에만 둔다.
 *   GenRank.com API 문서: https://www.genrank.com/api/v2/docs.md ("키를 서버에 두고 브라우저에 넣지 말 것")
 * 429: Retry-After(초) 만큼 기다렸다 재시도(최대 3회, 최대 60초). 5xx: 대기 후 재시도.
 * 응답 원문(response_text)은 저장·출력하지 않는다 — 응답 해시(SHA-256)만 계산해 쓴다.
 */
import crypto from "node:crypto";

export const GENRANK_API_BASE_DEFAULT = "https://www.genrank.com/api/v2";
export const GENRANK_SITE_URL = "https://www.genrank.com";
export const GENRANK_API_DOCS_URL = "https://www.genrank.com/api/v2/docs.md";
export const GENRANK_QUESTION_URL_TEMPLATE = "https://www.genrank.com/ko-kr/q/{slug}";
export const GENRANK_ENDPOINTS = Object.freeze({
  runs: "/runs?language=ko&scope=national&weeks={weeks}",
  questionResults: "/questions/{slug}/results?language=ko&week={YYYY-MM-DD}",
});

/** 환경변수 GENRANK_API_BASE 로 바꿀 수 있다(기본 https://www.genrank.com/api/v2). */
export function genrankApiBase(env = process.env) {
  return String((env && env.GENRANK_API_BASE) || GENRANK_API_BASE_DEFAULT).replace(/\/+$/, "");
}

/** API 키는 환경변수 GENRANK_KEY 로만 받는다(코드·번들에 하드코딩하지 않는다). */
export function genrankKeyFromEnv(env = process.env) {
  return String((env && env.GENRANK_KEY) || "");
}

export function genrankRunsPath({ language = "ko", scope = "national", weeks = 4 } = {}) {
  return `/runs?language=${encodeURIComponent(language)}&scope=${encodeURIComponent(scope)}&weeks=${encodeURIComponent(String(weeks))}`;
}

export function genrankQuestionResultsPath(slug, week, { language = "ko" } = {}) {
  const q = [`language=${encodeURIComponent(language)}`];
  if (week) q.push(`week=${encodeURIComponent(String(week))}`);
  return `/questions/${encodeURIComponent(String(slug))}/results?${q.join("&")}`;
}

/** GenRank.com 사이트의 질문 페이지 주소 (사람이 읽는 페이지). */
export function genrankQuestionPageUrl(slug, language = "ko") {
  const seg = language === "ko" ? "ko-kr" : encodeURIComponent(language);
  return `${GENRANK_SITE_URL}/${seg}/q/${encodeURIComponent(String(slug))}`;
}

export function sha256Hex(text) {
  return crypto.createHash("sha256").update(String(text ?? ""), "utf-8").digest("hex");
}

/** KST 시각 문자열(예: 2026-12-28 18:40:05 KST) */
export function kstTimestamp(date = new Date()) {
  return `${date.toLocaleString("sv-SE", { timeZone: "Asia/Seoul" })} KST`;
}

export class GenrankApiError extends Error {
  constructor(message, { status = 0, urlPath = "", body = "" } = {}) {
    super(message);
    this.name = "GenrankApiError";
    this.status = status;
    this.urlPath = urlPath;
    this.body = body;
  }
}

function headerQuota(headers) {
  const get = (name) => (typeof headers?.get === "function" ? headers.get(name) : null);
  const num = (v) => (v === null || v === undefined || v === "" ? null : Number(v));
  return {
    remainingDay: num(get("x-quota-remaining")),
    limitDay: num(get("x-quota-limit")),
    remainingMonth: num(get("x-quota-month-remaining")),
    ratelimitRemaining: num(get("x-ratelimit-remaining")),
    ratelimitLimit: num(get("x-ratelimit-limit")),
  };
}

const defaultSleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * GenRank.com API v2 호출 클라이언트.
 * 반환: { base, hasKey, callCount, request(urlPath), runs(weeks), questionResults(slug, week) }
 */
export function createGenrankClient(options = {}) {
  const env = options.env || process.env;
  const key = options.key !== undefined ? String(options.key || "") : genrankKeyFromEnv(env);
  const base = String(options.base || genrankApiBase(env)).replace(/\/+$/, "");
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const sleep = options.sleep || defaultSleep;
  const minGapMs = options.minGapMs === undefined ? 1200 : Number(options.minGapMs);
  const tries = options.tries === undefined ? 3 : Number(options.tries);
  const timeoutMs = options.timeoutMs === undefined ? 0 : Number(options.timeoutMs);
  let calls = 0;

  async function request(urlPath) {
    if (!key) {
      throw new GenrankApiError("GENRANK_KEY 환경변수가 없습니다 — 서버(빌드 러너·Actions Secret)에만 주입하세요.", { urlPath });
    }
    if (typeof fetchImpl !== "function") {
      throw new GenrankApiError("fetch 구현을 찾지 못했습니다.", { urlPath });
    }
    let lastErr = null;
    for (let attempt = 1; attempt <= tries; attempt++) {
      // 연속 호출 사이 간격(기본 1.2초) — 분당 한도(ratelimit) 안에서 순서대로 보낸다.
      if (calls > 0 && minGapMs > 0) await sleep(minGapMs);
      calls++;
      let res;
      try {
        const init = {
          method: "GET",
          headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
        };
        if (timeoutMs > 0 && typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
          init.signal = AbortSignal.timeout(timeoutMs);
        }
        res = await fetchImpl(base + urlPath, init);
      } catch (e) {
        lastErr = new GenrankApiError(`요청 실패 ${urlPath}: ${e && e.message ? e.message : e}`, { urlPath });
        if (attempt < tries) {
          await sleep(1500 * attempt);
          continue;
        }
        throw lastErr;
      }
      if (res.status === 429) {
        // 429 는 Retry-After 헤더(초)만큼 기다렸다 재시도한다(최대 60초 · 최대 tries 회).
        const ra = Number(res.headers.get("retry-after") || 10);
        lastErr = new GenrankApiError(`HTTP 429 ${urlPath}`, { status: 429, urlPath });
        if (attempt < tries) {
          await sleep(Math.min(Math.max(ra, 1), 60) * 1000);
          continue;
        }
        throw lastErr;
      }
      if (res.status >= 500) {
        lastErr = new GenrankApiError(`HTTP ${res.status} ${urlPath}`, { status: res.status, urlPath });
        if (attempt < tries) {
          await sleep(2000 * attempt);
          continue;
        }
        throw lastErr;
      }
      if (!res.ok) {
        let body = "";
        try {
          body = (await res.text()).slice(0, 300);
        } catch {
          // 본문을 읽지 못해도 상태 코드로 실패 처리한다.
        }
        throw new GenrankApiError(`HTTP ${res.status} ${urlPath}`, { status: res.status, urlPath, body });
      }
      const json = await res.json();
      return {
        status: res.status,
        urlPath,
        url: base + urlPath,
        json,
        quota: headerQuota(res.headers),
        stale: res.headers.get("x-genrank-stale"),
      };
    }
    throw lastErr || new GenrankApiError(`요청 실패 ${urlPath}`, { urlPath });
  }

  return {
    base,
    hasKey: Boolean(key),
    get callCount() {
      return calls;
    },
    request,
    runs: (weeks = 4) => request(genrankRunsPath({ weeks })),
    questionResults: (slug, week) => request(genrankQuestionResultsPath(slug, week)),
  };
}

const COMPLETED_STATUSES = ["completed", "done", "succeeded"];

export function isCompletedRun(run) {
  return COMPLETED_STATUSES.includes(String((run && run.status) || "completed").toLowerCase());
}

/** /runs 응답에서 그 주의 "완료된" 실행을 고른다(같은 주에 failed 실행이 먼저 있어도 완료 실행을 찾는다). */
export function pickCompletedRun(runsJson, week) {
  const list = (runsJson && (runsJson.runs || runsJson.data)) || [];
  return list.find((r) => (r.week_start || r.week) === week && isCompletedRun(r)) || null;
}

/** /runs 응답에서 완료된 실행이 있는 가장 늦은 주(YYYY-MM-DD)를 찾는다. */
export function latestCompletedWeek(runsJson) {
  const list = (runsJson && (runsJson.runs || runsJson.data)) || [];
  const weeks = list
    .filter((r) => isCompletedRun(r) && (r.week_start || r.week))
    .map((r) => r.week_start || r.week)
    .sort();
  return weeks.length ? weeks[weeks.length - 1] : null;
}

/** YYYY-MM-DD 에 일수를 더한 날짜(UTC 달력 연산 — 시간대 영향 없음). */
export function addDaysIso(isoDate, days) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ""));
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  d.setUTCDate(d.getUTCDate() + Number(days || 0));
  return d.toISOString().slice(0, 10);
}

/**
 * /runs 2주 조회 응답을 주별로 묶는다 (실제 응답에 있는 필드만 — week_start·status·questions_completed·questions_total·completed_at·runs 수).
 * 같은 주에 failed 실행과 completed 실행이 함께 있으면 completed 실행을 그 주의 상태로 고른다.
 * 반환: [{ week, completed, status, questionsCompleted, questionsTotal, completedAt, completedRuns, failedRuns }] (최신 주 먼저)
 */
export function summarizeRunsWeeks(runsJson) {
  const list = (runsJson && (runsJson.runs || runsJson.data)) || [];
  const byWeek = new Map();
  for (const r of list) {
    const w = (r && (r.week_start || r.week)) || null;
    if (!w) continue;
    let e = byWeek.get(w);
    if (!e) {
      e = {
        week: w,
        completed: false,
        status: null,
        questionsCompleted: null,
        questionsTotal: null,
        completedAt: null,
        completedRuns: 0,
        failedRuns: 0,
      };
      byWeek.set(w, e);
    }
    if (isCompletedRun(r)) {
      e.completed = true;
      e.completedRuns += 1;
      // 같은 주에 완료 실행이 여러 개면 첫 completed 실행(응답 순서 = 최신 started_at 먼저)의 질문 수를 쓴다 — pickCompletedRun 과 같은 실행
      if (e.questionsCompleted === null) {
        e.status = String(r.status || "completed");
        e.questionsCompleted = r.questions_completed ?? null;
        e.questionsTotal = r.questions_total ?? null;
        e.completedAt = r.completed_at ?? null;
      }
    } else {
      e.failedRuns += 1;
    }
  }
  return Array.from(byWeek.values()).sort((a, b) => (a.week < b.week ? 1 : a.week > b.week ? -1 : 0));
}

/**
 * 빌드 시 GenRank.com API v2 로 확인한 출처 정보(첫 HTML 에 표시).
 *
 * - GET /runs?language=ko&scope=national&weeks=2 → 측정 주가 완료(completed)인지 확인
 * - GET /questions/{slug}/results?language=ko&week={siteWeek} → 질문 원문·주·방법론·응답 상태 확인,
 *   응답 텍스트의 SHA-256 을 계산해 스냅샷 claim 의 responseHash 와 대조(응답 원문은 내보내지 않는다)
 * - 키가 없거나 호출이 실패하면 mode="snapshot-fallback" 으로 돌려주고 커밋된 스냅샷을 그대로 쓴다(빌드는 멈추지 않는다).
 */
export async function collectBuildProvenance(options = {}) {
  const env = options.env || process.env;
  const siteWeek = String(options.siteWeek || "");
  const slug = String(options.questionSlug || "");
  const snapshotHashes = options.snapshotHashes || {};
  const apiBase = genrankApiBase(env);
  const fetchedAt = kstTimestamp(options.now || new Date());
  const base = {
    mode: "snapshot-fallback",
    reason: "",
    apiBase,
    docsUrl: GENRANK_API_DOCS_URL,
    endpoints: { runs: GENRANK_ENDPOINTS.runs, questionResults: GENRANK_ENDPOINTS.questionResults },
    fetchedAt,
    calls: [],
    runs: null,
    runsWeeks: [],
    apiMeta: null,
    latestCompletedWeek: null,
    question: null,
    hashChecks: [],
    hashMatched: 0,
    hashCompared: 0,
  };
  const key = options.key !== undefined ? String(options.key || "") : genrankKeyFromEnv(env);
  if (!key) {
    return { ...base, reason: "빌드 환경에 GENRANK_KEY 없음 — 커밋된 스냅샷 사용" };
  }
  try {
    const client = createGenrankClient({
      key,
      base: apiBase,
      fetchImpl: options.fetchImpl,
      sleep: options.sleep,
      minGapMs: options.minGapMs === undefined ? 400 : options.minGapMs,
      tries: options.tries === undefined ? 2 : options.tries,
      timeoutMs: options.timeoutMs === undefined ? 8000 : options.timeoutMs,
    });

    // 1) 완료된 측정 주 확인 — GET /runs?language=ko&scope=national&weeks=2
    const runsRes = await client.runs(2);
    const weekRun = pickCompletedRun(runsRes.json, siteWeek);
    base.calls.push({
      path: runsRes.urlPath,
      url: runsRes.url,
      status: runsRes.status,
      quotaRemainingDay: runsRes.quota.remainingDay,
      quotaLimitDay: runsRes.quota.limitDay,
    });
    base.latestCompletedWeek = latestCompletedWeek(runsRes.json);
    // /runs 2주 응답 전체를 주별로 요약(현재 주·이전 주 완료 기록 — 응답에 있는 필드만)
    base.runsWeeks = summarizeRunsWeeks(runsRes.json);
    const rm = (runsRes.json && runsRes.json.meta) || {};
    base.apiMeta = {
      apiVersion: rm.api_version ?? null,
      language: rm.language ?? null,
      scope: rm.scope ?? null,
      methodologyVersion: rm.methodology_version ?? null,
      generatedAt: rm.generated_at ?? null,
    };
    if (weekRun) {
      base.runs = {
        week: weekRun.week_start || weekRun.week,
        status: String(weekRun.status || "completed"),
        questionsCompleted: weekRun.questions_completed ?? null,
        questionsTotal: weekRun.questions_total ?? null,
        runId: weekRun.id || null,
        completedAt: weekRun.completed_at || null,
      };
    }

    // 2) 질문 1개의 그 주 결과 — GET /questions/{slug}/results?language=ko&week={siteWeek}
    if (slug && siteWeek) {
      const qRes = await client.questionResults(slug, siteWeek);
      base.calls.push({
        path: qRes.urlPath,
        url: qRes.url,
        status: qRes.status,
        quotaRemainingDay: qRes.quota.remainingDay,
        quotaLimitDay: qRes.quota.limitDay,
      });
      const q = qRes.json.question || {};
      const responses = Array.isArray(qRes.json.responses) ? qRes.json.responses : [];
      const hashChecks = responses.map((r) => {
        const responseSha256 = sha256Hex(r.response_text || "");
        const expected = snapshotHashes[r.model_id] || null;
        return {
          modelId: r.model_id,
          status: r.status ?? null,
          measuredAt: r.measured_at ?? null,
          responseSha256,
          snapshotHash: expected,
          matchesSnapshot: expected === null ? null : expected === responseSha256,
        };
      });
      base.hashChecks = hashChecks;
      base.hashCompared = hashChecks.filter((h) => h.matchesSnapshot !== null).length;
      base.hashMatched = hashChecks.filter((h) => h.matchesSnapshot === true).length;
      const responseModelIds = new Set(responses.map((r) => r.model_id).filter(Boolean));
      const responseOkCount = responses.filter((r) => !r.status || String(r.status).toLowerCase() === "ok").length;
      base.question = {
        slug: q.slug || slug,
        text: q.text || "",
        weekStart: qRes.json.week_start ?? null,
        methodologyVersion: qRes.json.methodology_version ?? null,
        responseCount: responses.length,
        responseModelCount: responseModelIds.size,
        responseOkCount,
        pageUrl: genrankQuestionPageUrl(q.slug || slug),
      };
    }
    base.mode = "live";
    return base;
  } catch (e) {
    return { ...base, mode: "snapshot-fallback", reason: `API 확인 실패: ${e && e.message ? e.message : e}` };
  }
}
