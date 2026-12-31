/**
 * v4 「AI 6곳 견적 편차 X-ray」 (2026-12-31)
 *
 * 같은 질문 「아파트 인테리어 평당 단가 합리적인 업체 추천해 줘」(home-remodeling-transactional-apartment, 측정 주 2026-12-27)에
 * GenRank.com 이 실제로 모은 **AI 6곳의 답변**을 모델별로 나란히 놓고, 각 모델이 말한 **평당 단가 구간**을 비교한다.
 *
 *  - AI 6곳: GET /models?language=ko 응답의 이번 주 활성 모델 6곳 (GPT-6 Luna · Naver AI Briefing · Claude Haiku 5.5 ·
 *      Gemini 3.5 Flash-Lite · Google AI Overviews · Naver AI Tab) — src/data/xray_models_v4.json.
 *  - 평당 단가 구간 13개(원/평)는 모두 src/data/public_index_v2_7.json 의 claim 필드에서만 가져온다 — AI 4곳
 *      (Claude 5 · Gemini 3 · GPT-6 2 · Google 3). 새 숫자·확률·퍼센트 통계는 만들지 않는다.
 *  - 평당 단가를 말하지 않은 모델은 억지 숫자로 채우지 않는다:
 *      · Naver AI Briefing — 평당 단가 미제시. 총 공사비 2개(원/건): 20평대 1,500만~3,000만 원 · 30평대 2,500만~5,000만 원
 *      · Naver AI Tab — 가격 숫자 0개 (지역을 먼저 되묻는 95자 답변)
 *  - 모델별 막대는 0~250만 원/평 눈금(기존 줄자와 같은 눈금) 위에 그리고, 배경 3구간은 v4 영수증과 같은 경계를 쓴다:
 *      낮음 < 하한 중앙값 150만 원/평 · 중간 150~190만 원/평(상한 중앙값) · 높음 > 190만 원/평.
 *  - 같은 숫자 구간을 여러 AI 가 서로 다른 등급 이름으로 말한 그룹(예: 150~200만 원 = Gemini 표준형 · GPT-6 마감 중심 공사 ·
 *      Google 표준 전체 올수리)을 claim 필드에서 직접 묶어 보여 준다.
 */
import publicIndex from "@/data/public_index_v2_7.json";
import xrayModelsFile from "@/data/xray_models_v4.json";
import { pyeongTiers, type TierClaim } from "./compare";
import { buildReceiptStats, formatNumber } from "./receipt";
import type { PublicClaim, PublicIndex } from "./schema";

export { formatNumber };

/** 줄자·X-ray 공통 눈금 최댓값 (원/평) — 「250만 원 이상」 열린 구간은 끝까지 그린다 */
export const XRAY_SCALE_MAX_WON = 2500000;

/** 묶음 안에서 AI 표시 순서 — 기존 줄자(quote-v3 AI_ORDER)와 같게 */
const AI_ORDER = [
  "Claude Haiku 5.5",
  "Gemini 3.5 Flash-Lite",
  "Google AI Overviews",
  "GPT-6 Luna",
  "Naver AI Briefing",
  "Naver AI Tab",
];
const aiOrder = (name: string) => {
  const i = AI_ORDER.indexOf(name);
  return i < 0 ? 99 : i;
};

export interface XrayModelMeta {
  modelId: string;
  name: string;
  provider: string;
  weight: number;
  collection: string;
  responseChars: number;
}

export interface XrayModelsFile {
  schema: string;
  source: string;
  week: string;
  methodologyVersion: string;
  questionSlug: string;
  questionText: string;
  models: XrayModelMeta[];
  noPriceNotes: Record<string, string>;
}

export const XRAY_META = xrayModelsFile as unknown as XrayModelsFile;

export type XrayStatus = "per_pyeong" | "total_only" | "no_price";

export interface XraySegment {
  claimId: string;
  aiSurface: string;
  name: string;
  rawNumber: string;
  minWon: number;
  maxWon: number | null;
  openEnded: boolean;
  tailPath: string;
  lane: number;
  leftPct: number;
  widthPct: number;
}

export interface XrayTotalClaim {
  claimId: string;
  name: string;
  rawNumber: string;
  minWon: number;
  maxWon: number | null;
  tailPath: string;
}

export interface XrayModelRow {
  modelId: string;
  name: string;
  shortName: string;
  provider: string;
  responseChars: number;
  status: XrayStatus;
  statusLabel: string;
  badge: string;
  segments: XraySegment[];
  lanes: number;
  totalClaims: XrayTotalClaim[];
  minWon: number | null;
  topWon: number | null;
  openEnded: boolean;
  rangeLabel: string;
  note: string;
}

export interface XraySameRangeItem {
  claimId: string;
  modelName: string;
  shortName: string;
  tierName: string;
  rawNumber: string;
  tailPath: string;
}

export interface XraySameRangeGroup {
  key: string;
  label: string;
  items: XraySameRangeItem[];
}

export interface XrayData {
  week: string;
  methodologyVersion: string;
  questionSlug: string;
  questionText: string;
  questionUrl: string;
  models: XrayModelRow[];
  counts: {
    models: number;
    perPyeongModels: number;
    totalOnlyModels: number;
    noPriceModels: number;
    perPyeongSegments: number;
    totalClaims: number;
    bothMissing: number;
  };
  thresholds: {
    lowerMin: number;
    lowerMedian: number;
    upperMedian: number;
    upperMax: number;
    upperMaxOpenEnded: boolean;
  };
  lowest: (XraySegment & { shortName: string; modelName: string }) | null;
  highestOpen: XraySameRangeItem[];
  highestClosed: XraySameRangeItem[];
  sameRangeGroups: XraySameRangeGroup[];
  spread: { minWon: number; maxWon: number; gapWon: number; gapAt24: number; openEnded: boolean; pyeong: number };
  sourceLine: string;
}

/** 「아파트 인테리어 기본형/가성비(올수리)」 → 「기본형/가성비」 — 줄자·영수증과 같은 규칙 */
export function xrayTierName(target: string): string {
  return target
    .replace(/^아파트 인테리어\s*/, "")
    .replace(/\(올수리\)\s*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** claim rawNumber 정리 — 「평당 」 접두어 제거, 이스케이프된 물결표(\~)를 「 ~ 」로 */
export function cleanRawNumber(raw: string): string {
  return raw
    .replace(/\s*\\~\s*/g, " ~ ")
    .replace(/^평당\s+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function xrayShortName(name: string): string {
  if (name.startsWith("Naver AI Briefing")) return "Naver Briefing";
  if (name.startsWith("Naver AI Tab")) return "Naver Tab";
  if (name.startsWith("Google AI Overviews")) return "Google";
  return name.split(" ")[0];
}

export function manwonShort(won: number): string {
  const v = Math.round((won / 10000) * 10) / 10;
  return `${v.toLocaleString("ko-KR", { maximumFractionDigits: 1 })}만`;
}

/** 원/평 → 0~100% (XRAY_SCALE_MAX_WON 기준, 눈금 밖은 잘라 낸다) */
export function xrayPct(won: number): number {
  return Math.max(0, Math.min(100, (won / XRAY_SCALE_MAX_WON) * 100));
}

const missAsOf = (c: PublicClaim) => c.missingConditions.some((m) => m.startsWith("기준 시점"));
const missPop = (c: PublicClaim) => c.missingConditions.some((m) => m.startsWith("범위·모집단"));

function rangeLabelOf(minWon: number, topWon: number, openEnded: boolean): string {
  return `${manwonShort(minWon)} ~ ${manwonShort(topWon)} 원/평${openEnded ? " (이상 구간 포함)" : ""}`;
}

/** 평당 단가 13개 claim(원/평)을 모델별 레인으로 배치 — 겹치는 구간은 다음 레인으로 */
function layoutModelSegments(tiers: TierClaim[]): { segments: XraySegment[]; lanes: number } {
  const sorted = [...tiers].sort((a, b) => a.min - b.min || (a.max ?? Infinity) - (b.max ?? Infinity));
  const laneEnds: number[] = [];
  const segments: XraySegment[] = sorted.map((t) => {
    const min = t.min;
    const max = t.max ?? null;
    const end = max === null ? Infinity : max;
    let lane = laneEnds.findIndex((e) => min >= e);
    if (lane < 0) {
      lane = laneEnds.length;
      laneEnds.push(end);
    } else {
      laneEnds[lane] = end;
    }
    const leftPct = xrayPct(min);
    const rightPct = max === null ? 100 : xrayPct(max);
    return {
      claimId: t.claimId,
      aiSurface: t.aiSurface,
      name: xrayTierName(t.target),
      rawNumber: cleanRawNumber(t.rawNumber),
      minWon: min,
      maxWon: max,
      openEnded: t.openEnded,
      tailPath: t.tailPath,
      lane,
      leftPct,
      widthPct: Math.max(rightPct - leftPct, 1.2),
    };
  });
  return { segments, lanes: Math.max(1, laneEnds.length) };
}

export function buildXray(
  claims: PublicClaim[],
  metaFile: XrayModelsFile = XRAY_META,
  statsInput: PublicClaim[] = claims,
): XrayData | null {
  const qClaims = claims.filter((c) => c.questionSlug === metaFile.questionSlug);
  const pcClaims = qClaims.filter((c) => c.unitDenominator === "원/평");
  const totalRaw = qClaims.filter((c) => c.unitDenominator === "원/건");
  const tiers = pyeongTiers(pcClaims);
  const stats = buildReceiptStats(statsInput);
  const first = pcClaims[0] ?? qClaims[0];
  if (!stats || !first || tiers.length === 0) return null;

  const rows: XrayModelRow[] = metaFile.models.map((m) => {
    const mine = tiers.filter((t) => t.aiSurface === m.name);
    const mineTotals = totalRaw.filter((c) => c.aiSurface === m.name);
    const shortName = xrayShortName(m.name);
    const questionUrl = first.genrankQuestionUrl;

    if (mine.length > 0) {
      const { segments, lanes } = layoutModelSegments(mine);
      const minWon = Math.min(...segments.map((s) => s.minWon));
      const topWon = Math.max(...segments.map((s) => s.maxWon ?? s.minWon));
      const openEnded = segments.some((s) => s.openEnded);
      return {
        modelId: m.modelId,
        name: m.name,
        shortName,
        provider: m.provider,
        responseChars: m.responseChars,
        status: "per_pyeong",
        statusLabel: `평당 단가 제시 (${segments.length}구간)`,
        badge: `${segments.length}구간 · ${manwonShort(minWon)}~${manwonShort(topWon)}${openEnded ? "+" : ""}`,
        segments,
        lanes,
        totalClaims: [],
        minWon,
        topWon,
        openEnded,
        rangeLabel: rangeLabelOf(minWon, topWon, openEnded),
        note: segments.map((s) => `${s.name} ${s.rawNumber}`).join(" · "),
      };
    }

    if (mineTotals.length > 0) {
      const totals: XrayTotalClaim[] = mineTotals.map((c) => ({
        claimId: c.claimId,
        name: xrayTierName(c.target),
        rawNumber: cleanRawNumber(c.rawNumber),
        minWon: c.min ?? c.normalizedValue ?? 0,
        maxWon: c.max ?? null,
        tailPath: c.tailPath,
      }));
      return {
        modelId: m.modelId,
        name: m.name,
        shortName,
        provider: m.provider,
        responseChars: m.responseChars,
        status: "total_only",
        statusLabel: "평당 단가 미제시 — 총 공사비만",
        badge: `평당 단가 미제시 · 총액만 ${totals.length}개`,
        segments: [],
        lanes: 0,
        totalClaims: totals,
        minWon: null,
        topWon: null,
        openEnded: false,
        rangeLabel: "평당 단가 미제시",
        note: `총 공사비 기준 — ${totals.map((t) => t.rawNumber).join(" · ")} (원/건 · 평당 아님)`,
      };
    }

    return {
      modelId: m.modelId,
      name: m.name,
      shortName,
      provider: m.provider,
      responseChars: m.responseChars,
      status: "no_price",
      statusLabel: "가격 언급 없음",
      badge: "가격 숫자 0개",
      segments: [],
      lanes: 0,
      totalClaims: [],
      minWon: null,
      topWon: null,
      openEnded: false,
      rangeLabel: "가격 숫자 없음",
      note: metaFile.noPriceNotes[m.modelId] || "가격 숫자 없음",
    };
  });

  // 평당 단가를 말한 모델은 최저가 낮은 순 → 총액만 → 가격 없음
  const rank = (r: XrayModelRow) => (r.status === "per_pyeong" ? 0 : r.status === "total_only" ? 1 : 2);
  rows.sort((a, b) => rank(a) - rank(b) || (a.minWon ?? Infinity) - (b.minWon ?? Infinity));

  const shorts = new Map(rows.map((r) => [r.name, r.shortName]));
  const perPyeongRows = rows.filter((r) => r.status === "per_pyeong");
  const allSegs = perPyeongRows.flatMap((r) => r.segments.map((s) => ({ ...s, shortName: r.shortName, modelName: r.name })));

  const lowest = allSegs.length > 0 ? [...allSegs].sort((a, b) => a.minWon - b.minWon)[0] : null;

  const toItem = (s: XraySegment): XraySameRangeItem => ({
    claimId: s.claimId,
    modelName: s.aiSurface,
    shortName: shorts.get(s.aiSurface) ?? xrayShortName(s.aiSurface),
    tierName: s.name,
    rawNumber: s.rawNumber,
    tailPath: s.tailPath,
  });

  const upperMax = stats.upperMax;
  // 「가장 높은 구간」 = 상한이 최고 상한(250만 원/평)에 닿는 구간 — 열린 구간(Gemini 고급형 · Google 구조변경/확장형)과 닫힌 구간(Claude 올수리)
  const byAiOrder = (a: XraySameRangeItem, b: XraySameRangeItem) => aiOrder(a.modelName) - aiOrder(b.modelName);
  const highestOpen = allSegs
    .filter((s) => s.openEnded && s.maxWon !== null && s.maxWon >= upperMax)
    .map(toItem)
    .sort(byAiOrder);
  const highestClosed = allSegs
    .filter((s) => !s.openEnded && s.maxWon !== null && s.maxWon >= upperMax)
    .map(toItem)
    .sort(byAiOrder);

  // 같은 [하한, 상한, 열린 구간 여부] 를 2곳 이상의 AI 가 말한 그룹 — claim 필드의 min/max/「이상」으로만 묶는다
  const groupMap = new Map<string, XraySegment[]>();
  for (const s of allSegs) {
    const key = `${s.minWon}-${s.maxWon === null ? "open" : s.maxWon}-${s.openEnded ? "open" : "closed"}`;
    const arr = groupMap.get(key) ?? [];
    arr.push(s);
    groupMap.set(key, arr);
  }
  const sameRangeGroups: XraySameRangeGroup[] = [...groupMap.entries()]
    .filter(([, arr]) => new Set(arr.map((s) => s.aiSurface)).size >= 2)
    .sort((a, b) => a[1][0].minWon - b[1][0].minWon)
    .map(([key, arr]) => {
      const min = arr[0].minWon;
      const max = arr[0].maxWon;
      const open = arr.some((s) => s.openEnded);
      const label =
        max === null
          ? `${manwonShort(min)} 이상`
          : `${manwonShort(min)} ~ ${manwonShort(max)}${open ? " 이상" : ""}`;
      return { key, label, items: arr.map(toItem).sort(byAiOrder) };
    });

  const minWon = stats.lowerMin;
  const maxWon = stats.upperMax;
  const gapWon = maxWon - minWon;
  const pyeong = 24;

  const counts = {
    models: rows.length,
    perPyeongModels: perPyeongRows.length,
    totalOnlyModels: rows.filter((r) => r.status === "total_only").length,
    noPriceModels: rows.filter((r) => r.status === "no_price").length,
    perPyeongSegments: allSegs.length,
    totalClaims: totalRaw.length,
    bothMissing: pcClaims.filter((c) => missAsOf(c) && missPop(c)).length,
  };

  return {
    week: first.measuredWeek,
    methodologyVersion: first.methodologyVersion,
    questionSlug: metaFile.questionSlug,
    questionText: metaFile.questionText,
    questionUrl: first.genrankQuestionUrl,
    models: rows,
    counts,
    thresholds: {
      lowerMin: stats.lowerMin,
      lowerMedian: stats.lowerMedian,
      upperMedian: stats.upperMedian,
      upperMax: stats.upperMax,
      upperMaxOpenEnded: stats.upperMaxOpenEnded,
    },
    lowest,
    highestOpen,
    highestClosed,
    sameRangeGroups,
    spread: { minWon, maxWon, gapWon, gapAt24: gapWon * pyeong, openEnded: stats.upperMaxOpenEnded, pyeong },
    sourceLine:
      `출처 GenRank.com · 측정일 ${stats.measuredDate} · 방법론 ${stats.methodologyVersion} · ` +
      `표본 AI ${counts.models}곳 응답 중 평당 단가 ${counts.perPyeongSegments}개(AI ${counts.perPyeongModels}곳) + ` +
      `총 공사비 ${counts.totalClaims}개(AI ${counts.totalOnlyModels}곳) · 가격 숫자 없음 ${counts.noPriceModels}곳 · ` +
      `공식 원자료 대조 0/${counts.perPyeongSegments}`,
  };
}

/** 앱 첫 화면이 쓰는 기본 X-ray 데이터 (실제 스냅샷) */
export function loadXray(): XrayData | null {
  const idx = publicIndex as unknown as PublicIndex;
  return buildXray(idx.claims);
}

/** 24평 기준 금액 문구 — 「1,200만 ~ 6,000만 원」 */
export function spreadAtPyeongText(spread: XrayData["spread"]): string {
  return `${formatNumber(Math.round(spread.minWon * spread.pyeong / 10000))}만 ~ ${formatNumber(
    Math.round(spread.maxWon * spread.pyeong / 10000),
  )}만 원`;
}
