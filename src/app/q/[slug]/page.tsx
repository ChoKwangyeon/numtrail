import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import publicIndex from "@/data/public_index_v2_7.json";
import { CITATION_STATUS_LABEL, OFFICIAL_CHECK_LABEL, type PublicIndex } from "@/lib/schema";

const index = publicIndex as unknown as PublicIndex;
const slugs = Array.from(new Set(index.claims.map((c) => c.questionSlug)));

export const dynamicParams = false;

export function generateStaticParams() {
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const claims = index.claims.filter((c) => c.questionSlug === slug);
  if (claims.length === 0) return { title: "질문을 찾지 못했습니다" };
  const title = claims[0].questionText;
  const desc = `${title} 질문의 ${index.generated_for_week} 주 GenRank.com 저장 스냅샷에서 찾은 숫자 ${claims.length}개. 출처: GenRank.com`;
  const ogTitle = `${title} — 숫자꼬리`;
  const ogDesc = `${index.generated_for_week} 주 GenRank.com 저장 스냅샷에서 찾은 숫자 ${claims.length}개`;
  // v2.8: 질문 페이지마다 고유 OG 이미지 (scripts/og_pages.py 가 생성 → public/og/question/{slug}.png)
  const ogImage = `/og/question/${slug}.png`;
  return {
    // v2.4: layout 템플릿('%s — 숫자꼬리 NumTrail')이 붙으므로 여기에는 질문만 (v2.3 의 '— 숫자꼬리' 중복 제거)
    title,
    description: desc,
    alternates: { canonical: `/q/${slug}/` },
    openGraph: {
      title: ogTitle,
      description: ogDesc,
      type: "article",
      url: `/q/${slug}/`,
      siteName: "숫자꼬리 NumTrail",
      locale: "ko_KR",
      images: [{ url: ogImage, width: 1200, height: 630, alt: `${title} — 숫자꼬리 질문 페이지` }],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDesc,
      images: [ogImage],
    },
  };
}

export default async function QuestionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const claims = index.claims.filter((c) => c.questionSlug === slug);
  if (claims.length === 0) notFound();
  const q = claims[0];
  return (
    <article className="page">
      <p className="muted">질문별 고유 주소 · 저장된 스냅샷(SSG) · 측정 주 {index.generated_for_week} · 방법론 {index.methodology_version} · 출처: GenRank.com</p>
      <h1>「{q.questionText}」</h1>
      <p>
        GenRank 질문 페이지:{" "}
        <a href={q.genrankQuestionUrl} target="_blank" rel="noreferrer">
          {q.genrankQuestionUrl} ↗
        </a>
      </p>
      <p className="small">
        이 질문에서 공개 허용된 숫자 주장 {claims.length}개를 보여 줍니다. 숫자마다 claimId 꼬리표가 따로 있습니다.
      </p>
      <table className="tag-table">
        <thead>
          <tr>
            <th>숫자</th>
            <th>대상 · 지표</th>
            <th>AI 답변 · 측정 시각</th>
            <th>인용 상태</th>
            <th>꼬리표</th>
          </tr>
        </thead>
        <tbody>
          {claims.map((c) => (
            <tr key={c.claimId}>
              <td data-label="숫자">
                <strong>{c.rawNumber}</strong>
                <div className="small">「{c.publicExcerpt}」</div>
              </td>
              <td data-label="대상 · 지표">
                {c.target}
                <div className="small">{c.metric}</div>
              </td>
              <td data-label="AI 답변 · 측정 시각">
                {c.aiSurface}
                <div className="small">{c.measuredAt}</div>
              </td>
              <td data-label="인용 상태">
                {CITATION_STATUS_LABEL[c.citationStatus]}
                <div className="small">{OFFICIAL_CHECK_LABEL[c.officialSourceCheck]}</div>
              </td>
              <td data-label="꼬리표">
                <Link href={c.tailPath}>{c.claimId}</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small">
        <Link href="/">← 교열기에서 내 문장 교열하기</Link> · <Link href="/method/">방법론·한계</Link>
      </p>
    </article>
  );
}
