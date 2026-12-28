"use client";

/**
 * 「잘린 꼬리 X-ray」 — 일반 복사(위험) vs 꼬리까지 복사(안전) 실시간 비교.
 *
 * - 같은 예시 숫자(94,000원)를 두 방식으로 비교한다.
 * - 일반 복사에서 빠지는 5가지 꼬리(기준 시점 · 모집단 · 분모/단위 · 조건/제외 · 방법론)가
 *   경고 칩으로 하나씩 표시되고, '이게 빠지면 어떻게 오해되는가' 1줄이 붙는다.
 * - 「꼬리까지 복사」로 바꾸면 5개 경고 칩("빠짐")이 사라지고 채워짐/교열문에 명시/교열문에 남김으로 바뀌며, 실제 복사 문장이 교체된다.
 * - 두 문장 모두 클립보드로 실제 복사된다(외부 API 0 · 브라우저 안에서만).
 */
import { useEffect, useMemo, useState } from "react";
import { buildCopySentence, mergeConditionSlots } from "@/lib/editor";
import { CONFIGURED_SITE_URL, runtimeOrigin } from "@/lib/site";
import type { PublicClaim } from "@/lib/schema";

interface TailRow {
  key: string;
  title: string;
  /** 일반 복사에서 빠지는 것 */
  before: string;
  /** 이게 빠지면 어떻게 오해되는가 — 1줄 */
  risk: string;
  /** 꼬리까지 복사에서 채워지는 것 */
  after: string;
  /** 꼬리까지 복사 칩에 보여 줄 상태 (채워짐 / 교열문에 명시 / 교열문에 남김) */
  safeState: string;
  /** 꼬리까지 복사에서도 원문에 없어 '확인 필요'로 남는 꼬리인지 */
  stillUnknown: boolean;
}

export default function TailCompare({
  claim,
  plainSentence,
}: {
  claim: PublicClaim;
  plainSentence: string;
}) {
  const [mode, setMode] = useState<"plain" | "safe">("plain");
  const [origin, setOrigin] = useState(CONFIGURED_SITE_URL);
  const [status, setStatus] = useState("");

  useEffect(() => {
    setOrigin(runtimeOrigin());
  }, []);

  const safeSentence = useMemo(() => buildCopySentence(claim, [], origin, { compact: true }), [claim, origin]);
  const safeFull = useMemo(() => buildCopySentence(claim, [], origin), [claim, origin]);

  const slots = useMemo(() => mergeConditionSlots(claim, []), [claim]);
  const slot = (field: string) => slots.find((s) => s.field === field);

  const tails: TailRow[] = useMemo(() => {
    const asOf = slot("as_of");
    const pop = slot("population");
    const unit = slot("unit_denominator");
    const metric = slot("metric");
    const target = slot("target");
    const asOfUnknown = !asOf || asOf.status === "unknown";
    const popUnknown = !pop || pop.status === "unknown";
    const unitUnknown = !unit || unit.status === "unknown";
    return [
      {
        key: "as_of",
        title: "기준 시점",
        before: "없음 — '언제 기준?'이 사라짐",
        risk: "언제 기준인지 없이 옮기면 오래된 가격을 오늘 값처럼 인용합니다.",
        after: asOfUnknown
          ? "원문에도 없음 → 교열문에 '조회 시점은 적혀 있지 않습니다'로 명시"
          : `${asOf?.value ?? "—"} (원문에서 복원)`,
        safeState: asOfUnknown ? "교열문에 명시" : "채워짐",
        stillUnknown: asOfUnknown,
      },
      {
        key: "population",
        title: "모집단 (범위)",
        before: "없음 — 대상 범위가 사라짐",
        risk: "범위 없이 옮기면 전국·서울, 민간·공공 값을 섞어 비교합니다.",
        after: popUnknown
          ? "원문에도 없음 → 지어내지 않고 교열문에 남김"
          : `${pop?.value ?? "—"} (원문에서 복원)`,
        safeState: popUnknown ? "교열문에 남김" : "채워짐",
        stillUnknown: popUnknown,
      },
      {
        key: "unit",
        title: "분모/단위",
        before: `${claim.rawNumber}만 남음 (단위·분모 없음)`,
        risk: "분모가 빠지면 한 개 가격을 한 대 총액처럼 읽게 됩니다.",
        after: unitUnknown
          ? "원문에도 없음 — 직접 확인 필요"
          : `${unit?.value ?? "—"}${metric?.value ? ` · ${metric.value}` : ""}${target?.value ? ` (${target.value})` : ""} — 원문에서 복원`,
        safeState: unitUnknown ? "교열문에 남김" : "채워짐",
        stillUnknown: unitUnknown,
      },
      {
        key: "condition",
        title: "조건/제외",
        before: "없음 — 규격·포함 여부 사라짐",
        risk: "조건이 빠지면 규격이 다른 값·별도 비용을 같은 조건으로 봅니다.",
        after: claim.conditionAbsenceSentence
          ? `원문에 없음 → 교열문에 그대로 적음: 「${claim.conditionAbsenceSentence}」`
          : "원문에 적힌 조건 그대로 — 덧붙인 조건 없음",
        safeState: "채워짐",
        stillUnknown: false,
      },
      {
        key: "methodology",
        title: "방법론 · 출처",
        before: "없음 — 출처·측정 주 사라짐",
        risk: "방법론이 없으면 출처도 측정 주도 없는 숫자가 됩니다.",
        after: `방법론 ${claim.methodologyVersion} · ${claim.measuredWeek} 주 · 출처: GenRank.com · 꼬리표 ${claim.tailPath}`,
        safeState: "채워짐",
        stillUnknown: false,
      },
    ];
  }, [claim, slots]);

  const filledCount = tails.filter((t) => !t.stillUnknown).length;
  const unknownCount = tails.length - filledCount;

  const copyPlain = async () => {
    try {
      await navigator.clipboard.writeText(plainSentence);
      setStatus("일반 복사 문장을 복사했습니다 — 꼬리 0/5 (기준 시점·모집단·분모·조건·방법론 없음)");
    } catch {
      setStatus("클립보드에 접근하지 못했습니다. 문장을 길게 눌러 직접 복사해 주세요.");
    }
  };

  const copySafe = async () => {
    try {
      await navigator.clipboard.writeText(safeSentence);
      try {
        const key = "numtrail_my_claims";
        const prev = JSON.parse(localStorage.getItem(key) || "[]") as string[];
        const next = Array.from(new Set([claim.claimId, ...prev])).slice(0, 100);
        localStorage.setItem(key, JSON.stringify(next));
        window.dispatchEvent(new Event("numtrail-vault-changed"));
      } catch {
        // localStorage 사용 불가 시 무시
      }
      setStatus(`꼬리까지 복사한 문장을 복사했습니다 — 꼬리 채움 ${filledCount}/5${unknownCount ? ` · 원문에 없어 지어내지 않은 ${unknownCount}개는 교열문에 명시/남김` : ""} · 보관함에 저장됨`);
    } catch {
      setStatus("클립보드에 접근하지 못했습니다. 문장을 길게 눌러 직접 복사해 주세요.");
    }
  };

  const isSafe = mode === "safe";
  return (
    <section className={`xray ${isSafe ? "xray-safe" : "xray-plain"}`} id="xray" aria-label="잘린 꼬리 X-ray — 일반 복사와 꼬리까지 복사 비교">
      <div className="xray-head">
        <div className="xray-title-row">
          <span className="kicker">잘린 꼬리 X-ray</span>
          <h2>숫자만 복사하면 5가지 꼬리가 잘립니다 — 꼬리까지 복사하면 5칸이 채워집니다</h2>
        </div>
        <div className="xray-switch" role="tablist" aria-label="비교 방식 선택">
          <button
            type="button"
            role="tab"
            aria-selected={!isSafe}
            className={`xray-tab ${!isSafe ? "is-active" : ""}`}
            onClick={() => {
              setMode("plain");
              setStatus("");
            }}
          >
            <span className="xray-tab-no">①</span> 일반 복사 <span className="xray-tab-meta">위험 · 꼬리 0/5</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isSafe}
            className={`xray-tab ${isSafe ? "is-active" : ""}`}
            onClick={() => {
              setMode("safe");
              setStatus("");
            }}
          >
            <span className="xray-tab-no">②</span> 꼬리까지 복사 <span className="xray-tab-meta">안전 · 채움 {filledCount} + 교열문 명시 {unknownCount}</span>
          </button>
        </div>
      </div>

      <div className="xray-preview" aria-live="polite">
        <div className="xray-preview-head">
          <span className={`xray-verdict ${isSafe ? "is-ok" : "is-warn"}`}>{isSafe ? "꼬리까지 복사 — 안전" : "일반 복사 — 위험"}</span>
          <span className="small">
            {isSafe
              ? `꼬리 채움 ${filledCount}/5${unknownCount ? ` · 원문에 없어 지어내지 않은 ${unknownCount}개는 교열문에 명시/남김` : ""} · ${safeSentence.length}자`
              : `꼬리 0/5 · ${plainSentence.length}자 — 출처·측정 주·방법론·꼬리표 0개`}
          </span>
        </div>
        <p className="xray-sentence">{isSafe ? safeSentence : plainSentence}</p>
        {isSafe ? (
          <details className="xray-full">
            <summary>전체 문장(질문 URL 포함) 보기</summary>
            <p className="xray-full-text">{safeFull}</p>
          </details>
        ) : (
          <p className="xray-risk-line">이 문장만 보면: 언제 기준인지, 어디를 대상으로 셌는지, 개당인지 총액인지 알 수 없습니다.</p>
        )}
      </div>

      <div className="xray-chips" aria-label="꼬리 5종 채움 상태">
        {tails.map((t) => (
          <span key={t.key} className={`tail-chip ${isSafe && !t.stillUnknown ? "is-ok" : isSafe && t.stillUnknown ? "is-unknown" : "is-warn"}`}>
            <span className="tail-chip-mark" aria-hidden="true">
              {isSafe ? (t.stillUnknown ? "!" : "✓") : "✕"}
            </span>
            <span className="tail-chip-name">{t.title}</span>
            <span className="tail-chip-state">{isSafe ? t.safeState : "빠짐"}</span>
          </span>
        ))}
      </div>

      <ol className="xray-rows">
        {tails.map((t) => (
          <li key={t.key} className={`xray-row ${isSafe ? "is-safe" : "is-plain"}`}>
            <div className="xray-row-title">{t.title}</div>
            <div className="xray-cell xray-before">
              <span className="cell-tag is-warn">일반 복사 · 빠짐</span>
              <div className="xray-cell-text">{t.before}</div>
              <div className="xray-risk">이게 빠지면 — {t.risk}</div>
            </div>
            <div className="xray-cell xray-after">
              <span className={`cell-tag ${t.stillUnknown ? "is-unknown" : "is-ok"}`}>
                꼬리까지 복사 · {t.stillUnknown ? `${t.safeState} · 확인 필요` : "채워짐"}
              </span>
              <div className="xray-cell-text">{t.after}</div>
            </div>
          </li>
        ))}
      </ol>

      <div className="xray-actions">
        <button type="button" className="btn btn-sm" onClick={copyPlain}>
          일반 복사 문장 복사
        </button>
        <button type="button" className="btn btn-sm btn-accent" onClick={copySafe}>
          꼬리까지 복사 문장 복사 (보관함 저장)
        </button>
        <a className="btn btn-sm" href={claim.tailPath}>
          이 숫자 꼬리표 보기
        </a>
        <a className="genrank-link nowrap" href={claim.genrankQuestionUrl} target="_blank" rel="noreferrer" title={`이 숫자의 GenRank.com 질문 원문 「${claim.questionText}」`}>
          GenRank.com ↗
        </a>
        {status ? (
          <span className="xray-status" role="status">
            {status}
          </span>
        ) : (
          <span className="small">예시: 「{plainSentence}」 — 실제 스냅샷 claim {claim.claimId} ({claim.aiSurface} · {claim.measuredAt})</span>
        )}
      </div>
    </section>
  );
}
