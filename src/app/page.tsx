import type { Metadata } from "next";
import EditorApp from "@/components/EditorApp";
import HomeEvidence from "@/components/HomeEvidence";
import publicIndex from "@/data/public_index_v2_7.json";
import type { PublicIndex } from "@/lib/schema";
import {
  buildFindings,
  buildQuestionLinks,
  buildSnapshotMeta,
  DEMO_SENTENCE,
  loadHomeProvenance,
} from "@/lib/genrank-build";

const idx = publicIndex as unknown as PublicIndex;

export const metadata: Metadata = {
  title: "숫자꼬리 NumTrail — 숫자를 붙여넣으면 빠진 조건을 찾아 꼬리까지 복사합니다",
  description: `붙여 넣은 문장에서 조건이 빠진 숫자를 찾아, 원문에서 복원되는 꼬리와 원문에서도 확인되지 않는 꼬리를 나눠 보여 주고 완성된 인용 문장을 원클릭으로 복사합니다. GenRank.com API v2 스냅샷 · 출처: GenRank.com · 측정 주 ${idx.generated_for_week} · 방법론 ${idx.methodology_version}.`,
  alternates: { canonical: "/" },
};

/**
 * 첫 화면(교열기)은 서버 컴포넌트에서 빌드 때 렌더된다.
 * - 예시 문장(DEMO_SENTENCE)을 첫 화면 결과로 미리 채워 첫 HTML 에 데모 결과·GenRank.com 질문 링크가 들어간다.
 * - loadHomeProvenance() 가 빌드 러너에서 GenRank.com API v2 를 실제로 호출해(GET /runs, GET /questions/{slug}/results)
 *   측정 주 완료 상태·응답 해시를 확인하고, 그 기록을 HomeEvidence 로 첫 HTML 에 적는다.
 */
export default async function HomePage() {
  const provenance = await loadHomeProvenance();
  const questions = buildQuestionLinks();
  const findings = buildFindings();
  const meta = buildSnapshotMeta();
  return (
    <>
      <EditorApp initialSentence={DEMO_SENTENCE} demoChipLabel={provenance.demo.chipLabel} />
      <HomeEvidence provenance={provenance} questions={questions} findings={findings} meta={meta} />
    </>
  );
}
