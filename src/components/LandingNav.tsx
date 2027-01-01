/**
 * v5 — 질문·품목·평수·브랜드별로 따로 열리는 정적 페이지로 가는 링크 모음 (서버 컴포넌트).
 * 홈(첫 화면 아래)과 새 페이지들 끝에 붙는다 — 크롤러가 첫 HTML 에서 그대로 따라갈 수 있는 <a href>.
 */
import Link from "next/link";
import { ALL_CLAIMS, BRANDS, CATEGORIES, PYEONG_LIST, SCOPES, WEEK, genrankQuestionUrl } from "@/lib/landing";

export default function LandingNav({ compact = false }: { compact?: boolean }) {
  const slugs: string[] = [];
  for (const c of ALL_CLAIMS) if (!slugs.includes(c.questionSlug)) slugs.push(c.questionSlug);
  return (
    <nav className="landing-nav" aria-label="질문·품목·평수·공정·브랜드별 페이지">
      <p className="landing-nav-head">
        질문 · 품목 · 평수 · 공정 · 브랜드마다 따로 열리는 정적 페이지 <small>각 페이지 고유 title · description · og:image · sitemap.xml · 측정 주 {WEEK}</small>
      </p>

      <div className="landing-nav-group" data-group="pyeong">
        <span className="landing-nav-label">평수별 (아파트 인테리어)</span>
        <ul>
          {PYEONG_LIST.map((n) => (
            <li key={n}>
              <Link href={`/p/${n}/`}>{n}평</Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="landing-nav-group" data-group="py">
        <span className="landing-nav-label">평수별 v6 — 평당가 역산 영수증 (/py)</span>
        <ul>
          {PYEONG_LIST.map((n) => (
            <li key={n}>
              <Link href={`/py/${n}/`}>{n}평 역산</Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="landing-nav-group" data-group="scope">
        <span className="landing-nav-label">공정 범위별 — 누락 공정 (/scope)</span>
        <ul>
          {SCOPES.map((s) => (
            <li key={s.slug}>
              <Link href={`/scope/${s.slug}/`}>{s.ko}</Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="landing-nav-group" data-group="category">
        <span className="landing-nav-label">품목별</span>
        <ul>
          {CATEGORIES.map((c) => (
            <li key={c.slug}>
              <Link href={`/c/${c.slug}/`}>{c.ko}</Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="landing-nav-group" data-group="question">
        <span className="landing-nav-label">GenRank 질문별</span>
        <ul>
          {slugs.map((slug) => {
            const c = ALL_CLAIMS.find((x) => x.questionSlug === slug)!;
            return (
              <li key={slug}>
                <Link href={`/q/${slug}/`}>{c.questionText}</Link>
                {compact ? null : (
                  <a className="landing-nav-url" href={c.genrankQuestionUrl || genrankQuestionUrl(slug)} target="_blank" rel="noreferrer">
                    {c.genrankQuestionUrl || genrankQuestionUrl(slug)} ↗
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="landing-nav-group" data-group="brand">
        <span className="landing-nav-label">브랜드별</span>
        <ul>
          {BRANDS.map((b) => (
            <li key={b.slug}>
              <Link href={`/b/${b.slug}/`}>{b.ko}</Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
