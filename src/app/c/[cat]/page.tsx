/**
 * v5 (2027-01-01) — 품목(카테고리)별로 따로 열리는 정적 페이지 `/c/{품목}/`
 *
 * 검색 노출: 페이지마다 고유 <title> · <meta name="description"> · og:image(/og/category/{slug}.png) · canonical.
 * 데이터: 그 품목의 GenRank 질문에 속한 공개 숫자 claim 전수 — 질문마다 「GenRank.com 질문 원문 <전체 URL> · 측정 주 · 방법론」을
 *         표 바로 위에 두고, 숫자마다 꼬리표(/t/{claimId}/)를 붙인다. 지어낸 수 없음.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LandingNav from "@/components/LandingNav";
import {
  CATEGORIES,
  PYEONG_LIST,
  getCategory,
  summarizeCategory,
  type CategorySummary,
} from "@/lib/landing";
import { shortMissingLabel } from "@/lib/genrank-build";
import type { PublicClaim } from "@/lib/schema";

export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ cat: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ cat: string }> }): Promise<Metadata> {
  const { cat } = await params;
  const def = getCategory(cat);
  if (!def) return { title: "품목을 찾지 못했습니다" };
  const s = summarizeCategory(def);
  const title = `${def.ko} AI 가격 숫자 ${s.claimCount}개 — GenRank 질문 ${s.questionCount}개`;
  const description = `${def.lead} AI ${s.aiCount}곳 답변에서 뽑은 공개 숫자 ${s.claimCount}개(기준 시점 미복원 ${s.asOfMissing}개 · 범위·모집단 미복원 ${s.populationMissing}개 · 공식 원자료 대조 ${s.officialUnchecked}개). GenRank.com 질문 원문 링크와 측정 주 ${s.week} · 방법론 ${s.methodologyVersion}.`;
  const og = `/og/category/${def.slug}.png`;
  return {
    title,
    description,
    alternates: { canonical: `/c/${def.slug}/` },
    openGraph: {
      title: `${title} — 숫자꼬리`,
      description: `${def.ko} — 공개 숫자 ${s.claimCount}개 · 측정 주 ${s.week} · 출처 GenRank.com`,
      type: "article",
      url: `/c/${def.slug}/`,
      siteName: "숫자꼬리 NumTrail",
      locale: "ko_KR",
      images: [{ url: og, width: 1200, height: 630, alt: `${def.ko} — 숫자꼬리 품목 페이지` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} — 숫자꼬리`,
      description: `${def.ko} 공개 숫자 ${s.claimCount}개 · 출처 GenRank.com · 측정 주 ${s.week}`,
      images: [og],
    },
  };
}

function ClaimTable({ claims }: { claims: PublicClaim[] }) {
  return (
    <table className="tag-table landing-table">
      <thead>
        <tr>
          <th>숫자</th>
          <th>대상 · 지표</th>
          <th>AI 답변 · 측정 시각</th>
          <th>빠진 조건</th>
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
            <td data-label="빠진 조건">
              {c.missingConditions.length === 0 ? "없음" : c.missingConditions.map(shortMissingLabel).join(" · ")}
            </td>
            <td data-label="꼬리표">
              <Link href={c.tailPath}>{c.claimId}</Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function CategoryBody({ s }: { s: CategorySummary }) {
  const byQuestion = s.questions.map((q) => ({ q, claims: s.claims.filter((c) => c.questionSlug === q.slug) }));
  return (
    <>
      <p className="muted">
        품목별 고유 주소 · 정적 HTML(SSG) · 출처 GenRank.com · 측정 주 {s.week} · 방법론 {s.methodologyVersion} · 공식 원자료 대조{" "}
        {s.officialUnchecked}/{s.claimCount}
      </p>
      <h1>
        {s.def.ko} — AI {s.aiCount}곳이 말한 가격 숫자 {s.claimCount}개
      </h1>
      <p className="landing-lead">{s.def.lead}</p>
      <p className="landing-facts">
        공개 숫자 <strong>{s.claimCount}개</strong> · GenRank.com 질문 <strong>{s.questionCount}개</strong> · AI 답변 표면{" "}
        <strong>{s.aiCount}곳</strong> · 기준 시점 미복원 <strong>{s.asOfMissing}/{s.claimCount}</strong> · 범위·모집단 미복원{" "}
        <strong>{s.populationMissing}/{s.claimCount}</strong> · 공식 원자료 미대조 <strong>{s.officialUnchecked}/{s.claimCount}</strong>
      </p>
      <p className="small">
        이 숫자들은 AI 답변이 말한 값 그대로입니다. 숫자의 사실 여부(공식 원자료 일치)를 판정하지 않으며, 측정 주가 같다는 말은 답변을
        수집한 시점이 같다는 뜻이지 인용된 숫자의 기준 시점이 같다는 뜻이 아닙니다. 출처: GenRank.com (측정 주 {s.week} · 방법론{" "}
        {s.methodologyVersion}).
      </p>

      {s.def.slug === "interior" ? (
        <p className="landing-links">
          평수별로 보기:{" "}
          {PYEONG_LIST.map((n) => (
            <Link key={n} href={`/p/${n}/`}>
              {n}평
            </Link>
          ))}
        </p>
      ) : null}

      {byQuestion.map(({ q, claims }) => (
        <section key={q.slug}>
          <h2>
            「{q.text}」 — 숫자 {claims.length}개
          </h2>
          <p className="landing-src">
            GenRank.com 질문 원문:{" "}
            <a href={q.url} target="_blank" rel="noreferrer">
              {q.url} ↗
            </a>{" "}
            · 측정 주 <strong>{s.week}</strong> · 방법론 {s.methodologyVersion} ·{" "}
            <Link href={`/q/${q.slug}/`}>이 질문만 따로 보기</Link>
          </p>
          <ClaimTable claims={claims} />
        </section>
      ))}

      <p className="small">
        숫자마다 꼬리표 페이지 <code>/t/{"{claimId}"}/</code> 에서 어떤 AI 답변의 어떤 문장에서 나왔는지 확인할 수 있습니다. ·{" "}
        <Link href="/">← 견적 줄자(첫 화면)</Link> · <Link href="/method/">방법론·한계</Link>
      </p>
    </>
  );
}

export default async function CategoryPage({ params }: { params: Promise<{ cat: string }> }) {
  const { cat } = await params;
  const def = getCategory(cat);
  if (!def) notFound();
  const s = summarizeCategory(def);
  return (
    <article className="page landing" data-landing="category" data-category={def.slug}>
      <CategoryBody s={s} />
      <LandingNav />
    </article>
  );
}
