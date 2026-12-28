/**
 * 첫 화면 「이번 주 공개 숫자 86건 분석」 — 서버 컴포넌트(빌드 때 정적 HTML).
 *
 * - 숫자 4개(기준 시점 미복원 81/86 · 범위·모집단 56/86 · 답변 단위 인용 69/86 · 공식 원자료 미대조 86/86)를
 *   막대/비율로 보여 준다. 모두 public_index_v2_7.json claim 필드에서 계산한 값이다.
 * - 빌드 때 GenRank.com API v2 로 확인한 값(응답 수·모델 수·방법론·완료 실행 질문 수)은 live 일 때만 표시한다.
 * - 질문 7개별 대표 사례에서 그 숫자의 꼬리표 페이지(/t/{claimId}/)와 GenRank.com 원문으로 바로 이동한다.
 */
import Link from "next/link";
import type { LiveStats, QuestionExample, SnapshotAnalysis } from "@/lib/genrank-build";

function Bars({ analysis }: { analysis: SnapshotAnalysis }) {
  return (
    <div className="bar-list">
      {analysis.rows.map((r) => (
        <div className="bar-row" key={r.key}>
          <div className="bar-label">
            <span>{r.label}</span>
            <span className="bar-figure">
              <strong>
                {r.count} <span className="bar-of">/ {r.total}</span> <em>{r.pct}%</em>
              </strong>
              <a
                className="genrank-link nowrap"
                href={r.sourceQuestion.url}
                target="_blank"
                rel="noreferrer"
                title={`이 수치가 가장 많이 나온 GenRank.com 질문 「${r.sourceQuestion.text}」 (${r.sourceQuestion.count}/${r.sourceQuestion.total})`}
                aria-label={`${r.label} ${r.count}/${r.total} 수치의 GenRank.com 원문 질문 「${r.sourceQuestion.text}」`}
              >
                GenRank.com ↗
              </a>
            </span>
          </div>
          <div className="bar-track" role="img" aria-label={`${r.label} ${r.count}/${r.total} (${r.pct}%)`}>
            <div className={`bar-fill bar-${r.key}`} style={{ width: `${r.pct}%` }} />
          </div>
          <div className="small bar-note">
            {r.note} <span className="bar-warn">— {r.warn}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function StatsLine({ analysis, live }: { analysis: SnapshotAnalysis; live: LiveStats }) {
  const s = analysis.stats;
  return (
    <ul className="analysis-stats" aria-label="이 스냅샷의 실제 집계">
      <li>
        질문 <strong>{s.questionCount}</strong>개{" "}
        <a className="genrank-link nowrap" href={s.topQuestion.url} target="_blank" rel="noreferrer" title={`공개 숫자가 가장 많은 GenRank.com 질문 「${s.topQuestion.text}」`}>
          GenRank.com ↗
        </a>
      </li>
      <li>
        AI 답변 표면 <strong>{s.surfaceCount}</strong>개
      </li>
      <li>
        공개 숫자 <strong>{s.totalClaims}</strong>개
      </li>
      <li>
        측정 주 <strong>{s.measuredWeekCount}</strong>개 ({s.measuredWeeks.join(", ")}){" "}
        <a className="genrank-link nowrap" href={s.genrankSiteUrl} target="_blank" rel="noreferrer">
          GenRank.com ↗
        </a>
      </li>
      <li>
        방법론 <strong>{s.methodologyVersion}</strong>
      </li>
      {live.mode === "live" ? (
        <>
          <li>
            API v{live.apiVersion ?? "2"} · 빌드 때 <code>/runs</code> 확인
          </li>
          {live.questionResponseCount !== null ? (
            <li>
              데모 질문 응답 <strong>{live.questionResponseCount}</strong>개 (모델 {live.questionResponseModelCount}개 · 정상 응답{" "}
              {live.questionResponseOkCount}개)
            </li>
          ) : null}
          {live.currentWeekQuestionsCompleted !== null ? (
            <li>
              이번 주 완료 실행 질문 <strong>{live.currentWeekQuestionsCompleted}/{live.currentWeekQuestionsTotal}</strong>
            </li>
          ) : null}
        </>
      ) : (
        <li className="small">빌드 러너에 GENRANK_KEY 없음 — 커밋된 스냅샷 기준(API 재조회 생략)</li>
      )}
    </ul>
  );
}

/** 사이드바용 컴팩트 카드 — 데모 결과 바로 옆에 놓인다 */
export function AnalysisCard({ analysis, live }: { analysis: SnapshotAnalysis; live: LiveStats }) {
  return (
    <div className="analysis-card" id="analysis-card" aria-label="이번 주 공개 숫자 86건 분석">
      <div className="analysis-top">
        <span className="kicker">이번 주 공개 숫자 {analysis.stats.totalClaims}건 분석</span>
        <span className="analysis-week">
          {analysis.stats.week} 주 · 방법론 {analysis.stats.methodologyVersion} ·{" "}
          <a className="genrank-link nowrap" href={analysis.stats.genrankSiteUrl} target="_blank" rel="noreferrer">
            GenRank.com ↗
          </a>
        </span>
      </div>
      <Bars analysis={analysis} />
      <StatsLine analysis={analysis} live={live} />
      <a className="analysis-jump small" href="#analysis-examples">
        질문별 대표 사례 {analysis.stats.questionCount}개 — 꼬리표·GenRank.com 원문 링크 ↓
      </a>
    </div>
  );
}

/** 첫 화면 본문 섹션 — 같은 분석 + 질문별 대표 사례 */
export function AnalysisSection({
  analysis,
  live,
  examples,
}: {
  analysis: SnapshotAnalysis;
  live: LiveStats;
  examples: QuestionExample[];
}) {
  return (
    <section className="page analysis-section" id="analysis-examples" aria-label="이번 주 공개 숫자 86건 분석과 질문별 대표 사례">
      <h2>이번 주 공개 숫자 {analysis.stats.totalClaims}건 분석 — 질문별 대표 사례</h2>
      <p className="small">
        측정 주 {analysis.stats.week} · 방법론 {analysis.stats.methodologyVersion} 공개 스냅샷의 숫자 {analysis.stats.totalClaims}
        개를 <code>src/data/public_index_v2_7.json</code> claim 필드에서 전부 셌습니다(지어낸 수 없음) · 출처:{" "}
        <a className="genrank-link nowrap" href={analysis.stats.genrankSiteUrl} target="_blank" rel="noreferrer">
          GenRank.com ↗
        </a>
        {" "}아래 질문 {examples.length}
        개의 대표 사례를 누르면 그 숫자의 꼬리표 페이지와 GenRank.com 원문으로 바로 이동합니다.
      </p>
      <div className="analysis-grid">
        <div className="analysis-panel">
          <h3>
            숫자 {analysis.stats.totalClaims}개에서 실제로 드러난 것{" "}
            <a className="genrank-link nowrap" href={analysis.stats.genrankSiteUrl} target="_blank" rel="noreferrer">
              GenRank.com ↗
            </a>
          </h3>
          <Bars analysis={analysis} />
        </div>
        <div className="analysis-panel">
          <h3>
            이 스냅샷의 실제 집계{" "}
            <a className="genrank-link nowrap" href={analysis.stats.topQuestion.url} target="_blank" rel="noreferrer">
              GenRank.com ↗
            </a>
          </h3>
          <StatsLine analysis={analysis} live={live} />
          <h3>AI 답변 표면별 숫자 수</h3>
          <ul className="surface-list">
            {analysis.stats.surfaces.map((s) => (
              <li key={s.name}>
                <span>{s.name}</span>
                <span className="surface-bar">
                  <span style={{ width: `${Math.round((s.count / Math.max(1, analysis.stats.totalClaims)) * 100)}%` }} />
                </span>
                <strong>{s.count}</strong>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <h3>질문별 대표 사례 {examples.length}개 — 숫자를 누르면 꼬리표 페이지와 GenRank.com 원문으로 이동</h3>
      <ol className="rep-list">
        {examples.map((ex) => (
          <li key={ex.slug} className="rep-item">
            <div className="rep-q">
              <span className="rep-q-text">「{ex.questionText}」</span>
              <span className="small">공개 숫자 {ex.claimCount}개</span>
            </div>
            <div className="rep-main">
              <Link className="rep-num" href={ex.rep.tailPath}>
                {ex.rep.rawNumber}
              </Link>
              <span className="rep-target">{ex.rep.target}</span>
              <span className="small">{ex.rep.aiSurface}</span>
              <div className="rep-missing">
                빠진 꼬리:{" "}
                {ex.rep.missing.length > 0 ? (
                  ex.rep.missing.map((m) => (
                    <span key={m} className="tail-chip is-warn">
                      <span className="tail-chip-mark" aria-hidden="true">
                        ✕
                      </span>
                      <span className="tail-chip-name">{m}</span>
                      <span className="tail-chip-state">빠짐</span>
                    </span>
                  ))
                ) : (
                  <span className="tail-chip is-ok">
                    <span className="tail-chip-mark" aria-hidden="true">
                      ✓
                    </span>
                    <span className="tail-chip-name">5개 조건 모두 원문에서 복원</span>
                  </span>
                )}
              </div>
            </div>
            <div className="rep-links">
              <Link href={ex.rep.tailPath}>꼬리표 페이지 →</Link>
              <a href={ex.genrankUrl} target="_blank" rel="noreferrer">
                GenRank.com 원문 ↗
              </a>
              <Link href={`/q/${ex.slug}/`}>이 질문의 숫자 {ex.claimCount}개 →</Link>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
