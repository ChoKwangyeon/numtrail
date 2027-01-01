/**
 * 서버 컴포넌트(빌드 때 정적 HTML 로 렌더) — 첫 HTML 에 그대로 들어가는 근거 블록.
 *
 * 1) GenRank.com API v2 를 어디서 어떻게 호출해 이 화면을 만들었는지 (빌드 시 실제 호출 기록)
 * 2) 질문 7개 → GenRank.com 질문 페이지 링크
 * 3) 이 데이터에서 드러난 사실 (index claim 필드에서 계산)
 * 4) 다시 쓸 이유 (주간 갱신 · 내 꼬리표)
 */
import Link from "next/link";
import type { DataFinding, HomeProvenance, QuestionLink, SnapshotMeta } from "@/lib/genrank-build";

export default function HomeEvidence({
  provenance,
  questions,
  findings,
  meta,
}: {
  provenance: HomeProvenance;
  questions: QuestionLink[];
  findings: DataFinding[];
  meta: SnapshotMeta;
}) {
  const live = provenance.mode === "live";
  const runsCall = provenance.calls[0] ?? null;
  const qCall = provenance.calls[1] ?? null;
  return (
    <section className="page home-evidence" id="genrank-api" aria-label="GenRank.com API 사용과 데이터 근거">
      <h2>GenRank.com API v2 — 이 화면의 데이터는 이렇게 읽었습니다</h2>
      <p className="small">
        출처: GenRank.com · 측정 주 {meta.week} · 방법론 {meta.methodologyVersion} · 공개 허용 {meta.questionCount}개 질문 · AI
        답변 {meta.surfaceCount}개 표면 · 숫자 {meta.totalClaims}개. API 키는 빌드 러너(서버)에만 있고 브라우저로 보내지
        않습니다. 이 페이지를 열면 방문자의 브라우저가 키 없이 공개 GenRank.com API 를 실행 중에 직접 한 번 호출해 스냅샷 숫자와 대조하고
        (첫 화면 배지 — 실시간 / 스냅샷({meta.week})), 실패하면 빌드 스냅샷으로 폴백합니다. 아래는 빌드 때의 호출 기록입니다.
      </p>

      <div className="callout api-provenance">
        <div className="api-call-line">
          <span className="api-verb">GET</span>{" "}
          <code>{provenance.apiBase}/runs?language=ko&amp;scope=national&amp;weeks=2</code>{" "}
          <span className="small">— 완료된 측정 주 확인</span>
        </div>
        {live && provenance.runs ? (
          <div className="small api-result">
            → HTTP {runsCall?.status ?? 200} · 측정 주 {provenance.runs.week} 상태 <strong>{provenance.runs.status}</strong>
            {provenance.runs.questionsCompleted !== null && provenance.runs.questionsTotal !== null
              ? ` · 질문 ${provenance.runs.questionsCompleted}/${provenance.runs.questionsTotal} 완료`
              : ""}
            {provenance.latestCompletedWeek && provenance.latestCompletedWeek !== meta.week
              ? ` · API 최신 완료 주 ${provenance.latestCompletedWeek} (이 사이트 스냅샷은 ${meta.week})`
              : ""}{" "}
            <a className="genrank-link nowrap" href={meta.apiBaseDocUrl} target="_blank" rel="noreferrer">
              GenRank.com API ↗
            </a>
          </div>
        ) : (
          <div className="small api-result">
            → 이 빌드 러너에는 <code>GENRANK_KEY</code> 가 주입되지 않아 빌드 시 API 재조회를 건너뛰고 커밋된 스냅샷(
            {meta.week})을 그대로 표시합니다. 같은 코드가 키를 주입한 빌드·주간 수집에서 이 엔드포인트를 호출합니다.
          </div>
        )}

        <div className="api-call-line">
          <span className="api-verb">GET</span>{" "}
          <code>
            {provenance.apiBase}/questions/{provenance.demo.questionSlug}/results?language=ko&amp;week={meta.week}
          </code>{" "}
          <span className="small">— 질문 1개의 그 주 답변·인용</span>
        </div>
        {live && provenance.question ? (
          <div className="small api-result">
            → HTTP {qCall?.status ?? 200} · week_start {provenance.question.weekStart} · 방법론{" "}
            {provenance.question.methodologyVersion} · 응답 {provenance.question.responseCount}개 · 질문 「
            {provenance.question.text}」 ·{" "}
            <a href={provenance.question.pageUrl} target="_blank" rel="noreferrer">
              GenRank.com 질문 페이지 ↗
            </a>
          </div>
        ) : null}

        {live ? (
          <div className="api-result">
            <div className="small" style={{ marginTop: 8 }}>
              응답 해시 대조: 라이브 응답 텍스트 SHA-256 = 스냅샷 responseHash <strong>{provenance.hashMatched} / {provenance.hashCompared}</strong> 일치
              {provenance.hashCompared > 0 && provenance.hashMatched === provenance.hashCompared ? " ✓" : ""}
              {provenance.hashCompared < (provenance.question?.responseCount ?? 0)
                ? ` (스냅샷 수록 모델 ${provenance.hashCompared}개 비교 · 전체 응답 ${provenance.question?.responseCount}개)`
                : ""}{" "}
              <a className="genrank-link nowrap" href={provenance.question?.pageUrl ?? "https://www.genrank.com/"} target="_blank" rel="noreferrer">
                GenRank.com ↗
              </a>
            </div>
            <ul className="hash-list">
              {provenance.hashChecks.map((h) => (
                <li key={h.modelId}>
                  <code>{h.modelId}</code> · {h.status} · SHA-256 <code>{h.responseSha256.slice(0, 16)}…</code>{" "}
                  {h.matchesSnapshot === true ? "= 스냅샷 해시 ✓" : h.matchesSnapshot === false ? "≠ 스냅샷 해시" : "(스냅샷 수록 모델 아님)"}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="small api-result" style={{ marginTop: 8 }}>
            응답 해시 대조: 이 빌드는 GENRANK_KEY 없이(또는 API 지연·실패로) 스냅샷 폴백으로 빌드되어 라이브 응답 텍스트 SHA-256 대조를
            건너뛰었습니다({provenance.hashMatched}/{provenance.hashCompared}). 키를 주입한 배포 빌드에서는 라이브 응답 텍스트 SHA-256 을
            스냅샷 responseHash 와 대조해 그 결과를 여기에 적습니다 ·{" "}
            <a className="genrank-link nowrap" href="https://www.genrank.com/" target="_blank" rel="noreferrer">
              GenRank.com ↗
            </a>
          </div>
        )}

        <div className="small" style={{ marginTop: 8 }}>
          빌드 시각 {provenance.fetchedAt} · 호출 {provenance.calls.length}회
          {provenance.calls.length > 0 && provenance.calls[0].quotaRemainingDay !== null
            ? ` · 응답 헤더 일일 한도 남음 ${provenance.calls[0].quotaRemainingDay}/${provenance.calls[0].quotaLimitDay}`
            : ""}{" "}
          · 코드: <code>genrank-api.mjs</code> (저장소 루트) → <code>src/lib/genrank-build.ts</code> →{" "}
          <code>src/app/page.tsx</code> ·{" "}
          <a href={meta.apiDocsUrl} target="_blank" rel="noreferrer">
            GenRank.com API v2 문서 ↗
          </a>{" "}
          ·{" "}
          <a href={meta.apiBaseDocUrl} target="_blank" rel="noreferrer">
            API 페이지 ↗
          </a>
        </div>
      </div>

      <h3>질문 {questions.length}개 · GenRank.com 질문 페이지 링크</h3>
      <table className="tag-table">
        <thead>
          <tr>
            <th>질문</th>
            <th>공개 숫자</th>
            <th>AI 답변 표면</th>
            <th>GenRank.com 원문</th>
          </tr>
        </thead>
        <tbody>
          {questions.map((q) => (
            <tr key={q.slug}>
              <td data-label="질문">
                <strong>「{q.text}」</strong>
                <div className="small">
                  <Link href={`/q/${q.slug}/`}>이 질문의 숫자 {q.claimCount}개 보기 →</Link>
                </div>
              </td>
              <td data-label="공개 숫자">{q.claimCount}개</td>
              <td data-label="AI 답변 표면">{q.surfaces.join(" · ")}</td>
              <td data-label="GenRank.com 원문">
                <a href={q.genrankUrl} target="_blank" rel="noreferrer">
                  {q.genrankUrl} ↗
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>이 데이터에서 드러난 사실</h2>
      <p className="small">
        측정 주 {meta.week} · 방법론 {meta.methodologyVersion} 공개 스냅샷의 숫자 주장 {meta.totalClaims}개를 센 값입니다(모두{" "}
        <code>src/data/public_index_v2_7.json</code> 의 claim 필드에서 계산 — 지어낸 수 없음) · 출처:{" "}
        <a className="genrank-link nowrap" href="https://www.genrank.com/" target="_blank" rel="noreferrer">
          GenRank.com ↗
        </a>
      </p>
      <div className="finding-grid">
        {findings.map((f) => (
          <div className="finding-card" key={f.figure}>
            <div className="finding-figure">{f.figure}</div>
            <div className="finding-text">{f.text}</div>
            <a
              className="genrank-link nowrap"
              href={f.sourceQuestion.url}
              target="_blank"
              rel="noreferrer"
              title={`이 수치가 가장 많이 나온 GenRank.com 질문 「${f.sourceQuestion.text}」 (${f.sourceQuestion.count}/${f.sourceQuestion.total})`}
            >
              GenRank.com ↗
            </a>
          </div>
        ))}
      </div>

      <h2>왜 다시 오게 되나</h2>
      <ul className="list-clean">
        <li>
          <strong>측정 주가 새로 쌓이면 같은 숫자의 생존·변경이 비교로 붙습니다.</strong> 지금은 측정 주 {meta.week} 1개만
          기록되어 있어 꼬리표가 「측정 시점 고정 기록」이지만, 다음 주 스냅샷이 들어오면 꼬리표마다 「최초 인용 → 이번 주」 비교가
          별도 절로 붙습니다. 주간 수집은 <code>.github/workflows/weekly-snapshot.yml</code> 이 같은 GenRank.com API v2 로
          돌립니다.
        </li>
        <li>
          <strong>내가 복사한 꼬리표가 이 브라우저에 모입니다.</strong> 「짧게 복사」로 문장을 복사하면 그 숫자의 꼬리표 ID 가{" "}
          <Link href="/my/">내 숫자 꼬리표</Link>에 남아, 나중에 값이 바뀌었는지 돌아볼 수 있습니다(서버 저장 없음 ·
          localStorage 만).
        </li>
        <li>
          <strong>문장을 붙여 넣기 전에 3초면 됩니다.</strong> 위 입력칸에 내 문장을 붙여 넣으면 빠진 조건(기준 시점·범위·단위
          등)과 원문 근거·GenRank.com 질문 링크가 함께 나옵니다. 판정 규칙 19단계는 <Link href="/method/">방법론</Link>에
          전부 적어 두었습니다.
        </li>
      </ul>
    </section>
  );
}
