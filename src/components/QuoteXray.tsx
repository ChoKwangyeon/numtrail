/**
 * v4 「AI 6곳 견적 편차 X-ray」 (2026-12-31)
 *
 * 같은 질문에 GenRank.com 이 모은 AI 6곳의 답변을 모델별로 나란히 놓고,
 * 각 모델이 말한 평당 단가 구간(원/평)을 0~250만 원/평 눈금 위에 그린다.
 *
 *  - 수치는 전부 src/data/public_index_v2_7.json claim 필드(평당 단가 13개 · 총 공사비 2개)에서만 계산한다.
 *    새 통계·확률·퍼센트 없음.
 *  - 평당 단가를 말하지 않은 모델은 숫자를 채우지 않는다:
 *      Naver AI Briefing = 평당 단가 미제시(총 공사비만) · Naver AI Tab = 가격 숫자 0개
 *  - 배경 3구간 경계는 v4 영수증과 같은 하한 중앙값 150만 원/평 · 상한 중앙값 190만 원/평.
 *  - 카드 머리에 질문 원문 링크(GenRank.com 원문 ↗) — 데이터 바로 옆에 출처가 붙는다.
 */
import publicIndex from "@/data/public_index_v2_7.json";
import type { PublicIndex } from "@/lib/schema";
import {
  buildXray,
  formatNumber,
  manwonShort,
  spreadAtPyeongText,
  XRAY_SCALE_MAX_WON,
  type XrayData,
} from "@/lib/xray";

const XRAY: XrayData | null = buildXray((publicIndex as unknown as PublicIndex).claims);

const TICKS: { won: number; label: string }[] = [
  { won: 0, label: "0" },
  { won: 500000, label: "50" },
  { won: 1000000, label: "100" },
  { won: 1500000, label: "150" },
  { won: 1900000, label: "190" },
  { won: XRAY_SCALE_MAX_WON, label: "250+" },
];

const pct = (won: number) => Math.max(0, Math.min(100, (won / XRAY_SCALE_MAX_WON) * 100));

export default function QuoteXray() {
  if (!XRAY) return null;
  const x = XRAY;

  return (
    <section
      className="axr"
      id="ai-xray"
      aria-label="AI 6곳 견적 편차 X-ray — 같은 질문에 AI 6곳이 말한 평당 단가 구간"
      data-xray-models={x.counts.models}
      data-xray-segments={x.counts.perPyeongSegments}
    >
      <header className="axr-head">
        <p className="axr-kicker">숫자꼬리 · AI 6곳 견적 편차 X-ray</p>
        <h2 className="axr-title">
          같은 질문에 AI {x.counts.models}곳 중 {x.counts.perPyeongModels}곳만 평당 단가를 숫자로 말했습니다
        </h2>
        <p className="axr-sub">
          「{x.questionText}」 · GenRank.com 질문 원문:{" "}
          <a className="genrank-link is-url" href={x.questionUrl} target="_blank" rel="noreferrer">
            {x.questionUrl} ↗
          </a>{" "}
          · 측정 주 {x.week} · 방법론 {x.methodologyVersion}
        </p>
        <ul className="axr-counts" aria-label="응답 요약">
          <li data-xray-count="segments">
            <b>{x.counts.perPyeongSegments}</b>
            <span>평당 단가 구간</span>
          </li>
          <li data-xray-count="per-pyeong-models">
            <b>{x.counts.perPyeongModels}</b>
            <span>곳 평당 제시</span>
          </li>
          <li data-xray-count="total-only-models">
            <b>{x.counts.totalOnlyModels}</b>
            <span>곳 총액만</span>
          </li>
          <li data-xray-count="no-price-models">
            <b>{x.counts.noPriceModels}</b>
            <span>곳 가격 없음</span>
          </li>
        </ul>
      </header>

      <div className="axr-body">
        <div className="axr-chart" role="group" aria-label="AI 모델별 평당 단가 구간 — 눈금 0~250만 원/평">
        <div className="axr-axis" aria-hidden="true">
          {TICKS.map((t) => (
            <span key={t.won} style={{ left: `${pct(t.won)}%` }}>
              {t.label}
            </span>
          ))}
        </div>
        <p className="axr-legend">
          평당 단가 (만 원/평) · 배경 3구간: 낮음 &lt; {manwonShort(x.thresholds.lowerMedian)}(하한 중앙값) · 중간{" "}
          {manwonShort(x.thresholds.lowerMedian)}~{manwonShort(x.thresholds.upperMedian)}(상한 중앙값) · 높음 &gt;{" "}
          {manwonShort(x.thresholds.upperMedian)} 원/평
        </p>

        <ol className="axr-list">
          {x.models.map((m) => (
            <li className="axr-row" key={m.modelId} data-model={m.modelId} data-status={m.status}>
              <div className="axr-row-head">
                <span className="axr-model">{m.name}</span>
                <span className="axr-badge" data-xray-badge>
                  {m.badge}
                </span>
              </div>

              {m.status === "per_pyeong" ? (
                <div
                  className="axr-track"
                  style={{ height: `${m.lanes * 13 + 2}px` }}
                  role="img"
                  aria-label={`${m.name}: ${m.rangeLabel} — ${m.note}`}
                >
                  {m.segments.map((s) => (
                    <span
                      key={s.claimId}
                      className={`axr-seg${s.openEnded ? " is-open" : ""}`}
                      style={{ left: `${s.leftPct}%`, width: `${s.widthPct}%`, top: `${s.lane * 13}px` }}
                      title={`${m.shortName} · ${s.name} · ${s.rawNumber}`}
                      data-claim={s.claimId}
                    />
                  ))}
                </div>
              ) : m.status === "total_only" ? (
                <div className="axr-nobar is-total" data-xray-nobar="total_only">
                  평당 단가 미제시 — 총 공사비만 (원/건)
                </div>
              ) : (
                <div className="axr-nobar is-none" data-xray-nobar="no_price">
                  가격 숫자 0개 — 평당·총액 모두 없음
                </div>
              )}

              <p className="axr-note">{m.note}</p>
            </li>
          ))}
        </ol>
        </div>

        <div className="axr-findings" aria-label="X-ray에서 드러난 사실">
        {x.lowest ? (
          <p className="axr-find" data-xray-finding="lowest-highest">
            <b>가장 낮은 구간</b> {x.lowest.shortName} &lsquo;{x.lowest.name}&rsquo; {x.lowest.rawNumber}
            {x.highestOpen.length > 0 ? (
              <>
                {" "}
                ↔ <b>가장 높은 구간</b>{" "}
                {x.highestOpen.map((i, n) => (
                  <span key={i.claimId}>
                    {n > 0 ? " · " : ""}
                    {i.shortName} &lsquo;{i.tierName}&rsquo;
                  </span>
                ))}{" "}
                {x.highestOpen[0].rawNumber}
              </>
            ) : null}
            {x.highestClosed.length > 0 ? (
              <> ({x.highestClosed.map((i) => `${i.shortName} ‘${i.tierName}’`).join(" · ")}는 200~250만 원)</>
            ) : null}
          </p>
        ) : null}

        {x.sameRangeGroups.map((g) => (
          <p className="axr-find" key={g.key} data-same-range={g.key}>
            같은 <b>{g.label}</b> 구간을 {g.items.length}곳이 서로 다른 이름으로 —{" "}
            {g.items.map((i, n) => (
              <span key={i.claimId}>
                {n > 0 ? " · " : ""}
                {i.shortName} &lsquo;{i.tierName}&rsquo;
              </span>
            ))}
          </p>
        ))}

        <p className="axr-find" data-xray-finding="spread">
          AI {x.counts.perPyeongModels}곳 평당 단가를 모두 펼치면{" "}
          <b>
            {manwonShort(x.spread.minWon)} ~ {manwonShort(x.spread.maxWon)} 원/평{x.spread.openEnded ? "(이상 구간 포함)" : ""}
          </b>{" "}
          → {x.spread.pyeong}평이면 {spreadAtPyeongText(x.spread)} (
          {formatNumber(Math.round(x.spread.gapAt24 / 10000))}만 원 차이)
        </p>

        <p className="axr-source">
          {x.sourceLine} · 평당 단가 {x.counts.perPyeongSegments}개 전부 기준 시점·지역·범위가 원문에 없음(
          {x.counts.bothMissing}/{x.counts.perPyeongSegments}) · 평당 단가를 말하지 않은{" "}
          {x.counts.totalOnlyModels + x.counts.noPriceModels}곳은 숫자를 채우지 않고 그대로 표시
        </p>
        </div>
      </div>
    </section>
  );
}
