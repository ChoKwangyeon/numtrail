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
  collectBuildProvenance,
  GENRANK_API_DOCS_URL,
  genrankQuestionPageUrl,
  type GenrankBuildProvenance,
} from "../../genrank-api.mjs";
import type { PublicIndex } from "@/lib/schema";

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
    },
    {
      figure: `${missingPop} / ${total} (${pct(missingPop)})`,
      text: `범위·모집단(어디를 대상으로 셌는지)을 복원하지 못한 숫자 — 이 ${missingBoth}개(${pct(missingBoth)})는 모두 기준 시점도 함께 복원하지 못했습니다.`,
    },
    {
      figure: `${answerLevel} / ${total} (${pct(answerLevel)})`,
      text: `숫자에 붙은 출처가 '이 답변의 인용 목록' 수준인 숫자 — 그 숫자 자체를 가리키는 출처가 확인된 숫자는 ${direct}개입니다.`,
    },
    {
      figure: `${officialUnchecked} / ${total}`,
      text: "아직 공식 원자료와 대조하지 않은 숫자(공식 원자료 미대조). 화면은 이 상태를 그대로 표시합니다.",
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
