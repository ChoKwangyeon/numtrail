/**
 * v3 「인테리어 견적 줄자」 계산부 (2026-12-30 · 첫 화면 대개편)
 *
 * 첫 화면(above the fold)의 모든 숫자·문장을 src/data/public_index_v2_7.json 의 claim 필드에서만
 * 계산한다(지어낸 수 없음 · 공식 원자료 미대조 86/86).
 *
 *  - auditInterior(claims): 아파트 인테리어 「평당 단가」(원/평) claim 13개 전수 집계
 *      · 13개 전부 기준 시점·범위(모집단)가 원문에 없음(13/13)
 *      · 하한 50만 원/평 ~ 상한 250만 원/평(이상) → 24평이면 1,200만 ~ 6,000만 원
 *  - sameWordGap(claims): 같은 「기본형」이라는 말을 쓴 AI 두 곳의 하한 차이
 *      · Claude 기본형 50~80만 vs Gemini 기본형/가성비 120~150만 → 평당 70만 원 → 24평 1,680만 원
 *  - evaluateQuote(평수, 총액, tiers, AI 필터): 평당가 → AI 표 등급 구간 대입
 *      · 24평 3,000만 원 → 평당 125만 원 → Claude 「고급형(120~180만)」 vs Gemini 「기본형/가성비(120~150만)」
 *  - confirmQuestions(): 업체에 보낼 확인 질문 5개(기준 시점·범위·포함 범위·추가 비용·단가 변동)
 *  - kakaoOneLine(): 카톡에 붙여 넣을 한 줄(줄바꿈 없음)
 *  - 내 견적 저장·비교함(localStorage): parseSavedQuotes · addSavedQuote · compareSavedQuotes
 *  - rulerLayout(): 줄자 그림용 레인 배치(겹치는 구간은 다음 레인으로)
 */
import { evaluateRuler, pyeongTiers, nearestTierNote, type TierClaim } from "./compare";
import type { PublicClaim } from "./schema";

export const AI_ORDER = [
  "Claude Haiku 5.5",
  "Gemini 3.5 Flash-Lite",
  "Google AI Overviews",
  "GPT-6 Luna",
  "Naver AI Briefing",
  "Naver AI Tab",
];

export const QUOTES_STORAGE_KEY = "numtrail.quotes.v3";
/** v6: 최대 5곳 저장 · 업체별 비교 (이전 4곳) */
export const MAX_SAVED_QUOTES = 5;
export const RULER_MAX_MANWON = 250;

export function isPerPyeongClaim(c: PublicClaim): boolean {
  return c.unitDenominator === "원/평";
}

/** 「아파트 인테리어 기본형/가성비(올수리)」 → 「기본형/가성비」 */
export function shortTierName(target: string): string {
  return target
    .replace(/^아파트 인테리어\s*/, "")
    .replace(/\(올수리\)\s*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatManwon(won: number): string {
  return `${Math.round(won / 10000).toLocaleString("ko-KR")}만 원`;
}

export function formatNumber(n: number): string {
  return Number.isFinite(n) ? n.toLocaleString("ko-KR") : "—";
}

export interface InteriorAudit {
  total: number;
  asOfMissing: number;
  populationMissing: number;
  bothMissing: number;
  minPerPyeongWon: number;
  maxPerPyeongWon: number;
  maxOpenEnded: boolean;
  minClaimId: string;
  maxClaimId: string;
  minLabel: string;
  maxLabel: string;
  questionUrl: string;
  questionSlug: string;
  week: string;
  methodologyVersion: string;
}

/** 아파트 인테리어 평당 단가 claim 13개 전수 집계 — 모든 값은 claim 필드에서 직접 센다 */
export function auditInterior(claims: PublicClaim[]): InteriorAudit {
  const pc = claims.filter(isPerPyeongClaim);
  const tiers = pyeongTiers(claims);
  const missAsOf = (c: PublicClaim) => c.missingConditions.some((m) => m.startsWith("기준 시점"));
  const missPop = (c: PublicClaim) => c.missingConditions.some((m) => m.startsWith("범위·모집단"));
  const minT = [...tiers].sort((a, b) => a.min - b.min)[0];
  const maxWon = tiers.reduce((m, t) => Math.max(m, t.max ?? t.min), 0);
  const maxCandidates = tiers.filter((t) => (t.max ?? t.min) === maxWon);
  const maxT = maxCandidates.find((t) => t.openEnded) ?? maxCandidates[0];
  const first = pc[0];
  return {
    total: pc.length,
    asOfMissing: pc.filter(missAsOf).length,
    populationMissing: pc.filter(missPop).length,
    bothMissing: pc.filter((c) => missAsOf(c) && missPop(c)).length,
    minPerPyeongWon: minT ? minT.min : 0,
    maxPerPyeongWon: maxWon,
    maxOpenEnded: Boolean(maxT && maxT.openEnded),
    minClaimId: minT ? minT.claimId : "",
    maxClaimId: maxT ? maxT.claimId : "",
    minLabel: minT ? `${minT.aiSurface} ${shortTierName(minT.target)} ${minT.rawNumber}` : "",
    maxLabel: maxT ? `${maxT.aiSurface} ${shortTierName(maxT.target)} ${maxT.rawNumber}` : "",
    questionUrl: first ? first.genrankQuestionUrl : "",
    questionSlug: first ? first.questionSlug : "",
    week: first ? first.measuredWeek : "",
    methodologyVersion: first ? first.methodologyVersion : "",
  };
}

export function aiSurfaces(tiers: TierClaim[]): string[] {
  const seen = new Set(tiers.map((t) => t.aiSurface));
  return Array.from(seen).sort((a, b) => {
    const ia = AI_ORDER.indexOf(a);
    const ib = AI_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
}

export function tiersByAi(tiers: TierClaim[]): { ai: string; tiers: TierClaim[] }[] {
  return aiSurfaces(tiers).map((ai) => ({ ai, tiers: tiers.filter((t) => t.aiSurface === ai) }));
}

/* ── 같은 낱말, 다른 숫자 — 「기본형」 ─────────────────────────────────── */

export interface SameWordGap {
  word: string;
  low: TierClaim;
  high: TierClaim;
  gapPerPyeongWon: number;
  gapAt24: number;
}

/** 「기본형」이라는 말을 쓴 tier 들 중 하한이 가장 낮은 곳과 가장 높은 곳의 차이 */
export function sameWordGap(claims: PublicClaim[], word = "기본형"): SameWordGap | null {
  const hits = pyeongTiers(claims).filter((t) => shortTierName(t.target).includes(word));
  if (hits.length < 2) return null;
  const sorted = [...hits].sort((a, b) => a.min - b.min);
  const low = sorted[0];
  const high = sorted[sorted.length - 1];
  const gapPerPyeongWon = high.min - low.min;
  return { word, low, high, gapPerPyeongWon, gapAt24: gapPerPyeongWon * 24 };
}

/* ── 견적 읽기 ────────────────────────────────────────────────────────── */

export interface QuoteReading {
  valid: boolean;
  message: string;
  perPyeongWon: number | null;
  perPyeongManwon: number | null;
  /** 선택한 비교 범위(AI 필터 적용) 안에서 내 평당가가 드는 구간 */
  matches: TierClaim[];
  /** AI 필터와 무관한 전체 구간 */
  allMatches: TierClaim[];
  /** AI별로 한 줄 — 내 평당가 포함 구간 또는 가장 가까운 구간 안내 */
  perAi: { ai: string; hits: TierClaim[]; note: string }[];
}

export function evaluateQuote(
  pyeong: number,
  totalManwon: number,
  tiers: TierClaim[],
  aiFilter = "ALL",
): QuoteReading {
  const r = evaluateRuler(pyeong, totalManwon, tiers);
  if (!r.valid) {
    return {
      valid: false,
      message: r.message,
      perPyeongWon: null,
      perPyeongManwon: null,
      matches: [],
      allMatches: [],
      perAi: [],
    };
  }
  const perPyeongWon = r.perPyeongWon as number;
  const matches = aiFilter === "ALL" ? r.matches : r.matches.filter((t) => t.aiSurface === aiFilter);
  const perAi = aiSurfaces(tiers)
    .filter((ai) => aiFilter === "ALL" || ai === aiFilter)
    .map((ai) => {
      const hits = r.matches.filter((t) => t.aiSurface === ai);
      return { ai, hits, note: hits.length > 0 ? "" : nearestTierNote(perPyeongWon, tiers, ai) };
    });
  return {
    valid: true,
    message: "",
    perPyeongWon,
    perPyeongManwon: Math.round((perPyeongWon / 10000) * 100) / 100,
    matches,
    allMatches: r.matches,
    perAi,
  };
}

/** 같은 금액에 서로 다른 등급 이름을 붙인 AI 두 곳을 찾는다(예: Claude 고급형 vs Gemini 기본형/가성비) */
export function labelFlip(matches: TierClaim[]): { a: TierClaim; b: TierClaim } | null {
  if (matches.length < 2) return null;
  const a = matches[0];
  const b = matches.find((t) => t.aiSurface !== a.aiSurface && shortTierName(t.target) !== shortTierName(a.target));
  if (!b) return null;
  return { a, b };
}

export interface PyeongRange {
  pyeong: number;
  lowWon: number;
  highWon: number;
  gapWon: number;
}

/** AI 4곳이 말한 평당 단가의 최저~최고를 내 평수에 곱한 금액 */
export function rangeAtPyeong(pyeong: number, audit: InteriorAudit): PyeongRange {
  const p = Number.isFinite(pyeong) && pyeong > 0 ? pyeong : 0;
  const lowWon = Math.round(audit.minPerPyeongWon * p);
  const highWon = Math.round(audit.maxPerPyeongWon * p);
  return { pyeong: p, lowWon, highWon, gapWon: highWon - lowWon };
}

/* ── 업체에 보낼 확인 질문 ─────────────────────────────────────────────── */

export interface ConfirmQuestion {
  id: string;
  text: string;
  why: string;
}

export const CONFIRM_QUESTIONS: ConfirmQuestion[] = [
  {
    id: "as_of",
    text: "이 견적은 몇 월 기준인가요? (자재·인건비 단가 기준 시점)",
    why: "AI 평당 단가 13개 전부 기준 시점이 원문에 없음(13/13)",
  },
  {
    id: "scope",
    text: "어느 지역, 전용·공급 몇 평 기준인가요?",
    why: "AI 평당 단가 13개 전부 지역·범위가 원문에 없음(13/13)",
  },
  {
    id: "included",
    text: "철거·전기·수도·목공·도배·마루·주방·욕실·창호 중 포함 범위는 어디까지인가요?",
    why: "같은 「평당 단가」도 AI마다 등급 이름과 포함 범위가 다름",
  },
  {
    id: "extras",
    text: "부가세·관리비·폐기물 처리비·가전·조명은 포함인가요?",
    why: "금액에 따라 포함·별도가 갈리는 추가 조건",
  },
  {
    id: "change",
    text: "자재 등급을 올리거나 공사를 추가하면 평당 단가가 얼마나 오르나요?",
    why: "구간 하한~상한 안에서 금액이 달라짐",
  },
];

export function checkedQuestions(checked: Record<string, boolean>): ConfirmQuestion[] {
  return CONFIRM_QUESTIONS.filter((q) => checked[q.id]);
}

/** 체크한 질문(없으면 전체)을 줄바꿈 목록으로 — 그대로 복사해 업체에 보낸다 */
export function questionsText(checked: Record<string, boolean>): string {
  const picked = checkedQuestions(checked);
  const list = picked.length > 0 ? picked : CONFIRM_QUESTIONS;
  return list.map((q, i) => `${i + 1}. ${q.text}`).join("\n");
}

/** 카톡에 붙여 넣을 한 줄 — 줄바꿈 없음 */
export function kakaoOneLine(input: {
  name?: string;
  pyeong: number;
  totalManwon: number;
  perPyeongManwon: number;
}): string {
  const who = (input.name || "").trim();
  const head = who ? `${who} ` : "";
  return (
    `안녕하세요, ${head}${formatNumber(input.pyeong)}평 ${formatNumber(input.totalManwon)}만 원(평당 ${formatNumber(Math.round(input.perPyeongManwon))}만 원) 견적 받았는데 확인 부탁드려요. ` +
    `① 몇 월 기준인지(자재·인건비) ② 지역·평형(전용/공급) 기준인지 ③ 철거·전기·수도·도배·마루·주방·욕실·창호 포함 범위 ④ 부가세·폐기물 처리비 포함 여부 — 네 가지 알려주시면 감사하겠습니다.`
  );
}

/* ── 내 견적 저장 · 비교함 (localStorage) ─────────────────────────────── */

export interface SavedQuote {
  id: string;
  name: string;
  pyeong: number;
  totalManwon: number;
  savedAt: string;
}

export function parseSavedQuotes(raw: string | null): SavedQuote[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    const out: SavedQuote[] = [];
    for (const it of v) {
      if (!it || typeof it !== "object") continue;
      const pyeong = Number((it as SavedQuote).pyeong);
      const totalManwon = Number((it as SavedQuote).totalManwon);
      if (!Number.isFinite(pyeong) || pyeong <= 0 || !Number.isFinite(totalManwon) || totalManwon <= 0) continue;
      out.push({
        id: String((it as SavedQuote).id || `q_${out.length}`),
        name: String((it as SavedQuote).name || `견적 ${out.length + 1}`).slice(0, 24),
        pyeong,
        totalManwon,
        savedAt: String((it as SavedQuote).savedAt || ""),
      });
      if (out.length >= MAX_SAVED_QUOTES) break;
    }
    return out;
  } catch {
    return [];
  }
}

export function serializeSavedQuotes(list: SavedQuote[]): string {
  return JSON.stringify(list.slice(0, MAX_SAVED_QUOTES));
}

export function addSavedQuote(
  list: SavedQuote[],
  input: { name?: string; pyeong: number; totalManwon: number },
  now: Date = new Date(),
): { list: SavedQuote[]; saved: SavedQuote | null; error: string } {
  if (!Number.isFinite(input.pyeong) || input.pyeong <= 0 || !Number.isFinite(input.totalManwon) || input.totalManwon <= 0) {
    return { list, saved: null, error: "평수와 총 견적을 0보다 큰 숫자로 넣어 주세요." };
  }
  if (list.length >= MAX_SAVED_QUOTES) {
    return { list, saved: null, error: `비교함은 최대 ${MAX_SAVED_QUOTES}곳까지 저장됩니다. 하나를 지우고 다시 저장해 주세요.` };
  }
  const name = (input.name || "").trim().slice(0, 24) || `견적 ${list.length + 1}`;
  const saved: SavedQuote = {
    id: `q_${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    pyeong: input.pyeong,
    totalManwon: input.totalManwon,
    savedAt: now.toISOString(),
  };
  return { list: [...list, saved], saved, error: "" };
}

export function removeSavedQuote(list: SavedQuote[], id: string): SavedQuote[] {
  return list.filter((q) => q.id !== id);
}

export interface SavedQuoteRow extends SavedQuote {
  perPyeongWon: number;
  perPyeongManwon: number;
  grades: Record<string, string>;
}

/** 저장한 견적마다 평당가와 AI별 등급을 다시 계산한다(스냅샷이 바뀌면 등급도 최신 기준) */
export function savedQuoteRows(list: SavedQuote[], tiers: TierClaim[]): SavedQuoteRow[] {
  return list.map((q) => {
    const r = evaluateQuote(q.pyeong, q.totalManwon, tiers);
    const grades: Record<string, string> = {};
    for (const ai of aiSurfaces(tiers)) {
      const hit = r.allMatches.find((t) => t.aiSurface === ai);
      grades[ai] = hit ? shortTierName(hit.target) : "—";
    }
    return {
      ...q,
      perPyeongWon: r.perPyeongWon ?? 0,
      perPyeongManwon: r.perPyeongManwon ?? 0,
      grades,
    };
  });
}

export interface SavedGap {
  cheapestId: string;
  priciestId: string;
  gapPerPyeongWon: number;
  samePyeong: boolean;
  pyeong: number | null;
  gapAtPyeongWon: number | null;
}

/** 가장 싼 곳과 가장 비싼 곳의 차이 — 같은 평수일 때만 총액 차이를 같이 낸다 */
export function savedGap(rows: SavedQuoteRow[]): SavedGap | null {
  if (rows.length < 2) return null;
  const sorted = [...rows].sort((a, b) => a.perPyeongWon - b.perPyeongWon);
  const cheapest = sorted[0];
  const priciest = sorted[sorted.length - 1];
  const samePyeong = sorted.every((r) => r.pyeong === cheapest.pyeong);
  const gapPerPyeongWon = priciest.perPyeongWon - cheapest.perPyeongWon;
  return {
    cheapestId: cheapest.id,
    priciestId: priciest.id,
    gapPerPyeongWon,
    samePyeong,
    pyeong: samePyeong ? cheapest.pyeong : null,
    gapAtPyeongWon: samePyeong ? gapPerPyeongWon * cheapest.pyeong : null,
  };
}

/* ── 기준 시점 대비 가격 변화 체크 (v6) ─────────────────────────────────
 * 보관함에 가장 먼저 저장한 견적을 「기준 시점」으로 두고, 뒤에 저장한 견적마다
 * 평당가가 기준 대비 얼마나 올랐/내렸는지(원/평 · %)를 계산한다.
 */
export interface BaselineDeltaRow {
  id: string;
  name: string;
  isBaseline: boolean;
  /** 기준 견적 평당가 − 이 견적 평당가 (원). 양수 = 기준보다 비쌈 */
  deltaPerPyeongWon: number;
  /** 기준 대비 % (기준이 0이면 null) */
  deltaPct: number | null;
  savedAt: string;
}

export function savedBaselineDeltas(rows: SavedQuoteRow[]): BaselineDeltaRow[] {
  if (rows.length === 0) return [];
  const base = rows[0];
  return rows.map((r, i) => ({
    id: r.id,
    name: r.name,
    isBaseline: i === 0,
    deltaPerPyeongWon: r.perPyeongWon - base.perPyeongWon,
    deltaPct: base.perPyeongWon > 0 ? Math.round(((r.perPyeongWon - base.perPyeongWon) / base.perPyeongWon) * 1000) / 10 : null,
    savedAt: r.savedAt,
  }));
}

/** 「+8만/평 (+6%)」 같은 기준 대비 변화 문구 — 기준이면 「기준」 */
export function baselineDeltaText(d: BaselineDeltaRow): string {
  if (d.isBaseline) return "기준";
  const won = d.deltaPerPyeongWon;
  const sign = won > 0 ? "+" : won < 0 ? "−" : "±";
  const man = Math.round(Math.abs(won) / 10000);
  const pct = d.deltaPct === null ? "" : ` (${d.deltaPct > 0 ? "+" : d.deltaPct < 0 ? "−" : "±"}${Math.abs(d.deltaPct)}%)`;
  return `${sign}${man}만/평${pct}`;
}

/* ── 줄자 그림 배치 ────────────────────────────────────────────────────── */

export interface RulerItem {
  claimId: string;
  name: string;
  rawNumber: string;
  minManwon: number;
  maxManwon: number | null;
  openEnded: boolean;
  lane: number;
  tailPath: string;
  genrankQuestionUrl: string;
}

export interface RulerRow {
  ai: string;
  lanes: number;
  items: RulerItem[];
}

/**
 * AI별 구간을 줄자(0~250만 원/평) 위에 그리기 위한 레인 배치.
 * 겹치는 구간(예: Claude 프리미엄 180만 이상과 올수리 200~250만)은 다음 레인으로 내린다.
 */
export function rulerLayout(tiers: TierClaim[]): RulerRow[] {
  return tiersByAi(tiers).map(({ ai, tiers: list }) => {
    const sorted = [...list].sort((a, b) => a.min - b.min || (a.max ?? Infinity) - (b.max ?? Infinity));
    const laneEnds: number[] = [];
    const items: RulerItem[] = sorted.map((t) => {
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
      return {
        claimId: t.claimId,
        name: shortTierName(t.target),
        rawNumber: t.rawNumber,
        minManwon: min / 10000,
        maxManwon: max === null ? null : max / 10000,
        openEnded: t.openEnded,
        lane,
        tailPath: t.tailPath,
        genrankQuestionUrl: t.genrankQuestionUrl,
      };
    });
    return { ai, lanes: Math.max(1, laneEnds.length), items };
  });
}
