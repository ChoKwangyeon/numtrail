"use client";

/**
 * 첫 화면 맨 앞 「숫자 비교 자격표 · 견적 줄자」 (2026-12-29 · AI 3사 고도화 회의 합의 1순위)
 *
 * 「인용 교열기」와 다른 사용자 행동 — 글을 쓰는 사람이 아니라 **견적을 받고 답장을 쓰기 직전(또는 숫자 두 개를 빼기 전)**
 * 비교해도 되는 숫자인지 확인한다.
 *  ① 첫 줄 발견: 공개 숫자 86개 중 기준 시점·범위·모집단을 **둘 다 복원하지 못한 숫자 56개(65.1%)**, 둘 다 복원된 숫자는 5개뿐.
 *  ② 견적 줄자: 평수·총액 → 평당가 → AI 표의 등급 구간 대입. 기본값 24평 · 3,000만 원 → 평당 125만 원 →
 *     Claude 표 '고급형(120~180만 원)' vs Gemini 표 '기본형/가성비(120~150만 원)' — 같은 금액인데 등급 이름이 다르다.
 *  ③ 두 숫자 자격 대조: 86개 중 두 개를 골라 5가지 조건(대상·지표 / 단위·분모 / 기준 시점 / 범위·모집단 / 추가 조건)을 대조하고
 *     판정(같은 기준 / 비교 기준 다름 / 비교 보류) + [확인해야 할 조건 복사].
 * 모든 수치는 src/data/public_index_v2_7.json claim 필드에서 그대로 계산한다(지어낸 수 없음 · 공식 원자료 미대조 86/86).
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import publicIndex from "@/data/public_index_v2_7.json";
import type { PublicClaim, PublicIndex } from "@/lib/schema";
import {
  auditNumbers,
  comparePair,
  evaluateRuler,
  formatWon,
  nearestTierNote,
  pyeongTiers,
} from "@/lib/compare";

const index = publicIndex as unknown as PublicIndex;
const CLAIMS: PublicClaim[] = index.claims;
const BY_ID = new Map(CLAIMS.map((c) => [c.claimId, c]));
const DEFAULT_A = "clm_99d412a0045f"; // Claude Haiku 5.5 · 아파트 인테리어 고급형 · 평당 120~180만 원
const DEFAULT_B = "clm_096be62cbc8f"; // Gemini 3.5 Flash-Lite · 아파트 인테리어 기본형/가성비(올수리) · 평당 120~150만 원

const AI_ORDER = ["Claude Haiku 5.5", "Gemini 3.5 Flash-Lite", "Google AI Overviews", "GPT-6 Luna", "Naver AI Briefing", "Naver AI Tab"];

export default function CompareBoard({
  week = index.generated_for_week,
  methodologyVersion = index.methodology_version,
}: {
  week?: string;
  methodologyVersion?: string;
} = {}) {
  const audit = useMemo(() => auditNumbers(CLAIMS), []);
  const tiers = useMemo(() => pyeongTiers(CLAIMS), []);
  const tiersByAi = useMemo(() => {
    const m = new Map<string, typeof tiers>();
    for (const t of tiers) {
      const arr = m.get(t.aiSurface) ?? [];
      arr.push(t);
      m.set(t.aiSurface, arr);
    }
    return Array.from(m.entries()).sort((a, b) => {
      const ia = AI_ORDER.indexOf(a[0]);
      const ib = AI_ORDER.indexOf(b[0]);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
  }, [tiers]);

  const [pyeong, setPyeong] = useState("24");
  const [total, setTotal] = useState("3000");
  const [aId, setAId] = useState(DEFAULT_A);
  const [bId, setBId] = useState(DEFAULT_B);
  const [copyNote, setCopyNote] = useState("");

  const ruler = useMemo(
    () => evaluateRuler(Number(pyeong), Number(total), tiers),
    [pyeong, total, tiers],
  );
  const matchedIds = useMemo(() => new Set(ruler.matches.map((t) => t.claimId)), [ruler]);
  const matchByAi = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const t of ruler.matches) {
      const arr = m.get(t.aiSurface) ?? [];
      arr.push(t.target);
      m.set(t.aiSurface, arr);
    }
    return m;
  }, [ruler]);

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
    <section className="compare-board" id="compare" aria-label="숫자 비교 자격표 — 견적 줄자">
      <p className="kicker">숫자꼬리 · 숫자 비교 자격표</p>
      <h1>같은 원(₩)이라고, 같은 기준일까요?</h1>
      <p className="lead">
        AI가 알려 준 숫자 두 개를 비교하기 전에 — 기준 시점·범위·모집단·단위가 같은지 공개 숫자 {audit.total}개로 대조합니다.
        인테리어 견적을 받고 <strong>답장을 쓰기 직전</strong>에 여는 「견적 줄자」. 숫자의 사실 여부를 판정하지 않고, 비교해도 되는 숫자인지만 봅니다.
      </p>
      <p className="compare-audit" data-audit="headline">
        GenRank.com 측정 주 <strong>{week}</strong> · 방법론 {methodologyVersion} 공개 숫자 <strong>{audit.total}개</strong> 중{" "}
        <strong className="big">{audit.bothMissing}개({audit.bothPct}%)</strong>는 <strong>기준 시점과 범위·모집단을 둘 다 복원하지 못했습니다.</strong>{" "}
        둘 다 복원된 숫자는 <strong>{audit.bothRestored}개</strong>뿐입니다. ·{" "}
        <a className="genrank-link nowrap" href="https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment" target="_blank" rel="noreferrer">
          GenRank.com 원문 ↗
        </a>
      </p>

      <div className="ruler-panel" aria-label="견적 줄자 — 내 견적이 AI 표에서 어느 등급인가">
        <h2>① 견적 줄자 — 내 견적은 AI 표에서 어느 등급인가</h2>
        <div className="ruler-inputs">
          <label>
            평수
            <input
              type="number"
              inputMode="decimal"
              min={1}
              step={1}
              value={pyeong}
              aria-label="평수"
              onChange={(e) => setPyeong(e.target.value)}
            />
            평
          </label>
          <label>
            총 견적
            <input
              type="number"
              inputMode="numeric"
              min={1}
              step={100}
              value={total}
              aria-label="총 견적 (만 원)"
              onChange={(e) => setTotal(e.target.value)}
            />
            만 원
          </label>
          {ruler.valid ? (
            <span className="ruler-result" role="status">
              = 평당 <strong>{ruler.perPyeongManwon}만 원</strong> ({formatWon(ruler.perPyeongWon ?? 0)}/평)
            </span>
          ) : null}
        </div>

        {!ruler.valid ? (
          <p className="status-notice tone-warn ruler-invalid" role="alert" data-notice="ruler-invalid">
            <span className="status-dot" aria-hidden="true" />
            <span className="status-copy">
              <strong className="status-title">{ruler.message}</strong>
            </span>
          </p>
        ) : (
          <>
            <ul className="tier-groups" aria-label="AI별 평당 단가 등급 구간 — 내 평당가가 들어가는 구간 강조">
              {tiersByAi.map(([ai, list]) => {
                const hits = matchByAi.get(ai) ?? [];
                return (
                  <li key={ai} className={`tier-group ${hits.length ? "has-hit" : ""}`}>
                    <div className="tier-ai">{ai}</div>
                    <div className="tier-chips">
                      {list.map((t) => {
                        const hit = matchedIds.has(t.claimId);
                        return (
                          <Link
                            key={t.claimId}
                            href={t.tailPath}
                            className={`tier-chip ${hit ? "is-hit" : ""}`}
                            title={`${t.rawNumber} · 꼬리표 보기`}
                          >
                            {hit ? "● " : ""}
                            {t.target.replace("아파트 인테리어 ", "")} {t.rawNumber.replace(/평당\s*/g, "")}
                          </Link>
                        );
                      })}
                    </div>
                    <div className="tier-verdict small">
                      {hits.length > 0 ? (
                        <>
                          내 평당가 포함: <strong>{hits.join(" / ")}</strong>
                        </>
                      ) : (
                        nearestTierNote(ruler.perPyeongWon ?? 0, tiers, ai) || "해당 구간 없음"
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="small ruler-note">
              예: <strong>24평 · 3,000만 원 → 평당 125만 원</strong>이면 Claude 표에는 <strong>고급형(120~180만 원)</strong>, Gemini 표에는{" "}
              <strong>기본형/가성비(120~150만 원)</strong> — 같은 금액인데 두 AI가 붙인 등급 이름이 정반대입니다. (실제 86개 claim의 평당 단가 구간 ·
              구간 안 금액은 <Link href="#compare">자격표</Link>와 꼬리표에서 확인 · 공식 원자료 미대조 86/86)
            </p>
          </>
        )}
      </div>

      <div className="pair-panel" aria-label="두 숫자 자격 대조">
        <h2>② 두 숫자 자격 대조 — 이 두 숫자, 바로 빼도 될까요</h2>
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
          ※ 이 표는 86개 공개 숫자의 <strong>조건 필드</strong>만 대조합니다. 숫자의 사실 여부(공식 원자료 일치)를 판정하지 않으며, 공식 원자료 대조는
          86/86 미대조입니다. GenRank.com 측정 주가 같다는 말은 AI 답변을 수집한 시점이 같다는 뜻이지, 인용된 숫자의 기준 시점이 같다는 뜻이 아닙니다.
        </p>
      </div>
    </section>
  );
}
