/**
 * v4 「거품·호갱 지수」 영수증 진단 · 「정중한 네고 1줄」 (2026-12-31)
 *
 * 첫 화면 견적 줄자(quote-v3)의 평수·총액 입력을 **AI 4곳의 평당 단가 13개(원/평)** 와
 * 영수증처럼 줄 단위로 대조한다. 모든 기준 수치는 src/data/public_index_v2_7.json 의
 * 아파트 인테리어 평당 단가 claim 13개에서만 계산한다(지어낸 수 없음 · 공식 원자료 대조 0/13).
 *
 *  - buildReceiptStats(claims): 13개 구간에서 시세 통계를 직접 센다
 *      · 하한 13개 중앙값 150만 원/평 · 하한 최저 50만 원/평(Claude 기본형)
 *      · 상한 있는 12개 중앙값 190만 원/평 · 상한 최고 250만 원/평 이상(3개 구간)
 *  - diagnoseQuote(): 내 평당가가 13개 구간 어디에 있는지 판정 + 지수
 *      · 거품·호갱 지수 = 내 평당가 ÷ 하한 중앙값 × 100 (100 = 하한 중앙값과 같음)
 *      · 지어낸 「호갱 %」 같은 통계는 만들지 않는다 — 나눗셈 한 번의 위치 지표일 뿐이다
 *  - buildReceiptModel() / receiptText(): 화면·PNG·복사용 텍스트를 같은 모델 하나에서 만든다
 *  - negotiationLine(): 견적 위치(상한 초과 / 상위 / 중간 / 하한 중앙값 아래 / 하한 최저 아래)에 맞는
 *      사장님께 보낼 정중한 확인·조율 메시지 1줄(줄바꿈 없음)을 AI 실데이터 구간 수치로 만든다
 */
import { pyeongTiers, type TierClaim } from "./compare";
import type { PublicClaim } from "./schema";

export function formatNumber(n: number): string {
  return Number.isFinite(n) ? n.toLocaleString("ko-KR") : "—";
}

/** 원 → 「125만 원」 (소수 한 자리까지, 0.1 미만은 버림) */
export function manwonText(won: number): string {
  const v = Math.round((won / 10000) * 10) / 10;
  return `${v.toLocaleString("ko-KR", { maximumFractionDigits: 1 })}만 원`;
}

export function shortAi(ai: string): string {
  return ai.split(" ")[0];
}

export function shortTierName(target: string): string {
  return target
    .replace(/^아파트 인테리어\s*/, "")
    .replace(/\(올수리\)\s*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function median(sorted: number[]): number {
  if (sorted.length === 0) return 0;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/* ── 시세 통계 (13개 claim 필드에서만) ─────────────────────────────────── */

export interface ReceiptStats {
  /** 평당 단가 구간 수 (13) */
  n: number;
  /** AI 표 수 (4) */
  aiCount: number;
  lowerMin: number;
  lowerMinLabel: string;
  lowerMedian: number;
  upperMedian: number;
  /** 상한 있는 구간 수 (12 — 「180만 원 이상」 열린 구간 1개 제외) */
  upperCount: number;
  upperMax: number;
  upperMaxOpenEnded: boolean;
  upperMaxCount: number;
  upperMaxLabels: string[];
  /** 기준 시점·범위 둘 다 원문에 없는 구간 수 (13) */
  bothMissing: number;
  week: string;
  measuredDate: string;
  methodologyVersion: string;
  questionUrl: string;
}

const missAsOf = (c: PublicClaim) => c.missingConditions.some((m) => m.startsWith("기준 시점"));
const missPop = (c: PublicClaim) => c.missingConditions.some((m) => m.startsWith("범위·모집단"));

export function buildReceiptStats(claims: PublicClaim[]): ReceiptStats | null {
  const pc = claims.filter((c) => c.unitDenominator === "원/평");
  const tiers = pyeongTiers(claims);
  if (pc.length === 0 || tiers.length === 0) return null;
  const lowers = tiers.map((t) => t.min).sort((a, b) => a - b);
  const upperTiers = tiers.filter((t) => t.max !== null);
  const uppers = upperTiers.map((t) => t.max as number).sort((a, b) => a - b);
  const lowerMin = lowers[0];
  const lowerMinTier = [...tiers].sort((a, b) => a.min - b.min)[0];
  const upperMax = uppers[uppers.length - 1] ?? lowerMin;
  const maxTiers = upperTiers.filter((t) => t.max === upperMax);
  const first = pc[0];
  const surfaces = new Set(pc.map((c) => c.aiSurface));
  return {
    n: tiers.length,
    aiCount: surfaces.size,
    lowerMin,
    lowerMinLabel: `${shortAi(lowerMinTier.aiSurface)} ${shortTierName(lowerMinTier.target)} ${lowerMinTier.rawNumber}`,
    lowerMedian: median(lowers),
    upperMedian: median(uppers),
    upperCount: upperTiers.length,
    upperMax,
    upperMaxOpenEnded: maxTiers.some((t) => t.openEnded || /이상/.test(t.rawNumber)),
    upperMaxCount: maxTiers.length,
    upperMaxLabels: maxTiers.map((t) => `${shortAi(t.aiSurface)} ${shortTierName(t.target)}`),
    bothMissing: pc.filter((c) => missAsOf(c) && missPop(c)).length,
    week: first.measuredWeek,
    measuredDate: (first.measuredAt || first.measuredWeek || "").slice(0, 10),
    methodologyVersion: first.methodologyVersion,
    questionUrl: first.genrankQuestionUrl,
  };
}

/* ── 내 견적 진단 ───────────────────────────────────────────────────────── */

export type ReceiptVerdict = "above_max" | "above_upper_median" | "mid" | "below_lower_median" | "below_min";

export interface ReceiptDiagnosis {
  pyeong: number;
  totalManwon: number;
  perPyeongWon: number;
  verdict: ReceiptVerdict;
  verdictLabel: string;
  verdictShort: string;
  /** 거품·호갱 지수 = round(내 평당가 ÷ 하한 중앙값 × 100) */
  index: number;
  /** 내 평당가 − 하한 중앙값 (원/평, 음수 = 더 쌈) */
  deltaWon: number;
  /** deltaWon × 평수 (원) */
  deltaAtPyeongWon: number;
  /** 내 평당가가 드는 AI 표 구간 (13개 전체 기준) */
  matches: TierClaim[];
  /** 하한이 내 평당가보다 낮은 구간 수 */
  lowerBelowCount: number;
  serial: string;
}

export function receiptSerial(week: string, pyeong: number, perPyeongWon: number): string {
  const w = (week || "").replace(/[^0-9]/g, "").slice(2, 8) || "000000";
  const py = Number.isInteger(pyeong) ? String(pyeong) : String(Math.round(pyeong * 10) / 10);
  const pp = String(Math.round(perPyeongWon / 10000));
  return `NT-${w}-${py}-${pp}`;
}

export function diagnoseQuote(
  pyeong: number,
  totalManwon: number,
  perPyeongWon: number,
  stats: ReceiptStats,
  tiers: TierClaim[],
): ReceiptDiagnosis | null {
  if (!Number.isFinite(pyeong) || !Number.isFinite(totalManwon) || pyeong <= 0 || totalManwon <= 0) return null;
  if (!Number.isFinite(perPyeongWon) || perPyeongWon <= 0) return null;

  let verdict: ReceiptVerdict;
  if (perPyeongWon > stats.upperMax) verdict = "above_max";
  else if (perPyeongWon > stats.upperMedian) verdict = "above_upper_median";
  else if (perPyeongWon >= stats.lowerMedian) verdict = "mid";
  else if (perPyeongWon >= stats.lowerMin) verdict = "below_lower_median";
  else verdict = "below_min";

  const label: Record<ReceiptVerdict, { label: string; short: string }> = {
    above_max: {
      label: `AI ${stats.n}개 상한(${manwonText(stats.upperMax)}/평)보다 높음`,
      short: "상한 초과",
    },
    above_upper_median: {
      label: `상한 중앙값(${manwonText(stats.upperMedian)}/평)보다 높음`,
      short: "상위 구간",
    },
    mid: {
      label: `하한 중앙값~상한 중앙값 사이`,
      short: "중간 구간",
    },
    below_lower_median: {
      label: `하한 중앙값(${manwonText(stats.lowerMedian)}/평)보다 낮음`,
      short: "하한 중앙값 아래",
    },
    below_min: {
      label: `하한 최저(${manwonText(stats.lowerMin)}/평)보다 낮음`,
      short: "하한 최저 아래",
    },
  };

  const matches = tiers.filter((t) => perPyeongWon >= t.min && (t.max === null || perPyeongWon <= t.max));
  const deltaWon = perPyeongWon - stats.lowerMedian;
  return {
    pyeong,
    totalManwon,
    perPyeongWon,
    verdict,
    verdictLabel: label[verdict].label,
    verdictShort: label[verdict].short,
    index: Math.round((perPyeongWon / stats.lowerMedian) * 100),
    deltaWon,
    deltaAtPyeongWon: Math.round(deltaWon * pyeong),
    matches,
    lowerBelowCount: tiers.filter((t) => t.min < perPyeongWon).length,
    serial: receiptSerial(stats.week, pyeong, perPyeongWon),
  };
}

/* ── 영수증 모델 (화면 · PNG · 복사 텍스트 공용) ─────────────────────────── */

export interface ReceiptRow {
  label: string;
  value: string;
  strong?: boolean;
}

export interface ReceiptModel {
  kicker: string;
  title: string;
  serial: string;
  itemsTitle: string;
  items: ReceiptRow[];
  marketTitle: string;
  market: ReceiptRow[];
  compareTitle: string;
  compare: ReceiptRow[];
  matchTitle: string;
  matches: string[];
  indexLabel: string;
  index: number;
  indexUnit: string;
  indexFormula: string;
  verdictShort: string;
  verdict: string;
  footer: string[];
}

export function signedManwon(won: number): string {
  if (won === 0) return "0만 원";
  return `${won > 0 ? "+" : "−"}${manwonText(Math.abs(won))}`;
}

export function buildReceiptModel(diag: ReceiptDiagnosis, stats: ReceiptStats): ReceiptModel {
  const matches = diag.matches.map(
    (h) => `${shortAi(h.aiSurface)} ${shortTierName(h.target)} ${h.rawNumber.replace(/^평당\s*/, "")}`,
  );
  const atPyeong = diag.deltaAtPyeongWon;
  const atPyeongWord = atPyeong < 0 ? "낮음" : atPyeong > 0 ? "높음" : "같음";
  return {
    kicker: "숫자꼬리 · 거품·호갱 지수",
    title: "견적 진단 영수증",
    serial: `No. ${diag.serial}`,
    itemsTitle: "내 견적",
    items: [
      { label: "평수", value: `${formatNumber(diag.pyeong)}평` },
      { label: "총 견적", value: `${formatNumber(diag.totalManwon)}만 원` },
      { label: "평당가", value: `${manwonText(diag.perPyeongWon)}/평`, strong: true },
    ],
    marketTitle: `AI ${stats.aiCount}곳 평당 단가 ${stats.n}개 시세`,
    market: [
      { label: "하한 중앙값", value: `${manwonText(stats.lowerMedian)}/평`, strong: true },
      { label: "하한 최저", value: `${manwonText(stats.lowerMin)}/평` },
      { label: "상한 중앙값", value: `${manwonText(stats.upperMedian)}/평` },
      { label: "상한 최고", value: `${manwonText(stats.upperMax)}/평${stats.upperMaxOpenEnded ? " 이상" : ""}` },
    ],
    compareTitle: "내 평당가 대조",
    compare: [
      { label: "하한 중앙값 대비", value: `${signedManwon(diag.deltaWon)}/평`, strong: true },
      {
        label: `${formatNumber(diag.pyeong)}평 환산`,
        value: `${signedManwon(atPyeong)} ${atPyeongWord}`,
        strong: true,
      },
      { label: "드는 AI 구간", value: `${matches.length} / ${stats.n}곳` },
    ],
    matchTitle: "내 평당가가 드는 AI 표 구간",
    matches,
    indexLabel: "거품·호갱 지수",
    index: diag.index,
    indexUnit: "100 = 하한 중앙값",
    indexFormula: `내 평당가 ÷ 하한 중앙값(${manwonText(stats.lowerMedian)}/평) × 100`,
    verdictShort: diag.verdictShort,
    verdict: diag.verdictLabel,
    footer: [
      `출처 GenRank.com · 측정일 ${stats.measuredDate} · 방법론 ${stats.methodologyVersion}`,
      `표본 AI ${stats.aiCount}곳 평당 단가 ${stats.n}개 · 공식 원자료 대조 0/${stats.n}(전부 미대조)`,
      `※ 사실 판정이 아니라 AI 답변 구간 위에서의 위치 비교입니다.`,
    ],
  };
}

/** 복사용 영수증 텍스트(줄바꿈 있음) */
export function receiptText(model: ReceiptModel): string {
  const rule = "────────────────";
  const lines: string[] = [];
  lines.push(`[${model.kicker}] ${model.title}`);
  lines.push(model.serial);
  lines.push(rule);
  lines.push(`〈${model.itemsTitle}〉`);
  for (const r of model.items) lines.push(` ${r.label}  ${r.value}`);
  lines.push(rule);
  lines.push(`〈${model.marketTitle}〉`);
  for (const r of model.market) lines.push(` ${r.label}  ${r.value}`);
  lines.push(rule);
  lines.push(`〈${model.compareTitle}〉`);
  for (const r of model.compare) lines.push(` ${r.label}  ${r.value}`);
  if (model.matches.length > 0) {
    lines.push(` ${model.matchTitle}`);
    for (const m of model.matches) lines.push(`  · ${m}`);
  }
  lines.push(rule);
  lines.push(` ${model.indexLabel}  ${model.index}`);
  lines.push(` (${model.indexUnit} · ${model.indexFormula})`);
  lines.push(` 판정  ${model.verdict}`);
  lines.push(rule);
  for (const f of model.footer) lines.push(f);
  return lines.join("\n");
}

/* ── 정중한 네고 1줄 ────────────────────────────────────────────────────── */

export interface NegoLine {
  tone: ReceiptVerdict;
  toneLabel: string;
  text: string;
}

export function negotiationLine(input: {
  name?: string;
  pyeong: number;
  totalManwon: number;
  perPyeongWon: number;
  diag: ReceiptDiagnosis;
  stats: ReceiptStats;
}): NegoLine {
  const { diag, stats } = input;
  const nm = (input.name || "").trim().slice(0, 24);
  const who = nm ? `${nm} 사장님` : "사장님";
  const py = formatNumber(input.pyeong);
  const total = formatNumber(input.totalManwon);
  const pp = manwonText(input.perPyeongWon);
  const lowerMedian = manwonText(stats.lowerMedian);
  const upperMedian = manwonText(stats.upperMedian);
  const upperMax = manwonText(stats.upperMax);
  const lowerMin = manwonText(stats.lowerMin);
  const askItems = "철거·전기·도배·주방·욕실·창호";
  const askExtras = "부가세·폐기물 처리비";

  let toneLabel: string;
  let text: string;
  switch (diag.verdict) {
    case "above_max":
      toneLabel = "상한 초과 — 정중한 조율 요청";
      text =
        `${who}, ${py}평 ${total}만 원 견적 잘 받았습니다. 제가 참고한 AI ${stats.aiCount}곳 평당 단가 ${stats.n}개 구간은 상한이 평당 ${upperMax}${stats.upperMaxOpenEnded ? " 이상" : ""}이었는데 이 견적은 평당 ${pp}이라 조금 높습니다. ` +
        `포함 범위(${askItems})와 조정 가능한 부분이 있는지 한 번만 확인 부탁드려요.`;
      break;
    case "above_upper_median":
      toneLabel = "상위 구간 — 정중한 조율 요청";
      text =
        `${who}, ${py}평 ${total}만 원 견적 감사합니다. 참고한 AI 평당 단가 ${stats.n}개 구간의 상한 중앙값이 평당 ${upperMedian}인데 이 견적은 평당 ${pp}입니다. ` +
        `자재 등급과 포함 범위를 알려주시면 비교하기 좋고, 조정 가능한 부분이 있다면 함께 얘기해 보고 싶어요.`;
      break;
    case "mid":
      toneLabel = "중간 구간 — 포함 범위 확인";
      text =
        `${who}, ${py}평 ${total}만 원(평당 ${pp}) 견적 감사합니다. 참고한 AI 평당 단가 ${stats.n}개 구간의 하한 중앙값 ${lowerMedian}과 상한 중앙값 ${upperMedian} 사이에 들어요. ` +
        `${askItems}와 ${askExtras} 포함 여부만 한 번 확인 부탁드립니다.`;
      break;
    case "below_lower_median":
      toneLabel = "하한 중앙값 아래 — 적정·저렴 확인";
      text =
        `${who}, ${py}평 ${total}만 원(평당 ${pp}) 견적 감사합니다. 참고한 AI 평당 단가 ${stats.n}개 구간의 하한 중앙값(${lowerMedian}/평)보다 낮아 합리적인 편이에요. ` +
        `이 금액에 ${askItems}와 ${askExtras}가 모두 포함인지만 한 번 확인 부탁드려요.`;
      break;
    default:
      toneLabel = "하한 최저 아래 — 포함 범위 확인 필요";
      text =
        `${who}, ${py}평 ${total}만 원(평당 ${pp}) 견적 감사합니다. 참고한 AI 평당 단가 ${stats.n}개 구간의 하한 최저(${lowerMin}/평)보다 낮아서, ` +
        `${askItems}나 ${askExtras}가 빠진 부분은 없는지 한 번만 확인 부탁드립니다.`;
      break;
  }
  return { tone: diag.verdict, toneLabel, text: text.replace(/\s*\n\s*/g, " ").trim() };
}
