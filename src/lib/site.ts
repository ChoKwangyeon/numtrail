/**
 * 사이트 origin·basePath 조립 — 절대주소를 만드는 유일한 곳 (v2.4)
 *
 * - 데이터에는 /t/{claimId}/ 경로(tailPath)만 저장한다. 도메인은 데이터에 없다.
 * - 빌드 env: NEXT_PUBLIC_SITE_URL(순수 origin 권장: https://example.github.io) + NEXT_PUBLIC_BASE_PATH(예: /repo).
 *   v2.3 버그: SITE_URL 에 /repo 까지 넣고 BASE_PATH 도 /repo 로 주면 /repo/repo/… 중복,
 *              BASE_PATH 만 주면 assertHonestCopy 가 경로 형식 오류로 throw.
 *   v2.4: SITE_URL 에 경로가 있으면 그것을 basePath 로 승격하고(중복 제거),
 *         BASE_PATH 와 다르면 설정 오류로 멈춘다(resolveSiteConfig).
 * - origin 미설정(로컬 QA 빌드)이면 basePath + 경로의 상대 경로. 브라우저 복사 시 window.location.origin(+basePath)으로 조립.
 */
export function normalizeBasePath(raw: string): string {
  const b = (raw || "").trim().replace(/\/+$/, "");
  if (!b) return "";
  return b.startsWith("/") ? b : `/${b}`;
}

export interface SiteConfig {
  origin: string; // scheme+host 만 (또는 "")
  basePath: string; // "" 또는 "/repo"
  siteBase: string; // origin+basePath (또는 "")
  error: string | null;
}

export function resolveSiteConfig(siteUrlRaw: string, basePathRaw: string): SiteConfig {
  const bp = normalizeBasePath(basePathRaw);
  const s = (siteUrlRaw || "").trim().replace(/\/+$/, "");
  if (!s) return { origin: "", basePath: bp, siteBase: "", error: null };
  if (!/^https?:\/\//i.test(s)) {
    return { origin: "", basePath: bp, siteBase: "", error: `NEXT_PUBLIC_SITE_URL 은 http(s) 주소여야 합니다: ${s}` };
  }
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return { origin: "", basePath: bp, siteBase: "", error: `NEXT_PUBLIC_SITE_URL 을 해석할 수 없습니다: ${s}` };
  }
  const origin = `${u.protocol}//${u.host}`;
  const path = u.pathname.replace(/\/+$/, "");
  if (path && bp && path !== bp) {
    return {
      origin,
      basePath: bp,
      siteBase: "",
      error: `NEXT_PUBLIC_SITE_URL 의 경로(${path})와 NEXT_PUBLIC_BASE_PATH(${bp})가 다릅니다. NEXT_PUBLIC_SITE_URL 에는 순수 origin(또는 BASE_PATH 와 같은 경로)만 주세요.`,
    };
  }
  const basePath = bp || path; // SITE_URL 에 경로만 있고 BASE_PATH 가 없으면 그 경로를 basePath 로 승격
  return { origin, basePath, siteBase: `${origin}${basePath}`, error: null };
}

export const SITE_CONFIG: SiteConfig = resolveSiteConfig(process.env.NEXT_PUBLIC_SITE_URL || "", process.env.NEXT_PUBLIC_BASE_PATH || "");
/** origin+basePath (env 미설정이면 ""). metadataBase·robots·sitemap 이 쓴다. */
export const CONFIGURED_SITE_URL = SITE_CONFIG.siteBase;
export const SITE_CONFIG_ERROR = SITE_CONFIG.error;
/** Next basePath ("" 또는 "/repo") — <a href> 같은 순수 href 에 붙일 때 withBasePath() 사용 */
export const BASE_PATH = SITE_CONFIG.basePath;

/**
 * 경로를 절대주소(또는 origin 미설정 시 basePath+상대 경로)로 조립한다.
 * origin 인자에 경로가 이미 붙어 있으면(예: 브라우저가 서빙 중인 /repo 포함 주소) 추가로 BASE_PATH 를 붙이지 않는다.
 */
export function siteUrl(path: string, origin?: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  const effBase = SITE_CONFIG.error ? "" : BASE_PATH;
  if (origin === undefined) {
    if (SITE_CONFIG.origin) return `${SITE_CONFIG.origin}${effBase}${p}`;
    return `${effBase}${p}`;
  }
  const o = (origin || "").trim().replace(/\/+$/, "");
  if (!o) return `${effBase}${p}`;
  if (/^https?:\/\//i.test(o)) {
    const u = new URL(o);
    const op = u.pathname.replace(/\/+$/, "");
    if (op) return `${u.protocol}//${u.host}${op}${p}`;
    return `${u.protocol}//${u.host}${effBase}${p}`;
  }
  return `${o}${effBase}${p}`;
}

/** 순수 함수 조합 — env 없이도 SITE_URL·BASE_PATH 조합별 결과를 테스트할 수 있다 */
export function joinSiteUrl(path: string, siteUrlRaw: string, basePathRaw: string): string {
  const cfg = resolveSiteConfig(siteUrlRaw, basePathRaw);
  const p = path.startsWith("/") ? path : `/${path}`;
  if (cfg.origin) return `${cfg.origin}${cfg.basePath}${p}`;
  return `${cfg.basePath}${p}`;
}

/** Next basePath 를 순수 href(정적 JSON 링크 등)에 붙인다. next/link 는 자동으로 붙이므로 쓰지 않는다. */
export function withBasePath(path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${BASE_PATH}${p}`;
}

/** 브라우저에서 실제로 페이지를 서빙 중인 주소 (env 가 비어 있을 때만 사용) */
export function runtimeOrigin(): string {
  if (typeof window !== "undefined" && window.location) {
    return CONFIGURED_SITE_URL || `${window.location.origin}${BASE_PATH}`;
  }
  return CONFIGURED_SITE_URL;
}

export function isAbsoluteHttpUrl(u: string): boolean {
  return /^https?:\/\//.test(u);
}
