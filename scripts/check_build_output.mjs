#!/usr/bin/env node
/**
 * 빌드 산출물 가드 (v2.4)
 *
 * 1) out/ 안에 자리표시 도메인(numtrail.example)이 1건이라도 있으면 빌드 실패.
 * 2) src/data·public/t 에 절대 꼬리표 URL(https://…/t/clm_…) 또는 tailUrl 필드가 있으면 실패.
 *    → 데이터에는 /t/{claimId}/ 경로만, 절대주소는 siteUrl() 한 곳에서만 조립한다.
 * 3) NEXT_PUBLIC_SITE_URL·NEXT_PUBLIC_BASE_PATH 조합 검사(v2.4):
 *    - https, 자리표시 도메인 금지, 경로가 BASE_PATH 와 다르면 실패.
 *    - SITE_URL 경로와 BASE_PATH 가 같으면 한 번만 쓰여야 한다(/repo/repo 중복 0).
 *    - out/ 전체에 `${origin}${base}${base}/` 패턴 0건.
 * 통과하지 못하면 exit 1. npm run build 의 마지막 단계로 실행된다.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const OUT = path.join(ROOT, "out");
const PLACEHOLDER = "numtrail.example";
const errors = [];

const rawSite = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
let basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").trim().replace(/\/+$/, "");
if (basePath && !basePath.startsWith("/")) basePath = `/${basePath}`;
let origin = "";
let sitePath = "";
if (rawSite) {
  let u;
  try {
    u = new URL(rawSite);
    origin = `${u.protocol}//${u.host}`;
    sitePath = u.pathname.replace(/\/+$/, "");
  } catch {
    errors.push(`NEXT_PUBLIC_SITE_URL 을 해석할 수 없습니다: ${rawSite}`);
  }
  if (origin && !/^https:$/.test(new URL(rawSite).protocol)) errors.push(`NEXT_PUBLIC_SITE_URL 이 https 주소가 아닙니다: ${rawSite}`);
  if (rawSite.toLowerCase().includes(PLACEHOLDER)) errors.push(`NEXT_PUBLIC_SITE_URL 에 자리표시 도메인이 있습니다: ${rawSite}`);
  if (sitePath && basePath && sitePath !== basePath) {
    errors.push(`NEXT_PUBLIC_SITE_URL 경로(${sitePath})와 NEXT_PUBLIC_BASE_PATH(${basePath})가 다릅니다(중복/불일치).`);
  }
  if (sitePath && !basePath) basePath = sitePath; // 경로 승격
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (/\.(html|js|json|xml|txt|css|mjs|map)$/i.test(ent.name)) out.push(p);
  }
  return out;
}

if (!fs.existsSync(OUT)) {
  console.error("out/ 이 없습니다 — next build 를 먼저 실행하세요.");
  process.exit(1);
}

const dupPattern = origin && basePath ? `${origin}${basePath}${basePath}/` : "";
let scanned = 0;
let dupHits = 0;
for (const f of walk(OUT)) {
  scanned++;
  const txt = fs.readFileSync(f, "utf-8");
  if (txt.toLowerCase().includes(PLACEHOLDER)) {
    errors.push(`out 에 자리표시 도메인: ${path.relative(ROOT, f)}`);
  }
  if (dupPattern && txt.includes(dupPattern)) {
    dupHits++;
    errors.push(`out 에 basePath 중복 주소(${dupPattern}): ${path.relative(ROOT, f)}`);
  }
}

// sitemap URL 은 siteUrl() 규칙과 같은 모양이어야 한다
const sitemap = path.join(OUT, "sitemap.xml");
if (fs.existsSync(sitemap)) {
  const sm = fs.readFileSync(sitemap, "utf-8");
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  for (const loc of locs) {
    if (origin && !loc.startsWith(`${origin}${basePath}/`) && loc !== `${origin}${basePath}`) {
      errors.push(`sitemap URL 이 siteUrl 규칙과 다릅니다: ${loc}`);
      break;
    }
    if (basePath && loc.includes(`${basePath}${basePath}/`)) {
      errors.push(`sitemap URL 에 basePath 중복: ${loc}`);
      break;
    }
  }
}

// 데이터 계층: 절대 꼬리표 URL·tailUrl 필드 금지
const dataFiles = [];
if (fs.existsSync(path.join(ROOT, "src", "data"))) {
  for (const f of fs.readdirSync(path.join(ROOT, "src", "data"))) {
    if (f.endsWith(".json")) dataFiles.push(path.join(ROOT, "src", "data", f));
  }
}
if (fs.existsSync(path.join(ROOT, "public", "t"))) {
  for (const f of fs.readdirSync(path.join(ROOT, "public", "t"))) {
    if (f.endsWith(".json")) dataFiles.push(path.join(ROOT, "public", "t", f));
  }
}
const ABS_TAIL = /https?:\/\/[^\s")]+\/t\/clm_[0-9a-f]{12}/;
for (const f of dataFiles) {
  const txt = fs.readFileSync(f, "utf-8");
  const rel = path.relative(ROOT, f);
  if (txt.toLowerCase().includes(PLACEHOLDER)) errors.push(`데이터에 자리표시 도메인: ${rel}`);
  if (ABS_TAIL.test(txt)) errors.push(`데이터에 절대 꼬리표 URL: ${rel}`);
  if (/"tailUrl"\s*:/.test(txt)) errors.push(`데이터에 tailUrl 필드: ${rel}`);
}

if (errors.length) {
  console.error("BUILD GUARD: FAIL");
  for (const e of errors.slice(0, 30)) console.error("  - " + e);
  process.exit(1);
}
console.log(
  `BUILD GUARD: PASS (out ${scanned} files · data ${dataFiles.length} files · placeholder 0 · absolute tail URL 0 · basePath dup 0 · site=${origin ? `${origin}${basePath}` : "(unset → window.location.origin)"})`,
);
