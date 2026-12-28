import type { MetadataRoute } from "next";
import { CONFIGURED_SITE_URL, siteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  const sitemap = siteUrl("/sitemap.xml");
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    // NEXT_PUBLIC_SITE_URL 이 없으면(로컬 QA 빌드) 절대주소가 없으므로 sitemap 줄을 생략한다.
    ...(CONFIGURED_SITE_URL && /^https?:\/\//.test(sitemap) ? { sitemap } : {}),
  };
}
