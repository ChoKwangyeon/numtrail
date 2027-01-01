import type { MetadataRoute } from "next";
import fs from "node:fs";
import path from "node:path";
import publicIndex from "@/data/public_index_v2_7.json";
import publicCases from "@/data/public_cases_v2_7.json";
import type { PublicIndex } from "@/lib/schema";
import { CONFIGURED_SITE_URL, siteUrl } from "@/lib/site";
import { landingPaths, v6LandingPaths } from "@/lib/landing";

const index = publicIndex as unknown as PublicIndex;
const cases = publicCases as unknown as { week: string; cases: { id: string }[] };

export const dynamic = "force-static";

function allTagIds(): string[] {
  try {
    return fs
      .readdirSync(path.join(process.cwd(), "public", "t"))
      .filter((f) => /^clm_[0-9a-f]{12}\.json$/.test(f))
      .map((f) => f.replace(/\.json$/, ""));
  } catch {
    return index.claims.map((c) => c.claimId);
  }
}

/**
 * sitemap URL 은 siteUrl() 로 조립한다.
 * NEXT_PUBLIC_SITE_URL 이 있으면 절대주소, 없으면(로컬 QA 빌드) 경로 기준 — 배포 빌드는 workflow 가 SITE_URL 을 주입한다.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date(`${index.generated_for_week}T00:00:00+09:00`);
  const slugs = Array.from(new Set(index.claims.map((c) => c.questionSlug)));
  const tagIds = Array.from(new Set([...index.claims.map((c) => c.claimId), ...allTagIds()]));
  const u = (p: string) => siteUrl(p);
  void CONFIGURED_SITE_URL;
  const landing = landingPaths();
  const v6 = v6LandingPaths();
  return [
    { url: u("/"), lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: u("/method/"), lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: u("/my/"), lastModified: now, changeFrequency: "monthly", priority: 0.2 },
    ...v6.pyPyeongs.map((p): MetadataRoute.Sitemap[number] => ({ url: u(p), lastModified: now, changeFrequency: "weekly", priority: 0.9 })),
    ...v6.scopes.map((p): MetadataRoute.Sitemap[number] => ({ url: u(p), lastModified: now, changeFrequency: "weekly", priority: 0.8 })),
    ...landing.pyeongs.map((p): MetadataRoute.Sitemap[number] => ({ url: u(p), lastModified: now, changeFrequency: "weekly", priority: 0.8 })),
    ...landing.categories.map((p): MetadataRoute.Sitemap[number] => ({ url: u(p), lastModified: now, changeFrequency: "weekly", priority: 0.8 })),
    ...landing.brands.map((p): MetadataRoute.Sitemap[number] => ({ url: u(p), lastModified: now, changeFrequency: "weekly", priority: 0.7 })),
    ...cases.cases.map((c): MetadataRoute.Sitemap[number] => ({ url: u(`/w/${cases.week}/cases/${c.id}/`), lastModified: now, changeFrequency: "weekly", priority: 0.7 })),
    ...slugs.map((s): MetadataRoute.Sitemap[number] => ({ url: u(`/q/${s}/`), lastModified: now, changeFrequency: "weekly", priority: 0.6 })),
    ...tagIds.map((id): MetadataRoute.Sitemap[number] => ({ url: u(`/t/${id}/`), lastModified: now, changeFrequency: "weekly", priority: 0.5 })),
  ];
}
