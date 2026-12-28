import type { Metadata } from "next";
import CompareBoard from "@/components/CompareBoard";
import EditorApp from "@/components/EditorApp";
import HomeEvidence from "@/components/HomeEvidence";
import { AnalysisCard, AnalysisSection } from "@/components/HomeAnalysis";
import SnapshotStatus from "@/components/SnapshotStatus";
import TagVault, { type VaultExampleItem, type VaultItem } from "@/components/TagVault";
import WeeklyNotice from "@/components/WeeklyNotice";
import publicIndex from "@/data/public_index_v2_7.json";
import tailStatus from "@/data/tail_status_v2_7.json";
import { TAIL_STATUS_LABEL, type PublicIndex, type TailStatus } from "@/lib/schema";
import { buildStatusManifest } from "@/lib/stability";
import { writeStatusManifest } from "@/lib/status-manifest";
import {
  buildAnalysis,
  buildFindings,
  buildLiveStats,
  buildQuestionExamples,
  buildQuestionLinks,
  buildSnapshotMeta,
  buildWeeklySummary,
  DEMO_SENTENCE,
  loadHomeProvenance,
  shortMissingLabel,
} from "@/lib/genrank-build";

const idx = publicIndex as unknown as PublicIndex;
const statuses = (tailStatus as unknown as { statuses: Record<string, { latestStatus: TailStatus; weekCount: number }> }).statuses;

export const metadata: Metadata = {
  title: "숫자꼬리 NumTrail — 같은 원(₩)이라고 같은 기준일까요? 숫자 비교 자격표 · 꼬리까지 복사",
  description: `AI가 알려 준 숫자 두 개를 비교하기 전에 기준 시점·범위·모집단·단위가 같은지 86개 공개 숫자로 대조하고, 내 견적이 AI 표의 어느 등급 구간에 드는지 보여 줍니다(인테리어 견적을 받고 답장 쓰기 직전의 「견적 줄자」). 문장을 붙여 넣으면 조건이 빠진 숫자를 찾아 꼬리까지 복사합니다. 출처: GenRank.com · 측정 주 ${idx.generated_for_week} · 방법론 ${idx.methodology_version}.`,
  alternates: { canonical: "/" },
  openGraph: {
    title: "숫자꼬리 NumTrail — 숫자 비교 자격표 · 잘린 꼬리 X-ray · 꼬리까지 복사",
    description:
      "숫자 두 개를 빼기 전에 기준 시점·범위·모집단·단위가 같은지 대조하고, 내 견적이 AI 표의 어느 등급인지 보여 줍니다. 숫자만 복사하면 잘리는 5가지 꼬리 비교와 진단 카드. 출처: GenRank.com",
    images: ["/og.png"],
  },
};

/**
 * 첫 화면(교열기)은 서버 컴포넌트에서 빌드 때 렌더된다.
 * - 예시 문장(DEMO_SENTENCE)을 첫 화면 결과로 미리 채워 첫 HTML 에 데모 결과·GenRank.com 질문 링크가 들어간다.
 * - loadHomeProvenance() 가 빌드 러너에서 GenRank.com API v2 를 실제로 호출해(GET /runs?weeks=2, GET /questions/{slug}/results)
 *   측정 주 완료 상태·주별 완료 기록·응답 해시를 확인하고, 그 기록을 첫 HTML 에 적는다.
 * - 사이드바 상단에 「이번 주 공개 숫자 86건 분석」 카드 · 「내 꼬리표 보관함」 · 「주간 갱신(.ics)」을 놓고,
 *   본문 아래에 질문별 대표 사례 섹션(AnalysisSection)과 GenRank API 근거(HomeEvidence)를 둔다.
 */
export default async function HomePage() {
  const provenance = await loadHomeProvenance();
  const questions = buildQuestionLinks();
  const findings = buildFindings();
  const meta = buildSnapshotMeta();
  const analysis = buildAnalysis();
  const examples = buildQuestionExamples();
  const weekly = buildWeeklySummary(provenance);
  const live = buildLiveStats(provenance);

  const demoClaim = idx.claims.find((c) => c.claimId === provenance.demo.claimId) ?? idx.claims[0];
  const catalog: VaultItem[] = idx.claims.map((c) => {
    const st = statuses[c.claimId];
    return {
      claimId: c.claimId,
      rawNumber: c.rawNumber,
      target: c.target,
      aiSurface: c.aiSurface,
      measuredAt: c.measuredAt,
      statusLabel: st ? TAIL_STATUS_LABEL[st.latestStatus] ?? st.latestStatus : TAIL_STATUS_LABEL.present,
      weekCount: st?.weekCount ?? 1,
      genrankQuestionUrl: c.genrankQuestionUrl,
    };
  });
  const example: VaultExampleItem = {
    claimId: demoClaim.claimId,
    rawNumber: demoClaim.rawNumber,
    target: demoClaim.target,
    aiSurface: demoClaim.aiSurface,
    measuredAt: demoClaim.measuredAt,
    missing: demoClaim.missingConditions.map(shortMissingLabel),
    genrankQuestionUrl: demoClaim.genrankQuestionUrl,
  };

  // 2026-12-29 보완 3 (안정성): 첫 화면 상단 상태 배너 + 「최신 스냅샷 다시 확인」 버튼이 읽을 정적 상태 파일을 빌드 때 남긴다.
  const statusManifest = buildStatusManifest({
    week: meta.week,
    methodologyVersion: meta.methodologyVersion,
    mode: provenance.mode,
    reason: provenance.reason,
    builtAt: provenance.fetchedAt,
    hashMatched: provenance.hashMatched,
    hashCompared: provenance.hashCompared,
    apiCalls: provenance.calls.length,
    measuredClaims: meta.totalClaims,
    measuredQuestions: meta.questionCount,
  });
  writeStatusManifest(statusManifest);
  const statusInitial = {
    mode: provenance.mode,
    week: meta.week,
    methodologyVersion: meta.methodologyVersion,
    builtAt: provenance.fetchedAt,
    reason: provenance.reason,
    hashMatched: provenance.hashMatched,
    hashCompared: provenance.hashCompared,
    apiCalls: provenance.calls.length,
    questionSlug: provenance.demo.questionSlug,
    genrankUrl: provenance.demo.genrankQuestionUrl,
  };

  const asideTop = (
    <>
      <div className="side-card analysis-side">
        <AnalysisCard analysis={analysis} live={live} />
      </div>
      <TagVault catalog={catalog} example={example} />
      <WeeklyNotice weekly={weekly} />
    </>
  );

  return (
    <>
      <SnapshotStatus initial={statusInitial} />
      <CompareBoard week={meta.week} methodologyVersion={meta.methodologyVersion} />
      <EditorApp initialSentence={DEMO_SENTENCE} demoChipLabel={provenance.demo.chipLabel} asideTop={asideTop} />
      <AnalysisSection analysis={analysis} live={live} examples={examples} />
      <HomeEvidence provenance={provenance} questions={questions} findings={findings} meta={meta} />
    </>
  );
}
