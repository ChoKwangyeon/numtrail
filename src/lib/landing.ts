/**
 * v5 (2027-01-01) — 질문·품목(카테고리)·평수·브랜드마다 따로 열리는 정적 페이지의 데이터.
 *
 *  - 검색 노출(색인 가능한 개별 URL): `/c/{품목}/` 6개 · `/p/{평수}/` 7개 · `/b/{브랜드}/` 4개
 *    (+ 기존 `/q/{질문}/` 7개 · `/t/{꼬리표}/` 86개 · `/w/{주}/cases/{사례}/` 6개).
 *  - 모든 수치는 src/data/public_index_v2_7.json 의 claim 필드에서만 계산한다(지어낸 수 없음).
 *    · 평수 페이지: 평당 단가 claim 13개(원/평) × 평수 — 하한 최저 50만 · 하한 중앙값 150만 · 상한 중앙값 190만 · 상한 최고 250만 원/평 이상
 *    · 품목 페이지: 그 품목 질문의 공개 숫자 claim 전수
 *    · 브랜드 페이지: target 에 브랜드 이름이 든 claim 전수
 *  - 모든 페이지는 출처(GenRank.com) · 측정 주(2026-12-27) · 방법론(7.3) · 질문 원문 URL 을 함께 적는다.
 */
import publicIndex from "@/data/public_index_v2_7.json";
import type { PublicClaim, PublicIndex } from "@/lib/schema";
import { pyeongTiers, type TierClaim } from "@/lib/compare";
import { auditInterior, shortTierName } from "@/lib/quote-v3";
import { buildReceiptStats } from "@/lib/receipt";

const INDEX = publicIndex as unknown as PublicIndex;

export const ALL_CLAIMS: PublicClaim[] = INDEX.claims;
export const WEEK: string = INDEX.generated_for_week;
export const METHOD: string = INDEX.methodology_version;

/** GenRank.com 질문 페이지 원문 주소 — 데이터 옆에 그대로 적는다(실제 200 확인: /ko-kr/q/{slug}) */
export function genrankQuestionUrl(slug: string): string {
  return `https://www.genrank.com/ko-kr/q/${slug}`;
}

/* ── 품목(카테고리) ─────────────────────────────────────────────────────── */

export interface CategoryDef {
  slug: string;
  ko: string;
  /** 이 품목에 속한 GenRank 질문 slug */
  questionSlugs: string[];
  /** 카드·페이지 첫 줄에 쓰는 한 문장 */
  lead: string;
}

export const CATEGORIES: CategoryDef[] = [
  {
    slug: "interior",
    ko: "아파트 인테리어",
    questionSlugs: ["home-remodeling-transactional-apartment"],
    lead: "아파트 인테리어 견적을 받고 답장 쓰기 직전에 보는 평당 단가 — AI 4곳이 말한 평당 단가 13개와 총 공사비 2개.",
  },
  {
    slug: "moving",
    ko: "원룸·소형 이사",
    questionSlugs: ["logistics-moving-transactional-small-moving"],
    lead: "원룸 이사 견적을 받기 전에 보는 가격 숫자 — 용달·일반·반포장·포장이사, AI 5곳이 말한 금액이 서로 다릅니다.",
  },
  {
    slug: "postpartum",
    ko: "산후조리원",
    questionSlugs: ["care-postpartum-transactional-general"],
    lead: "산후조리원 2주 비용 — 민간·공공, 전국·서울·수도권 평균 숫자를 AI 5곳이 각각 다르게 말합니다.",
  },
  {
    slug: "sdme",
    ko: "스드메 패키지",
    questionSlugs: ["events-wedding-transactional-sdme-package"],
    lead: "스드메 패키지 가격 — 전국 중간값·평균, 지역별 평균과 보통 가격대 숫자를 AI 5곳 답변에서 모았습니다.",
  },
  {
    slug: "air-purifier",
    ko: "공기청정기",
    questionSlugs: ["air-purifiers-offer-value-money-ko", "home-air-best-large-space"],
    lead: "공기청정기 가격과 청정 면적 — 같은 제품인데 AI마다 다르게 말하는 사용면적·가격 숫자.",
  },
  {
    slug: "tires",
    ko: "타이어",
    questionSlugs: ["tires-offer-value-price-ko"],
    lead: "가성비 타이어 가격 — 금호·넥센 타이어 모델별 가격 숫자를 AI 4곳 답변에서 모았습니다.",
  },
];

export function getCategory(slug: string): CategoryDef | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export interface CategorySummary {
  def: CategoryDef;
  claims: PublicClaim[];
  questions: { slug: string; text: string; url: string; count: number }[];
  claimCount: number;
  questionCount: number;
  aiCount: number;
  asOfMissing: number;
  populationMissing: number;
  officialUnchecked: number;
  week: string;
  methodologyVersion: string;
}

export function summarizeCategory(def: CategoryDef): CategorySummary {
  const claims = ALL_CLAIMS.filter((c) => def.questionSlugs.includes(c.questionSlug));
  const questions = def.questionSlugs.map((slug) => {
    const cs = claims.filter((c) => c.questionSlug === slug);
    return {
      slug,
      text: cs[0]?.questionText ?? slug,
      url: cs[0]?.genrankQuestionUrl || genrankQuestionUrl(slug),
      count: cs.length,
    };
  });
  return {
    def,
    claims,
    questions,
    claimCount: claims.length,
    questionCount: questions.length,
    aiCount: new Set(claims.map((c) => c.aiSurface)).size,
    asOfMissing: claims.filter((c) => c.missingConditions.some((m) => m.startsWith("기준 시점"))).length,
    populationMissing: claims.filter((c) => c.missingConditions.some((m) => m.startsWith("범위·모집단"))).length,
    officialUnchecked: claims.filter((c) => c.officialSourceCheck === "not_performed").length,
    week: claims[0]?.measuredWeek ?? WEEK,
    methodologyVersion: claims[0]?.methodologyVersion ?? METHOD,
  };
}

/* ── 평수별 (아파트 인테리어) ───────────────────────────────────────────── */

export const PYEONG_LIST = [10, 15, 20, 24, 30, 32, 34] as const;

export interface PyeongExample {
  label: string;
  perPyeongWon: number;
  totalManwon: number;
  index: number;
}

export interface PyeongSummary {
  pyeong: number;
  week: string;
  methodologyVersion: string;
  questionText: string;
  questionSlug: string;
  questionUrl: string;
  tiers: TierClaim[];
  n: number;
  aiCount: number;
  bothMissing: number;
  /** 평당 단가 최저~최고 (만 원/평) */
  minPerPyeongManwon: number;
  maxPerPyeongManwon: number;
  /** 평당 단가 최저~최고 × 평수 */
  lowManwon: number;
  highManwon: number;
  gapManwon: number;
  maxOpenEnded: boolean;
  minLabel: string;
  maxLabel: string;
  /** 같은 「기본형」도 AI마다 다르다 — 이 평수에서의 총액 차이 */
  sameWord: { word: string; lowLabel: string; highLabel: string; gapPerPyeongManwon: number; gapManwon: number } | null;
  /** 기준 3선 — 하한 최저 / 하한 중앙값 / 상한 중앙값 */
  examples: PyeongExample[];
}

/** 평당 단가 13개(원/평)에서 평수별 총액·지수를 계산한다 */
export function summarizePyeong(pyeong: number): PyeongSummary {
  const tiers = pyeongTiers(ALL_CLAIMS);
  const audit = auditInterior(ALL_CLAIMS);
  const stats = buildReceiptStats(ALL_CLAIMS);
  if (!stats) throw new Error("평당 단가 claim 이 없습니다 — public_index_v2_7.json 을 확인하세요.");
  const p = pyeong;
  const qClaim = ALL_CLAIMS.find((c) => c.questionSlug === audit.questionSlug);
  const hindi = tiers.filter((t) => shortTierName(t.target).includes("기본형"));
  const sorted = [...hindi].sort((a, b) => a.min - b.min);
  const sameWord =
    sorted.length >= 2
      ? {
          word: "기본형",
          lowLabel: `${sorted[0].aiSurface.split(" ")[0]} '${shortTierName(sorted[0].target)}' ${sorted[0].rawNumber}`,
          highLabel: `${sorted[sorted.length - 1].aiSurface.split(" ")[0]} '${shortTierName(sorted[sorted.length - 1].target)}' ${
            sorted[sorted.length - 1].rawNumber
          }`,
          gapPerPyeongManwon: Math.round((sorted[sorted.length - 1].min - sorted[0].min) / 10000),
          gapManwon: Math.round(((sorted[sorted.length - 1].min - sorted[0].min) * p) / 10000),
        }
      : null;
  const mk = (label: string, perPyeongWon: number): PyeongExample => ({
    label,
    perPyeongWon,
    totalManwon: Math.round((perPyeongWon * p) / 10000),
    index: Math.round((perPyeongWon / stats.lowerMedian) * 100),
  });
  return {
    pyeong: p,
    week: stats.week || WEEK,
    methodologyVersion: stats.methodologyVersion || METHOD,
    questionText: qClaim?.questionText ?? "",
    questionSlug: audit.questionSlug,
    questionUrl: audit.questionUrl,
    tiers,
    n: tiers.length,
    aiCount: new Set(tiers.map((t) => t.aiSurface)).size,
    bothMissing: audit.bothMissing,
    minPerPyeongManwon: Math.round(audit.minPerPyeongWon / 10000),
    maxPerPyeongManwon: Math.round(audit.maxPerPyeongWon / 10000),
    lowManwon: Math.round((audit.minPerPyeongWon * p) / 10000),
    highManwon: Math.round((audit.maxPerPyeongWon * p) / 10000),
    gapManwon: Math.round(((audit.maxPerPyeongWon - audit.minPerPyeongWon) * p) / 10000),
    maxOpenEnded: audit.maxOpenEnded,
    minLabel: audit.minLabel,
    maxLabel: audit.maxLabel,
    sameWord,
    examples: [mk("하한 최저", stats.lowerMin), mk("하한 중앙값", stats.lowerMedian), mk("상한 중앙값", stats.upperMedian)],
  };
}

/* ── 브랜드·제품 ────────────────────────────────────────────────────────── */

export interface BrandDef {
  slug: string;
  ko: string;
  /** claim.target 에 이 말이 들어가면 이 브랜드 */
  keyword: string;
  lead: string;
}

export const BRANDS: BrandDef[] = [
  {
    slug: "kumho",
    ko: "금호타이어",
    keyword: "금호",
    lead: "금호 솔루스 TA21 · 마제스티9 · 솔루스 어드밴스 TA51+ — AI 답변에 나온 가격 숫자.",
  },
  {
    slug: "nexen",
    ko: "넥센타이어",
    keyword: "넥센",
    lead: "넥센 엔프리즈 AH8 — AI 답변에 나온 가격대 숫자.",
  },
  {
    slug: "xiaomi",
    ko: "샤오미 공기청정기",
    keyword: "샤오미",
    lead: "샤오미 스마트 공기청정기 4 컴팩트 · 4 라이트 — 가격과 사용면적 숫자.",
  },
  {
    slug: "winix",
    ko: "위닉스 공기청정기",
    keyword: "위닉스",
    lead: "위닉스 타워 프라임 플러스 — 청정 면적과 가격 숫자.",
  },
];

export function getBrand(slug: string): BrandDef | undefined {
  return BRANDS.find((b) => b.slug === slug);
}

export interface BrandSummary {
  def: BrandDef;
  claims: PublicClaim[];
  /** 같은 target(제품)별 묶음 — 한 제품에 AI마다 다른 숫자를 나란히 보여 준다 */
  targets: { target: string; claims: PublicClaim[] }[];
  questionCount: number;
  aiCount: number;
  questionUrls: { slug: string; text: string; url: string }[];
  week: string;
  methodologyVersion: string;
}

export function summarizeBrand(def: BrandDef): BrandSummary {
  const claims = ALL_CLAIMS.filter((c) => c.target.includes(def.keyword));
  const targetNames: string[] = [];
  for (const c of claims) if (!targetNames.includes(c.target)) targetNames.push(c.target);
  const targets = targetNames.map((target) => ({ target, claims: claims.filter((c) => c.target === target) }));
  const slugs: string[] = [];
  for (const c of claims) if (!slugs.includes(c.questionSlug)) slugs.push(c.questionSlug);
  return {
    def,
    claims,
    targets,
    questionCount: slugs.length,
    aiCount: new Set(claims.map((c) => c.aiSurface)).size,
    questionUrls: slugs.map((slug) => {
      const c = claims.find((x) => x.questionSlug === slug)!;
      return { slug, text: c.questionText, url: c.genrankQuestionUrl || genrankQuestionUrl(slug) };
    }),
    week: claims[0]?.measuredWeek ?? WEEK,
    methodologyVersion: claims[0]?.methodologyVersion ?? METHOD,
  };
}

/** 모든 새 정적 페이지의 주소 목록 — sitemap·홈 링크가 같은 목록을 쓴다 */
export function landingPaths(): { categories: string[]; pyeongs: string[]; brands: string[] } {
  return {
    categories: CATEGORIES.map((c) => `/c/${c.slug}/`),
    pyeongs: PYEONG_LIST.map((n) => `/p/${n}/`),
    brands: BRANDS.map((b) => `/b/${b.slug}/`),
  };
}
