"use client";

/**
 * v6 (2027-01-02) 첫 화면 상태 배지 — 「실시간」 / 「스냅샷(2026-12-27)」
 *
 *  - 페이지를 열면(런타임 · 브라우저) 공개 GenRank.com API 를 **키 없이** 직접 한 번 호출해
 *    현재 응답(response_text)을 빌드 스냅샷의 숫자와 대조한다(src/lib/live-api.ts).
 *  - 성공하면 배지 「실시간」 + "스냅샷 숫자 13/13 그대로 · 바뀐 숫자 0건".
 *  - 실패(응답 읽기 불가 · HTTP 401 · 타임아웃 · 형식 오류)하면 배지 「스냅샷(2026-12-27)」 로 두고
 *    실패 사유를 그대로 적는다 — 화면의 모든 수치는 빌드 스냅샷으로 계속 동작한다.
 *  - Authorization 헤더·API 키는 브라우저에 넣지 않는다. (선택) NEXT_PUBLIC_GENRANK_RELAY 서버 릴레이를
 *    빌드 때 넣으면 같은 경로로 서버(키 보관)를 거쳐 응답을 받는다 — 키는 여전히 브라우저에 없다.
 *  - [지금 갱신] 버튼으로 다시 확인할 수 있고, 확인 중/지연/실패는 role="status" 로 알린다.
 *  - API 경로 전문은 바로 아래 「GenRank.com 연결 상태」 카드(#status)의 펼친 안내에 적는다.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import publicIndex from "@/data/public_index_v2_7.json";
import type { PublicClaim, PublicIndex } from "@/lib/schema";
import {
  GENRANK_RELAY_URL,
  liveCheckNote,
  liveBadgeSnapshot,
  runLiveCheck,
  type LiveCheckResult,
  type LiveClaimCheck,
} from "@/lib/live-api";

const INDEX = publicIndex as unknown as PublicIndex;

/** 스냅샷 대조 대상: 아파트 인테리어 평당 단가 claim 13개(원/평) */
function interiorPerPyeongClaims(claims: PublicClaim[]): LiveClaimCheck[] {
  return claims
    .filter((c) => c.unitDenominator === "원/평" && c.questionSlug === "home-remodeling-transactional-apartment")
    .map((c) => ({ claimId: c.claimId, modelId: c.modelId, rawNumber: c.rawNumber }));
}

export default function LiveStatusBadge({
  week,
  slug = "home-remodeling-transactional-apartment",
}: {
  week: string;
  slug?: string;
}) {
  const claims = useMemo(() => interiorPerPyeongClaims(INDEX.claims), []);
  const [result, setResult] = useState<LiveCheckResult | null>(null);
  const [phase, setPhase] = useState<"checking" | "done">("checking");
  const [elapsed, setElapsed] = useState(0);
  const started = useRef(0);
  const alive = useRef(true);
  const runSeq = useRef(0);

  const check = useCallback(async () => {
    const seq = ++runSeq.current;
    setPhase("checking");
    setElapsed(0);
    started.current = performance.now();
    const tick = window.setInterval(() => {
      if (alive.current) setElapsed(Math.round((performance.now() - started.current) / 100) / 10);
    }, 400);
    const r = await runLiveCheck({ week, claims, slug });
    window.clearInterval(tick);
    if (!alive.current || seq !== runSeq.current) return;
    setResult(r);
    setPhase("done");
  }, [claims, slug, week]);

  useEffect(() => {
    alive.current = true;
    void check();
    return () => {
      alive.current = false;
    };
  }, [check]);

  const badge = phase === "checking" ? liveBadgeSnapshot(week) : result ? result.badge : liveBadgeSnapshot(week);
  const state = phase === "checking" ? "checking" : result?.state === "live" ? "live" : "snapshot";
  const note =
    phase === "checking"
      ? slowNote(elapsed)
      : liveCheckNote(result, week, Boolean(GENRANK_RELAY_URL));

  return (
    <section
      className="livebar"
      id="live-status"
      aria-label="GenRank.com 공개 API 실시간 확인 상태"
      data-live-state={state}
      data-live-badge={badge}
      data-live-via={result?.via ?? (GENRANK_RELAY_URL ? "relay" : "direct")}
    >
      <span className={`livebar-badge is-${state}`} data-live-badge-chip>
        <span className="livebar-dot" aria-hidden="true" />
        {badge}
      </span>
      <span className="livebar-note" role="status" aria-live="polite" data-live-note>
        {note}
      </span>
      <button type="button" className="btn btn-sm livebar-btn" onClick={() => void check()} disabled={phase === "checking"} data-action="live-refresh">
        {phase === "checking" ? "확인 중…" : "지금 갱신"}
      </button>
    </section>
  );
}

function slowNote(elapsed: number): string {
  if (elapsed >= 1.2) return `응답이 지연되고 있습니다 (경과 ${elapsed.toFixed(1)}초) — 빌드 스냅샷으로 계속 표시 중`;
  return "GenRank.com 공개 API 를 실행 중에 직접 불러 확인하는 중… (키 없음)";
}
