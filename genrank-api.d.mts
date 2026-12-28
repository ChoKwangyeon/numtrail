// Type declarations for ./genrank-api.mjs (GenRank.com API v2 client)

export const GENRANK_API_BASE_DEFAULT: string;
export const GENRANK_SITE_URL: string;
export const GENRANK_API_DOCS_URL: string;
export const GENRANK_QUESTION_URL_TEMPLATE: string;
export const GENRANK_ENDPOINTS: { readonly runs: string; readonly questionResults: string };

export interface GenrankQuota {
  remainingDay: number | null;
  limitDay: number | null;
  remainingMonth: number | null;
  ratelimitRemaining: number | null;
  ratelimitLimit: number | null;
}

export interface GenrankResponse {
  status: number;
  urlPath: string;
  url: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  json: any;
  quota: GenrankQuota;
  stale: string | null;
}

export interface GenrankClientOptions {
  key?: string;
  base?: string;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  minGapMs?: number;
  tries?: number;
  timeoutMs?: number;
}

export interface GenrankClient {
  base: string;
  hasKey: boolean;
  readonly callCount: number;
  request(urlPath: string): Promise<GenrankResponse>;
  runs(weeks?: number): Promise<GenrankResponse>;
  questionResults(slug: string, week: string): Promise<GenrankResponse>;
}

export class GenrankApiError extends Error {
  status: number;
  urlPath: string;
  body: string;
  constructor(message: string, options?: { status?: number; urlPath?: string; body?: string });
}

export function genrankApiBase(env?: Record<string, string | undefined>): string;
export function genrankKeyFromEnv(env?: Record<string, string | undefined>): string;
export function genrankRunsPath(options?: { language?: string; scope?: string; weeks?: number }): string;
export function genrankQuestionResultsPath(slug: string, week: string, options?: { language?: string }): string;
export function genrankQuestionPageUrl(slug: string, language?: string): string;
export function sha256Hex(text: string): string;
export function kstTimestamp(date?: Date): string;
export function createGenrankClient(options?: GenrankClientOptions): GenrankClient;
export function isCompletedRun(run: { status?: string } | null | undefined): boolean;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function pickCompletedRun(runsJson: any, week: string): any | null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function latestCompletedWeek(runsJson: any): string | null;
export function addDaysIso(isoDate: string, days: number): string | null;

export interface GenrankRunsWeek {
  week: string;
  completed: boolean;
  status: string | null;
  questionsCompleted: number | null;
  questionsTotal: number | null;
  completedAt: string | null;
  completedRuns: number;
  failedRuns: number;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function summarizeRunsWeeks(runsJson: any): GenrankRunsWeek[];

export interface GenrankApiMeta {
  apiVersion: string | null;
  language: string | null;
  scope: string | null;
  methodologyVersion: string | null;
  generatedAt: string | null;
}

export interface GenrankBuildCall {
  path: string;
  url: string;
  status: number;
  quotaRemainingDay: number | null;
  quotaLimitDay: number | null;
}

export interface GenrankBuildRuns {
  week: string;
  status: string;
  questionsCompleted: number | null;
  questionsTotal: number | null;
  runId: string | null;
  completedAt: string | null;
}

export interface GenrankHashCheck {
  modelId: string;
  status: string | null;
  measuredAt: string | null;
  responseSha256: string;
  snapshotHash: string | null;
  matchesSnapshot: boolean | null;
}

export interface GenrankBuildQuestion {
  slug: string;
  text: string;
  weekStart: string | null;
  methodologyVersion: string | null;
  responseCount: number;
  responseModelCount: number;
  responseOkCount: number;
  pageUrl: string;
}

export interface GenrankBuildProvenance {
  mode: "live" | "snapshot-fallback";
  reason: string;
  apiBase: string;
  docsUrl: string;
  endpoints: { runs: string; questionResults: string };
  fetchedAt: string;
  calls: GenrankBuildCall[];
  runs: GenrankBuildRuns | null;
  runsWeeks: GenrankRunsWeek[];
  apiMeta: GenrankApiMeta | null;
  latestCompletedWeek: string | null;
  question: GenrankBuildQuestion | null;
  hashChecks: GenrankHashCheck[];
  hashMatched: number;
  hashCompared: number;
}

export function collectBuildProvenance(options?: {
  key?: string;
  env?: Record<string, string | undefined>;
  siteWeek?: string;
  questionSlug?: string;
  snapshotHashes?: Record<string, string>;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  minGapMs?: number;
  tries?: number;
  timeoutMs?: number;
  now?: Date;
}): Promise<GenrankBuildProvenance>;
