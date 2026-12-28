/**
 * 빌드 시(서버 컴포넌트) GenRank.com API v2 로 확인한 출처 정보 + 첫 화면에 바로 보여 줄 데이터 요약.
 *
 * 이 파일은 **서버(빌드 러너)에서만** import 된다 (src/app/page.tsx).
 * 클라이언트 컴포넌트(EditorApp 등)는 이 파일을 import 하지 않는다 — API 키가 브라우저로 가지 않는다.
 *
 * 호출 흐름:
 *   src/app/page.tsx (Server Component, next build 때 정적 HTML 로 prerender)
 *     → loadHomeProvenance()  [이 파일]
 *       → collectBuildProvenance()  [저장소 루트 genrank-api.mjs]
 *         → GET https://www.genrank.com/api/v2/runs?language=ko&scope=national&weeks=2
 *         → GET https://www.genrank.com/api/v2/questions/{slug}/results?language=ko&week={주}
 *           (Authorization: Bearer $GENRANK_KEY — 빌드 러너 환경변수, .github/workflows/deploy.yml)
 */
import publicIndex from "@/data/public_index_v2_7.json";
import publicCases from "@/data/public_cases_v2_7.json";
import {
  addDaysIso,
  collectBuildProvenance,
  GENRANK_API_DOCS_URL,
  genrankQuestionPageUrl,
  type GenrankBuildProvenance,
} from "../../genrank-api.mjs";
import type { CitationStatus, PublicClaim, PublicIndex } from "@/lib/schema";

const index = publicIndex as unknown as PublicIndex;

interface EditorExample {
  id: string;
  chip_label: string;
  input_sentence: string;
  matched_claim_id: string;
  matched_raw_number?: string;
}

interface CasesFile {
  editor_examples: EditorExample[];
}

const casesFile = publicCases as unknown as CasesFile;

/** 첫 화면에 미리 보여 주는 예시(데모) 문장 — public_cases_v2_7.json 의 첫 예시 그대로 */
export const DEMO_EXAMPLE: EditorExample = casesFile.editor_examples[0];
export const DEMO_SENTENCE = DEMO_EXAMPLE.input_sentence;

export interface HomeProvenance extends GenrankBuildProvenance {
  demo: {
    sentence: string;
    chipLabel: string;
    claimId: string;
    questionSlug: string;
    questionText: string;
    genrankQuestionUrl: string;
  };
}

export interface QuestionLink {
  slug: string;
  text: string;
  genrankUrl: string;
  claimCount: number;
  surfaces: string[];
}

export interface DataFinding {
  figure: string;
  text: string;
  /** 2026-12-29 보완 3: 이 수치가 나온 대표 GenRank.com 질문 원문 링크 (데이터 바로 옆 링크) */
  sourceQuestion: QuestionSource;
}

/** 데이터 바로 옆 GenRank.com ↗ 링크에 쓰는 질문 원문 정보 */
export interface QuestionSource {
  slug: string;
  text: string;
  url: string;
  /** 이 조건에 해당하는 숫자 수 */
  count: number;
  /** 이 질문의 전체 공개 숫자 수 */
  total: number;
}

/** 조건에 해당하는 숫자가 가장 많은 질문 1개 — 막대·수치 옆 GenRank.com 원문 링크의 목적지 */
export function topQuestionFor(pred: (c: PublicClaim) => boolean): QuestionSource {
  const per = new Map<string, QuestionSource>();
  for (const c of index.claims) {
    let q = per.get(c.questionSlug);
    if (!q) {
      q = {
        slug: c.questionSlug,
        text: c.questionText,
        url: c.genrankQuestionUrl || genrankQuestionPageUrl(c.questionSlug),
        count: 0,
        total: 0,
      };
      per.set(c.questionSlug, q);
    }
    q.total += 1;
    if (pred(c)) q.count += 1;
  }
  return Array.from(per.values()).sort(
    (a, b) => b.count - a.count || b.total - a.total || a.slug.localeCompare(b.slug),
  )[0];
}

/**
 * 첫 화면 SSR 데이터: 예시 문장의 질문을 GenRank.com API v2 로 실제로 다시 읽어
 * (1) 측정 주 완료 상태 (2) 질문 원문·방법론 (3) 응답 해시 대조 결과를 담는다.
 * 키가 없거나 API 가 실패하면 mode="snapshot-fallback" 으로 돌려주고 커밋된 스냅샷을 쓴다.
 */
export async function loadHomeProvenance(env: Record<string, string | undefined> = process.env): Promise<HomeProvenance> {
  const demoClaim = index.claims.find((c) => c.claimId === DEMO_EXAMPLE.matched_claim_id) ?? index.claims[0];
  const slug = demoClaim.questionSlug;
  const snapshotHashes: Record<string, string> = {};
  for (const c of index.claims) {
    if (c.questionSlug === slug) snapshotHashes[c.modelId] = c.responseHash;
  }
  const provenance = await collectBuildProvenance({
    env,
    siteWeek: index.generated_for_week,
    questionSlug: slug,
    snapshotHashes,
  });
  return {
    ...provenance,
    demo: {
      sentence: DEMO_SENTENCE,
      chipLabel: DEMO_EXAMPLE.chip_label,
      claimId: demoClaim.claimId,
      questionSlug: slug,
      questionText: demoClaim.questionText,
      genrankQuestionUrl: demoClaim.genrankQuestionUrl || genrankQuestionPageUrl(slug),
    },
  };
}

/** 이 스냅샷의 질문 7개 → GenRank.com 질문 페이지 링크 (첫 HTML 에 그대로 렌더) */
export function buildQuestionLinks(): QuestionLink[] {
  const map = new Map<string, QuestionLink>();
  for (const c of index.claims) {
    let q = map.get(c.questionSlug);
    if (!q) {
      q = {
        slug: c.questionSlug,
        text: c.questionText,
        genrankUrl: c.genrankQuestionUrl || genrankQuestionPageUrl(c.questionSlug),
        claimCount: 0,
        surfaces: [],
      };
      map.set(c.questionSlug, q);
    }
    q.claimCount += 1;
    if (!q.surfaces.includes(c.aiSurface)) q.surfaces.push(c.aiSurface);
  }
  return Array.from(map.values()).sort((a, b) => b.claimCount - a.claimCount);
}

/** 데이터에서 실제로 드러난 사실 — 모두 public_index_v2_7.json 의 claim 필드에서 계산한다(지어낸 수 없음). */
export function buildFindings(): DataFinding[] {
  const claims = index.claims;
  const total = claims.length;
  const pct = (n: number) => `${Math.round((n / total) * 100)}%`;
  const missingAsOf = claims.filter((c) => c.missingConditions.some((m) => m.startsWith("기준 시점"))).length;
  const missingPop = claims.filter((c) => c.missingConditions.some((m) => m.startsWith("범위·모집단"))).length;
  const missingBoth = claims.filter(
    (c) =>
      c.missingConditions.some((m) => m.startsWith("기준 시점")) &&
      c.missingConditions.some((m) => m.startsWith("범위·모집단")),
  ).length;
  const answerLevel = claims.filter((c) => c.citationStatus === "answer_level").length;
  const direct = claims.filter((c) => c.citationStatus === "direct_confirmed").length;
  const officialUnchecked = claims.filter((c) => c.officialSourceCheck === "not_performed").length;
  return [
    {
      figure: `${missingAsOf} / ${total} (${pct(missingAsOf)})`,
      text: "AI 답변에서 기준 시점(언제 기준인지)을 복원하지 못한 숫자 — 측정 주 스냅샷의 공개 숫자 86개를 전부 셌습니다.",
      sourceQuestion: topQuestionFor((c) => c.missingConditions.some((m) => m.startsWith("기준 시점"))),
    },
    {
      figure: `${missingPop} / ${total} (${pct(missingPop)})`,
      text: `범위·모집단(어디를 대상으로 셌는지)을 복원하지 못한 숫자 — 이 ${missingBoth}개(${pct(missingBoth)})는 모두 기준 시점도 함께 복원하지 못했습니다.`,
      sourceQuestion: topQuestionFor((c) => c.missingConditions.some((m) => m.startsWith("범위·모집단"))),
    },
    {
      figure: `${answerLevel} / ${total} (${pct(answerLevel)})`,
      text: `숫자에 붙은 출처가 '이 답변의 인용 목록' 수준인 숫자 — 그 숫자 자체를 가리키는 출처가 확인된 숫자는 ${direct}개입니다.`,
      sourceQuestion: topQuestionFor((c) => c.citationStatus === "answer_level"),
    },
    {
      figure: `${officialUnchecked} / ${total}`,
      text: "아직 공식 원자료와 대조하지 않은 숫자(공식 원자료 미대조). 화면은 이 상태를 그대로 표시합니다.",
      sourceQuestion: topQuestionFor((c) => c.officialSourceCheck === "not_performed"),
    },
  ];
}

export interface SnapshotMeta {
  week: string;
  methodologyVersion: string;
  totalClaims: number;
  questionCount: number;
  surfaceCount: number;
  surfaceNames: string[];
  apiBaseDocUrl: string;
  apiDocsUrl: string;
}

export function buildSnapshotMeta(): SnapshotMeta {
  return {
    week: index.generated_for_week,
    methodologyVersion: index.methodology_version,
    totalClaims: index.claims.length,
    questionCount: new Set(index.claims.map((c) => c.questionSlug)).size,
    surfaceCount: index.surface_names.length,
    surfaceNames: index.surface_names,
    apiBaseDocUrl: "https://www.genrank.com/data/api",
    apiDocsUrl: GENRANK_API_DOCS_URL,
  };
}

/* ──────────────────────────────────────────────────────────────────────────
 * v2.7 보완(2026-12-28 재심사 대비) — 첫 화면 「이번 주 공개 숫자 86건 분석」 ·
 * 주간 갱신 요약 · 질문별 대표 사례. 모두 public_index_v2_7.json 의 claim 필드와
 * 빌드 시 /runs 응답에서만 계산한다(지어낸 수 없음).
 * ────────────────────────────────────────────────────────────────────────── */

export interface AnalysisRow {
  key: "as_of" | "population" | "citation" | "official";
  label: string;
  count: number;
  total: number;
  pct: number;
  note: string;
  /** 이 꼬리가 빠지면 어떻게 오해되는지 1줄 (해석 — 숫자가 아니라 설명) */
  warn: string;
  /** 2026-12-29 보완 3: 이 막대 바로 옆에 붙는 GenRank.com ↗ 원문 질문 링크 */
  sourceQuestion: QuestionSource;
}

export interface AnalysisStats {
  week: string;
  methodologyVersion: string;
  totalClaims: number;
  questionCount: number;
  surfaceCount: number;
  measuredWeekCount: number;
  measuredWeeks: string[];
  surfaces: { name: string; count: number }[];
  /** GenRank.com 사이트(출처) 링크 */
  genrankSiteUrl: string;
  /** 공개 숫자가 가장 많은 질문 1개 — 질문 수치 옆 GenRank.com ↗ 원문 링크 */
  topQuestion: QuestionSource;
}

export interface SnapshotAnalysis {
  rows: AnalysisRow[];
  stats: AnalysisStats;
}

export interface QuestionExample {
  slug: string;
  questionText: string;
  genrankUrl: string;
  claimCount: number;
  rep: {
    claimId: string;
    rawNumber: string;
    target: string;
    aiSurface: string;
    missing: string[];
    tailPath: string;
    citationStatus: CitationStatus;
  };
}

/** missingConditions 라벨의 괄호 안 영문 필드명을 떼어 사람이 읽는 짧은 이름으로 */
export function shortMissingLabel(m: string): string {
  const i = m.indexOf("(");
  return (i > 0 ? m.slice(0, i) : m).trim();
}

/** 「이번 주 공개 숫자 86건 분석」 — 공개 색인 claim 필드에서만 계산 */
export function buildAnalysis(): SnapshotAnalysis {
  const claims = index.claims;
  const total = claims.length;
  const pct = (n: number) => Math.round((n / total) * 100);
  const missAsOf = claims.filter((c) => c.missingConditions.some((m) => m.startsWith("기준 시점"))).length;
  const missPop = claims.filter((c) => c.missingConditions.some((m) => m.startsWith("범위·모집단"))).length;
  const answerLevel = claims.filter((c) => c.citationStatus === "answer_level").length;
  const direct = claims.filter((c) => c.citationStatus === "direct_confirmed").length;
  const officialUnchecked = claims.filter((c) => c.officialSourceCheck === "not_performed").length;
  const wt = index.weekly_tracking;
  const surfaceCounts = new Map<string, number>();
  for (const c of claims) surfaceCounts.set(c.aiSurface, (surfaceCounts.get(c.aiSurface) ?? 0) + 1);
  const rows: AnalysisRow[] = [
    {
      key: "as_of",
      label: "기준 시점 미복원",
      count: missAsOf,
      total,
      pct: pct(missAsOf),
      note: "AI 답변에서 '언제 기준인지'를 원문으로 복원하지 못한 숫자",
      warn: "언제 기준인지 없이 옮기면 오래된 가격을 오늘 값처럼 인용하게 됩니다.",
      sourceQuestion: topQuestionFor((c) => c.missingConditions.some((m) => m.startsWith("기준 시점"))),
    },
    {
      key: "population",
      label: "범위·모집단 미복원",
      count: missPop,
      total,
      pct: pct(missPop),
      note: "어디를 대상으로 센 값인지(전국·서울, 민간·공공 등) 원문에서 복원하지 못한 숫자",
      warn: "범위가 빠지면 전국 값과 서울 값, 민간과 공공을 섞어 비교하게 됩니다.",
      sourceQuestion: topQuestionFor((c) => c.missingConditions.some((m) => m.startsWith("범위·모집단"))),
    },
    {
      key: "citation",
      label: "답변 단위 인용",
      count: answerLevel,
      total,
      pct: pct(answerLevel),
      note: `출처가 '이 답변의 인용 목록' 수준인 숫자 — 그 숫자 자체를 가리키는 출처가 확인된 숫자는 ${direct}개`,
      warn: "인용 목록만 있으면 이 문장의 출처라고 단정할 수 없습니다.",
      sourceQuestion: topQuestionFor((c) => c.citationStatus === "answer_level"),
    },
    {
      key: "official",
      label: "공식 원자료 미대조",
      count: officialUnchecked,
      total,
      pct: pct(officialUnchecked),
      note: "아직 공식 원자료와 대조하지 않은 숫자",
      warn: "공식 통계·고시와 대조하지 않았으니 확정값처럼 쓰지 않습니다.",
      sourceQuestion: topQuestionFor((c) => c.officialSourceCheck === "not_performed"),
    },
  ];
  const stats: AnalysisStats = {
    week: index.generated_for_week,
    methodologyVersion: index.methodology_version,
    totalClaims: total,
    questionCount: new Set(claims.map((c) => c.questionSlug)).size,
    surfaceCount: index.surface_names.length,
    measuredWeekCount: wt?.week_count ?? 1,
    measuredWeeks: wt?.measured_weeks ?? [index.generated_for_week],
    surfaces: index.surface_names.map((name) => ({ name, count: surfaceCounts.get(name) ?? 0 })),
    genrankSiteUrl: "https://www.genrank.com/",
    topQuestion: topQuestionFor(() => true),
  };
  return { rows, stats };
}

/** 질문 7개 → 대표 숫자 1개(빠진 꼬리가 가장 많은 claim) + 꼬리표·GenRank 원문 링크 */
export function buildQuestionExamples(): QuestionExample[] {
  const map = new Map<string, QuestionExample>();
  for (const c of index.claims) {
    let q = map.get(c.questionSlug);
    if (!q) {
      q = {
        slug: c.questionSlug,
        questionText: c.questionText,
        genrankUrl: c.genrankQuestionUrl || genrankQuestionPageUrl(c.questionSlug),
        claimCount: 0,
        rep: {
          claimId: c.claimId,
          rawNumber: c.rawNumber,
          target: c.target,
          aiSurface: c.aiSurface,
          missing: c.missingConditions.map(shortMissingLabel),
          tailPath: c.tailPath,
          citationStatus: c.citationStatus,
        },
      };
      map.set(c.questionSlug, q);
    }
    q.claimCount += 1;
    // 대표: 빠진 꼬리(조건)가 가장 많은 claim — 같으면 먼저 나온 claim
    if (c.missingConditions.length > q.rep.missing.length) {
      q.rep = {
        claimId: c.claimId,
        rawNumber: c.rawNumber,
        target: c.target,
        aiSurface: c.aiSurface,
        missing: c.missingConditions.map(shortMissingLabel),
        tailPath: c.tailPath,
        citationStatus: c.citationStatus,
      };
    }
  }
  return Array.from(map.values()).sort((a, b) => b.claimCount - a.claimCount);
}

export interface WeeklySummary {
  mode: "live" | "snapshot-fallback";
  /** 이 사이트 스냅샷이 기록한 측정 주 */
  siteWeek: string;
  siteWeeks: string[];
  siteWeekCount: number;
  siteHonestLabel: string;
  /** 빌드 때 GenRank.com API /runs 에서 확인한 이 사이트 주의 완료 실행 (live 일 때만) */
  liveCurrent: {
    week: string;
    status: string;
    questionsCompleted: number | null;
    questionsTotal: number | null;
    completedAt: string | null;
  } | null;
  /** /runs 2주 조회에서 이 사이트 주가 아닌 다른 주의 완료 기록 (이전 주) */
  livePrevious: {
    week: string;
    status: string;
    questionsCompleted: number | null;
    questionsTotal: number | null;
    completedAt: string | null;
  } | null;
  /** /runs 응답에 있던 주 목록 (최신 먼저) */
  liveWeeksObserved: string[];
  /** 다음 측정 주(YYYY-MM-DD) — 완료된 최신 주 + 7일. live 면 API 확인, fallback 이면 스냅샷 주 기준 예상 */
  nextWeek: string;
  nextWeekIsEstimate: boolean;
  /** 다음 주간 알림(월요일 09:00 KST) */
  nextReminder: { date: string; weekdayKo: string; time: string; daysUntil: number };
  icsPath: string;
}

const WEEKDAY_KO = ["일", "월", "화", "수", "목", "금", "토"];

/** 기준 시각(now) 이후의 다음 월요일 09:00 KST */
export function nextMondayNineKst(now: Date = new Date()): { date: string; weekdayKo: string; time: string; daysUntil: number } {
  const kstMs = now.getTime() + 9 * 3600 * 1000;
  const k = new Date(kstMs);
  const y = k.getUTCFullYear();
  const mo = k.getUTCMonth();
  const d = k.getUTCDate();
  const dow = k.getUTCDay();
  let add = (1 - dow + 7) % 7;
  let cand = Date.UTC(y, mo, d + add, 9, 0, 0) - 9 * 3600 * 1000;
  if (cand <= now.getTime()) {
    add += 7;
    cand = Date.UTC(y, mo, d + add, 9, 0, 0) - 9 * 3600 * 1000;
  }
  const date = new Date(Date.UTC(y, mo, d + add)).toISOString().slice(0, 10);
  return { date, weekdayKo: "월", time: "09:00", daysUntil: Math.max(1, Math.ceil((cand - now.getTime()) / 86400000)) };
}

/** 주간 갱신 요약 — 빌드의 /runs 응답(provenance.runsWeeks)과 스냅샷 weekly_tracking 을 합친다 */
export function buildWeeklySummary(provenance: GenrankBuildProvenance, now: Date = new Date()): WeeklySummary {
  const wt = index.weekly_tracking;
  const siteWeek = index.generated_for_week;
  const siteWeeks = wt?.measured_weeks ?? [siteWeek];
  const live = provenance.mode === "live";
  const weeks = live && Array.isArray(provenance.runsWeeks) ? provenance.runsWeeks : [];
  const cur = weeks.find((w) => w.week === siteWeek) ?? null;
  const prev = weeks.find((w) => w.week !== siteWeek && w.completed) ?? null;
  const latestLive = weeks.find((w) => w.completed)?.week ?? null;
  const baseWeek = live && latestLive ? latestLive : siteWeek;
  const nextWeek = addDaysIso(baseWeek, 7) ?? siteWeek;
  return {
    mode: provenance.mode,
    siteWeek,
    siteWeeks,
    siteWeekCount: wt?.week_count ?? 1,
    siteHonestLabel: wt?.honest_label ?? "측정 시점 고정 기록",
    liveCurrent: live && cur ? { week: cur.week, status: cur.status ?? "completed", questionsCompleted: cur.questionsCompleted, questionsTotal: cur.questionsTotal, completedAt: cur.completedAt } : null,
    livePrevious: live && prev ? { week: prev.week, status: prev.status ?? "completed", questionsCompleted: prev.questionsCompleted, questionsTotal: prev.questionsTotal, completedAt: prev.completedAt } : null,
    liveWeeksObserved: weeks.map((w) => w.week),
    nextWeek,
    nextWeekIsEstimate: !(live && latestLive),
    nextReminder: nextMondayNineKst(now),
    icsPath: "/numtrail-weekly.ics",
  };
}

export { WEEKDAY_KO };

export interface LiveStats {
  mode: "live" | "snapshot-fallback";
  apiVersion: string | null;
  methodologyVersion: string | null;
  week: string | null;
  currentWeekQuestionsCompleted: number | null;
  currentWeekQuestionsTotal: number | null;
  completedAt: string | null;
  questionResponseCount: number | null;
  questionResponseModelCount: number | null;
  questionResponseOkCount: number | null;
  hashMatched: number;
  hashCompared: number;
  fetchedAt: string;
}

/** 빌드 때 GenRank.com API v2 로 확인한 값(화면 표시용 — 키 없는 빌드에서는 null) */
export function buildLiveStats(provenance: GenrankBuildProvenance): LiveStats {
  const live = provenance.mode === "live";
  return {
    mode: provenance.mode,
    apiVersion: live ? provenance.apiMeta?.apiVersion ?? null : null,
    methodologyVersion: live ? provenance.apiMeta?.methodologyVersion ?? null : null,
    week: live && provenance.runs ? provenance.runs.week : null,
    currentWeekQuestionsCompleted: live && provenance.runs ? provenance.runs.questionsCompleted : null,
    currentWeekQuestionsTotal: live && provenance.runs ? provenance.runs.questionsTotal : null,
    completedAt: live && provenance.runs ? provenance.runs.completedAt : null,
    questionResponseCount: live && provenance.question ? provenance.question.responseCount : null,
    questionResponseModelCount: live && provenance.question ? provenance.question.responseModelCount : null,
    questionResponseOkCount: live && provenance.question ? provenance.question.responseOkCount : null,
    hashMatched: live ? provenance.hashMatched : 0,
    hashCompared: live ? provenance.hashCompared : 0,
    fetchedAt: provenance.fetchedAt,
  };
}
