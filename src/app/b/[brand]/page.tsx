/**
 * v5 (2027-01-01) — 브랜드(제품)별로 따로 열리는 정적 페이지 `/b/{브랜드}/`
 *
 * 검색 노출: 페이지마다 고유 <title> · <meta name="description"> · og:image(/og/brand/{slug}.png) · canonical.
 * 데이터: claim.target 에 브랜드 이름이 든 공개 숫자 전수 — 제품(target)마다 묶어 나란히 보여 주고,
 *         모든 숫자 옆에 GenRank.com 질문 원문 전체 URL · 측정 주 · 꼬리표(/t/{claimId}/)를 붙인다.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LandingNav from "@/components/LandingNav";
import { BRANDS, getBrand, summarizeBrand, type BrandSummary } from "@/lib/landing";
import { shortMissingLabel } from "@/lib/genrank-build";
import type { PublicClaim } from "@/lib/schema";

export const dynamicParams = false;

export function generateStaticParams() {
  return BRANDS.map((b) => ({ brand: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ brand: string }> }): Promise<Metadata> {
  const { brand } = await params;
  const def = getBrand(brand);
  if (!def) return { title: "브랜드 페이지를 찾지 못했습니다" };
  const s = summarizeBrand(def);
  const title = `${def.ko} AI 가격·스펙 숫자 ${s.claims.length}개 — 제품 ${s.targets.length}개`;
  const description = `${def.lead} AI ${s.aiCount}곳 답변에서 뽑은 공개 숫자 ${s.claims.length}개 — ${s.targets
    .map((t) => t.target)
    .join(" · ")}. 빠진 조건(기준 시점·범위)과 GenRank.com 질문 원문 링크 · 측정 주 ${s.week} · 방법론 ${s.methodologyVersion}.`;
  const og = `/og/brand/${def.slug}.png`;
  return {
    title,
    description,
    alternates: { canonical: `/b/${def.slug}/` },
    openGraph: {
      title: `${title} — 숫자꼬리`,
      description: `${def.ko} — 공개 숫자 ${s.claims.length}개 · 측정 주 ${s.week} · 출처 GenRank.com`,
      type: "article",
      url: `/b/${def.slug}/`,
      siteName: "숫자꼬리 NumTrail",
      locale: "ko_KR",
      images: [{ url: og, width: 1200, height: 630, alt: `${def.ko} — 숫자꼬리 브랜드 페이지` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} — 숫자꼬리`,
      description: `${def.ko} 공개 숫자 ${s.claims.length}개 · 출처 GenRank.com · 측정 주 ${s.week}`,
      images: [og],
    },
  };
}

function BrandClaimTable({ claims }: { claims: PublicClaim[] }) {
  return (
    <table className="tag-table landing-table">
      <thead>
        <tr>
          <th>숫자</th>
          <th>지표</th>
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
            </td>
            <td data-label="지표">
              {c.metric}
              <div className="small">「{c.publicExcerpt}」</div>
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

function BrandBody({ s }: { s: BrandSummary }) {
  return (
    <>
      <p className="muted">
        브랜드별 고유 주소 · 정적 HTML(SSG) · 출처 GenRank.com · 측정 주 {s.week} · 방법론 {s.methodologyVersion} · 공식 원자료 대조 0/
        {s.claims.length}
      </p>
      <h1>
        {s.def.ko} — AI {s.aiCount}곳이 말한 숫자 {s.claims.length}개 ({s.targets.map((t) => t.target).join(" · ")})
      </h1>
      <p className="landing-lead">{s.def.lead}</p>
      <p className="landing-facts">
        제품 <strong>{s.targets.length}개</strong> · AI 답변 표면 <strong>{s.aiCount}곳</strong> · 공개 숫자{" "}
        <strong>{s.claims.length}개</strong> · GenRank.com 질문 <strong>{s.questionCount}개</strong>
      </p>

      {s.targets.map((t) => (
        <section key={t.target}>
          <h2>{t.target}</h2>
          <p className="landing-src">
            GenRank.com 질문 원문:{" "}
            {s.questionUrls.map((q, i) => (
              <span key={q.slug}>
                {i > 0 ? " · " : ""}
                <a href={q.url} target="_blank" rel="noreferrer">
                  {q.url} ↗
                </a>{" "}
                (「{q.text}」)
              </span>
            ))}{" "}
            · 측정 주 <strong>{s.week}</strong> · 방법론 {s.methodologyVersion}
          </p>
          <BrandClaimTable claims={t.claims} />
        </section>
      ))}

      <p className="small">
        같은 제품이라도 AI 답변마다 숫자와 지표 이름이 다를 수 있습니다 — 표에 나온 값은 AI 답변이 말한 숫자 그대로입니다. 숫자의 사실
        여부(공식 원자료 일치)를 판정하지 않으며 공식 원자료 대조는 0/{s.claims.length} 미대조입니다. 출처: GenRank.com · 측정 주 {s.week}{" "}
        · 방법론 {s.methodologyVersion} · <Link href="/">← 견적 줄자(첫 화면)</Link> · <Link href="/method/">방법론·한계</Link>
      </p>
    </>
  );
}

export default async function BrandPage({ params }: { params: Promise<{ brand: string }> }) {
  const { brand } = await params;
  const def = getBrand(brand);
  if (!def) notFound();
  const s = summarizeBrand(def);
  return (
    <article className="page landing" data-landing="brand" data-brand={def.slug}>
      <BrandBody s={s} />
      <LandingNav compact />
    </article>
  );
}
