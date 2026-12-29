"use client";

/**
 * 「두 숫자 비교 자격표」 (v2.9 CompareBoard → 2026-12-30 v3 대개편에서 두 번째 섹션으로 이동 · 접힌 details 안)
 *
 * 첫 화면의 「인테리어 견적 줄자」(QuoteRuler.tsx)가 평수·총액 하나를 AI 표 13개 구간에 대입한다면,
 * 이 표는 86개 공개 숫자 중 두 개를 골라 5가지 조건(대상·지표 / 단위·분모 / 기준 시점 / 범위·모집단 / 추가 조건)을
 * 대조하고 판정(같은 기준 / 비교 기준 다름 / 비교 보류) + [확인해야 할 조건 복사]를 돌려준다.
 * 모든 값은 src/data/public_index_v2_7.json claim 필드에서만 계산한다(공식 원자료 미대조 86/86).
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import publicIndex from "@/data/public_index_v2_7.json";
import type { PublicClaim, PublicIndex } from "@/lib/schema";
import { comparePair } from "@/lib/compare";

const index = publicIndex as unknown as PublicIndex;
const CLAIMS: PublicClaim[] = index.claims;
const BY_ID = new Map(CLAIMS.map((c) => [c.claimId, c]));
const DEFAULT_A = "clm_99d412a0045f"; // Claude Haiku 5.5 · 아파트 인테리어 고급형 · 평당 120~180만 원
const DEFAULT_B = "clm_096be62cbc8f"; // Gemini 3.5 Flash-Lite · 아파트 인테리어 기본형/가성비(올수리) · 평당 120~150만 원

export default function CompareBoard({
  week = index.generated_for_week,
  methodologyVersion = index.methodology_version,
}: {
  week?: string;
  methodologyVersion?: string;
} = {}) {
  const [aId, setAId] = useState(DEFAULT_A);
  const [bId, setBId] = useState(DEFAULT_B);
  const [copyNote, setCopyNote] = useState("");

  const a = BY_ID.get(aId) ?? CLAIMS.find((c) => c.claimId === DEFAULT_A) ?? CLAIMS[0];
  const b = BY_ID.get(bId) ?? CLAIMS.find((c) => c.claimId === DEFAULT_B) ?? CLAIMS[1] ?? CLAIMS[0];
  const cmp = useMemo(() => comparePair(a, b), [a, b]);

  const copyAsk = async () => {
    try {
      await navigator.clipboard.writeText(cmp.ask.join("\n"));
      setCopyNote(`확인 질문 ${cmp.ask.length}개를 복사했습니다`);
    } catch {
      setCopyNote("클립보드에 접근하지 못했습니다");
    }
  };

  return (
    <section className="pair-panel" id="pair-board" aria-label="두 숫자 비교 자격표">
      <p className="pair-intro">
        공개 숫자 {CLAIMS.length}개 중 두 개를 골라 <strong>대상·지표 / 단위·분모 / 기준 시점 / 범위·모집단 / 추가 조건</strong> 5가지를 대조합니다.
        숫자의 사실 여부를 판정하지 않고, <strong>비교해도 되는 숫자인지</strong>만 봅니다. · GenRank.com 측정 주 <strong>{week}</strong> · 방법론{" "}
        {methodologyVersion}
      </p>
      <div className="pair-selects">
        <label>
          숫자 A
          <select aria-label="숫자 A" value={aId} onChange={(e) => setAId(e.target.value)}>
            {CLAIMS.map((c) => (
              <option key={c.claimId} value={c.claimId}>
                {c.rawNumber} — {c.target} ({c.aiSurface})
              </option>
            ))}
          </select>
        </label>
        <label>
          숫자 B
          <select aria-label="숫자 B" value={bId} onChange={(e) => setBId(e.target.value)}>
            {CLAIMS.map((c) => (
              <option key={c.claimId} value={c.claimId}>
                {c.rawNumber} — {c.target} ({c.aiSurface})
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="pair-links small">
        <span>
          A: <Link href={a.tailPath}>꼬리표 보기 →</Link>{" "}
          <a className="genrank-link nowrap" href={a.genrankQuestionUrl} target="_blank" rel="noreferrer">
            GenRank.com ↗
          </a>
        </span>
        <span>
          B: <Link href={b.tailPath}>꼬리표 보기 →</Link>{" "}
          <a className="genrank-link nowrap" href={b.genrankQuestionUrl} target="_blank" rel="noreferrer">
            GenRank.com ↗
          </a>
        </span>
      </div>
      <div className="table-scroll">
        <table className="compare-table">
          <thead>
            <tr>
              <th>조건</th>
              <th>숫자 A</th>
              <th>숫자 B</th>
              <th>판정</th>
            </tr>
          </thead>
          <tbody>
            {cmp.rows.map((r) => (
              <tr key={r.key} data-row={r.key} data-status={r.status}>
                <th scope="row">{r.label}</th>
                <td>{r.a}</td>
                <td>{r.b}</td>
                <td>
                  <span className={`cmp-pill cmp-${r.status}`}>{r.statusLabel}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={`verdict verdict-${cmp.verdict}`} role="status" data-verdict={cmp.verdict}>
        <strong>판정: {cmp.verdictLabel}</strong> — {cmp.reason}
      </div>
      <div className="pair-actions">
        <button type="button" className="btn btn-accent btn-sm" onClick={copyAsk}>
          확인해야 할 조건 복사 ({cmp.ask.length}개 질문)
        </button>
        <span className="small" role="status">
          {copyNote}
        </span>
      </div>
      <details className="pair-ask">
        <summary>복사될 질문 미리 보기</summary>
        <ol>
          {cmp.ask.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ol>
      </details>
      <p className="small pair-caveat">
        ※ 이 표는 {CLAIMS.length}개 공개 숫자의 <strong>조건 필드</strong>만 대조합니다. 숫자의 사실 여부(공식 원자료 일치)를 판정하지 않으며, 공식
        원자료 대조는 86/86 미대조입니다. GenRank.com 측정 주가 같다는 말은 AI 답변을 수집한 시점이 같다는 뜻이지, 인용된 숫자의 기준 시점이 같다는
        뜻이 아닙니다.
      </p>
    </section>
  );
}
