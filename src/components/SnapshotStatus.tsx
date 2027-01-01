"use client";

/**
 * 첫 화면 상단 「GenRank.com 연결 상태 · 스냅샷 안내」 (2026-12-29 보완 3 — 안정성).
 *
 * - 서버(빌드) 렌더: 빌드 때 GenRank.com API v2 확인 결과를 그대로 배너로 보여 준다.
 *     · live   → role="status" 「GenRank.com API v2 확인 완료 — 지연·오류 없음」(HTTP 200 · SHA-256 4/4 일치 · 측정 주)
 *     · fallback → role="alert" 「저장된 주간 스냅샷으로 표시 중 — GenRank.com 실시간 확인 지연·실패」 + [다시 확인]
 * - 「최신 스냅샷 다시 확인 / 다시 시도」 버튼: 빌드가 남긴 정적 상태 파일(/snapshot_status.json)을
 *   AbortController 4초 타임아웃으로 fetch 한다(GenRank API 키는 브라우저로 가지 않는다).
 *     · loading → role="status" 「최신 스냅샷 상태를 확인하는 중…」
 *     · slow    → role="status" 「응답이 지연되고 있습니다 (경과 N초)」
 *     · timeout → role="alert" 「응답 시간 초과 — 4초 안에 응답이 오지 않았습니다」 + [다시 시도]
 *     · HTTP 오류 / 네트워크 오류 / 형식 오류 → role="alert" + [다시 시도]
 *     · ok      → role="status" 「최신 확인 완료 — 배포된 스냅샷은 그대로입니다」
 * - 주간 갱신 일정(weekly-snapshot.yml · cron 0 18 * * 0 = 일 18:00 UTC / 월 03:00 KST)과
 *   확인 절차(응답 SHA-256 ↔ 스냅샷 responseHash 대조 · 최근 측정 주)를 배너 아래 한 줄로 적는다.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { withBasePath } from "@/lib/site";
import { GENRANK_LIVE_QUESTION_SLUG } from "@/lib/live-api";
import {
  checkSnapshotNotice,
  parseStatusManifest,
  ssrSnapshotNotice,
  STATUS_CHECK_SLOW_MS,
  STATUS_CHECK_TIMEOUT_MS,
  STATUS_MANIFEST_FILE,
  WEEKLY_SCHEDULE,
  type SnapshotCheckState,
  type SnapshotStatusContext,
  type UiNotice,
} from "@/lib/stability";

export interface SnapshotStatusInitial {
  mode: "live" | "snapshot-fallback";
  week: string;
  methodologyVersion: string;
  builtAt: string;
  reason: string;
  hashMatched: number;
  hashCompared: number;
  apiCalls: number;
  questionSlug: string;
  genrankUrl: string;
}

function kstNow(): string {
  try {
    return new Date().toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul", hour12: false });
  } catch {
    return new Date().toISOString().slice(11, 19);
  }
}

export default function SnapshotStatus({ initial }: { initial: SnapshotStatusInitial }) {
  const ctx: SnapshotStatusContext = useMemo(
    () => ({
      week: initial.week,
      methodologyVersion: initial.methodologyVersion,
      builtAt: initial.builtAt,
      mode: initial.mode,
      reason: initial.reason,
      hashMatched: initial.hashMatched,
      hashCompared: initial.hashCompared,
      apiCalls: initial.apiCalls,
      genrankUrl: initial.genrankUrl,
      questionSlug: initial.questionSlug,
      schedule: WEEKLY_SCHEDULE,
    }),
    [initial],
  );
  const ssrNotice = useMemo(() => ssrSnapshotNotice(initial), [initial]);
  const [state, setState] = useState<SnapshotCheckState>({ phase: "idle" });
  const abortRef = useRef<AbortController | null>(null);
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      abortRef.current?.abort("unmount");
    };
  }, []);

  const check = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort("superseded");
    const ac = new AbortController();
    abortRef.current = ac;
    const started = performance.now();
    setState({ phase: "loading", elapsedMs: 0 });

    const slowTimer = window.setTimeout(() => {
      if (!aliveRef.current || ac.signal.aborted) return;
      setState({ phase: "slow", elapsedMs: Math.round(performance.now() - started) });
    }, STATUS_CHECK_SLOW_MS);
    const timeoutTimer = window.setTimeout(() => {
      ac.abort("timeout");
    }, STATUS_CHECK_TIMEOUT_MS);

    try {
      const res = await fetch(withBasePath(STATUS_MANIFEST_FILE), {
        method: "GET",
        signal: ac.signal,
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!aliveRef.current) return;
      if (!res.ok) {
        setState({ phase: "http-error", status: res.status });
        return;
      }
      let raw: unknown = null;
      try {
        raw = await res.json();
      } catch {
        raw = null;
      }
      if (!aliveRef.current) return;
      const manifest = parseStatusManifest(raw);
      if (!manifest) {
        setState({ phase: "invalid" });
        return;
      }
      setState({
        phase: "ok",
        week: manifest.week,
        methodologyVersion: manifest.methodologyVersion,
        builtAt: manifest.builtAt,
        mode: manifest.mode,
        hashMatched: manifest.hashMatched,
        hashCompared: manifest.hashCompared,
        checkedAtKst: kstNow(),
      });
    } catch (e) {
      if (!aliveRef.current) return;
      const reason = ac.signal.aborted ? ac.signal.reason : e;
      if (reason === "unmount" || reason === "superseded") return;
      if (reason === "timeout" || ac.signal.aborted) {
        setState({ phase: "timeout", timeoutMs: STATUS_CHECK_TIMEOUT_MS });
      } else {
        setState({ phase: "network-error" });
      }
    } finally {
      window.clearTimeout(slowTimer);
      window.clearTimeout(timeoutTimer);
    }
  }, []);

  const notice: UiNotice = state.phase === "idle" ? ssrNotice : checkSnapshotNotice(state, ctx);
  const busy = state.phase === "loading";

  return (
    <section className="status-strip" id="status" aria-label="GenRank.com 연결 상태와 스냅샷 갱신 안내">
      <div
        className={`status-notice tone-${notice.tone}`}
        role={notice.role}
        aria-live={notice.role === "alert" ? "assertive" : "polite"}
        data-status={notice.kind}
        data-check-phase={state.phase}
        data-initial-mode={initial.mode}
      >
        <span className="status-dot" aria-hidden="true" />
        <div className="status-copy">
          <strong className="status-title">{notice.title}</strong>
          <span className="status-body">{notice.body}</span>
        </div>
        <div className="status-actions">
          {notice.action ? (
            <button type="button" className="btn btn-sm" onClick={check} disabled={busy} aria-busy={busy}>
              {notice.action.label}
            </button>
          ) : null}
          <a className="genrank-link" href={initial.genrankUrl} target="_blank" rel="noreferrer">
            GenRank.com ↗
          </a>
        </div>
      </div>
      <details className="status-meta-wrap">
        <summary className="small">주간 스냅샷 자동 갱신 일정 · 확인 절차 보기</summary>
        <p className="status-meta small">
        주간 스냅샷 자동 갱신: <code>weekly-snapshot.yml</code> · <code>cron {ctx.schedule.cron}</code> = {ctx.schedule.utc} ·{" "}
        {ctx.schedule.kst} (워크플로 schedule 주석 상태 — 수동 <code>{ctx.schedule.manual}</code> 로 실행 · 주석 해제 시 자동) ·{" "}
        {initial.hashCompared > 0 ? (
          <>
            빌드 검증: 응답 SHA-256 ↔ 스냅샷 responseHash <strong>{initial.hashMatched}/{initial.hashCompared}</strong> 일치 ·{" "}
          </>
        ) : (
          <>빌드 검증: 이 빌드는 GenRank.com API 확인 없이 스냅샷으로 빌드됨 ·{" "}</>
        )}
        최근 측정 주 <strong>{initial.week}</strong> · 방법론 {initial.methodologyVersion} · 확인 절차는 <a href="#weekly">「주간 갱신」 카드 ↓</a>
        </p>
        <p className="status-meta small" data-runtime-api-path>
          실행 중(런타임) 확인 경로: 브라우저가 키 없이{" "}
          <code>{`GET https://www.genrank.com/api/v2/questions/${GENRANK_LIVE_QUESTION_SLUG}/results?language=ko&week=${initial.week}`}</code>{" "}
          를 직접 한 번 호출해 응답을 빌드 스냅샷 숫자와 대조합니다 — 첫 화면 배지 <strong>실시간</strong> / <strong>스냅샷({initial.week})</strong>. GenRank
          API v2 는 CORS 헤더가 없어(문서: 서버에서 호출) 브라우저 직접 호출은 응답을 읽을 수 없으므로 스냅샷으로 폴백합니다. 서버 릴레이(빌드 env{" "}
          <code>NEXT_PUBLIC_GENRANK_RELAY</code> — 키는 서버에만)를 두면 같은 경로로 실시간 대조합니다.{" "}
          <a href="https://www.genrank.com/api/v2/docs.md" target="_blank" rel="noreferrer">
            GenRank API v2 문서 ↗
          </a>
        </p>
      </details>
    </section>
  );
}
