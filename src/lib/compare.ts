/**
 * 「숫자 비교 자격표 · 견적 줄자」 (2026-12-29 · AI 3사 고도화 회의 합의 1순위)
 *
 * 「인용 교열기」 프레임을 벗어나 **숫자와 숫자 사이의 관계**를 검사하는 도구의 순수 계산부.
 *  - auditNumbers(): 공개 숫자 86개를 claim 필드에서 그대로 세어(지어낸 수 없음)
 *      기준 시점 미복원 81 · 범위·모집단 미복원 56 · 둘 다 미복원 56 · 둘 다 복원 5
 *  - comparePair(a, b): 두 숫자의 자격(대상·지표 / 단위·분모 / 기준 시점 / 범위·모집단 / 추가 조건)을 대조하고
 *      판정(같은 기준 / 비교 기준 다름 / 비교 보류)과 「무엇을 확인해야 하는지」 질문 목록을 돌려준다.
 *  - pyeongTiers(): 아파트 인테리어 평당 단가 claim 들(원/평)을 등급 구간으로 뽑는다.
 *  - evaluateRuler(평수, 총액): 평당가를 구해 어느 AI 표의 어느 등급 구간에 들어가는지 맞춰 본다
 *      (예: 24평 3,000만 원 → 평당 125만 원 → Claude 표 '고급형(120~180만)' vs Gemini 표 '기본형/가성비(120~150만)').
 *
 * 모든 값은 src/data/public_index_v2_7.json claim 필드에서만 계산한다. 공식 원자료 대조는 0건(86/86 미대조).
 */
import type { PublicClaim } from "./schema";

export interface AuditNumbers {
  total: number;
  asOfMissing: number;
  populationMissing: number;
  /** 기준 시점과 범위·모집단을 **둘 다** 복원하지 못한 숫자 (실제 교집합 — 86개에서 직접 센 값) */
  bothMissing: number;
  /** 둘 다 복원된 숫자 */
  bothRestored: number;
  /** 적어도 하나가 미복원인 숫자 */
  eitherMissing: number;
  asOfPct: number;
  populationPct: number;
  bothPct: number;
}

const missAsOf = (c: PublicClaim) => c.missingConditions.some((m) => m.startsWith("기준 시점"));
const missPop = (c: PublicClaim) => c.missingConditions.some((m) => m.startsWith("범위·모집단"));

export function auditNumbers(claims: PublicClaim[]): AuditNumbers {
  const total = claims.length;
  const asOfMissing = claims.filter(missAsOf).length;
  const populationMissing = claims.filter(missPop).length;
  const bothMissing = claims.filter((c) => missAsOf(c) && missPop(c)).length;
  const bothRestored = claims.filter((c) => !missAsOf(c) && !missPop(c)).length;
  const eitherMissing = claims.filter((c) => missAsOf(c) || missPop(c)).length;
  const pct1 = (n: number) => (total > 0 ? Math.round((n / total) * 1000) / 10 : 0);
  return {
    total,
    asOfMissing,
    populationMissing,
    bothMissing,
    bothRestored,
    eitherMissing,
    asOfPct: pct1(asOfMissing),
    populationPct: pct1(populationMissing),
    bothPct: pct1(bothMissing),
  };
}

export type CompareRowStatus = "match" | "diff" | "unknown";

export interface CompareRow {
  key: "subject" | "unit" | "as_of" | "population" | "extra";
  label: string;
  a: string;
  b: string;
  status: CompareRowStatus;
  statusLabel: string;
}

export type CompareVerdict = "same_basis" | "different_basis" | "hold";

export interface CompareResult {
  verdict: CompareVerdict;
  verdictLabel: string;
  reason: string;
  rows: CompareRow[];
  /** 상대(또는 원자료)에게 물어야 할 확인 질문 목록 */
  ask: string[];
  differentKeys: string[];
  unknownKeys: string[];
}

const NA = "원문에 없음";

function norm(s: string): string {
  return s.replace(/\s+/g, "").replace(/[()·/]/g, "").toLowerCase();
}

function fieldRow(
  key: CompareRow["key"],
  label: string,
  aVal: string | null,
  bVal: string | null,
  mode: "text" | "condition" = "condition",
): CompareRow {
  const a = aVal && aVal.trim() ? aVal.trim() : NA;
  const b = bVal && bVal.trim() ? bVal.trim() : NA;
  let status: CompareRowStatus;
  if (mode === "text") {
    status = norm(a) === norm(b) ? "match" : "diff";
  } else {
    if (a === NA || b === NA) status = "unknown";
    else status = norm(a) === norm(b) ? "match" : "diff";
  }
  const statusLabel = status === "match" ? "일치" : status === "diff" ? "다름" : "원문에 없음";
  return { key, label, a, b, status, statusLabel };
}

/** 두 숫자를 비교해도 되는지 대조한다 — 5행(대상·지표 / 단위·분모 / 기준 시점 / 범위·모집단 / 추가 조건) */
export function comparePair(a: PublicClaim, b: PublicClaim): CompareResult {
  // 대상·지표: target 이름과 지표 이름이 모두 같아야 '일치' (metricKey 는 같은 지표 묶음일 뿐 등급 구간이 다르면 같지 않다)
  const sameMetric = norm(a.metric) === norm(b.metric) && norm(a.target) === norm(b.target);
  const subjectStatus: CompareRowStatus = sameMetric ? "match" : "diff";
  const subject: CompareRow = {
    key: "subject",
    label: "대상·지표",
    a: `${a.target} · ${a.metric}`,
    b: `${b.target} · ${b.metric}`,
    status: subjectStatus,
    statusLabel: subjectStatus === "match" ? "일치" : "다름",
  };
  const unit = fieldRow("unit", "단위·분모", a.unitDenominator, b.unitDenominator);
  const asOf = fieldRow("as_of", "기준 시점", a.asOfLabel, b.asOfLabel);
  const population = fieldRow("population", "범위·모집단", a.populationLabel, b.populationLabel);
  const extraA = a.spec ?? (a.conditionAbsenceSentence || null);
  const extraB = b.spec ?? (b.conditionAbsenceSentence || null);
  const extra = fieldRow("extra", "추가 조건", extraA, extraB);

  const rows = [subject, unit, asOf, population, extra];
  const diffRows = rows.filter((r) => r.status === "diff");
  const unknownRows = rows.filter((r) => r.status === "unknown");

  const differentKeys = diffRows.map((r) => r.key);
  const unknownKeys = unknownRows.map((r) => r.key);

  let verdict: CompareVerdict;
  let verdictLabel: string;
  let reason: string;

  // 단위·분모가 다르거나(개당 vs 총액) 지표·대상이 다르면 바로 「비교 기준 다름」
  if (unit.status === "diff" || subject.status === "diff" || population.status === "diff" || asOf.status === "diff") {
    verdict = "different_basis";
    verdictLabel = "비교 기준 다름";
    const parts: string[] = [];
    if (subject.status === "diff") parts.push("대상·지표 이름이 다릅니다");
    if (unit.status === "diff") parts.push(`단위·분모가 다릅니다(${unit.a} vs ${unit.b})`);
    if (asOf.status === "diff") parts.push("기준 시점이 다릅니다");
    if (population.status === "diff") parts.push("범위·모집단이 다릅니다");
    reason = `${parts.join(" · ")}. 이 두 숫자는 바로 빼거나 나누지 말고, 같은 기준으로 맞춘 뒤 비교하세요.`;
  } else if (asOf.status === "unknown" || population.status === "unknown") {
    verdict = "hold";
    verdictLabel = "비교 보류";
    const missing: string[] = [];
    if (asOf.status === "unknown") missing.push("기준 시점");
    if (population.status === "unknown") missing.push("범위·모집단");
    reason = `두 숫자의 ${missing.join("·")}이 원문에 복원되지 않아 같은 기준인지 확인할 수 없습니다. 확인하기 전에는 차액·배수 계산을 보류합니다.`;
  } else {
    verdict = "same_basis";
    verdictLabel = "표시된 조건 일치";
    reason = "표시된 조건은 서로 같습니다. 다만 공식 원자료 미대조 숫자(86/86)이므로 사실 여부는 원문·원자료로 직접 확인하세요.";
  }

  // 확인 질문
  const ask: string[] = [];
  if (asOf.status !== "match") ask.push("이 숫자는 언제(어느 시점) 기준으로 조사된 값인가요?");
  if (population.status !== "match") ask.push("어떤 범위·모집단(전국/서울, 민간/공공, 대상 규격)을 기준으로 한 값인가요?");
  if (unit.status !== "match") ask.push(`단위·분모가 같은가요? (${unit.a} ↔ ${unit.b})`);
  if (subject.status !== "match") ask.push(`같은 대상·지표인가요? (${subject.a} ↔ ${subject.b})`);
  if (extra.status === "diff") ask.push("추가 조건(규격·포함/제외)이 같나요?");
  ask.push("공식 원자료(통계·고시)와 대조된 값인가요? (이 사이트는 공식 원자료 미대조 86/86)");

  return { verdict, verdictLabel, reason, rows, ask, differentKeys, unknownKeys };
}

/* ── 견적 줄자 ─────────────────────────────────────────────────────────── */

export interface TierClaim {
  claimId: string;
  aiSurface: string;
  target: string;
  metric: string;
  rawNumber: string;
  /** 구간 하한(원/평) */
  min: number;
  /** 구간 상한(원/평) — null 이면 「이상」(열린 구간) */
  max: number | null;
  openEnded: boolean;
  tailPath: string;
  genrankQuestionUrl: string;
}

/** 아파트 인테리어 「평당 단가(원/평)」 claim 만 골라 등급 구간으로 만든다 */
export function pyeongTiers(claims: PublicClaim[]): TierClaim[] {
  const out: TierClaim[] = [];
  for (const c of claims) {
    if (c.unitDenominator !== "원/평") continue;
    const min = c.min ?? c.normalizedValue;
    if (min === null) continue;
    const openEnded = /이상/.test(c.rawNumber);
    const max = c.max ?? (openEnded ? null : c.normalizedValue);
    out.push({
      claimId: c.claimId,
      aiSurface: c.aiSurface,
      target: c.target,
      metric: c.metric,
      rawNumber: c.rawNumber,
      min,
      max,
      openEnded,
      tailPath: c.tailPath,
      genrankQuestionUrl: c.genrankQuestionUrl,
    });
  }
  return out;
}

export interface RulerResult {
  valid: boolean;
  message: string;
  perPyeongWon: number | null;
  perPyeongManwon: number | null;
  matches: TierClaim[];
}

/** 평수·총액(만 원) → 평당가(원/평) → 어느 등급 구간에 들어가는지 */
export function evaluateRuler(pyeong: number, totalManwon: number, tiers: TierClaim[]): RulerResult {
  if (!Number.isFinite(pyeong) || !Number.isFinite(totalManwon) || pyeong <= 0 || totalManwon <= 0) {
    return {
      valid: false,
      message: "평수와 총 견적을 0보다 큰 숫자로 넣어 주세요. (예: 24평 · 3,000만 원)",
      perPyeongWon: null,
      perPyeongManwon: null,
      matches: [],
    };
  }
  const perPyeongWon = Math.round((totalManwon * 10000) / pyeong);
  const matches = tiers.filter((t) => perPyeongWon >= t.min && (t.max === null || perPyeongWon <= t.max));
  return {
    valid: true,
    message: "",
    perPyeongWon,
    perPyeongManwon: Math.round((perPyeongWon / 10000) * 100) / 100,
    matches,
  };
}

/** 평당가가 어떤 구간에도 안 든 tier 들에 대해 "가장 가까운 구간보다 아래/위"를 알려 준다 */
export function nearestTierNote(perPyeongWon: number, tiers: TierClaim[], aiSurface: string): string {
  const mine = tiers.filter((t) => t.aiSurface === aiSurface);
  if (mine.length === 0) return "";
  const short = (t: TierClaim) => t.target.replace("아파트 인테리어 ", "");
  const above = mine.filter((t) => perPyeongWon < t.min).sort((x, y) => x.min - y.min)[0];
  const below = mine.filter((t) => t.max !== null && perPyeongWon > (t.max as number)).sort((x, y) => (y.max as number) - (x.max as number))[0];
  if (above && !below) return `${short(above)}(${above.rawNumber})보다 낮음`;
  if (below && !above) return `${short(below)}(${below.rawNumber})보다 높음`;
  if (below && above) return `${short(below)} ~ ${short(above)} 사이`;
  return "";
}

export function formatWon(n: number): string {
  return `${n.toLocaleString("ko-KR")}원`;
}
