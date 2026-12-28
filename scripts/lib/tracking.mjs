/**
 * 주간 꼬리표 추적 — 순수 함수 (v2.4)
 *
 * v2.4 수정 (5차 QA 치명 #2 — 허위 생존 판정 + 첫 새 주에서 멈추는 갱신 사슬):
 *  - trackingKey: questionId|modelId|target|metric|unitDenominator (5필드). 모집단·시점·규격·지표명이
 *    바뀌어도 같은 숫자 주장을 잇는다(조건 변경은 conditions_changed 로 계산). 같은 응답에 같은 키가
 *    둘 이상이면 |#2 순번.
 *  - applyWeek(): 관측 목록이 null·빈 배열이면 not_found 가 아니라 not_checked.
 *    응답 누락/실패(responseStatus)도 not_checked. 관측이 있는데 대상·값이 없을 때만 not_found.
 *  - 주 기록에는 그 주의 evidence(값·≤120자 발췌·위치·앵커·응답 해시)를 담고, 과거 주는 지우지 않는다.
 *  - updateIndexFromTags(): 가장 최근에 값이 확인된 주의 evidence 로 공개 색인 claim 을 다시 만든다.
 *    claimId·tailPath 는 유지하고, 최초 인용(claimSnapshot)은 꼬리표에 그대로 보존한다.
 *  - 상태 메모(trackingNote)에는 영문 상태 코드를 쓰지 않고 한국어 라벨만 쓴다.
 *
 * 이 파일은 vitest(tests/tracking.test.ts·tests/weekly_e2e.test.ts)와 scripts/update_weekly_tracking.mjs 가 함께 쓴다.
 */
import crypto from "node:crypto";

export const TAIL_STATUSES = ["present", "value_changed", "conditions_changed", "not_found", "ambiguous", "not_checked"];

export const TAIL_LABEL = {
  present: "이번 주 답변에 남아 있음",
  value_changed: "같은 대상·지표에서 값이 바뀜",
  conditions_changed: "같은 값이지만 조건이 바뀜",
  not_found: "이번 주 답변에는 없음",
  ambiguous: "여러 후보 중 어느 것인지 확정하지 못함",
  not_checked: "아직 확인하지 않음",
};

export function trackingKeyOf(claim) {
  return [claim.questionId, claim.modelId, claim.target, claim.metric, claim.unitDenominator].join("|");
}

export function baseTrackingKey(canonicalKey) {
  return String(canonicalKey).replace(/\|#\d+$/, "");
}

export function newClaimId(canonicalKey, week) {
  return "clm_" + crypto.createHash("sha256").update(`${canonicalKey}|${week}`, "utf-8").digest("hex").slice(0, 12);
}

export function valueKeyOf(claim) {
  if (claim.valueKey) return claim.valueKey;
  if (claim.value !== undefined && claim.value !== null) return `${claim.value}|${claim.unit}`;
  if (claim.min !== undefined && claim.max !== undefined) return `range:${claim.min}|${claim.max}|${claim.unit}`;
  return "unknown";
}

export function conditionsSignature(claim) {
  const cs = Array.isArray(claim.sourceConditions) ? [...claim.sourceConditions].sort().join(";") : "";
  return [claim.populationLabel || "-", claim.asOfLabel || "-", claim.spec || "-", cs].join("~");
}

/** 공개 색인 value_unit_keys 키 — "point:94000|원" · "range:110000|130000|원" */
export function valueUnitKeyOf(claim) {
  if (claim.min !== null && claim.min !== undefined && claim.max !== null && claim.max !== undefined) {
    return `range:${claim.min}|${claim.max}|${claim.unit}`;
  }
  if (claim.normalizedValue !== null && claim.normalizedValue !== undefined) {
    return `point:${claim.normalizedValue}|${claim.unit}`;
  }
  const head = String(claim.valueKey ?? "").split("|")[0];
  return `point:${head}|${claim.unit}`;
}

/**
 * 한 꼬리표(tag)에 대해 새 측정 주의 관측(obs)으로 상태를 정한다.
 * obs 형식 A(정제 claim): { questionId, modelId, target, metric, ..., valueKey | (value|min/max|unit) }
 * obs 형식 B(observeResponse 관측): { responseStatus, targetMentioned, valueFound, candidateValues, conditionChanged, missingConditions, observed }
 */
export function statusFor(tag, obs) {
  if (!obs) return { status: "not_checked", note: "이 주 관측이 없습니다" };
  if (obs.responseStatus && obs.responseStatus !== "ok") {
    return { status: "not_checked", note: "이 주 응답을 받지 못했거나 수집 목록에 없습니다" };
  }
  if (obs.targetMentioned === false) {
    return { status: "not_found", note: "이번 주 같은 응답의 문장·표 행에서 대상 이름이 확인되지 않았습니다" };
  }
  if (obs.valueFound === true) {
    if (obs.conditionChanged === true || (Array.isArray(obs.missingConditions) && obs.missingConditions.length > 0)) {
      const miss = (obs.missingConditions ?? []).join(", ");
      return { status: "conditions_changed", note: `같은 값이지만 조건(${miss || "모집단·시점·규격"})이 이번 주 응답에서 확인되지 않았습니다` };
    }
    return { status: "present", note: "이번 주 같은 응답·같은 문장(또는 표 행)에서 같은 값·같은 단위를 확인" };
  }
  if (Array.isArray(obs.candidateValues)) {
    const distinct = Array.from(new Set(obs.candidateValues));
    if (distinct.length > 1) return { status: "ambiguous", note: "같은 대상·지표에서 여러 값이 나와 확정하지 못했습니다" };
    if (distinct.length === 1) {
      return { status: "value_changed", note: "같은 대상·지표에서 값이 바뀌었습니다" };
    }
    return { status: "not_found", note: "이번 주 같은 응답에서 대상은 보였지만 같은 단위의 숫자를 찾지 못했습니다" };
  }
  // 정제 claim 관측 — 비교 기준은 꼬리표의 원래 claim 스냅샷
  const prev = tag.claimSnapshot ? { ...tag.claimSnapshot, valueKey: tag.valueKey ?? tag.claimSnapshot.valueKey } : tag;
  const vk = valueKeyOf(obs);
  const prevVk = prev.valueKey || valueKeyOf(prev);
  if (vk !== prevVk) {
    return { status: "value_changed", note: "같은 대상·지표에서 값이 바뀌었습니다" };
  }
  if (conditionsSignature(obs) !== conditionsSignature(prev)) {
    return { status: "conditions_changed", note: "같은 값이지만 조건(범위·시점·규격)이 바뀌었습니다" };
  }
  return { status: "present", note: "이번 주 저장본에서 같은 응답·같은 값·같은 단위를 확인" };
}

function clone(x) {
  return JSON.parse(JSON.stringify(x));
}

/**
 * 새 측정 주를 꼬리표 전체에 반영한다.
 * @param {{tags: Record<string, any>, registry: {entries: Record<string, any>}, week: string, observedClaims: any[] | null}} args
 * @returns {{tags: object, registry: object, summary: object}}
 */
export function applyWeek({ tags, registry, week, observedClaims }) {
  const outTags = clone(tags);
  const outRegistry = clone(registry);
  const entries = outRegistry.entries ?? {};
  const observed = observedClaims === null || observedClaims === undefined ? null : observedClaims.map(clone);
  const hasObsList = Array.isArray(observed) && observed.length > 0;

  // 관측 claim → canonical key (중복이면 |#2)
  const obsByKey = new Map();
  if (hasObsList) {
    const seen = {};
    for (const oc of observed) {
      const base = oc.trackingKeyCanonical ? baseTrackingKey(oc.trackingKeyCanonical) : trackingKeyOf(oc);
      const n = (seen[base] ?? 0) + 1;
      seen[base] = n;
      const key = oc.trackingKeyCanonical || (n === 1 ? base : `${base}|#${n}`);
      oc.trackingKeyCanonical = key;
      obsByKey.set(key, oc);
    }
  }

  const summary = { week, checked: 0, present: 0, value_changed: 0, conditions_changed: 0, not_found: 0, ambiguous: 0, not_checked: 0, new_claims: 0 };

  for (const [claimId, tag] of Object.entries(outTags)) {
    const key = tag.trackingKeyCanonical || trackingKeyOf(tag);
    tag.trackingKeyCanonical = key;
    let res;
    let obs = null;
    if (observed === null) {
      res = { status: "not_checked", note: "이 주에는 수집이 실행되지 않았습니다", source: "not_collected" };
    } else if (!hasObsList) {
      res = { status: "not_checked", note: "이 주 관측 목록이 비어 있습니다(수집 실패로 간주)", source: "not_collected" };
    } else {
      obs = obsByKey.get(key) ?? null;
      if (!obs) {
        res = { status: "not_checked", note: "이 주에 이 응답을 수집하지 않았습니다", source: "response_missing" };
      } else {
        const s = statusFor(tag, obs);
        res = { ...s, source: obs.responseStatus && obs.responseStatus !== "ok" ? "response_missing" : "collected" };
      }
    }
    const evidenceOut = res.status === "present" || res.status === "value_changed" || res.status === "conditions_changed" ? obs?.observed ?? null : null;
    // 같은 주 재실행 대비: 그 주의 기존 기록은 교체, 과거 주는 보존
    const weeks = (tag.weeks ?? []).filter((w) => w.week !== week);
    weeks.push({
      week,
      status: res.status,
      measuredAt: obs?.measuredAt ?? null,
      methodologyVersion: obs?.methodologyVersion ?? null,
      evidenceId: evidenceOut?.quoteId ?? obs?.evidenceId ?? null,
      quoteId: evidenceOut?.quoteId ?? obs?.quoteId ?? null,
      valueSpan: evidenceOut?.valueSpan ?? obs?.valueSpan ?? null,
      note: res.note,
      evidence: evidenceOut,
      source: res.source ?? "collected",
      // v2.5: 이 주 응답에서 확인되지 않은 조건 라벨(conditions_changed 일 때). 색인 재구성에서 조건을 되돌린다
      missingConditions: Array.isArray(obs?.missingConditions) ? [...obs.missingConditions] : [],
    });
    weeks.sort((a, b) => a.week.localeCompare(b.week));
    tag.weeks = weeks;
    tag.weekCount = weeks.length;
    tag.lastSeenWeek = week;
    tag.latestStatus = res.status;
    tag.trackingComparison = weeks.length >= 2 ? "computed" : "single_week_no_comparison";
    tag.trackingNote =
      weeks.length >= 2
        ? `측정 주 ${weeks.length}개(${weeks.map((w) => w.week).join(", ")})를 비교했습니다. 최근 주 ${week}: ${TAIL_LABEL[res.status] ?? res.status}.`
        : `측정 주 ${week} 1개만 기록되어 있습니다. 측정 시점 고정 기록입니다.`;
    summary.checked++;
    summary[res.status] = (summary[res.status] ?? 0) + 1;
    if (obs) obsByKey.delete(key);
  }

  // 레지스트리에 없는 새 trackingKey → 큐레이션된 claim 관측(metric·unitDenominator 포함)일 때만 발급
  for (const [key, oc] of obsByKey.entries()) {
    const existing = entries[key];
    if (existing && outTags[existing.claimId]) continue;
    if (!oc.target || !oc.metric || !oc.unitDenominator) continue;
    const claimId = newClaimId(key, week);
    entries[key] = {
      claimId,
      firstSeenWeek: week,
      lastSeenWeek: week,
      target: oc.target,
      metric: oc.metric,
      modelId: oc.modelId,
      questionId: oc.questionId,
    };
    if (!outTags[claimId]) {
      outTags[claimId] = {
        tagId: claimId,
        claimId,
        evidenceId: oc.evidenceId ?? null,
        caseId: oc.caseId ?? null,
        questionSlug: oc.questionSlug ?? null,
        questionText: oc.questionText ?? null,
        genrankQuestionUrl: oc.genrankQuestionUrl ?? null,
        aiSurface: oc.aiSurface ?? null,
        modelId: oc.modelId,
        measuredAt: oc.measuredAt ?? null,
        measuredWeek: week,
        methodologyVersion: oc.methodologyVersion ?? null,
        responseId: oc.responseId ?? null,
        responseHash: oc.responseHash ?? null,
        target: oc.target,
        metric: oc.metric,
        rawNumber: oc.rawNumber ?? String(oc.value ?? ""),
        normalizedValue: oc.normalizedValue ?? oc.value ?? null,
        min: oc.min ?? null,
        max: oc.max ?? null,
        unit: oc.unit,
        unitDenominator: oc.unitDenominator,
        valueKey: valueKeyOf(oc),
        trackingKey: oc.trackingKey ?? null,
        trackingKeyCanonical: key,
        firstSeenWeek: week,
        lastSeenWeek: week,
        weeks: [{ week, status: "present", measuredAt: oc.measuredAt ?? null, methodologyVersion: oc.methodologyVersion ?? null, evidenceId: oc.evidenceId ?? null, quoteId: oc.quoteId ?? null, valueSpan: oc.valueSpan ?? null, note: "새 trackingKey — 이번 주 처음 발급", evidence: null, source: "collected" }],
        weekCount: 1,
        latestStatus: "present",
        trackingComparison: "single_week_no_comparison",
        trackingNote: `측정 주 ${week} 에 처음 발급된 꼬리표입니다.`,
        statusEnum: TAIL_STATUSES,
        statusAliases: { changed: "value_changed", disappeared: "not_found", model_changed: "ambiguous", not_tracked: "not_checked" },
        tailPath: `/t/${claimId}/`,
        note: "숫자가 사라졌다고 틀린 것은 아닙니다 — '이번 주 답변에는 없음'까지만 표시합니다.",
        officialSourceCheck: "not_performed",
        citationStatus: oc.citationStatus ?? "unresolved",
        visibility: oc.visibility ?? "public",
        claimSnapshot: oc.claimSnapshot ?? null,
      };
    }
    summary.new_claims++;
  }

  outRegistry.entries = entries;
  return { tags: outTags, registry: outRegistry, summary };
}

// ── 공개 색인 주간 갱신 ──────────────────────────────────────────────────────

// v2.7: 인용 번호 실제 값으로 문장을 만든다 — 응답에 [2]·[3]만 있어도 [1]을 하드코딩하지 않는다
const JOSA_AFTER_DIGIT = { 0: "이", 1: "이", 2: "가", 3: "이", 4: "가", 5: "가", 6: "이", 7: "이", 8: "이", 9: "가" };
function josaForCitationNumbers(nums) {
  if (nums.length === 1) {
    const d = String(nums[0]).slice(-1);
    return JOSA_AFTER_DIGIT[d] ?? "이";
  }
  return "이";
}
export function citationSentenceFor(status, citationNumbers = []) {
  if (status === "none") return "이 답변은 인용 URL을 반환하지 않았습니다.";
  if (status === "unresolved") {
    const nums = (Array.isArray(citationNumbers) ? citationNumbers : []).map((x) => String(x).trim()).filter(Boolean);
    if (nums.length > 0) {
      return `이 답변에는 인용 번호 [${nums.join(", ")}]${josaForCitationNumbers(nums)} 있으나, 이 숫자와 연결된 출처인지는 확인하지 못했습니다.`;
    }
    // 번호를 모르면 [1] 을 단정하지 않고 중립적으로 쓴다
    return "이 답변에는 인용 번호 표기가 있으나, 이 숫자와 연결된 출처인지는 확인하지 못했습니다.";
  }
  if (status === "direct_confirmed") return "이 문장에는 출처 URL이 표시되어 있습니다.";
  return "이 답변의 인용 목록은 있으나 이 숫자의 출처는 문장에 표시되지 않았습니다.";
}

function normFlat2(s) {
  return String(s || "").toLowerCase().replace(/\s+/g, "");
}

/** v2.5: 체크리스트 항목이 이번 주 발췌(excerpt)에 실제로 적혀 있는지(적혀 있으면 부재 문장에서 뺀다) */
function checklistEvidenced(label, excerpt) {
  const ex = String(excerpt || "");
  if (/규격/.test(label)) return /규격|\b\d{3}\/\d{2}\s*R\s*\d{2}\b/i.test(ex);
  if (/장착비/.test(label)) return /장착\s*비/.test(ex);
  if (/(조회|기준|조사)\s*시점|시점/.test(label)) return /\d{4}년|\d{1,2}월\s*기준|\d{1,2}월\s*\d{1,2}일|조회\s*시점|기준\s*시점/.test(ex);
  if (/모집단\s*정의/.test(label)) return /민간|공공/.test(ex);
  if (/측정\s*기준/.test(label)) return /시험\s*조건|측정\s*기준|정의/.test(ex);
  if (/기간/.test(label)) return /\d+\s*(개월|주|일|년)/.test(ex);
  try {
    return new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(ex);
  } catch {
    return false;
  }
}

/** v2.5: 새 주 응답 기준으로 '원문에 없는 조건' 안내 문장을 다시 만든다(빈 문자열로 지우지 않는다) */
export function conditionAbsenceSentenceFor(claim, ev, missingConditions = []) {
  const excerpt = ev?.excerpt || "";
  const parts = [];
  const checklist = Array.isArray(claim.checklist) ? claim.checklist : [];
  const stillAbsent = checklist.filter((label) => !checklistEvidenced(label, excerpt));
  const original = String(claim.conditionAbsenceSentence || "").trim();
  if (original) {
    // 기준 주의 큐레이션 문장을 새 주 기준으로 옮긴다(체크리스트가 이번 주 발췌에 있으면 그 항목은 뺀다)
    if (stillAbsent.length === checklist.length) {
      parts.push(original.replace("이 답변에", "이번 주 답변의 이 문장에"));
    } else if (stillAbsent.length > 0) {
      parts.push(`${stillAbsent.join("·")}에 대해서는 이번 주 답변의 이 문장에 적혀 있지 않습니다.`);
    }
  } else if (stillAbsent.length > 0) {
    parts.push(`${stillAbsent.join("·")}에 대해서는 이번 주 답변의 이 문장에 적혀 있지 않습니다.`);
  }
  if (missingConditions.length > 0) parts.push(`이번 주 응답에서 확인되지 않은 조건: ${missingConditions.join(", ")}.`);
  return parts.join(" ");
}

/** v2.7: 확인되지 않은 분모·지표 라벨을 지표 문구에서 지운다(예: '전국 평균 (2주 기준)' − 전국·2주 → '평균') */
function metricAfterMissing(claim, missingLabels = []) {
  let metric = String(claim.metric || "");
  const labels = missingLabels.filter(Boolean).map(String);
  const popTokens = claim.populationLabel ? String(claim.populationLabel).split(/[\s·]+/).filter((x) => x.length >= 2) : [];
  for (const label of labels) {
    const lf = normFlat2(label);
    if (!lf) continue;
    // 괄호 안에 라벨이 들어 있으면 괄호 통째로 지운다: '가격대 (개당)' → '가격대', '전국 평균 (2주 기준)' → '전국 평균'
    metric = metric.replace(/\(([^()]*)\)/g, (whole, inner) => (normFlat2(inner).includes(lf) ? " " : whole));
    // 모집단 라벨의 구성 어휘가 괄호 안에 단독으로 적힌 경우도 지운다: '2주 일반실 평균 (민간)' − '민간 일반실' → '2주 일반실 평균'
    if (popTokens.some((tk) => lf.includes(normFlat2(tk)))) {
      metric = metric.replace(/\(([^()]*)\)/g, (whole, inner) => {
        const inf = normFlat2(inner);
        if (inf && popTokens.some((tk) => inf === normFlat2(tk) || inf.includes(normFlat2(tk)))) return " ";
        return whole;
      });
    }
    const esc = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    metric = metric.replace(new RegExp(`${esc}(?:\\s*기준)?`, "gi"), " ");
  }
  metric = metric.replace(/\(\s*\)/g, " ").replace(/\s+/g, " ").replace(/\s*([/·])\s*/g, "$1").trim();
  const popFlat = normFlat2(claim.populationLabel || "");
  if (!metric || (popFlat && normFlat2(metric) === popFlat)) {
    if (String(claim.metricClass || "").startsWith("area")) return "면적";
    if (String(claim.metricClass || "").startsWith("price")) return "가격";
    return "값";
  }
  return metric;
}

/** v2.7: 분모 라벨(2주·개당·평당·본당)이 사라지면 unitDenominator 에서도 지운다: '원/2주' → '원' */
function unitDenominatorAfterMissing(claim, missingLabels = []) {
  const labels = missingLabels.map(normFlat2).filter(Boolean);
  const ud = String(claim.unitDenominator || "");
  const m = ud.replace(/\s+/g, "").match(/\/(\d+)?([가-힣]+)/);
  if (!m) return ud;
  const qty = m[1] ? parseInt(m[1], 10) : 1;
  const unit = m[2] === "주일" ? "주" : m[2] === "달" ? "개월" : m[2];
  const periodLabel = normFlat2(`${qty}${unit}`);
  const perLabel = normFlat2(`${unit}당`);
  if (labels.includes(periodLabel) || labels.includes(perLabel)) return String(claim.unit || "원");
  return ud;
}

/** 최근 주 관측 evidence 로 claim 을 다시 만든다(claimId·tailPath·trackingKey 는 유지, 최초 인용은 first* 에 보존) */
export function rebuildClaimForWeek(claim, tag, week, ev, obs, baseWeek) {
  const evCitationNumbers = Array.isArray(ev.citationNumbers) ? ev.citationNumbers : [];
  const citationSentence =
    claim.citationSentence && claim.citationStatus === ev.citationStatus && (ev.citationStatus !== "unresolved" || evCitationNumbers.length === 0)
      ? claim.citationSentence
      : citationSentenceFor(ev.citationStatus, evCitationNumbers);
  const firstWeek = claim.firstMeasuredWeek ?? claim.measuredWeek ?? baseWeek;
  const firstEvidenceId = claim.firstEvidenceId ?? claim.evidenceId;
  const firstQuoteId = claim.firstQuoteId ?? claim.quoteId;
  const methodologyVersion = obs.methodologyVersion ?? claim.methodologyVersion;

  // v2.5: 새 주에서 확인되지 않은 조건은 승계하지 않는다 — 라벨을 비우고 unknown(원문에 없음)으로 초기화한다.
  // v2.7: 분모('2주'·'개당'·'평당')·지표 핵심어('평균'·'최저'·'범위')도 같다 — 사라지면 metric·metricKey·metricAliases·unitDenominator 도 갱신
  const missingRaw = Array.isArray(obs.missingConditions) ? obs.missingConditions.filter(Boolean) : [];
  const missingFlat = missingRaw.map(normFlat2);
  const isMissing = (label) => Boolean(label) && missingFlat.includes(normFlat2(label));
  const dropped = [];
  if (claim.populationLabel && isMissing(claim.populationLabel)) dropped.push({ field: "population", label: "범위·모집단(population)", value: claim.populationLabel });
  if (claim.asOfLabel && isMissing(claim.asOfLabel)) dropped.push({ field: "as_of", label: "기준 시점(as_of)", value: claim.asOfLabel });
  if (claim.spec && isMissing(claim.spec)) dropped.push({ field: "spec", label: "규격(spec)", value: claim.spec });
  const droppedValuesFlat = dropped.map((d) => normFlat2(d.value));
  // 분모·지표 라벨 중 실제로 claim.metric / unitDenominator 에 적혀 있는데 이번 주 응답에서 확인되지 않은 것
  const metricLabelMissing = missingRaw.filter((m) => {
    const mf = normFlat2(m);
    if (droppedValuesFlat.includes(mf)) return false;
    return normFlat2(claim.metric || "").includes(mf) || normFlat2(claim.unitDenominator || "").includes(mf);
  });
  const metricStripLabels = [...metricLabelMissing, ...dropped.filter((d) => d.field === "population").map((d) => d.value)];
  const newMetric = metricAfterMissing(claim, metricStripLabels);
  const newDenominator = unitDenominatorAfterMissing(claim, metricLabelMissing);
  const metricChanged = newMetric !== claim.metric;
  const denominatorChanged = newDenominator !== claim.unitDenominator;

  // 원문 조건 목록에서도 빠진 조건을 제거한다
  let sourceConditions = (claim.sourceConditions ?? []).filter((s) => {
    const sf = normFlat2(s);
    if (droppedValuesFlat.some((v) => sf.includes(v))) return false;
    if (dropped.some((d) => d.field === "population") && s.startsWith("범위·모집단(population)")) return false;
    if (dropped.some((d) => d.field === "as_of") && s.startsWith("기준 시점(as_of)")) return false;
    if (dropped.some((d) => d.field === "spec") && s.startsWith("규격(spec)")) return false;
    return true;
  });
  if (metricChanged) sourceConditions = sourceConditions.map((s) => (s.startsWith("지표(metric)") ? `지표(metric): ${newMetric}` : s));
  if (denominatorChanged) sourceConditions = sourceConditions.map((s) => (s.startsWith("단위·분모(unit_denominator)") ? `단위·분모(unit_denominator): ${newDenominator}` : s));

  const missingConditions = [...(claim.missingConditions ?? [])];
  for (const d of dropped) {
    const note = `${d.label}: ${d.value} (이번 주 응답에서 확인되지 않음)`;
    if (!missingConditions.includes(note)) missingConditions.push(note);
  }
  for (const m of metricLabelMissing) {
    const note = `이번 주 응답에서 확인되지 않은 조건: ${m}`;
    if (!missingConditions.includes(note)) missingConditions.push(note);
  }

  // v2.6: 생성 문장은 단정('값은 …입니다') 대신 원문 인용 ('…라고 적었습니다')으로 쓰고, 확인된 숫자 표현(약·대 포함)을 그대로 쓴다
  const sentenceCore = `${claim.aiSurface}의 ${week} 답변에서 ${claim.target}의 '${newMetric}' 값을 ${ev.rawNumber}이라고 적었습니다.`;
  // 조건 부재 안내 문장은 새 주 응답 기준으로 다시 만든다(빈 문자열로 지우지 않는다)
  const conditionAbsenceSentence = conditionAbsenceSentenceFor(claim, ev, [...dropped.map((d) => d.value), ...metricLabelMissing]);
  const sourceLine = `출처: GenRank.com · 질문 「${claim.questionText}」 · ${week} 주 · 방법론 ${methodologyVersion} · ${claim.genrankQuestionUrl}`;
  const copySentence = [sentenceCore, conditionAbsenceSentence, citationSentence].filter(Boolean).join(" ") + ` (${sourceLine} · 꼬리표: ${claim.tailPath})`;
  const evidenceId = ev.quoteId;
  const anchors = (ev.anchors ?? []).map((a) => ({
    responseId: ev.responseId ?? a.responseId,
    quoteId: ev.quoteId ?? a.quoteId,
    start: a.start,
    end: a.end,
    text: a.text,
    role: a.role,
    relation: a.relation,
    responseHash: ev.responseHash,
    ...(a.table ? { table: a.table } : {}),
  }));
  const absenceStatements = [{ text: citationSentence, scope: ev.citationStatus === "none" ? "response" : "quote" }];
  if (conditionAbsenceSentence) absenceStatements.push({ text: conditionAbsenceSentence, scope: "response" });

  // v2.7: metricKey·metricAliases 에서도 사라진 분모·지표 라벨을 걷어낸다
  let newMetricKey = claim.metricKey;
  if (newMetricKey) {
    for (const m of metricLabelMissing) {
      newMetricKey = newMetricKey.split(m).join(" ").replace(/\s+/g, " ").trim();
    }
    if (!newMetricKey || normFlat2(newMetricKey) === normFlat2(claim.populationLabel || "")) newMetricKey = newMetric;
  }
  let newMetricAliases = (claim.metricAliases ?? []).filter((al) => !metricStripLabels.some((m) => normFlat2(al).includes(normFlat2(m))));
  if (metricChanged && !newMetricAliases.some((al) => normFlat2(al) === normFlat2(newMetric))) newMetricAliases = [newMetric, ...newMetricAliases];

  const out = {
    ...claim,
    evidenceId,
    quoteId: evidenceId,
    quote_id: evidenceId,
    measuredAt: obs.measuredAt ?? claim.measuredAt,
    measuredWeek: week,
    methodologyVersion,
    responseId: ev.responseId ?? claim.responseId,
    responseHash: ev.responseHash,
    rawNumber: ev.rawNumber,
    normalizedValue: ev.normalizedValue ?? null,
    min: ev.min ?? null,
    max: ev.max ?? null,
    unit: ev.unit,
    unitDenominator: newDenominator,
    valueKey: ev.valueKey,
    publicExcerpt: ev.excerpt,
    citationStatus: ev.citationStatus,
    valueSpan: { ...ev.valueSpan },
    quoteSpan: { ...ev.excerptSpan },
    evidenceAnchors: anchors,
    // 확인되지 않은 조건은 최신 claim 에 승계하지 않는다
    populationLabel: dropped.some((d) => d.field === "population") ? null : claim.populationLabel,
    asOfLabel: dropped.some((d) => d.field === "as_of") ? null : claim.asOfLabel,
    spec: dropped.some((d) => d.field === "spec") ? null : claim.spec,
    metric: newMetric,
    metricKey: newMetricKey,
    metricAliases: newMetricAliases,
    sourceConditions,
    missingConditions,
    conditionStatus: dropped.length > 0 || metricLabelMissing.length > 0 ? "condition_missing" : claim.conditionStatus,
    sentenceCore,
    conditionAbsenceSentence,
    officialNote: "",
    citationSentence,
    citationAbsenceScope: ev.citationStatus === "none" ? "response" : "quote",
    sourceLine,
    copySentence,
    absenceStatements,
    firstMeasuredWeek: firstWeek,
    firstEvidenceId,
    firstQuoteId,
    // v2.6: 최초 인용 값·표현 보존 — 값이 바뀐 주 뒤에도 화면·검색이 최초 인용을 기억한다
    firstRawNumber: claim.firstRawNumber ?? claim.rawNumber,
    firstValueKey: claim.firstValueKey ?? claim.valueKey,
    // v2.7: 최초 인용과 최신 인용을 별도 객체로 분리 — 최초 값 입력은 이 원본 스냅샷을 근거로 보여 준다
    originalClaim: claim.originalClaim ?? tag?.claimSnapshot ?? null,
  };
  return out;
}

/**
 * 꼬리표 주 기록(weeks)에서 주별로 가장 최근의 해석된 관측 evidence 를 골라 색인 claim 을 갱신한다.
 * · present / value_changed / conditions_changed 에서 evidence 가 있는 가장 늦은 주를 쓴다.
 * · not_found / ambiguous / not_checked 는 값이 확인되지 않았으므로 색인을 바꾸지 않는다(꼬리표 기록에만 남는다).
 * · 색인 generated_for_week·tail_weeks_measured·weekly_tracking·value_unit_keys 를 다시 계산한다.
 */
export function updateIndexFromTags(index, tags, baseWeek) {
  const out = clone(index);
  const claimsById = new Map(out.claims.map((c) => [c.claimId, c]));
  const updated = [];
  const allWeeks = new Set();
  for (const [claimId, tag] of Object.entries(tags)) {
    for (const w of tag.weeks ?? []) allWeeks.add(w.week);
  }
  for (const [claimId, tag] of Object.entries(tags)) {
    const claim = claimsById.get(claimId);
    if (!claim) continue;
    const weeks = [...(tag.weeks ?? [])].sort((a, b) => a.week.localeCompare(b.week));
    for (const w of weeks) if (w.week !== baseWeek) allWeeks.add(w.week);
    const resolved = weeks.filter(
      (w) => w.week !== baseWeek && w.evidence && ["present", "value_changed", "conditions_changed"].includes(w.status),
    );
    if (resolved.length === 0) continue;
    const last = resolved[resolved.length - 1];
    const cur = claimsById.get(claimId);
    const sameWeek = cur.measuredWeek === last.week && cur.responseHash === last.evidence.responseHash && cur.valueKey === last.evidence.valueKey && cur.rawNumber === last.evidence.rawNumber;
    if (sameWeek) continue;
    const updatedClaim = rebuildClaimForWeek(
      cur,
      tag,
      last.week,
      last.evidence,
      { measuredAt: last.measuredAt, methodologyVersion: last.methodologyVersion, missingConditions: last.missingConditions ?? [] },
      baseWeek,
    );
    claimsById.set(claimId, updatedClaim);
    updated.push(claimId);
  }
  out.claims = out.claims.map((c) => claimsById.get(c.claimId));
  // value_unit_keys 재구성
  const vuk = {};
  for (const c of out.claims) {
    const k = valueUnitKeyOf(c);
    if (!vuk[k]) vuk[k] = [];
    if (!vuk[k].includes(c.claimId)) vuk[k].push(c.claimId);
  }
  out.value_unit_keys = vuk;
  // v2.6: 최초 인용(기준 주) 값·단위 키 — 값이 바뀐 주 뒤에도 교열기 예시 칩과 최초 인용 값이 근거 없음이 되지 않는다
  const ovuk = {};
  for (const [claimId, tag] of Object.entries(tags)) {
    const snap = tag.claimSnapshot || {};
    const cur = claimsById.get(claimId);
    if (!cur) continue;
    const fk = valueUnitKeyOf({ min: snap.min, max: snap.max, normalizedValue: snap.normalizedValue, valueKey: snap.valueKey, unit: snap.unit ?? cur.unit });
    if (!ovuk[fk]) ovuk[fk] = [];
    if (!ovuk[fk].includes(claimId)) ovuk[fk].push(claimId);
  }
  out.original_value_unit_keys = ovuk;
  const weeks = Array.from(allWeeks).sort();
  // v2.6: 주별 방법론 버전을 기록하고 최신 주의 버전을 색인 methodology_version 에 반영한다(혼합 방지)
  const methodologyByWeek = {};
  for (const tag of Object.values(tags)) {
    for (const w of tag.weeks ?? []) if (w.methodologyVersion) methodologyByWeek[w.week] = w.methodologyVersion;
  }
  out.methodology_by_week = methodologyByWeek;
  const latestWeek = weeks.length ? weeks[weeks.length - 1] : out.generated_for_week;
  if (methodologyByWeek[latestWeek]) out.methodology_version = methodologyByWeek[latestWeek];
  out.tail_weeks_measured = weeks;
  out.generated_for_week = latestWeek;
  out.weekly_tracking = {
    status: weeks.length >= 2 ? "multi_week_tracking" : "single_week_measured",
    measured_weeks: weeks,
    week_count: weeks.length,
    comparison_available: weeks.length >= 2,
    honest_label: weeks.length >= 2 ? "주간 생존 기록" : "측정 시점 고정 기록",
    latest_week: latestWeek,
  };
  return { index: out, updatedClaimIds: updated };
}
