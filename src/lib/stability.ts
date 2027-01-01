/**
 * 안정성 알림 문구 (2026-12-29 보완 3) — 빈 결과 · 느린 응답(timeout/loading) · API/네트워크 오류 · 스냅샷 폴백 전환.
 *
 * - 모든 알림은 사용자에게 직접 보이는 배너로 렌더된다: role="status" 또는 role="alert"
 *   (첫 화면 상단 src/components/SnapshotStatus.tsx · 교열기 src/components/EditorApp.tsx).
 * - 이 파일은 순수 함수만 둔다(브라우저·node 공용, 단위 테스트 tests/stability.test.ts).
 * - 정직 범위: 브라우저는 API 키 없이 공개 GenRank.com API 를 실행 중에 한 번 직접 호출해 실시간 확인을 시도하고(키 비노출),
 *   실패(HTTP 401 · CORS 차단 · 타임아웃)하면 빌드 스냅샷으로 폴백합니다(배지: 실시간 / 스냅샷(측정 주)).
 *   런타임에 상태 파일 /snapshot_status.json 도 확인하며, 빌드 때의 GenRank.com API 호출 결과(HTTP 상태 · SHA-256 해시 대조 ·
 *   측정 주)는 빌드가 첫 HTML 에 그대로 적는다.
 */

export type NoticeRole = "status" | "alert";
export type NoticeTone = "ok" | "info" | "warn" | "error";

export interface NoticeAction {
  kind: "check" | "retry-match";
  label: string;
}

export interface UiNotice {
  /** data-notice 식별자 (테스트·증빙용) */
  kind: string;
  role: NoticeRole;
  tone: NoticeTone;
  title: string;
  body: string;
  action?: NoticeAction;
}

/** 상태 파일 재확인 요청의 제한 시간(ms) — 넘으면 중단하고 스냅샷으로 계속 표시 */
export const STATUS_CHECK_TIMEOUT_MS = 4000;
/** 상태 파일 응답이 이 시간(ms)을 넘기면 "지연" 안내를 먼저 띄운다 */
export const STATUS_CHECK_SLOW_MS = 1200;
/** 교열(로컬 대조)이 이 시간(ms)을 넘기면 느린 응답 알림을 띄운다 */
export const SLOW_MATCH_MS = 500;
/** 빌드 때 page.tsx 가 만드는 스냅샷 상태 파일(public/snapshot_status.json)의 공개 경로 */
export const STATUS_MANIFEST_FILE = "/snapshot_status.json";
export const GENRANK_SITE_URL = "https://www.genrank.com/";

export interface SnapshotStatusContext {
  /** 이 페이지에 박혀 있는 스냅샷의 측정 주 */
  week: string;
  methodologyVersion: string;
  /** 빌드 시각 (KST 문자열) */
  builtAt: string;
  /** 빌드 때 GenRank.com API 확인이 됐는지(live) 또는 저장 스냅샷으로 대체했는지(snapshot-fallback) */
  mode: "live" | "snapshot-fallback";
  reason: string;
  hashMatched: number;
  hashCompared: number;
  apiCalls: number;
  /** 첫 화면 상단 GenRank.com ↗ 링크 (데모 질문 페이지) */
  genrankUrl: string;
  questionSlug: string;
  schedule: WeeklyScheduleInfo;
}

export interface WeeklyScheduleInfo {
  workflow: string;
  cron: string;
  utc: string;
  kst: string;
  /** 자동 cron 이 현재 켜져 있는지 (워크플로 파일의 실제 상태) */
  autoEnabled: boolean;
  manual: string;
}

/** weekly-snapshot.yml 의 실제 스케줄 — README·UI·테스트가 같은 값을 쓴다 */
export const WEEKLY_SCHEDULE: WeeklyScheduleInfo = {
  workflow: ".github/workflows/weekly-snapshot.yml",
  cron: "0 18 * * 0",
  utc: "일요일 18:00 UTC",
  kst: "월요일 03:00 KST",
  autoEnabled: false,
  manual: "workflow_dispatch",
};

export function normalizeReason(reason: string): string {
  const r = (reason || "").replace(/\s+/g, " ").trim();
  if (!r) return "사유 미상";
  return r.length > 120 ? `${r.slice(0, 119)}…` : r;
}

function sec(ms: number): string {
  return (Math.max(0, ms) / 1000).toFixed(1);
}

/** 첫 HTML(서버 렌더) 상태 배너 — 빌드 때 GenRank.com API 확인 결과(live) 또는 폴백 알림 */
export function ssrSnapshotNotice(s: {
  mode: "live" | "snapshot-fallback";
  week: string;
  methodologyVersion: string;
  builtAt: string;
  reason: string;
  hashMatched: number;
  hashCompared: number;
  apiCalls: number;
}): UiNotice {
  if (s.mode === "live") {
    return {
      kind: "live",
      role: "status",
      tone: "ok",
      title: "GenRank.com API v2 확인 완료 — 지연·오류 없음",
      body:
        `빌드 때 GET /runs · GET /questions/…/results 호출 HTTP 200 · 응답 SHA-256 ↔ 스냅샷 responseHash ` +
        `${s.hashMatched}/${s.hashCompared} 일치 · 측정 주 ${s.week} (방법론 ${s.methodologyVersion}) · 빌드 ${s.builtAt} · ` +
        `호출 ${s.apiCalls}회. 방문자의 브라우저는 키 없이 공개 GenRank.com API 를 실행 중에 직접 한 번 호출해 실시간 확인을 시도하고, 실패하면 이 빌드 스냅샷으로 폴백합니다(키 비노출).`,
      action: { kind: "check", label: "최신 스냅샷 다시 확인" },
    };
  }
  return {
    kind: "fallback",
    role: "alert",
    tone: "warn",
    title: "저장된 주간 스냅샷으로 표시 중 — GenRank.com 실시간 확인 지연·실패",
    body:
      `빌드 때 GenRank.com API v2 확인이 이뤄지지 않았습니다(사유: ${normalizeReason(s.reason)}). ` +
      `그래서 저장된 주간 스냅샷(측정 주 ${s.week} · 방법론 ${s.methodologyVersion})으로 화면을 표시합니다. ` +
      `최신 측정 주와 다를 수 있습니다 — 「다시 확인」으로 배포 스냅샷 상태를 확인하거나, 옆의 GenRank.com 원문에서 최신 값을 확인하세요.`,
    action: { kind: "check", label: "다시 확인" },
  };
}

export type SnapshotCheckState =
  | { phase: "idle" }
  | { phase: "loading"; elapsedMs: number }
  | { phase: "slow"; elapsedMs: number }
  | {
      phase: "ok";
      week: string;
      methodologyVersion: string;
      builtAt: string;
      mode: string;
      hashMatched: number;
      hashCompared: number;
      checkedAtKst: string;
    }
  | { phase: "timeout"; timeoutMs: number }
  | { phase: "http-error"; status: number }
  | { phase: "network-error" }
  | { phase: "invalid" };

/** 런타임 "최신 스냅샷 다시 확인" 요청의 각 상태 → 화면 배너 */
export function checkSnapshotNotice(state: SnapshotCheckState, ctx: Pick<SnapshotStatusContext, "week" | "methodologyVersion">): UiNotice {
  switch (state.phase) {
    case "idle":
      return ssrSnapshotNotice({ ...ctx, mode: "snapshot-fallback", reason: "", builtAt: "", hashMatched: 0, hashCompared: 0, apiCalls: 0 });
    case "loading":
      return {
        kind: "check-loading",
        role: "status",
        tone: "info",
        title: "최신 스냅샷 상태를 확인하는 중…",
        body: `배포된 주간 스냅샷(측정 주 ${ctx.week})은 그대로 표시 중입니다. 응답을 기다리고 있습니다.`,
      };
    case "slow":
      return {
        kind: "check-slow",
        role: "status",
        tone: "warn",
        title: `응답이 지연되고 있습니다 (경과 ${sec(state.elapsedMs)}초)`,
        body: `최신 스냅샷 확인 응답이 아직 오지 않았습니다. 저장된 주간 스냅샷(측정 주 ${ctx.week})으로 계속 표시 중입니다. ` +
          `${Math.round(STATUS_CHECK_TIMEOUT_MS / 1000)}초 안에 응답이 없으면 확인을 중단하고 다시 시도할 수 있게 안내합니다.`,
      };
    case "ok": {
      const how =
        state.mode === "live"
          ? `빌드 시 GenRank.com API v2 확인 완료(응답 SHA-256 ${state.hashMatched}/${state.hashCompared} 일치)`
          : "스냅샷 폴백 빌드(키 없음 또는 API 지연·실패 — 저장 스냅샷 사용)";
      return {
        kind: "check-ok",
        role: "status",
        tone: "ok",
        title: "최신 확인 완료 — 배포된 스냅샷은 그대로입니다",
        body:
          `측정 주 ${state.week} · 방법론 ${state.methodologyVersion} · 빌드 ${state.builtAt || "—"} · ${how} · 확인 ${state.checkedAtKst} KST`,
        action: { kind: "check", label: "다시 확인" },
      };
    }
    case "timeout":
      return {
        kind: "check-timeout",
        role: "alert",
        tone: "error",
        title: `응답 시간 초과 — ${Math.round(state.timeoutMs / 1000)}초 안에 응답이 오지 않았습니다`,
        body: `최신 스냅샷 확인을 중단했습니다. 저장된 주간 스냅샷(측정 주 ${ctx.week})으로 계속 표시 중입니다. 「다시 시도」를 눌러 다시 확인해 주세요.`,
        action: { kind: "check", label: "다시 시도" },
      };
    case "http-error":
      return {
        kind: "check-http-error",
        role: "alert",
        tone: "error",
        title: `스냅샷 상태 확인 실패 (HTTP ${state.status})`,
        body: `서버가 상태 파일을 돌려주지 않았습니다. 저장된 주간 스냅샷(측정 주 ${ctx.week})으로 계속 표시 중입니다. 「다시 시도」를 눌러 다시 확인해 주세요.`,
        action: { kind: "check", label: "다시 시도" },
      };
    case "network-error":
      return {
        kind: "check-network-error",
        role: "alert",
        tone: "error",
        title: "네트워크 오류 — 최신 스냅샷을 확인하지 못했습니다",
        body: `연결이 끊겼거나 오프라인 상태입니다. 저장된 주간 스냅샷(측정 주 ${ctx.week})으로 계속 표시 중입니다. 「다시 시도」를 눌러 다시 확인해 주세요.`,
        action: { kind: "check", label: "다시 시도" },
      };
    case "invalid":
      return {
        kind: "check-invalid",
        role: "alert",
        tone: "error",
        title: "상태 파일을 읽을 수 없습니다",
        body: `응답 형식이 올바르지 않습니다. 저장된 주간 스냅샷(측정 주 ${ctx.week})으로 계속 표시 중입니다. 「다시 시도」를 눌러 다시 확인해 주세요.`,
        action: { kind: "check", label: "다시 시도" },
      };
  }
}

/* ── 교열기(브라우저 로컬 대조) 알림 ───────────────────────────────────────── */

export function emptyInputNotice(): UiNotice {
  return {
    kind: "editor-empty",
    role: "alert",
    tone: "warn",
    title: "교열할 문장이 비어 있습니다",
    body:
      "입력칸에 숫자가 들어간 문장을 붙여 넣거나, 예시 칩(타이어 가격 · 스드메 중간값 · 공기청정기 청정면적 · 원룸 이사 평균)을 눌러 보세요.",
  };
}

export function noNumbersNotice(): UiNotice {
  return {
    kind: "editor-no-numbers",
    role: "alert",
    tone: "warn",
    title: "숫자를 찾지 못했습니다 — 숫자 0개 (빈 결과)",
    body:
      "입력하신 문장에서 숫자+단위(예: 94,000원)를 찾지 못해 꼬리를 붙일 숫자가 없습니다. 금액·수량이 들어간 문장을 붙여 넣어 다시 시도해 주세요.",
  };
}

export function noMatchSummaryNotice(tokenCount: number, week: string, totalClaims: number): UiNotice {
  return {
    kind: "editor-no-match",
    role: "status",
    tone: "warn",
    title: `근거를 찾지 못했습니다 — 숫자 ${tokenCount}개, GenRank 저장 답변에 일치 없음`,
    body:
      `측정 주 ${week} 공개 스냅샷(숫자 ${totalClaims}개)에서 이 숫자에 맞는 답변 근거를 찾지 못했습니다. ` +
      `아래 체크리스트로 인용할 조건을 확인하거나, 숫자·단위를 바꿔 다시 시도해 주세요.`,
  };
}

export function matchLoadingNotice(): UiNotice {
  return {
    kind: "editor-loading",
    role: "status",
    tone: "info",
    title: "교열 중 — 숫자와 단위를 대조하고 있습니다…",
    body: "브라우저 안에서만 처리합니다(서버 전송 0 · 외부 API 0).",
  };
}

export function slowMatchNotice(elapsedMs: number): UiNotice {
  return {
    kind: "editor-slow",
    role: "alert",
    tone: "warn",
    title: `응답이 평소보다 느립니다 (경과 ${sec(elapsedMs)}초)`,
    body: "숫자 대조가 오래 걸리고 있습니다. 잠시만 기다리거나 「다시 시도」를 눌러 주세요.",
    action: { kind: "retry-match", label: "다시 시도" },
  };
}

export function slowMatchDoneNotice(elapsedMs: number): UiNotice {
  return {
    kind: "editor-slow-done",
    role: "alert",
    tone: "warn",
    title: `응답이 평소보다 느렸습니다 (경과 ${sec(elapsedMs)}초)`,
    body: "결과는 정상적으로 표시했습니다. 같은 문장으로 「다시 시도」해 다시 대조할 수 있습니다.",
    action: { kind: "retry-match", label: "다시 시도" },
  };
}

/* ── 빌드 때 쓰는 상태 파일(스냅샷 매니페스트) ───────────────────────────────── */

export interface StatusManifest {
  schema: "numtrail-status/v1";
  week: string;
  methodologyVersion: string;
  mode: "live" | "snapshot-fallback";
  reason: string;
  builtAt: string;
  hashMatched: number;
  hashCompared: number;
  apiCalls: number;
  measuredClaims: number;
  measuredQuestions: number;
  weeklySchedule: WeeklyScheduleInfo;
  verifySteps: string[];
}

export function buildStatusManifest(x: {
  week: string;
  methodologyVersion: string;
  mode: "live" | "snapshot-fallback";
  reason: string;
  builtAt: string;
  hashMatched: number;
  hashCompared: number;
  apiCalls: number;
  measuredClaims: number;
  measuredQuestions: number;
}): StatusManifest {
  return {
    schema: "numtrail-status/v1",
    week: x.week,
    methodologyVersion: x.methodologyVersion,
    mode: x.mode,
    reason: x.mode === "live" ? "" : normalizeReason(x.reason),
    builtAt: x.builtAt,
    hashMatched: x.hashMatched,
    hashCompared: x.hashCompared,
    apiCalls: x.apiCalls,
    measuredClaims: x.measuredClaims,
    measuredQuestions: x.measuredQuestions,
    weeklySchedule: { ...WEEKLY_SCHEDULE },
    verifySteps: [
      "GitHub Actions weekly-snapshot 최근 실행 success",
      "사이트 상단 상태 바 · 「주간 갱신」 카드의 측정 주 표기",
      "빌드 HTML 의 응답 SHA-256 ↔ 스냅샷 responseHash N/N 일치",
    ],
  };
}

/** 상태 파일(JSON)을 검증해 읽는다 — 형식이 어긋나면 null (UI 가 role="alert" 로 안내) */
export function parseStatusManifest(raw: unknown): StatusManifest | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (o.schema !== "numtrail-status/v1") return null;
  if (typeof o.week !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(o.week)) return null;
  if (o.mode !== "live" && o.mode !== "snapshot-fallback") return null;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  return {
    schema: "numtrail-status/v1",
    week: o.week,
    methodologyVersion: typeof o.methodologyVersion === "string" ? o.methodologyVersion : "",
    mode: o.mode,
    reason: typeof o.reason === "string" ? o.reason : "",
    builtAt: typeof o.builtAt === "string" ? o.builtAt : "",
    hashMatched: num(o.hashMatched),
    hashCompared: num(o.hashCompared),
    apiCalls: num(o.apiCalls),
    measuredClaims: num(o.measuredClaims),
    measuredQuestions: num(o.measuredQuestions),
    weeklySchedule: WEEKLY_SCHEDULE,
    verifySteps: Array.isArray(o.verifySteps) ? o.verifySteps.filter((s): s is string => typeof s === "string") : [],
  };
}
