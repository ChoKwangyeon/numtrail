import type { Metadata } from "next";
import CompareBoard from "@/components/CompareBoard";
import EditorApp from "@/components/EditorApp";
import HomeEvidence from "@/components/HomeEvidence";
import { AnalysisCard, AnalysisSection } from "@/components/HomeAnalysis";
import LandingNav from "@/components/LandingNav";
import QuoteRuler from "@/components/QuoteRuler";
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
  title: "숫자꼬리 NumTrail — 평당가 역산 견적 영수증 · 누락 공정 감지기(철거·방수·보양·전기증설·폐기물)",
  description: `인테리어 견적을 받고 사장님께 답장 쓰기 직전 30초에 여는 도구. 평수·총액을 넣으면 평당가로 AI 4곳 평당 단가 13개 시세를 역산한 「평당가 역산 견적 영수증」(24평·3,000만 원 → 하한 중앙값 3,600만 원 대비 −600만 원 · 지수 83)과 견적서에서 빠지기 쉬운 철거·방수·보양·전기증설·폐기물 5공정 누락 공정 감지기, 정중한 네고 1줄 복사를 한 화면에 뽑습니다. 근거로 AI 6곳 견적 편차 X-ray(24평이면 1,200만~6,000만 원 이상 · 최소 4,800만 원 차이). 실행 중 공개 GenRank.com API 실시간 확인(키 비노출) · 실패 시 빌드 스냅샷(${idx.generated_for_week}) 폴백. 출처: GenRank.com · 측정 주 ${idx.generated_for_week} · 방법론 ${idx.methodology_version}.`,
  alternates: { canonical: "/" },
  openGraph: {
    title: "숫자꼬리 NumTrail — 평당가 역산 견적 영수증 · 누락 공정 감지기",
    description:
      "평수·총액 → 평당가 역산 견적 영수증 → 철거·방수·보양·전기증설·폐기물 누락 공정 감지 → 정중한 네고 1줄 복사. 출처: GenRank.com · 측정 주 2026-12-27.",
    images: ["/og.png"],
  },
};

/**
 * 첫 화면(v6 · 2027-01-02):
 *  1) QuoteRuler — 「평당가 역산 견적 영수증」 + 「누락 공정 감지기」. 한 줄 제목 + 런타임 API 배지(실시간/스냅샷)
 *     + 평수·총액 입력 + 평당가 + 역산 영수증(3줄·지수) + 누락 공정 5칩 + [카톡 한 줄 복사]·[내 견적 저장].
 *     서버 컴포넌트에서 빌드 때 렌더되므로 첫 HTML 에 기본값(24평·3,000만 원 → 평당 125만 원) 결과가 그대로 들어간다.
 *  2) 그 아래(v3-secondary): SnapshotStatus(상태·폴백 알림) → 접힌 details 3개(두 숫자 비교 자격표 · 꼬리까지 복사 교열기 ·
 *     86건 전수 분석) → HomeEvidence(GenRank API 근거·질문 링크 표).
 *  - loadHomeProvenance() 가 빌드 러너에서 GenRank.com API v2 를 실제로 호출해(GET /runs?weeks=2, GET /questions/{slug}/results)
 *    측정 주 완료 상태·주별 완료 기록·응답 해시를 확인하고, 그 기록을 첫 HTML 과 /snapshot_status.json 에 적는다.
 *  - 브라우저는 페이지를 열 때 공개 API 를 키 없이 한 번 직접 호출해 응답을 스냅샷과 대조한다(LiveStatusBadge · src/lib/live-api.ts).
 *    실패하면 빌드 스냅샷 배지로 폴백한다.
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

  // 2026-12-29 보완 3 (안정성): 빌드 때 page.tsx 가 쓴 정적 상태 파일 public/snapshot_status.json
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
      <QuoteRuler week={meta.week} methodologyVersion={meta.methodologyVersion} />

      <LandingNav />

      <div className="v3-secondary" id="more">
        <SnapshotStatus initial={statusInitial} />

        <details className="v3-fold" id="pair">
          <summary>
            <span className="v3-fold-title">두 숫자 비교 자격표</span>
            <span className="v3-fold-sub">86개 공개 숫자 중 두 개를 골라 5가지 조건 대조 · 판정 · 확인 질문 복사</span>
          </summary>
          <CompareBoard week={meta.week} methodologyVersion={meta.methodologyVersion} />
        </details>

        <details className="v3-fold" id="editor">
          <summary>
            <span className="v3-fold-title">&lsquo;꼬리까지 복사&rsquo; 인용 교열기</span>
            <span className="v3-fold-sub">문장을 붙여 넣으면 조건이 빠진 숫자를 찾아 완성된 인용 문장을 복사합니다</span>
          </summary>
          <EditorApp initialSentence={DEMO_SENTENCE} demoChipLabel={provenance.demo.chipLabel} asideTop={asideTop} />
        </details>

        <details className="v3-fold" id="analysis">
          <summary>
            <span className="v3-fold-title">이번 주 공개 숫자 {analysis.stats.totalClaims}건 전수 분석</span>
            <span className="v3-fold-sub">기준 시점·범위·인용·공식 원자료 대조 — 질문별 대표 사례</span>
          </summary>
          <AnalysisSection analysis={analysis} live={live} examples={examples} />
        </details>

        <HomeEvidence provenance={provenance} questions={questions} findings={findings} meta={meta} />
      </div>
    </>
  );
}
