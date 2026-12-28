import type { Metadata } from "next";
import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import publicIndex from "@/data/public_index_v2_7.json";
import ClaimCopyBlock from "@/components/ClaimCopyBlock";
import { withBasePath } from "@/lib/site";
import {
  CITATION_STATUS_LABEL,
  OFFICIAL_CHECK_LABEL,
  TAIL_STATUS_LABEL,
  type PublicClaim,
  type PublicIndex,
  type TailStatus,
  type TailTag,
} from "@/lib/schema";
import { RELATION_LABEL, ROLE_LABEL } from "@/lib/labels";

const index = publicIndex as unknown as PublicIndex;
const byId = new Map(index.claims.map((c) => [c.claimId, c]));

/** 꼬리표 파일은 누적 보존된다 — 현재 색인에 없어도(값이 바뀐 뒤에도) 과거 주소를 404 로 만들지 않는다. */
function tagFiles(): string[] {
  try {
    return fs
      .readdirSync(path.join(process.cwd(), "public", "t"))
      .filter((f) => /^clm_[0-9a-f]{12}\.json$/.test(f))
      .map((f) => f.replace(/\.json$/, ""));
  } catch {
    return [];
  }
}

export const dynamicParams = false;

export function generateStaticParams() {
  const ids = new Set<string>([...index.claims.map((c) => c.claimId), ...tagFiles()]);
  return Array.from(ids).map((claimId) => ({ claimId }));
}

function readTag(claimId: string): TailTag | null {
  try {
    const p = path.join(process.cwd(), "public", "t", `${claimId}.json`);
    return JSON.parse(fs.readFileSync(p, "utf-8")) as TailTag;
  } catch {
    return null;
  }
}

/**
 * v2.4: 꼬리표 페이지의 기준 인용은 **최초 인용(claimSnapshot)** 이다.
 * v2.3 버그: 현재 색인 claim 을 먼저 찾아, 값이 바뀐 주 뒤에는 복사해 간 꼬리표의 '최초 인용문'까지 최신 값으로 바뀌었다.
 * 현재 색인(최신 관측)은 아래 '최신 관측' 절에 따로 보여 준다.
 */
function resolveOriginalClaim(claimId: string, tag: TailTag | null): PublicClaim | null {
  const s = tag?.claimSnapshot;
  if (s && s.claimId === claimId && s.evidenceAnchors && s.sentenceCore) return s as PublicClaim;
  const c = byId.get(claimId);
  if (c) return c;
  return null;
}

export async function generateMetadata({ params }: { params: Promise<{ claimId: string }> }): Promise<Metadata> {
  const { claimId } = await params;
  const tag = readTag(claimId);
  const c = resolveOriginalClaim(claimId, tag);
  if (!c) return { title: "꼬리표를 찾지 못했습니다" };
  const title = `꼬리표 — ${c.rawNumber} (${c.target})`;
  const desc = `${c.aiSurface} ${c.measuredAt} 답변의 ${c.rawNumber} 꼬리표. ${c.publicExcerpt} 출처: GenRank.com`;
  const ogDesc = `${c.aiSurface} ${c.measuredAt} 답변의 숫자 인용 기록 · 빠진 꼬리 ${c.missingConditions.length}개. 출처: GenRank.com`;
  // v2.8: 꼬리표마다 고유 OG 이미지 (scripts/og_pages.py 가 생성 → public/og/claim/{claimId}.png)
  const ogImage = `/og/claim/${claimId}.png`;
  return {
    title,
    description: desc,
    alternates: { canonical: `/t/${claimId}/` },
    openGraph: {
      title,
      description: ogDesc,
      type: "article",
      url: `/t/${claimId}/`,
      siteName: "숫자꼬리 NumTrail",
      locale: "ko_KR",
      images: [{ url: ogImage, width: 1200, height: 630, alt: `${c.rawNumber} (${c.target}) 꼬리표` }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: ogDesc,
      images: [ogImage],
    },
  };
}

export default async function TailTagPage({ params }: { params: Promise<{ claimId: string }> }) {
  const { claimId } = await params;
  const tag = readTag(claimId);
  const c = resolveOriginalClaim(claimId, tag);
  if (!c) notFound();
  const latestIndexClaim = byId.get(claimId) ?? null;
  const weeks = tag?.weeks ?? [];
  const lastWeek = weeks.length > 0 ? weeks[weeks.length - 1].week : index.generated_for_week;
  const comparing = weeks.length >= 2;
  const sectionTitle = comparing ? "주간 생존 기록" : "측정 시점 고정 기록";
  const note =
    tag?.trackingNote ??
    `측정 주 ${lastWeek} 1개만 기록되어 있습니다. 주간 생존 비교는 측정 주가 2개 이상 쌓였을 때만 표시합니다. 측정 시점 고정 기록입니다.`;
  // v2.4: 기준 주 이후에 값·조건이 확인된 가장 늦은 관측 (있으면 최초 인용과 따로 보여 준다)
  const resolvedWeeks = weeks.filter((w) => w.evidence && ["present", "value_changed", "conditions_changed"].includes(w.status));
  const latestObs = resolvedWeeks.length > 0 ? resolvedWeeks[resolvedWeeks.length - 1] : null;
  const firstWeek = tag?.firstSeenWeek ?? c.measuredWeek;
  const latestDiffers =
    latestObs && latestObs.week !== firstWeek && latestObs.evidence &&
    (latestObs.evidence.valueKey !== c.valueKey || latestObs.evidence.rawNumber !== c.rawNumber || latestObs.evidence.citationStatus !== c.citationStatus);

  return (
    <article className="page">
      <p className="muted">꼬리표 · 정적 JSON · 복사한 숫자의 고정 주소</p>
      <h1 className="tag-title">
        꼬리표 — <span className="nowrap">{c.rawNumber}</span>
      </h1>
      <p>
        {c.aiSurface} · {c.measuredAt} · {c.target} · 지표 {c.metric} · 단위·분모 {c.unitDenominator}
      </p>
      <div className="callout">
        이 꼬리표는 <strong>숫자 주장 하나</strong>에 붙습니다. 아래 복사 문장은 <strong>{firstWeek} 측정 시점의 최초 인용</strong> 그대로이며,
        이후 측정 주에서 값이 바뀌어도 이 문장은 바뀌지 않습니다. 값·인용 위치가 바뀌어도 같은 trackingKey 면 이 주소는 그대로입니다.
      </div>

      <h2>{sectionTitle}</h2>
      <table className="tag-table">
        <thead>
          <tr>
            <th>측정 주</th>
            <th>상태</th>
            <th>확인</th>
            <th>메모</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.week}>
              <td data-label="측정 주">{w.week}</td>
              <td data-label="상태">
                <span className={`status-badge st-${w.status}`}>{TAIL_STATUS_LABEL[w.status as TailStatus] ?? w.status}</span>
              </td>
              <td data-label="확인" className="nowrap-cell">{w.measuredAt ?? "—"}</td>
              <td data-label="메모">
                {w.note}
                {w.evidence ? (
                  <div className="small">
                    이번 주 발췌: 「{w.evidence.excerpt}」 ({w.evidence.rawNumber})
                  </div>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small">
        마지막 측정 주: {lastWeek} · 기록된 측정 주 {weeks.length}개. {note} 숫자가 사라졌다고 틀린 것은 아닙니다 — &lsquo;이번 주
        답변에는 없음&rsquo;까지만 표시합니다.
      </p>

      {latestDiffers && latestObs?.evidence ? (
        <>
          <h2>최신 관측 ({latestObs.week})</h2>
          <p>
            최초 인용({c.rawNumber})과 이번 주 관측 값이 다릅니다: <strong>{latestObs.evidence.rawNumber}</strong> ·{" "}
            {TAIL_STATUS_LABEL[latestObs.status as TailStatus]} · 인용 상태 {CITATION_STATUS_LABEL[latestObs.evidence.citationStatus]}
          </p>
          <blockquote className="case-quote">「{latestObs.evidence.excerpt}」</blockquote>
          <p className="small">
            최신 관측 기준 문장은 교열기에서 현재 숫자를 다시 찾아 복사할 수 있습니다.{" "}
            {latestIndexClaim && latestIndexClaim.measuredWeek === latestObs.week ? (
              <Link href="/">교열기에서 최신 값 보기 →</Link>
            ) : null}
          </p>
        </>
      ) : null}

      <h2>복사할 문장 (최초 인용 · {firstWeek})</h2>
      <ClaimCopyBlock claim={c} showQuote />
      <details className="evidence">
        <summary>전체 문장(질문 URL 포함) 보기</summary>
        <ClaimCopyBlock claim={c} showQuote={false} className="btn btn-sm" full />
      </details>
      <div className="copy-row" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        <a className="btn" href={withBasePath(`/t/${c.claimId}.json`)}>
          정적 JSON 보기
        </a>
        <a className="btn" href={c.genrankQuestionUrl} target="_blank" rel="noreferrer">
          GenRank 질문 페이지 ↗
        </a>
      </div>
      <p className="small">복사 버튼은 지금 보고 있는 페이지의 주소(origin + 하위 경로)로 꼬리표 절대주소를 조립합니다. 데이터에는 경로만 저장됩니다.</p>

      <h2>근거 원문과 앵커</h2>
      <blockquote className="case-quote">「{c.publicExcerpt}」</blockquote>
      <ol className="anchor-list">
        {c.evidenceAnchors.map((a, i) => (
          <li key={i} className="anchor-item">
            <span className="anchor-role">{ROLE_LABEL[a.role]}</span>
            <span className="anchor-text">&lsquo;{a.text}&rsquo;</span>
            <span className="anchor-rel">
              {RELATION_LABEL[a.relation]} · 위치 {a.start}–{a.end}
              {a.table ? ` · ${a.table.colIndex + 1}열 ${a.table.colHeader ?? "(머리글 미제공)"}` : ""}
            </span>
          </li>
        ))}
      </ol>
      <p className="small">
        인용 상태: {CITATION_STATUS_LABEL[c.citationStatus]} · 공식 원자료 대조: {OFFICIAL_CHECK_LABEL[c.officialSourceCheck]} · 응답 해시{" "}
        {c.responseHash.slice(0, 16)}… · 출처: GenRank.com · 질문 「{c.questionText}」 · {c.measuredWeek} 주 · 방법론 {c.methodologyVersion}
      </p>
      <details className="evidence">
        <summary>내부 ID · 추적 키</summary>
        <div className="small dev-term">
          claimId {c.claimId} · evidenceId {c.evidenceId} · trackingKey {tag?.trackingKeyCanonical ?? c.trackingKeyCanonical ?? "—"}
        </div>
      </details>
      <p className="small">
        <Link href="/">← 교열기로 돌아가기</Link> · <Link href="/method/">방법론·한계</Link>
      </p>
    </article>
  );
}
