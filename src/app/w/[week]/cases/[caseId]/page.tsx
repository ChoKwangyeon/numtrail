import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import publicIndex from "@/data/public_index_v2_7.json";
import publicCases from "@/data/public_cases_v2_7.json";
import ClaimCopyBlock from "@/components/ClaimCopyBlock";
import {
  CITATION_STATUS_LABEL,
  OFFICIAL_CHECK_LABEL,
  type PublicIndex,
} from "@/lib/schema";
import { conditionStatusLabel, mergeConditionSlots } from "@/lib/editor";

const index = publicIndex as unknown as PublicIndex;
const casesFile = publicCases as unknown as {
  week: string;
  cases: {
    id: string;
    mvp_rank: number;
    headline: string;
    subhead: string;
    key_number: { raw: string; label: string };
    metric: string;
    verdict: string;
    why_it_matters: string;
    question_refs: { slug: string; text: string; genrank_question_url: string; category_name?: string }[];
    quotes: { id: string; role: string; question_slug: string; model: string; measured_at_kst: string; quote: string; public_excerpt: string; citation_status: string; fragment_kind: string }[];
    trace_steps: { step: number; kind: string; label: string; text: string; model?: string; claimId?: string }[];
    status_note: string;
    key_claim_id?: string;
  }[];
};

const claimsById = new Map(index.claims.map((c) => [c.claimId, c]));
const WEEK = casesFile.week;

export const dynamicParams = false;

export function generateStaticParams() {
  return casesFile.cases.map((c) => ({ week: WEEK, caseId: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ week: string; caseId: string }> }): Promise<Metadata> {
  const { caseId } = await params;
  const c = casesFile.cases.find((x) => x.id === caseId) as (typeof casesFile.cases)[number] | undefined;
  if (!c) return { title: "사례를 찾지 못했습니다" };
  const ogImage = `/og/case/${caseId}.png`;
  return {
    title: `${c.headline}`,
    description: c.subhead.slice(0, 150),
    alternates: { canonical: `/w/${WEEK}/cases/${caseId}/` },
    openGraph: {
      title: c.headline,
      description: c.subhead.slice(0, 150),
      type: "article",
      url: `/w/${WEEK}/cases/${caseId}/`,
      images: [{ url: ogImage, width: 1200, height: 630, alt: c.headline }],
    },
    twitter: {
      card: "summary_large_image",
      title: c.headline,
      description: c.subhead.slice(0, 150),
      images: [ogImage],
    },
  };
}

export default async function CasePage({ params }: { params: Promise<{ week: string; caseId: string }> }) {
  const { caseId } = await params;
  const c = casesFile.cases.find((x) => x.id === caseId) as (typeof casesFile.cases)[number] | undefined;
  if (!c) notFound();
  const rawKeyClaim = c.key_claim_id ? claimsById.get(c.key_claim_id) : undefined;
  // v2.7: 이 사례는 casesFile.week 의 기록이다 — 주간 갱신으로 색인이 새 값으로 바뀌었으면 그 주의 최초 인용 원본을 보여 준다
  const keyClaim = rawKeyClaim && rawKeyClaim.measuredWeek !== WEEK && rawKeyClaim.originalClaim ? rawKeyClaim.originalClaim : rawKeyClaim;
  const slots = keyClaim ? mergeConditionSlots(keyClaim, []) : [];
  // v2.7: 방법론 버전은 전역(최신 주)이 아니라 이 사례의 주차 기준으로 표시한다
  const methodologyForWeek = index.methodology_by_week?.[WEEK] ?? (keyClaim?.methodologyVersion || index.methodology_version);
  return (
    <article className="page">
      <p className="muted">
        MVP 사례 {c.mvp_rank} / 6 · {WEEK} 주 · 방법론 {methodologyForWeek} · 4단계(질문 → 원문 → 숫자·조건 → 꼬리까지 복사) · 출처: GenRank.com
      </p>
      <h1>{c.headline}</h1>
      <p>{c.subhead}</p>
      <p className="small">{c.status_note}</p>

      <ol className="steps">
        <li>
          <span className="step-title">질문</span>
          <div className="step-body">
            {c.question_refs.map((qr) => (
              <div key={qr.slug} style={{ marginBottom: 6 }}>
                <a href={qr.genrank_question_url} target="_blank" rel="noreferrer">
                  「{qr.text}」 ↗
                </a>{" "}
                <span className="small">
                  /ko-kr/q/{qr.slug}
                  {qr.category_name ? ` · ${qr.category_name}` : ""}
                </span>
              </div>
            ))}
          </div>
        </li>
        <li>
          <span className="step-title">AI 답변 원문 (발췌)</span>
          <div className="step-body">
            {c.quotes.map((q) => (
              <div key={q.id} style={{ marginBottom: 12 }}>
                <div className="small">
                  {q.id} · {q.model} · {q.measured_at_kst} · 인용 상태 {CITATION_STATUS_LABEL[q.citation_status as keyof typeof CITATION_STATUS_LABEL]} ·{" "}
                  {q.fragment_kind === "number_claim" ? "숫자 주장 조각" : "보조 근거 조각"}
                </div>
                {/* v2.7: 공개 발췌 계약(public_excerpt ≤120자)에 맞춰 렌더한다 — q.quote(최대 174자)를 그대로 쓰지 않는다 */}
                <blockquote className="case-quote">「{q.public_excerpt || q.quote}」</blockquote>
              </div>
            ))}
          </div>
        </li>
        <li>
          <span className="step-title">숫자·조건 (5필드)</span>
          <div className="step-body">
            <p>
              <strong>{c.key_number.raw}</strong> — {c.key_number.label}
            </p>
            <div className="slot-grid">
              {slots.map((s) => (
                <div key={s.field} className="slot">
                  <span className="slot-label">{s.label}</span>
                  <span className="slot-value">{s.value ?? "—"}</span>
                  <span className={`slot-status st-${s.status}`}>{conditionStatusLabel(s.status)}</span>
                </div>
              ))}
            </div>
            <p style={{ marginTop: 10 }}>
              <strong>인용 전 확인:</strong> {c.verdict}
            </p>
            <p>{c.why_it_matters}</p>
          </div>
        </li>
        <li>
          <span className="step-title">꼬리까지 복사</span>
          <div className="step-body">
            {keyClaim ? <ClaimCopyBlock claim={keyClaim} showQuote /> : <blockquote className="case-quote">{c.trace_steps[3]?.text}</blockquote>}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
              {c.key_claim_id ? (
                <Link className="btn" href={`/t/${c.key_claim_id}/`}>
                  꼬리표 보기
                </Link>
              ) : null}
              <Link className="btn" href="/">
                첫 화면에서 내 문장으로 교열하기 →
              </Link>
            </div>
            {keyClaim ? (
              <p className="small" style={{ marginTop: 8 }}>
                인용 상태 {CITATION_STATUS_LABEL[keyClaim.citationStatus]} · 공식 원자료 대조{" "}
                {OFFICIAL_CHECK_LABEL[keyClaim.officialSourceCheck]} · {keyClaim.sourceLine}
              </p>
            ) : null}
          </div>
        </li>
      </ol>
      <p className="small">
        <Link href="/method/">방법론·한계·정정 기록</Link> · 공식 원출처 대조 순위: 1 스드메 → 2 공기청정기 → 3 산후조리원 (현재 0건 ·{" "}
        {OFFICIAL_CHECK_LABEL.not_performed})
      </p>
    </article>
  );
}
