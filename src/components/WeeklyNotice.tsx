/**
 * 「주간 갱신 — 다시 올 이유」 (서버 컴포넌트 · 첫 화면 사이드바)
 *
 * - 이번 측정 주 · 다음 측정 주 · 직전 주 상태를 보여 준다.
 *   · 빌드 때 GenRank.com API v2 `GET /runs?language=ko&scope=national&weeks=2` 응답에서 확인한
 *     주별 완료 기록(liveWeeksObserved·liveCurrent·livePrevious)만 live 로 표시한다.
 *   · 키가 없는 빌드(snapshot-fallback)에서는 커밋된 스냅샷의 weekly_tracking 만 표시하고 그 사실을 적는다.
 * - 「주간 갱신 알림 .ics」 는 실제로 내려받아지는 iCalendar 파일(매주 월요일 09:00 KST 반복)이다.
 */
import { withBasePath } from "@/lib/site";
import type { WeeklySummary } from "@/lib/genrank-build";

function kstFromIso(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.toLocaleString("sv-SE", { timeZone: "Asia/Seoul" }).slice(0, 16)} KST`;
}

export default function WeeklyNotice({ weekly }: { weekly: WeeklySummary }) {
  const isLive = weekly.mode === "live";
  const qOf = (q: number | null, t: number | null) => (q !== null && t !== null ? `질문 ${q}/${t} 완료` : "완료");
  return (
    <section className="side-card weekly-card" id="weekly" aria-label="주간 갱신 — 다시 올 이유">
      <div className="card-head">
        <h2>주간 갱신 — 다시 올 이유</h2>
        <span className={`pill ${isLive ? "pill-live" : "pill-fallback"}`}>{isLive ? "빌드 시 /runs 확인" : "스냅샷 기준"}</span>
      </div>
      <dl className="facts week-facts">
        <dt>이번 측정 주</dt>
        <dd>
          <strong>{weekly.siteWeek}</strong>{" "}
          {weekly.liveCurrent ? (
            <>
              · {weekly.liveCurrent.status === "completed" ? "완료" : weekly.liveCurrent.status} ·{" "}
              {qOf(weekly.liveCurrent.questionsCompleted, weekly.liveCurrent.questionsTotal)}
              {kstFromIso(weekly.liveCurrent.completedAt) ? ` · ${kstFromIso(weekly.liveCurrent.completedAt)}` : ""}
            </>
          ) : (
            <>· {weekly.siteHonestLabel}</>
          )}
        </dd>
        <dt>다음 측정 주</dt>
        <dd>
          <strong>{weekly.nextWeek}</strong>{" "}
          {weekly.nextWeekIsEstimate
            ? "— 완료된 측정 주 + 7일 기준 예상(GenRank.com 주간 측정)"
            : "— /runs 에서 확인한 완료 주 + 7일"}
        </dd>
        <dt>직전 주</dt>
        <dd>
          {weekly.livePrevious ? (
            <>
              GenRank.com <strong>{weekly.livePrevious.week}</strong> 에도{" "}
              {qOf(weekly.livePrevious.questionsCompleted, weekly.livePrevious.questionsTotal)} 기록이 있습니다. 다만 이 사이트
              스냅샷은 <strong>{weekly.siteWeek}</strong> 주부터 기록(측정 주 {weekly.siteWeekCount}개)이라, 변화 비교(최초 인용 → 이번 주)는
              다음 측정 주가 들어와야 붙습니다.
            </>
          ) : (
            <>
              이 사이트 스냅샷은 측정 주 {weekly.siteWeekCount}개({weekly.siteWeeks.join(", ")})만 기록 — {weekly.siteHonestLabel}.
              다음 측정 주가 들어오면 꼬리표마다 &lsquo;최초 인용 → 이번 주&rsquo; 비교가 붙습니다.
            </>
          )}
        </dd>
        <dt>기록된 주</dt>
        <dd>
          {weekly.siteWeeks.join(", ")}
          {isLive && weekly.liveWeeksObserved.length > 0 ? (
            <span className="small"> · /runs 응답에 있던 주: {weekly.liveWeeksObserved.join(", ")}</span>
          ) : null}
        </dd>
      </dl>

      <div className="ics-row">
        <a className="btn btn-sm btn-accent" href={withBasePath(weekly.icsPath)} download="numtrail-weekly-reminder.ics">
          주간 갱신 알림 .ics 내려받기
        </a>
        <span className="small">
          매주 월요일 {weekly.nextReminder.time} KST 반복 · 다음 알림 <strong>{weekly.nextReminder.date} ({weekly.nextReminder.weekdayKo})</strong>{" "}
          · 캘린더 앱(Google·Apple·Outlook)에서 열면 반복 일정으로 등록됩니다.
        </span>
      </div>

      <div className="weekly-procedure">
        <h3>주간 스냅샷 자동 갱신 일정</h3>
        <ul>
          <li>
            <code>.github/workflows/weekly-snapshot.yml</code> · <code>cron 0 18 * * 0</code> = <strong>일요일 18:00 UTC</strong> ={" "}
            <strong>월요일 03:00 KST</strong>
          </li>
          <li>
            <code>cron 0 18 * * 0</code> 은 <strong>매주 월요일 03:00 KST</strong> — 지금은 첫 자동 수집 검증 전까지 워크플로의{" "}
            <code>#   schedule:</code> 두 줄을 주석 처리해 두고 <strong>수동 <code>workflow_dispatch</code></strong>(선택 입력 <code>week</code>)
            로 실행합니다. 주석을 풀면 위 cron 으로 자동 실행됩니다.
          </li>
          <li>
            순서: <code>resolve_week.mjs</code>(/runs 완료 주) → <code>fetch_snapshot.mjs</code> → 색인 재빌드·주간 추적 → 테스트 → 빌드(응답
            SHA-256 대조) → 검증 → 커밋·배포
          </li>
        </ul>
        <h3>빌드·갱신 확인 절차</h3>
        <ol>
          <li>
            <a href="https://github.com/chokwangyeon/numtrail/actions/workflows/weekly-snapshot.yml" target="_blank" rel="noreferrer">
              GitHub Actions weekly-snapshot 최근 실행
            </a>{" "}
            이 success 인지
          </li>
          <li>이 카드의 <strong>이번 측정 주</strong>·<strong>기록된 주</strong>가 새 주로 바뀌었는지</li>
          <li>
            첫 화면 상단 상태 바와 빌드 HTML 의 <strong>응답 SHA-256 ↔ 스냅샷 responseHash 일치</strong> 표기
          </li>
        </ol>
        <p className="small">
          원문:{" "}
          <a className="genrank-link nowrap" href="https://www.genrank.com/" target="_blank" rel="noreferrer">
            GenRank.com ↗
          </a>{" "}
          · <a href="https://github.com/chokwangyeon/numtrail/blob/main/.github/workflows/weekly-snapshot.yml" target="_blank" rel="noreferrer">weekly-snapshot.yml 보기</a>
        </p>
      </div>
    </section>
  );
}
