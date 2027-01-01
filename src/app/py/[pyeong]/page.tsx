/**
 * v6 (2027-01-02) — 평수별 개별 정적 페이지 `/py/{평수}/` (아파트 인테리어 · 평당가 역산 견적 영수증)
 *
 * 검색 노출: 페이지마다 고유 <title> · <meta name="description"> · og:image(/og/py/{평수}.png) · canonical(/py/{n}/).
 * 데이터: src/data/public_index_v2_7.json 의 평당 단가 claim 13개(원/평 · AI 4곳)에서만 계산.
 *   예) 24평 → 평당 50만~250만 원/평 이상 → 1,200만~6,000만 원 이상(최소 4,800만 원 차이)
 *        하한 중앙값 150만 × 24평 = 3,600만 원 → 내 견적과의 차이를 역산 · 지수
 *   누락 공정 5종(철거·방수·보양·전기증설·폐기물)은 공정위 표준계약서·소비자원 주의보 기준 (src/lib/checklist.ts).
 *   기존 `/p/{n}/` 주소도 그대로 남아 있다(둘 다 정적 HTML · sitemap 포함).
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LandingNav from "@/components/LandingNav";
import { PYEONG_LIST, summarizePyeong, type PyeongSummary } from "@/lib/landing";
import { MISSING_PROCESS_ITEMS, OFFICIAL_SOURCES, STANDARD_CONTRACT_CHECKS } from "@/lib/checklist";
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
  const title = `${n}평 인테리어 견적 — 평당가 역산 견적 영수증 · 누락 공정 5종(철거·방수·보양·전기증설·폐기물)`;
  const description = `${n}평 아파트 인테리어 견적을 평당가로 역산: AI ${s.aiCount}곳 평당 단가 ${s.n}개(${s.minPerPyeongManwon}만~${s.maxPerPyeongManwon}만 원/평 이상)로 ${n}평 환산 ${manwon(s.lowManwon)}~${manwon(s.highManwon)} 이상(최소 ${manwon(s.gapManwon)} 차이). 하한 중앙값 150만 원/평이면 ${n}평 ${manwon(Math.round(150 * n))} — 내 견적과 차이를 영수증으로 계산하고 철거·방수·보양·전기증설·폐기물 누락 공정을 확인. 출처 GenRank.com · 측정 주 ${s.week} · 방법론 ${s.methodologyVersion}.`;
  const og = `/og/py/${n}.png`;
  return {
    title,
    description,
    alternates: { canonical: `/py/${n}/` },
    openGraph: {
      title: `${title} — 숫자꼬리`,
      description: `${n}평 인테리어 견적 평당가 역산 — ${manwon(s.lowManwon)}~${manwon(s.highManwon)} 이상 · 누락 공정 5종 · 출처 GenRank.com`,
      type: "article",
      url: `/py/${n}/`,
      siteName: "숫자꼬리 NumTrail",
      locale: "ko_KR",
      images: [{ url: og, width: 1200, height: 630, alt: `${n}평 인테리어 평당가 역산 견적 영수증 — 숫자꼬리` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} — 숫자꼬리`,
      description: `${n}평 인테리어 평당가 역산 ${manwon(s.lowManwon)}~${manwon(s.highManwon)} 이상 · 누락 공정 5종 · 측정 주 ${s.week}`,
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

function PyBody({ s }: { s: PyeongSummary }) {
  const n = s.pyeong;
  const medianTotal = Math.round(150 * n);
  const minTotal = Math.round(s.minPerPyeongManwon * n);
  const maxTotal = Math.round(s.maxPerPyeongManwon * n);
  return (
    <>
      <p className="muted">
        평수별 고유 주소(/py/{n}/) · 정적 HTML(SSG) · 출처 GenRank.com · 측정 주 {s.week} · 방법론 {s.methodologyVersion} · 공식 원자료 대조 0/
        {s.n}
      </p>
      <h1>
        {n}평 인테리어 견적 — 평당가 역산 견적 영수증 · 누락 공정 5종
      </h1>
      <p className="landing-lead">
        {n}평 견적을 평당가로 거꾸로 계산하면: AI {s.aiCount}곳이 말한 평당 단가 {s.n}개({s.minPerPyeongManwon}만 ~ {s.maxPerPyeongManwon}만 원/평
        이상)를 {n}평에 곱해 <strong>{manwon(s.lowManwon)} ~ {manwon(s.highManwon)} 이상</strong>(최소 <strong>{manwon(s.gapManwon)}</strong>{" "}
        차이)이 나옵니다. 하한 중앙값(150만 원/평)이면 {n}평 <strong>{manwon(medianTotal)}</strong> — 내 총 견적과의 차이가 곧 역산 영수증의 첫
        줄입니다. 평당 단가 {s.n}개는 모두 기준 시점·지역·범위가 원문에 없습니다({s.bothMissing}/{s.n}).
      </p>

      <div className="landing-cards">
        <div className="landing-card" data-card="reverse">
          <p className="landing-card-kicker">평당가 역산 견적 영수증 — {n}평 기준 3줄</p>
          <ul className="landing-card-list">
            <li>하한 최저 {s.minPerPyeongManwon}만/평 × {n}평 → <strong>{manwon(minTotal)}</strong></li>
            <li>하한 중앙값 150만/평 × {n}평 → <strong>{manwon(medianTotal)}</strong> (지수 100)</li>
            <li>상한 최고 {s.maxPerPyeongManwon}만/평 이상 × {n}평 → <strong>{manwon(maxTotal)} 이상</strong></li>
          </ul>
          <p className="landing-card-sub">
            AI 시세 하한 중앙값 150만 원/평은 평당 단가 13개 하한의 중앙값입니다 · 거품·호갱 지수 = 내 평당가 ÷ 150만 × 100 (지어낸 통계 없음)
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
        <div className="landing-card" data-card="missing">
          <p className="landing-card-kicker">누락 공정 감지기 — {n}평 견적서에서 확인할 5공정</p>
          <ul className="landing-card-list">
            {MISSING_PROCESS_ITEMS.map((m) => (
              <li key={m.id}>
                <strong>{m.ko}</strong> — {m.question}
              </li>
            ))}
          </ul>
          <p className="landing-card-sub">
            근거: {OFFICIAL_SOURCES[0].label} · {OFFICIAL_SOURCES[1].label} — 공개 기준을 5개 공정으로 정리한 확인 목록
          </p>
        </div>
      </div>

      <p className="landing-cta">
        <Link href={`/?pyeong=${n}&total=${medianTotal}#reverse-receipt`}>
          내 {n}평 견적 입력하고 역산 영수증 받기 → (하한 중앙값 기준 {manwon(medianTotal)}로 미리 채워 둠)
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
      <p className="small">
        모든 환산은 AI 답변이 말한 평당 단가(원/평)에 {n}평을 곱한 산술값입니다. 숫자의 사실 여부(공식 원자료 일치)를 판정하지 않으며 공식
        원자료 대조는 0/{s.n} 미대조입니다. 총 공사비 2개(Naver AI Briefing — 20평대 약 1,500만~3,000만 · 30평대 약 2,500만~5,000만 원,
        원/건)는 평당 단가가 아니어서 이 표에 곱하지 않았습니다.
      </p>

      <p className="landing-links">
        다른 평수(/py):{" "}
        {PYEONG_LIST.filter((x) => x !== n).map((x) => (
          <Link key={x} href={`/py/${x}/`}>
            {x}평
          </Link>
        ))}
      </p>
      <p className="small">
        출처: GenRank.com · 측정 주 {s.week} · 방법론 {s.methodologyVersion} · <Link href="/">← 평당가 역산 견적 영수증(첫 화면)</Link> ·{" "}
        <Link href={`/p/${n}/`}>기존 {n}평 페이지(/p/{n}/)</Link> · <Link href="/scope/full/">전체 올수리 공정 페이지</Link> ·{" "}
        <Link href="/method/">방법론·한계</Link>
      </p>
    </>
  );
}

export default async function PyPage({ params }: { params: Promise<{ pyeong: string }> }) {
  const { pyeong } = await params;
  const n = parsePyeong(pyeong);
  if (n === null) notFound();
  const s = summarizePyeong(n);
  return (
    <article className="page landing" data-landing="py-pyeong" data-pyeong={n}>
      <PyBody s={s} />
      <LandingNav />
    </article>
  );
}
