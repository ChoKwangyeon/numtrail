/**
 * v6 (2027-01-02) — 공정 범위별 개별 정적 페이지 `/scope/{slug}/`
 *   kitchen(주방) · bath(욕실) · wallpaper(도배·벽지) · flooring(마루·바닥) · full(전체 올수리(턴키))
 *
 * 검색 노출: 페이지마다 고유 <title> · <meta name="description"> · og:image(/og/scope/{slug}.png) · canonical.
 * 데이터: 평당 단가는 src/data/public_index_v2_7.json 의 아파트 인테리어 평당 단가 claim 13개(원/평 · AI 4곳)에서만 계산하고,
 *   누락 공정은 공정위 표준계약서·소비자원 주의보 기준(src/lib/checklist.ts)을 그대로 쓴다.
 *   ★ 정직 표기: AI 답변의 등급 이름은 '기본형/중급형/고급형/프리미엄/올수리(턴키)' — **전체 시공 기준**이다.
 *     부분 공사(주방만·욕실만) 견적에 이 평당 단가를 그대로 곱하지 않는다고 페이지에 명시한다.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LandingNav from "@/components/LandingNav";
import { SCOPES, WEEK, summarizePyeong, getScope, type ScopeDef } from "@/lib/landing";
import { getMissingProcess, MISSING_PROCESS_ITEMS, OFFICIAL_SOURCES, STANDARD_CONTRACT_CHECKS } from "@/lib/checklist";
import { shortTierName } from "@/lib/quote-v3";
import { formatNumber } from "@/lib/receipt";

export const dynamicParams = false;

export function generateStaticParams() {
  return SCOPES.map((s) => ({ scope: s.slug }));
}

function manwon(v: number): string {
  return `${formatNumber(v)}만 원`;
}

export async function generateMetadata({ params }: { params: Promise<{ scope: string }> }): Promise<Metadata> {
  const { scope } = await params;
  const def = getScope(scope);
  if (!def) return { title: "공정 페이지를 찾지 못했습니다" };
  const s = summarizePyeong(24);
  const title = `${def.ko} 인테리어 견적 — 평당가 역산 전에 확인할 누락 공정과 AI 평당 단가`;
  const description = `${def.ko} 공사 견적을 받기 전 확인 페이지. ${def.focus} 철거·방수·보양·전기증설·폐기물 중 ${def.ko}에서 빠지기 쉬운 공정과 공정위 표준계약서·소비자원 기준 체크 5항목, AI ${s.aiCount}곳 평당 단가 ${s.n}개(${s.minPerPyeongManwon}만~${s.maxPerPyeongManwon}만 원/평 이상 · 24평 ${manwon(s.lowManwon)}~${manwon(s.highManwon)} 이상)는 전체 시공 기준임을 함께 안내. 출처 GenRank.com · 측정 주 ${WEEK} · 방법론 ${s.methodologyVersion}.`;
  const og = `/og/scope/${def.slug}.png`;
  return {
    title,
    description,
    alternates: { canonical: `/scope/${def.slug}/` },
    openGraph: {
      title: `${title} — 숫자꼬리`,
      description: `${def.ko} 견적 전 누락 공정 확인 + 평당가 역산 · 출처 GenRank.com · 측정 주 ${WEEK}`,
      type: "article",
      url: `/scope/${def.slug}/`,
      siteName: "숫자꼬리 NumTrail",
      locale: "ko_KR",
      images: [{ url: og, width: 1200, height: 630, alt: `${def.ko} 인테리어 견적 — 누락 공정과 평당가 역산 — 숫자꼬리` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} — 숫자꼬리`,
      description: `${def.ko} 견적 전 누락 공정 확인 + 평당가 역산 · 측정 주 ${WEEK}`,
      images: [og],
    },
  };
}

function ScopeBody({ def }: { def: ScopeDef }) {
  const s = summarizePyeong(24);
  const procs = def.processIds.map((id) => getMissingProcess(id)).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const totalQuestions = MISSING_PROCESS_ITEMS.length;
  return (
    <>
      <p className="muted">
        공정 범위별 고유 주소(/scope/{def.slug}/) · 정적 HTML(SSG) · 출처 GenRank.com · 측정 주 {s.week} · 방법론 {s.methodologyVersion}
      </p>
      <h1>{def.ko} 인테리어 견적 — 평당가 역산 전에 확인할 누락 공정</h1>
      <p className="landing-lead">{def.lead}</p>
      <p className="callout">{def.focus}</p>

      <h2>
        {def.ko} 견적서에서 확인할 누락 공정 {procs.length}개 <span className="small">(빠지기 쉬운 5공정 중)</span>
      </h2>
      <ul className="landing-card-list">
        {procs.map((m) => (
          <li key={m.id}>
            <strong>{m.ko}</strong> — {m.question}
            <br />
            <span className="small">{m.why}</span>
          </li>
        ))}
      </ul>
      <p className="landing-cta">
        <Link href={`/?pyeong=24&total=3600&scope=${def.slug}#reverse-receipt`}>
          내 견적 넣고 「누락 공정 감지기」로 {def.ko} 포함 여부 확인하기 →
        </Link>
      </p>

      <h2>공정위·소비자원 공개 기준 — 표준계약서 핵심 체크 5항목</h2>
      <ol className="landing-checks">
        {STANDARD_CONTRACT_CHECKS.map((c) => (
          <li key={c.id}>
            <strong>{c.title}</strong> — {c.ask}
            <br />
            <span className="small">근거: {c.basis}</span>
          </li>
        ))}
      </ol>
      <p className="small">
        공식 원문:{" "}
        <a href={OFFICIAL_SOURCES[0].url} target="_blank" rel="noreferrer">
          {OFFICIAL_SOURCES[0].label} ↗
        </a>{" "}
        ·{" "}
        <a href={OFFICIAL_SOURCES[1].url} target="_blank" rel="noreferrer">
          {OFFICIAL_SOURCES[1].label} ↗
        </a>
      </p>

      <h2>참고 — AI {s.aiCount}곳 평당 단가 {s.n}개는 「전체 시공」 기준입니다</h2>
      <p className="small">
        아래 표의 등급 이름은 AI 답변 원문 그대로 &lsquo;기본형 · 중급형 · 고급형 · 프리미엄 · 올수리(턴키) · 부분/실속형&rsquo;입니다 —{" "}
        <strong>{def.ko}만 하는 부분 공사 견적에 이 평당 단가를 그대로 곱하지 않습니다.</strong> 전체 공사(올수리) 견적을 평당가로 역산해 볼 때만
        참고하세요. 24평 환산은 평당 단가 × 24평 산술값이며 공식 원자료 대조는 0/{s.n} 미대조입니다.
      </p>
      <table className="tag-table landing-table">
        <thead>
          <tr>
            <th>AI 답변</th>
            <th>등급 이름 (원문 그대로)</th>
            <th>AI가 말한 평당 단가</th>
            <th>24평 환산 (×24평)</th>
            <th>꼬리표</th>
          </tr>
        </thead>
        <tbody>
          {s.tiers.map((t) => {
            const lo = Math.round((t.min * 24) / 10000);
            const hi = t.max === null ? null : Math.round((t.max * 24) / 10000);
            return (
              <tr key={t.claimId}>
                <td data-label="AI 답변">{t.aiSurface}</td>
                <td data-label="등급 이름">{shortTierName(t.target)}</td>
                <td data-label="AI가 말한 평당 단가">
                  <strong>{t.rawNumber}</strong>
                </td>
                <td data-label="24평 환산">
                  {manwon(lo)} ~ {hi === null ? `${manwon(lo)} 이상` : `${manwon(hi)}${t.openEnded ? " 이상" : ""}`}
                </td>
                <td data-label="꼬리표">
                  <Link href={t.tailPath}>{t.claimId}</Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="landing-src">
        GenRank.com 질문 원문:{" "}
        <a href={s.questionUrl} target="_blank" rel="noreferrer">
          {s.questionUrl} ↗
        </a>{" "}
        · 「{s.questionText}」 · 측정 주 <strong>{s.week}</strong> · 방법론 {s.methodologyVersion}
      </p>
      <p className="small">
        누락 공정 감지기는 위 5공정 중 이 페이지와 관련된 {procs.length}개를 먼저 강조해 보여 주고, 첫 화면에서는 {totalQuestions}공정 전체를
        탭으로 확인합니다. 출처: GenRank.com · 공정거래위원회 · 한국소비자원.
      </p>

      <p className="landing-links">
        다른 공정 범위:{" "}
        {SCOPES.filter((x) => x.slug !== def.slug).map((x) => (
          <Link key={x.slug} href={`/scope/${x.slug}/`}>
            {x.ko}
          </Link>
        ))}
      </p>
      <p className="small">
        <Link href="/">← 평당가 역산 견적 영수증(첫 화면)</Link> · <Link href="/py/24/">24평 평수 페이지(/py/24/)</Link> ·{" "}
        <Link href="/c/interior/">아파트 인테리어 품목 페이지</Link> · <Link href="/method/">방법론·한계</Link>
      </p>
    </>
  );
}

export default async function ScopePage({ params }: { params: Promise<{ scope: string }> }) {
  const { scope } = await params;
  const def = getScope(scope);
  if (!def) notFound();
  return (
    <article className="page landing" data-landing="scope" data-scope={def.slug}>
      <ScopeBody def={def} />
      <LandingNav />
    </article>
  );
}
