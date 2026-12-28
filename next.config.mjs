/** @type {import('next').NextConfig} */

// v2.4: 사이트 주소 해석 — src/lib/site.ts resolveSiteConfig 와 같은 규칙(경로가 BASE_PATH 와 중복되면 한 번만 쓴다).
function normalizeBasePath(raw) {
  const b = (raw || "").trim().replace(/\/+$/, "");
  if (!b) return "";
  return b.startsWith("/") ? b : `/${b}`;
}
function resolveSite(siteUrlRaw, basePathRaw) {
  const bp = normalizeBasePath(basePathRaw);
  const s = (siteUrlRaw || "").trim().replace(/\/+$/, "");
  if (!s) return { origin: "", basePath: bp, error: null };
  let u;
  try {
    u = new URL(s);
  } catch {
    return { origin: "", basePath: bp, error: `NEXT_PUBLIC_SITE_URL 을 해석할 수 없습니다: ${s}` };
  }
  if (!/^https?:$/.test(u.protocol)) return { origin: "", basePath: bp, error: "NEXT_PUBLIC_SITE_URL 은 http(s) 주소여야 합니다." };
  const origin = `${u.protocol}//${u.host}`;
  const path = u.pathname.replace(/\/+$/, "");
  if (path && bp && path !== bp) {
    return {
      origin,
      basePath: bp,
      error: `NEXT_PUBLIC_SITE_URL 의 경로(${path})와 NEXT_PUBLIC_BASE_PATH(${bp})가 다릅니다. NEXT_PUBLIC_SITE_URL 에는 순수 origin(또는 BASE_PATH 와 같은 경로)만 주세요.`,
    };
  }
  return { origin, basePath: bp || path, error: null };
}

const rawSite = process.env.NEXT_PUBLIC_SITE_URL || "";
const resolved = resolveSite(rawSite, process.env.NEXT_PUBLIC_BASE_PATH || "");

// v2.4: 잘못된 주소 조합이면 빌드 자체를 멈춘다 (/repo/repo 중복·경로 불일치 방지).
if (resolved.error) {
  throw new Error(resolved.error);
}
// 배포 빌드에서 자리표시 도메인을 env 로 주면 여기서 멈춘다.
if (resolved.origin && /numtrail\.example/i.test(resolved.origin)) {
  throw new Error(
    "NEXT_PUBLIC_SITE_URL 에 자리표시 도메인(numtrail.example)을 설정할 수 없습니다. 실제 배포 주소를 넣거나 비워 두세요(비우면 브라우저가 현재 origin 으로 조립).",
  );
}

const nextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  productionBrowserSourceMaps: false,
  ...(resolved.basePath ? { basePath: resolved.basePath } : {}),
  env: {
    NEXT_PUBLIC_SITE_URL: resolved.origin,
    NEXT_PUBLIC_BASE_PATH: resolved.basePath,
  },
};

export default nextConfig;
