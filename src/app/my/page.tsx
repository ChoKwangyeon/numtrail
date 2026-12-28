"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import publicIndex from "@/data/public_index_v2_7.json";
import tailStatus from "@/data/tail_status_v2_7.json";
import { TAIL_STATUS_LABEL, type PublicIndex, type TailStatus } from "@/lib/schema";
import ClaimCopyBlock from "@/components/ClaimCopyBlock";

const index = publicIndex as unknown as PublicIndex;
const byId = new Map(index.claims.map((c) => [c.claimId, c]));
const statuses = (tailStatus as unknown as { statuses: Record<string, { latestStatus: TailStatus; weekCount: number; latestWeek: string; trackingComparison: string }> }).statuses;

export default function MyTagsPage() {
  const [ids, setIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("numtrail_my_claims") || "[]") as string[];
      setIds(saved);
    } catch {
      setIds([]);
    }
    setReady(true);
  }, []);

  const clear = () => {
    try {
      for (const id of ids) localStorage.removeItem(`numtrail_claim_${id}`);
      localStorage.removeItem("numtrail_my_claims");
    } catch {
      // ignore
    }
    setIds([]);
  };

  return (
    <article className="page">
      <p className="muted">내 숫자 꼬리표 · 이 브라우저에만 저장됩니다 (서버 저장 0)</p>
      <h1>내가 복사한 숫자 꼬리표</h1>
      <p>
        &lsquo;꼬리까지 복사&rsquo;를 누른 숫자 주장의 꼬리표 ID만 이 브라우저에 모아 둡니다(복사문 전문·사용자 입력 조건은 저장하지
        않습니다). 각 꼬리표 페이지에서 측정 시점 기록과 복사 문장을 다시 볼 수 있습니다.
      </p>
      {ready && ids.length === 0 ? (
        <div className="callout" role="status" data-notice="my-empty">
          아직 복사한 꼬리표가 없습니다. <Link href="/">교열기에서 문장을 교열하고 &lsquo;꼬리까지 복사&rsquo;를 눌러 보세요.</Link>
        </div>
      ) : null}
      <ul className="list-clean">
        {ids.map((id) => {
          const c = byId.get(id);
          const st = statuses[id];
          return (
            <li key={id}>
              <div style={{ fontWeight: 800 }}>
                {c ? `${c.rawNumber} — ${c.target}` : "꼬리표"}{" "}
                <Link href={`/t/${id}/`}>꼬리표 보기 →</Link>
                {c ? (
                  <>
                    {" "}
                    <a className="genrank-link nowrap" href={c.genrankQuestionUrl} target="_blank" rel="noreferrer">
                      GenRank.com ↗
                    </a>
                  </>
                ) : null}
              </div>
              {c ? (
                <div style={{ marginTop: 4 }}>
                  <ClaimCopyBlock claim={c} showQuote={false} className="btn btn-sm" full />
                </div>
              ) : null}
              {c && st ? (
                <div className="small">
                  {c.aiSurface} · {c.measuredAt} · 최근 상태: {TAIL_STATUS_LABEL[st.latestStatus]} ({st.latestWeek}) · 기록된 측정 주 {st.weekCount}개
                  {st.trackingComparison === "single_week_no_comparison" ? " · 측정 시점 고정 기록" : ""}
                </div>
              ) : null}
              {!c ? (
                <div className="small dev-term">{id}</div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {ids.length > 0 ? (
        <button type="button" className="btn btn-sm" onClick={clear}>
          이 브라우저의 목록 비우기
        </button>
      ) : null}
    </article>
  );
}
