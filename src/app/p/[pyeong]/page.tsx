/**
 * v5 (2027-01-01) — 평수별로 따로 열리는 정적 페이지 `/p/{평수}/` (아파트 인테리어)
 *
 * 검색 노출: 페이지마다 고유 <title> · <meta name="description"> · og:image(/og/pyeong/{평수}.png) · canonical.
 * 데이터: src/data/public_index_v2_7.json 의 평당 단가 claim 13개(원/평 · AI 4곳)에서만 계산.
 *   예) 24평 → 평당 50만~250만 원/평 이상 → 1,200만~6,000만 원 이상(최소 4,800만 원 차이)
 *        같은 '기본형'도 Claude 50~80만 vs Gemini 120~150만 → 24평이면 1,680만 원 차이
 *   지수 = 평당가 ÷ 하한 중앙값(150만 원/평) × 100 (지어낸 「호갱 %」 없음)
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LandingNav from "@/components/LandingNav";
import { PYEONG_LIST, summarizePyeong, type PyeongSummary } from "@/lib/landing";
import { shortTierName } from "@/lib/quote-v3";
import { formatNumber } from "@/lib/receipt";

export const dynamicParams = false;

export function generateStaticParams() {
  return PYEONG_LIST.map((n) => ({ pyeong: String(n) }));
}

function parsePyeong(raw: string): number | null {
  const n = Number(raw);
  return PYEONG_LIST.includes(n as (typeof PYEONG_LIST)[number]) ? n : null;
}

function manwon(v: number): string {
  return `${formatNumber(v)}만 원`;
}

export async function generateMetadata({ params }: { params: Promise<{ pyeong: string }> }): Promise<Metadata> {
  const { pyeong } = await params;
  const n = parsePyeong(pyeong);
  if (n === null) return { title: "평수 페이지를 찾지 못했습니다" };
  const s = summarizePyeong(n);
  const title = `${n}평 인테리어 견적 — AI ${s.aiCount}곳 평당 단가로 보면 ${manwon(s.lowManwon)}~${manwon(s.highManwon)} 이상`;
  const description = `${n}평 아파트 인테리어: AI ${s.aiCount}곳이 말한 평당 단가 ${s.n}개(${s.minPerPyeongManwon}만~${s.maxPerPyeongManwon}만 원/평 이상)를 ${n}평에 곱하면 ${manwon(s.lowManwon)}~${manwon(s.highManwon)} 이상(최소 ${manwon(s.gapManwon)} 차이 · 상한 250만 원/평 이상 구간 포함). 같은 '기본형'도 AI마다 ${manwon(s.sameWord?.gapManwon ?? 0)} 차이. 출처 GenRank.com · 측정 주 ${s.week} · 방법론 ${s.methodologyVersion}.`;
  const og = `/og/pyeong/${n}.png`;
  return {
    title,
    description,
    alternates: { canonical: `/p/${n}/` },
    openGraph: {
      title: `${title} — 숫자꼬리`,
      description: `${n}평 인테리어 견적 — AI ${s.aiCount}곳 평당 단가 ${s.n}개 · 측정 주 ${s.week} · 출처 GenRank.com`,
      type: "article",
      url: `/p/${n}/`,
      siteName: "숫자꼬리 NumTrail",
      locale: "ko_KR",
      images: [{ url: og, width: 1200, height: 630, alt: `${n}평 인테리어 견적 — 숫자꼬리 평수 페이지` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} — 숫자꼬리`,
      description: `${n}평 인테리어 견적 — AI ${s.aiCount}곳 평당 단가 ${s.n}개 · 출처 GenRank.com · 측정 주 ${s.week}`,
      images: [og],
    },
  };
}

function TiersTable({ s }: { s: PyeongSummary }) {
  return (
    <table className="tag-table landing-table">
      <thead>
        <tr>
          <th>AI 답변</th>
          <th>등급 이름 (원문 그대로)</th>
          <th>AI가 말한 숫자</th>
          <th>
            {s.pyeong}평 총액 환산 <span className="small">(×{s.pyeong}평)</span>
          </th>
          <th>꼬리표</th>
        </tr>
      </thead>
      <tbody>
        {s.tiers.map((t) => {
          const lo = Math.round((t.min * s.pyeong) / 10000);
          const hi = t.max === null ? null : Math.round((t.max * s.pyeong) / 10000);
          return (
            <tr key={t.claimId}>
              <td data-label="AI 답변">{t.aiSurface}</td>
              <td data-label="등급 이름">{shortTierName(t.target)}</td>
              <td data-label="AI가 말한 숫자">
                <strong>{t.rawNumber}</strong>
              </td>
              <td data-label={`${s.pyeong}평 총액 환산`}>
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
  );
}

function PyeongBody({ s }: { s: PyeongSummary }) {
  const n = s.pyeong;
  return (
    <>
      <p className="muted">
        평수별 고유 주소 · 정적 HTML(SSG) · 출처 GenRank.com · 측정 주 {s.week} · 방법론 {s.methodologyVersion} · 공식 원자료 대조 0/
        {s.n}
      </p>
      <h1>
        {n}평 아파트 인테리어 견적 — AI {s.aiCount}곳 평당 단가로 보면 {manwon(s.lowManwon)} ~ {manwon(s.highManwon)} 이상
      </h1>
      <p className="landing-lead">
        {n}평 견적을 평당 단가로 바꿔 보면, AI {s.aiCount}곳이 말한 평당 단가 {s.n}개({s.minPerPyeongManwon}만 ~ {s.maxPerPyeongManwon}만 원/평
        이상)가 모두 「기준 시점·지역·범위」를 원문에 적지 않았습니다({s.bothMissing}/{s.n}). 그래도 {n}평에 곱해 보면{" "}
        <strong>
          {manwon(s.lowManwon)} ~ {manwon(s.highManwon)} 이상
        </strong>{" "}
        — <strong>최소 {manwon(s.gapManwon)} 차이</strong>입니다(상한 250만 원/평 「이상」 구간이 있어 최고액은 더 클 수 있습니다).
      </p>

      <div className="landing-cards">
        <div className="landing-card" data-card="range">
          <p className="landing-card-kicker">AI {s.aiCount}곳 평당 단가 {s.n}개 × {n}평</p>
          <p className="landing-card-num">
            {manwon(s.lowManwon)} ~ {manwon(s.highManwon)} 이상
          </p>
          <p className="landing-card-sub">
            가장 낮은 구간 {s.minLabel} ↔ 가장 높은 구간 {s.maxLabel}(상한 250만 원/평 이상) · {n}평 환산 최소 {manwon(s.gapManwon)} 차이
          </p>
        </div>
        {s.sameWord ? (
          <div className="landing-card" data-card="same-word">
            <p className="landing-card-kicker">같은 &lsquo;{s.sameWord.word}&rsquo;도 AI마다 다른 숫자</p>
            <p className="landing-card-num">{manwon(s.sameWord.gapManwon)} 차이</p>
            <p className="landing-card-sub">
              {s.sameWord.lowLabel} vs {s.sameWord.highLabel} — 평당 {s.sameWord.gapPerPyeongManwon}만 원 × {n}평
            </p>
          </div>
        ) : null}
        <div className="landing-card" data-card="examples">
          <p className="landing-card-kicker">기준 3선으로 본 {n}평 총액 · 거품 지수</p>
          <ul className="landing-card-list">
            {s.examples.map((e) => (
              <li key={e.label}>
                <span>{e.label}</span> 평당 {formatNumber(e.perPyeongWon / 10000)}만 원 → <strong>{manwon(e.totalManwon)}</strong> · 지수{" "}
                <strong>{e.index}</strong>
              </li>
            ))}
          </ul>
          <p className="landing-card-sub">지수 = 내 평당가 ÷ 하한 중앙값(150만 원/평) × 100 (100 = 하한 중앙값 · 지어낸 「호갱 %」 없음)</p>
        </div>
      </div>

      <p className="landing-cta">
        <Link href={`/?pyeong=${n}&total=${n * 150}#quote-ruler`}>
          견적 줄자에서 내 {n}평 견적 계산하기 → (평당 150만 원 = 하한 중앙값 기준으로 미리 채워 둠)
        </Link>
      </p>

      <h2>
        AI {s.aiCount}곳이 말한 평당 단가 {s.n}개 — {n}평 총액 환산
      </h2>
      <p className="landing-src">
        GenRank.com 질문 원문:{" "}
        <a href={s.questionUrl} target="_blank" rel="noreferrer">
          {s.questionUrl} ↗
        </a>{" "}
        · 「{s.questionText}」 · 측정 주 <strong>{s.week}</strong> · 방법론 {s.methodologyVersion} ·{" "}
        <Link href={`/q/${s.questionSlug}/`}>이 질문만 따로 보기</Link>
      </p>
      <TiersTable s={s} />
      <p className="small">
        모든 환산은 AI 답변이 말한 평당 단가(원/평)에 {n}평을 곱한 산술값입니다. 숫자의 사실 여부(공식 원자료 일치)를 판정하지 않으며 공식
        원자료 대조는 0/{s.n} 미대조입니다. 총 공사비 2개(Naver AI Briefing — 20평대 약
        1,500만~3,000만 · 30평대 약 2,500만~5,000만 원, 원/건)는 평당 단가가 아니어서 이 표에 곱하지 않았습니다.
      </p>

      <p className="landing-links">
        다른 평수:{" "}
        {PYEONG_LIST.filter((x) => x !== n).map((x) => (
          <Link key={x} href={`/p/${x}/`}>
            {x}평
          </Link>
        ))}
      </p>
      <p className="small">
        출처: GenRank.com · 측정 주 {s.week} · 방법론 {s.methodologyVersion} ·{" "}
        <Link href="/">← 견적 줄자(첫 화면)</Link> · <Link href="/c/interior/">아파트 인테리어 품목 페이지</Link> ·{" "}
        <Link href="/method/">방법론·한계</Link>
      </p>
    </>
  );
}

export default async function PyeongPage({ params }: { params: Promise<{ pyeong: string }> }) {
  const { pyeong } = await params;
  const n = parsePyeong(pyeong);
  if (n === null) notFound();
  const s = summarizePyeong(n);
  return (
    <article className="page landing" data-landing="pyeong" data-pyeong={n}>
      <PyeongBody s={s} />
      <LandingNav />
    </article>
  );
}

