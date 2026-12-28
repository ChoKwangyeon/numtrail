/**
 * 「꼬리까지 복사」 문장 조립 — 조건 3분리(sourceConditions / userConditions / missingConditions)
 * - 사용자 입력 조건은 원문 조건처럼 붙이지 않고 별도 문장으로만 붙인다.
 * - citationStatus !== 'none' 이면 거짓 부재 단정('출처는 … 적혀 있지 않습니다')을 쓰면 throw.
 * - 복사문의 꼬리표 주소는 siteUrl() 한 곳에서만 조립한다(데이터에는 /t/{claimId}/ 경로만 저장).
 */
import {
  assertNoFalseAbsence,
  CONDITION_STATUSES,
  type ConditionSlot,
  type ConditionStatus,
  type Field5,
  type PublicClaim,
  type TailTag,
  type TailStatus,
  TAIL_STATUS_LABEL,
} from "./schema";
import { siteUrl, withBasePath } from "./site";

export const USER_CONDITION_PREFIX = "아래 조건은 작성자가 덧붙인 것이며 AI 답변에는 없습니다:";
/** no_match 에서는 어느 AI 답변인지 모르므로 'AI 답변에는 없습니다'를 쓰지 않는다 */
export const NO_MATCH_USER_PREFIX = "작성자가 추가한 조건(원문 근거 미확인):";

export interface UserCondition {
  field: Field5 | "spec" | "other";
  label: string;
  value: string;
}

export interface CopyOptions {
  /** 짧게 복사: 출처 줄에서 GenRank 질문 URL을 뺀다(꼬리표 주소는 유지) */
  compact?: boolean;
}

/**
 * 교열·복사 문장 조립.
 * origin 을 주면 그 origin 으로 절대주소 꼬리표를 만든다.
 * origin 이 없으면(빌드 env 미설정 SSG 렌더) 경로만 — 브라우저의 CopySentence 가 window.location.origin 으로 다시 조립한다.
 *
 * v2.4: 거짓 부재·출처·꼬리표 검사(assertHonestCopy)는 사용자 조건 문장을 붙이기 **전** 문장에만 적용한다.
 *       '네이버 쇼핑 링크 기준'·'출처 확인' 같은 정상 조건 입력이 '…AI 답변에는 없습니다' 문장과 겹쳐
 *       FALSE ABSENCE 예외로 막히던 v2.3 버그를 없앤다.
 */
export function buildCopySentence(claim: PublicClaim, userConditions: UserCondition[] = [], origin?: string, opts: CopyOptions = {}): string {
  const parts: string[] = [claim.sentenceCore];
  if (claim.conditionAbsenceSentence) parts.push(claim.conditionAbsenceSentence);
  if (
    claim.officialNote &&
    !claim.citationSentence.includes(claim.officialNote) &&
    !parts.join(" ").includes(claim.officialNote)
  ) {
    parts.push(claim.officialNote);
  }
  if (claim.citationSentence) parts.push(claim.citationSentence);
  const sourceLine = opts.compact ? claim.sourceLine.replace(/\s*·\s*https?:\/\/\S+\s*$/, "") : claim.sourceLine;
  const tail = siteUrl(claim.tailPath, origin);
  const baseSentence = `${parts.filter(Boolean).join(" ")} (${sourceLine} · 꼬리표: ${tail})`;
  assertHonestCopy(claim, baseSentence, origin);
  if (userConditions.length === 0) return baseSentence;
  const list = userConditions.map((c) => `${c.label} ${c.value}`.trim()).join(", ");
  return `${baseSentence} ${USER_CONDITION_PREFIX} ${list}.`;
}

export function assertHonestCopy(claim: PublicClaim, sentence: string, origin?: string): void {
  assertNoFalseAbsence(sentence, claim.citationStatus);
  if (/사용자가\s*확인한\s*조건/.test(sentence)) {
    throw new Error("사용자 입력 조건을 원문 조건처럼 표현하면 안 됩니다");
  }
  const effectiveOrigin = origin && origin.trim() ? origin : undefined;
  const tail = siteUrl(claim.tailPath, effectiveOrigin);
  if (!sentence.includes(tail)) {
    throw new Error("복사문에는 꼬리표 주소(siteUrl 로 조립)가 포함되어야 합니다");
  }
  if (effectiveOrigin || /^https?:\/\//.test(tail)) {
    // origin 이 있으면 반드시 절대 http(s) 주소여야 한다
    if (!/^https?:\/\//.test(tail)) throw new Error("복사문의 꼬리표는 절대주소여야 합니다");
  } else if (tail !== claim.tailPath && tail !== withBasePath(claim.tailPath)) {
    // v2.4: BASE_PATH 가 있으면 '/repo/t/{claimId}/' 형태를 정상 경로로 인정한다
    throw new Error("꼬리표 경로 형식이 아닙니다");
  }
  if (!sentence.includes("출처: GenRank.com")) throw new Error("복사문에는 출처: GenRank.com 이 텍스트로 포함되어야 합니다");
}

/**
 * 조건 슬롯 병합 — 원문 복원(source_restored) 슬롯은 사용자 입력으로 덮어쓰지 않는다.
 * 사용자 입력은 원문에 없는(unknown) 슬롯에만 들어가고 상태가 user_provided 로 바뀐다.
 */
export function mergeConditionSlots(claim: PublicClaim, userConditions: UserCondition[] = []): ConditionSlot[] {
  const slots = getBaseSlots(claim);
  return slots.map((s) => {
    if (s.status !== "unknown") return s;
    const uc = userConditions.find((u) => u.field === s.field);
    if (uc && uc.value.trim()) {
      return { ...s, value: uc.value.trim(), status: "user_provided" as ConditionStatus, note: "사용자 직접 입력 — AI 원문에는 없습니다" };
    }
    return s;
  });
}

function getBaseSlots(claim: PublicClaim): ConditionSlot[] {
  // 공개 인덱스 claim 에는 conditionSlots 원본이 없으므로 anchors/sourceConditions 에서 5필드를 복원한다.
  // v2.3: anchor 나 sourceConditions 근거가 있을 때만 source_restored, 없으면 unknown(사용자 입력 가능).
  const fields: Field5[] = ["target", "metric", "unit_denominator", "as_of", "population"];
  return fields.map((f) => {
    const anchor = claim.evidenceAnchors.find((a) => a.role === f);
    const labelMap: Record<Field5, string> = {
      target: "대상",
      metric: "지표",
      unit_denominator: "단위·분모",
      as_of: "기준 시점",
      population: "범위·모집단",
    };
    const vals: Record<Field5, string | null> = {
      target: claim.target,
      metric: claim.metric,
      unit_denominator: claim.unitDenominator,
      as_of: claim.asOfLabel,
      population: claim.populationLabel,
    };
    let status: ConditionStatus = "unknown";
    if (anchor) status = "source_restored";
    else if (f === "target" && claim.targetEvidence?.kind === "question_text") status = "source_restored";
    else if (claim.sourceConditions.some((s) => s.includes(`(${f})`))) status = "source_restored";
    else if (!vals[f]) status = "unknown";
    return {
      field: f,
      label: labelMap[f],
      value: vals[f],
      status,
      anchorRef: anchor ? { kind: "evidence_anchor" as const, role: f } : null,
    } satisfies ConditionSlot;
  });
}

export function conditionStatusLabel(s: ConditionStatus): string {
  switch (s) {
    case "source_restored":
      return "원문에서 복원";
    case "user_provided":
      return "사용자 직접 입력";
    case "officially_verified":
      return "공식 원자료 대조 완료";
    case "unknown":
      return "원문에 없음";
    case "not_applicable":
      return "해당 없음";
  }
}

export function isValidConditionStatus(s: string): s is ConditionStatus {
  return (CONDITION_STATUSES as readonly string[]).includes(s);
}

/** no_match 복사문 — GenRank 출처·꼬리표를 붙이지 않는다. 'AI 답변에는 없습니다' 대신 no_match 전용 접두사 */
export function buildNoMatchCopy(input: string, userConditions: UserCondition[] = []): string {
  const base = input.trim().replace(/\s+/g, " ");
  const extra = userConditions.filter((c) => c.value.trim());
  if (extra.length === 0) return `${base} — GenRank 근거 없음 · 사용자 입력`;
  return `${base} ${NO_MATCH_USER_PREFIX} ${extra.map((c) => `${c.label} ${c.value}`.trim()).join(", ")}. — GenRank 근거 없음 · 사용자 입력`;
}

export interface TailSummary {
  claimId: string;
  latestStatus: TailStatus;
  latestLabel: string;
  weeks: { week: string; status: TailStatus; label: string; note: string }[];
  tailPath: string;
  weekCount: number;
  trackingComparison: string;
}

export function summarizeTail(tag: TailTag): TailSummary {
  return {
    claimId: tag.claimId,
    latestStatus: tag.latestStatus,
    latestLabel: TAIL_STATUS_LABEL[tag.latestStatus],
    weeks: tag.weeks.map((w) => ({ week: w.week, status: w.status, label: TAIL_STATUS_LABEL[w.status], note: w.note })),
    tailPath: tag.tailPath,
    weekCount: tag.weeks.length,
    trackingComparison: tag.trackingComparison ?? "single_week_no_comparison",
  };
}

export function normalizeTailStatus(raw: string): TailStatus | null {
  const canonical: TailStatus[] = ["present", "value_changed", "conditions_changed", "not_found", "ambiguous", "not_checked"];
  if ((canonical as string[]).includes(raw)) return raw as TailStatus;
  const alias: Record<string, TailStatus> = {
    changed: "value_changed",
    disappeared: "not_found",
    model_changed: "ambiguous",
    not_tracked: "not_checked",
  };
  return alias[raw] ?? null;
}
