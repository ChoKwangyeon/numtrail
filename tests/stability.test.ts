import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  buildStatusManifest,
  checkSnapshotNotice,
  emptyInputNotice,
  matchLoadingNotice,
  noMatchSummaryNotice,
  noNumbersNotice,
  normalizeReason,
  parseStatusManifest,
  SLOW_MATCH_MS,
  slowMatchDoneNotice,
  slowMatchNotice,
  ssrSnapshotNotice,
  STATUS_CHECK_SLOW_MS,
  STATUS_CHECK_TIMEOUT_MS,
  STATUS_MANIFEST_FILE,
  WEEKLY_SCHEDULE,
  type UiNotice,
} from "../src/lib/stability";

const ROOT = path.resolve(__dirname, "..");

function assertNoticeShape(n: UiNotice) {
  expect(["status", "alert"]).toContain(n.role);
  expect(["ok", "info", "warn", "error"]).toContain(n.tone);
  expect(n.title.length).toBeGreaterThan(3);
  expect(n.body.length).toBeGreaterThan(3);
  expect(n.kind.length).toBeGreaterThan(3);
}

describe("안정성 알림 상수 — 타임아웃·지연·스케줄", () => {
  it("타임아웃 4초 · 지연 1.2초 · 느린 교열 0.5초 · 상태 파일 경로", () => {
    expect(STATUS_CHECK_TIMEOUT_MS).toBe(4000);
    expect(STATUS_CHECK_SLOW_MS).toBe(1200);
    expect(SLOW_MATCH_MS).toBe(500);
    expect(STATUS_MANIFEST_FILE).toBe("/snapshot_status.json");
  });

  it("주간 스케줄 상수(cron 0 18 * * 0 = 일요일 18:00 UTC = 월요일 03:00 KST)가 weekly-snapshot.yml 의 실제 값과 같다", () => {
    expect(WEEKLY_SCHEDULE.cron).toBe("0 18 * * 0");
    expect(WEEKLY_SCHEDULE.utc).toContain("일요일 18:00 UTC");
    expect(WEEKLY_SCHEDULE.kst).toContain("월요일 03:00 KST");
    expect(WEEKLY_SCHEDULE.workflow).toBe(".github/workflows/weekly-snapshot.yml");
    expect(WEEKLY_SCHEDULE.autoEnabled).toBe(false);
    expect(WEEKLY_SCHEDULE.manual).toBe("workflow_dispatch");
    const wf = fs.readFileSync(path.join(ROOT, WEEKLY_SCHEDULE.workflow), "utf-8");
    expect(wf).toContain('cron: "0 18 * * 0"');
    expect(wf).toContain("workflow_dispatch");
    // 자동 cron 이 꺼져 있다는 사실을 워크플로 주석에도 그대로 적고 있다
    expect(wf).toContain("#   schedule:");
  });
});

describe("첫 HTML 상태 배너(ssrSnapshotNotice) — live / 스냅샷 폴백", () => {
  const live = ssrSnapshotNotice({
    mode: "live",
    week: "2026-12-27",
    methodologyVersion: "7.3",
    builtAt: "2026-12-29 02:30:00 KST",
    reason: "",
    hashMatched: 4,
    hashCompared: 4,
    apiCalls: 2,
  });

  it("live: role=status · HTTP 200 · SHA-256 4/4 일치 · 측정 주 · [최신 스냅샷 다시 확인]", () => {
    assertNoticeShape(live);
    expect(live.kind).toBe("live");
    expect(live.role).toBe("status");
    expect(live.tone).toBe("ok");
    expect(live.title).toContain("GenRank.com API v2 확인 완료");
    expect(live.body).toContain("HTTP 200");
    expect(live.body).toContain("SHA-256");
    expect(live.body).toContain("4/4 일치");
    expect(live.body).toContain("측정 주 2026-12-27");
    expect(live.body).toContain("방법론 7.3");
    expect(live.body).toContain("키 비노출");
    expect(live.action).toEqual({ kind: "check", label: "최신 스냅샷 다시 확인" });
  });

  const fallback = ssrSnapshotNotice({
    mode: "snapshot-fallback",
    week: "2026-12-27",
    methodologyVersion: "7.3",
    builtAt: "2026-12-29 02:30:00 KST",
    reason: "빌드 환경에 GENRANK_KEY 없음 — 커밋된 스냅샷 사용",
    hashMatched: 0,
    hashCompared: 0,
    apiCalls: 0,
  });

  it("fallback: role=alert · 저장된 주간 스냅샷으로 표시 중 · 사유 · 최신 주와 다를 수 있음 · [다시 확인]", () => {
    assertNoticeShape(fallback);
    expect(fallback.kind).toBe("fallback");
    expect(fallback.role).toBe("alert");
    expect(fallback.tone).toBe("warn");
    expect(fallback.title).toContain("저장된 주간 스냅샷으로 표시 중");
    expect(fallback.title).toContain("지연·실패");
    expect(fallback.body).toContain("GENRANK_KEY 없음");
    expect(fallback.body).toContain("측정 주 2026-12-27");
    expect(fallback.body).toContain("최신 측정 주와 다를 수 있습니다");
    expect(fallback.action).toEqual({ kind: "check", label: "다시 확인" });
  });

  it("사유는 공백을 정리하고 120자에서 줄인다(빈 사유는 '사유 미상')", () => {
    expect(normalizeReason("  ")).toBe("사유 미상");
    expect(normalizeReason("a\n b   c")).toBe("a b c");
    const long = normalizeReason("가".repeat(300));
    expect(long.length).toBe(120);
    expect(long.endsWith("…")).toBe(true);
  });
});

describe("런타임 상태 확인(checkSnapshotNotice) — loading · slow · timeout · HTTP/네트워크 오류 · ok", () => {
  const ctx = { week: "2026-12-27", methodologyVersion: "7.3" };

  it("loading: role=status 「최신 스냅샷 상태를 확인하는 중…」", () => {
    const n = checkSnapshotNotice({ phase: "loading", elapsedMs: 0 }, ctx);
    assertNoticeShape(n);
    expect(n.kind).toBe("check-loading");
    expect(n.role).toBe("status");
    expect(n.title).toContain("확인하는 중");
    expect(n.body).toContain("2026-12-27");
    expect(n.action).toBeUndefined();
  });

  it("slow: role=status 「응답이 지연되고 있습니다」 + 경과 초 · 스냅샷으로 계속 표시", () => {
    const n = checkSnapshotNotice({ phase: "slow", elapsedMs: 1300 }, ctx);
    assertNoticeShape(n);
    expect(n.kind).toBe("check-slow");
    expect(n.role).toBe("status");
    expect(n.tone).toBe("warn");
    expect(n.title).toContain("응답이 지연되고 있습니다");
    expect(n.title).toContain("1.3초");
    expect(n.body).toContain("저장된 주간 스냅샷");
    expect(n.body).toContain("4초");
  });

  it("timeout: role=alert 「응답 시간 초과」 + 4초 · 저장된 주간 스냅샷 · [다시 시도]", () => {
    const n = checkSnapshotNotice({ phase: "timeout", timeoutMs: 4000 }, ctx);
    assertNoticeShape(n);
    expect(n.kind).toBe("check-timeout");
    expect(n.role).toBe("alert");
    expect(n.tone).toBe("error");
    expect(n.title).toContain("응답 시간 초과");
    expect(n.title).toContain("4초");
    expect(n.body).toContain("저장된 주간 스냅샷(측정 주 2026-12-27)");
    expect(n.body).toContain("계속 표시");
    expect(n.action).toEqual({ kind: "check", label: "다시 시도" });
  });

  it("http-error: role=alert 「스냅샷 상태 확인 실패 (HTTP 503)」 + [다시 시도]", () => {
    const n = checkSnapshotNotice({ phase: "http-error", status: 503 }, ctx);
    assertNoticeShape(n);
    expect(n.kind).toBe("check-http-error");
    expect(n.role).toBe("alert");
    expect(n.title).toContain("HTTP 503");
    expect(n.body).toContain("저장된 주간 스냅샷");
    expect(n.action?.label).toBe("다시 시도");
  });

  it("network-error: role=alert 「네트워크 오류」 + 저장된 주간 스냅샷으로 계속 표시 + [다시 시도]", () => {
    const n = checkSnapshotNotice({ phase: "network-error" }, ctx);
    assertNoticeShape(n);
    expect(n.kind).toBe("check-network-error");
    expect(n.role).toBe("alert");
    expect(n.tone).toBe("error");
    expect(n.title).toContain("네트워크 오류");
    expect(n.body).toContain("연결");
    expect(n.body).toContain("2026-12-27");
    expect(n.action?.label).toBe("다시 시도");
  });

  it("invalid: role=alert 「상태 파일을 읽을 수 없습니다」 + [다시 시도]", () => {
    const n = checkSnapshotNotice({ phase: "invalid" }, ctx);
    assertNoticeShape(n);
    expect(n.kind).toBe("check-invalid");
    expect(n.role).toBe("alert");
    expect(n.action?.label).toBe("다시 시도");
  });

  it("ok(live): role=status 「최신 확인 완료」 + 측정 주 · 방법론 · SHA-256 4/4 일치 · 확인 시각", () => {
    const n = checkSnapshotNotice(
      {
        phase: "ok",
        week: "2026-12-27",
        methodologyVersion: "7.3",
        builtAt: "2026-12-29 02:30:00 KST",
        mode: "live",
        hashMatched: 4,
        hashCompared: 4,
        checkedAtKst: "02:31:10",
      },
      ctx,
    );
    assertNoticeShape(n);
    expect(n.kind).toBe("check-ok");
    expect(n.role).toBe("status");
    expect(n.tone).toBe("ok");
    expect(n.title).toContain("최신 확인 완료");
    expect(n.body).toContain("2026-12-27");
    expect(n.body).toContain("SHA-256 4/4 일치");
    expect(n.body).toContain("02:31:10");
    expect(n.action).toEqual({ kind: "check", label: "다시 확인" });
  });

  it("ok(fallback): 폴백 빌드였다는 사실을 숨기지 않는다", () => {
    const n = checkSnapshotNotice(
      {
        phase: "ok",
        week: "2026-12-27",
        methodologyVersion: "7.3",
        builtAt: "2026-12-29 02:30:00 KST",
        mode: "snapshot-fallback",
        hashMatched: 0,
        hashCompared: 0,
        checkedAtKst: "02:31:10",
      },
      ctx,
    );
    expect(n.role).toBe("status");
    expect(n.body).toContain("스냅샷 폴백 빌드");
  });
});

describe("교열기 알림 — 빈 입력 · 빈 결과(숫자 0개) · no_match · 로딩 · 느린 응답", () => {
  it("빈 입력: role=alert 「교열할 문장이 비어 있습니다」", () => {
    const n = emptyInputNotice();
    assertNoticeShape(n);
    expect(n.kind).toBe("editor-empty");
    expect(n.role).toBe("alert");
    expect(n.title).toContain("비어 있습니다");
  });

  it("숫자 0개(빈 결과): role=alert 「숫자를 찾지 못했습니다 — 숫자 0개 (빈 결과)」", () => {
    const n = noNumbersNotice();
    assertNoticeShape(n);
    expect(n.kind).toBe("editor-no-numbers");
    expect(n.role).toBe("alert");
    expect(n.title).toContain("숫자를 찾지 못했습니다");
    expect(n.title).toContain("빈 결과");
    expect(n.body).toContain("94,000원");
  });

  it("no_match 요약: role=status + 숫자 개수 · 측정 주 · 공개 숫자 수", () => {
    const n = noMatchSummaryNotice(2, "2026-12-27", 86);
    assertNoticeShape(n);
    expect(n.kind).toBe("editor-no-match");
    expect(n.role).toBe("status");
    expect(n.title).toContain("숫자 2개");
    expect(n.body).toContain("2026-12-27");
    expect(n.body).toContain("86개");
  });

  it("로딩: role=status 「교열 중 — 숫자와 단위를 대조하고 있습니다…」", () => {
    const n = matchLoadingNotice();
    assertNoticeShape(n);
    expect(n.kind).toBe("editor-loading");
    expect(n.role).toBe("status");
    expect(n.title).toContain("교열 중");
  });

  it("느린 응답: role=alert + 경과 초 + [다시 시도]", () => {
    const during = slowMatchNotice(700);
    assertNoticeShape(during);
    expect(during.kind).toBe("editor-slow");
    expect(during.role).toBe("alert");
    expect(during.title).toContain("0.7초");
    expect(during.action).toEqual({ kind: "retry-match", label: "다시 시도" });

    const after = slowMatchDoneNotice(1500);
    assertNoticeShape(after);
    expect(after.kind).toBe("editor-slow-done");
    expect(after.role).toBe("alert");
    expect(after.title).toContain("1.5초");
    expect(after.action?.label).toBe("다시 시도");
  });
});

describe("스냅샷 상태 파일(매니페스트) — 생성·검증", () => {
  const liveManifest = buildStatusManifest({
    week: "2026-12-27",
    methodologyVersion: "7.3",
    mode: "live",
    reason: "ignored when live",
    builtAt: "2026-12-29 02:30:00 KST",
    hashMatched: 4,
    hashCompared: 4,
    apiCalls: 2,
    measuredClaims: 86,
    measuredQuestions: 7,
  });

  it("live 매니페스트: 스키마·측정 주·해시 대조 수·주간 스케줄·확인 절차 3개", () => {
    expect(liveManifest.schema).toBe("numtrail-status/v1");
    expect(liveManifest.week).toBe("2026-12-27");
    expect(liveManifest.mode).toBe("live");
    expect(liveManifest.reason).toBe("");
    expect(liveManifest.hashMatched).toBe(4);
    expect(liveManifest.hashCompared).toBe(4);
    expect(liveManifest.apiCalls).toBe(2);
    expect(liveManifest.measuredClaims).toBe(86);
    expect(liveManifest.measuredQuestions).toBe(7);
    expect(liveManifest.weeklySchedule.cron).toBe("0 18 * * 0");
    expect(liveManifest.verifySteps).toHaveLength(3);
  });

  it("매니페스트에 비밀·키·이메일·전화가 없다", () => {
    const txt = JSON.stringify(liveManifest);
    expect(txt).not.toMatch(/Bearer|secret|api[_-]?key|GENRANK_KEY/i);
    expect(txt).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    expect(txt).not.toMatch(/01[016789][\s-]?\d{3,4}[\s.-]?\d{4}/);
    expect(txt).not.toMatch(/https?:\/\//);
  });

  it("fallback 매니페스트는 사유를 남기고 live 매니페스트 reason 은 비운다", () => {
    const fb = buildStatusManifest({
      week: "2026-12-27",
      methodologyVersion: "7.3",
      mode: "snapshot-fallback",
      reason: "API 확인 실패: HTTP 503",
      builtAt: "2026-12-29 02:30:00 KST",
      hashMatched: 0,
      hashCompared: 0,
      apiCalls: 0,
      measuredClaims: 86,
      measuredQuestions: 7,
    });
    expect(fb.mode).toBe("snapshot-fallback");
    expect(fb.reason).toContain("HTTP 503");
    expect(liveManifest.reason).toBe("");
  });

  it("parseStatusManifest: 정상 JSON 은 그대로, 형식이 어긋나면 null", () => {
    const parsed = parseStatusManifest(JSON.parse(JSON.stringify(liveManifest)));
    expect(parsed).not.toBeNull();
    expect(parsed?.week).toBe("2026-12-27");
    expect(parsed?.mode).toBe("live");
    expect(parsed?.hashMatched).toBe(4);
    expect(parseStatusManifest(null)).toBeNull();
    expect(parseStatusManifest({})).toBeNull();
    expect(parseStatusManifest({ ...liveManifest, schema: "other/v1" })).toBeNull();
    expect(parseStatusManifest({ ...liveManifest, week: "2026/12/27" })).toBeNull();
    expect(parseStatusManifest({ ...liveManifest, mode: "unknown" })).toBeNull();
    expect(parseStatusManifest("string")).toBeNull();
  });
});
