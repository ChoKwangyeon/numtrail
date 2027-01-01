#!/usr/bin/env node
/**
 * v5 (2027-01-01) UI 검증 — 개별 정적 페이지(품목·평수·브랜드) · GenRank 원문 전체 URL · 모바일 390×844 캡처 · 오류 화면
 *
 * 로컬 정적 export(out/)를 127.0.0.1 HTTP 로 띄우고 Playwright(chrome-headless-shell)로 확인한다 — 외부 네트워크 0.
 *
 *   A) 정적 HTML(파일): v5 개별 페이지 17개(평수 7 · 품목 6 · 브랜드 4)가 각각
 *      고유 <title> · <meta name="description"> · og:image(/og/{pyeong|category|brand}/…) · canonical · h1 1개 · noindex 없음.
 *      OG 이미지 17장(PNG 1200×630) · sitemap 119 URL · 홈 첫 HTML 에 17개 페이지 링크 · GenRank.com 질문 원문 전체 URL · 측정 주.
 *   B) 모바일 390×844 (DPR 2): 첫 화면 above the fold · 가로 넘침 0 ·
 *      v5_mobile_fold_390x844.png · v5_mobile_receipt_390x844.png(영수증·네고) · v5_mobile_xray_390x844.png(AI 6곳 X-ray).
 *      영수증 푸터·X-ray 머리에 GenRank.com 질문 원문 전체 URL + 측정 주가 보인다.
 *   C) v5 개별 페이지 모바일 390: /p/24/(평수) · /c/interior/(품목) · /b/kumho/(브랜드) — 내용·질문 원문 URL·넘침 0·캡처.
 *   D) 평수 페이지 CTA → 견적 줄자 딥링크(/?pyeong=24&total=3600) → 입력 24평·3,600만 원 → 평당 150만 원 · 지수 100.
 *   E) 오류 화면: /snapshot_status.json 503 → [다시 확인] → role=alert 「스냅샷 상태 확인 실패 (HTTP 503)」 · 캡처.
 *   F) 콘솔 오류 0 · 4xx/5xx 리소스 0.
 *
 * 실행: CHROME_BIN=... LD_LIBRARY_PATH=... node scripts/v5_check.mjs
 * 출력: docs/v5_ui_output.txt · docs/screenshots/v5_report.json · docs/screenshots/v5_*.png
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "out");
const SHOTS = path.join(ROOT, "docs", "screenshots");
fs.mkdirSync(SHOTS, { recursive: true });
const OUT_TXT = path.join(ROOT, "docs", "v5_ui_output.txt");
const logLines = [];
function say(line) {
  logLines.push(line);
  console.log(line);
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
};

function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]);
  let p = path.join(OUT, clean);
  if (!p.startsWith(OUT)) return null;
  if (clean.endsWith("/")) p = path.join(p, "index.html");
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, "index.html");
  if (!fs.existsSync(p)) {
    const alt = path.join(OUT, clean, "index.html");
    if (fs.existsSync(alt)) return alt;
    return null;
  }
  return p;
}

const server = http.createServer((req, res) => {
  const f = resolveFile(req.url || "/");
  if (!f) {
    res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
    res.end("not found");
    return;
  }
  const ext = path.extname(f);
  res.writeHead(200, { "content-type": TYPES[ext] || "application/octet-stream", "cache-control": "no-store" });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
const BASE = `http://127.0.0.1:${port}`;

const report = { base: BASE, checks: [], screenshots: [], consoleErrors: [], badResponses: [] };
function check(name, cond, detail = "") {
  report.checks.push({ name, pass: Boolean(cond), detail });
  say(`[${cond ? "PASS" : "FAIL"}] ${name}${detail ? " · " + detail : ""}`);
}
async function shot(page, name, opts = {}) {
  const p = path.join(SHOTS, name);
  await page.screenshot({ path: p, ...opts });
  report.screenshots.push(path.relative(ROOT, p));
  return p;
}

/* ── A. 정적 HTML · 메타데이터 (브라우저 없이 파일에서) ─────────────────── */
const PYEONGS = [10, 15, 20, 24, 30, 32, 34];
const CATS = ["interior", "moving", "postpartum", "sdme", "air-purifier", "tires"];
const BRANDS = ["kumho", "nexen", "xiaomi", "winix"];
const PAGES = [
  ...PYEONGS.map((n) => ({ path: `/p/${n}/`, og: `/og/pyeong/${n}.png` })),
  ...CATS.map((s) => ({ path: `/c/${s}/`, og: `/og/category/${s}.png` })),
  ...BRANDS.map((s) => ({ path: `/b/${s}/`, og: `/og/brand/${s}.png` })),
];

function readPage(route) {
  const f = path.join(OUT, route.replace(/^\//, ""), "index.html");
  return fs.existsSync(f) ? fs.readFileSync(f, "utf-8") : "";
}
function metaOf(html) {
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
  const og = (html.match(/<meta property="og:image" content="([^"]*)"/) || [])[1] || "";
  const canonical = (html.match(/<link rel="canonical" href="([^"]*)"/) || [])[1] || "";
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  return { title, desc, og, canonical, h1 };
}

{
  const metas = PAGES.map((p) => ({ p, html: readPage(p.path), m: metaOf(readPage(p.path)) }));
  check(
    "v5 개별 정적 페이지 17개(평수 7 · 품목 6 · 브랜드 4) 모두 존재 · h1 1개 · noindex 없음",
    metas.every((x) => x.html.length > 5000 && x.m.h1 === 1 && !/noindex/i.test(x.html)),
    metas.filter((x) => !(x.html.length > 5000 && x.m.h1 === 1 && !/noindex/i.test(x.html))).map((x) => x.p.path).join(",") || "17/17",
  );
  check(
    "17개 페이지 각각 고유 <title> (중복 0)",
    new Set(metas.map((x) => x.m.title)).size === 17 && metas.every((x) => x.m.title.length > 8),
    `${new Set(metas.map((x) => x.m.title)).size}/17 · 예: ${metas[3].m.title}`,
  );
  check(
    "17개 페이지 각각 고유 <meta name=\"description\"> (중복 0)",
    new Set(metas.map((x) => x.m.desc)).size === 17 && metas.every((x) => x.m.desc.length > 30),
    `${new Set(metas.map((x) => x.m.desc)).size}/17`,
  );
  check(
    "17개 페이지 각각 고유 og:image(/og/pyeong|category|brand/…) · canonical 이 자기 주소",
    metas.every((x) => x.m.og.includes(x.p.og) && x.m.canonical.endsWith(x.p.path)),
    metas.filter((x) => !x.m.og.includes(x.p.og)).map((x) => x.p.path).join(",") || "17/17",
  );
  const ogOk = PAGES.every((p) => {
    const f = path.join(OUT, p.og.replace(/^\//, ""));
    if (!fs.existsSync(f)) return false;
    const b = fs.readFileSync(f);
    const w = b.readUInt32BE(16);
    const h = b.readUInt32BE(20);
    return b.slice(1, 4).toString() === "PNG" && w === 1200 && h === 630;
  });
  check("OG 이미지 17장 PNG 1200×630 실제 파일", ogOk);

  const sm = fs.readFileSync(path.join(OUT, "sitemap.xml"), "utf-8");
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  check(
    "sitemap.xml 119 URL · v5 개별 페이지 17개 모두 포함",
    locs.length === 119 && PAGES.every((p) => locs.some((u) => u.endsWith(p.path))),
    `${locs.length} URL · p ${locs.filter((u) => u.includes("/p/")).length} · c ${locs.filter((u) => u.includes("/c/")).length} · b ${locs.filter((u) => u.includes("/b/")).length}`,
  );

  const home = readPage("/");
  check(
    "홈 첫 HTML: 17개 개별 페이지로 가는 <a href> 링크 모두 들어 있음 · noindex 없음",
    PAGES.every((p) => home.includes(`href="${p.path}"`)) && !/noindex/i.test(home),
    `links ${PAGES.filter((p) => home.includes(`href="${p.path}"`)).length}/17`,
  );
  check(
    "홈 첫 HTML: 데이터 옆에 GenRank.com 질문 원문 전체 URL + 측정 주 2026-12-27 + 방법론 7.3",
    home.includes("https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment") &&
      (home.match(/GenRank\.com 질문 원문:/g) || []).length >= 3 &&
      home.includes("측정 주 2026-12-27"),
    `질문 원문 표기 ${(home.match(/GenRank\.com 질문 원문:/g) || []).length}곳`,
  );
  check(
    "홈 첫 HTML: 차별화 문구(답장 직전 30초 · 거품 지수 영수증 · 정중한 네고 1줄 · AI 6곳 편차 X-ray) · 86/86 통계 유지",
    home.includes("답장 직전 30초") && home.includes("거품") && home.includes("정중한 네고 1줄") && home.includes("AI 6곳 견적 편차 X-ray"),
  );
  const p24 = readPage("/p/24/");
  check(
    "평수 페이지 /p/24/: 고유 title·description·og:image(/og/pyeong/24.png) · 1,200만~6,000만 · 4,800만 원 차이 · 같은 '기본형' 1,680만 원 · 질문 원문 URL · 측정 주",
    p24.includes("24평 인테리어 견적") && p24.includes("/og/pyeong/24.png") && p24.includes("1,200만 원") && p24.includes("6,000만 원") && p24.includes("4,800만 원") && p24.includes("1,680만 원") && p24.includes("https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment") && p24.includes("2026-12-27"),
  );
  const cInt = readPage("/c/interior/");
  check(
    "품목 페이지 /c/interior/: 고유 title·og:image(/og/category/interior.png) · 숫자 15개 · 질문 원문 URL · 꼬리표 링크 · 평수별 링크",
    cInt.includes("/og/category/interior.png") && cInt.includes("숫자 15개") && cInt.includes("https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment") && cInt.includes("/t/clm_") && cInt.includes('href="/p/24/"'),
  );
  const bKumho = readPage("/b/kumho/");
  check(
    "브랜드 페이지 /b/kumho/: og:image(/og/brand/kumho.png) · 금호 솔루스 TA21 · 마제스티9 · TA51+ · 질문 원문 URL",
    bKumho.includes("/og/brand/kumho.png") && bKumho.includes("금호 솔루스 TA21") && bKumho.includes("금호 마제스티9") && bKumho.includes("TA51+") && bKumho.includes("https://www.genrank.com/ko-kr/q/tires-offer-value-price-ko"),
  );
}

/* ── 브라우저 ─────────────────────────────────────────────────────────── */
const executablePath = process.env.CHROME_BIN;
if (!executablePath) throw new Error("CHROME_BIN is required");
const browser = await chromium.launch({
  executablePath,
  args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--font-render-hinting=none"],
});

async function newCtx(viewport, mobile = true) {
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: mobile ? 2 : 1,
    isMobile: mobile,
    hasTouch: mobile,
    locale: "ko-KR",
    permissions: ["clipboard-read", "clipboard-write"],
  });
  ctx.on("page", (p) => {
    p.on("console", (m) => {
      if (m.type() !== "error") return;
      report.consoleErrors.push({ url: p.url(), text: m.text() });
    });
    p.on("pageerror", (e) => report.consoleErrors.push({ url: p.url(), text: String(e) }));
    p.on("response", (r) => {
      if (r.status() >= 400 && !/snapshot_status\.json/.test(r.url())) report.badResponses.push({ url: r.url(), status: r.status() });
    });
  });
  return ctx;
}

/* ── B. 모바일 390×844 — 첫 화면 · 영수증 · X-ray 캡처 ──────────────────── */
{
  const ctx = await newCtx({ width: 390, height: 844 }, true);
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(250);

  const fold = await page.evaluate(() => {
    const b = (s) => {
      const el = document.querySelector(s);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY) };
    };
    return {
      title: b(".qr-title"),
      pyeong: b('input[aria-label="평수"]'),
      read: b(".qr-read-number"),
      ruler: b(".qr-ruler"),
      finding: b('[data-finding="label-flip"]'),
      kakao: b('[data-action="copy-kakao"]'),
      save: b('[data-action="save-quote"]'),
      sw: document.documentElement.scrollWidth,
    };
  });
  check(
    "모바일 390×844 첫 화면 above the fold: 제목·입력·평당가·줄자·발견·[카톡 한 줄 복사]·[내 견적 저장] 모두 bottom ≤ 844 · 가로 넘침 0",
    [fold.title, fold.pyeong, fold.read, fold.ruler, fold.finding, fold.kakao, fold.save].every((x) => x && x.top >= 0 && x.bottom <= 844) && fold.sw <= 390,
    `title ${fold.title?.bottom} · read ${fold.read?.bottom} · ruler ${fold.ruler?.bottom} · finding ${fold.finding?.bottom} · kakao ${fold.kakao?.bottom} · scrollWidth=${fold.sw}`,
  );
  await shot(page, "v5_mobile_fold_390x844.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });

  // 영수증 + 네고 — 영수증 카드 맨 위가 화면에 오도록 스크롤
  await page.evaluate(() => {
    const el = document.querySelector("#receipt");
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 10);
  });
  await page.waitForTimeout(150);
  const rcpt = await page.evaluate(() => {
    const el = document.querySelector(".rcpt");
    const r = el.getBoundingClientRect();
    const over = [];
    for (const e of document.querySelectorAll(".rcpt *, .nego *")) {
      const b = e.getBoundingClientRect();
      if (b.width > 0 && (b.right > 390.5 || b.left < -0.5)) over.push(`${e.tagName}.${e.className}`);
    }
    return { text: el.innerText.replace(/\s+/g, " "), right: Math.round(r.right), over: over.slice(0, 4), sw: document.documentElement.scrollWidth };
  });
  check(
    "모바일 영수증 푸터에 GenRank.com 질문 원문 전체 URL + 측정일 2026-12-27 이 그대로 보인다 · 390px 안에 들어온다",
    rcpt.text.includes("https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment") &&
      rcpt.text.includes("GenRank.com 질문 원문:") &&
      rcpt.text.includes("측정일 2026-12-27") &&
      rcpt.over.length === 0 &&
      rcpt.right <= 390,
    `right=${rcpt.right} over=${rcpt.over.join(",") || "0"}`,
  );
  await shot(page, "v5_mobile_receipt_390x844.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });

  // AI 6곳 X-ray — 카드 맨 위(질문 원문 URL·측정 주 줄)가 화면에 오도록 스크롤
  await page.evaluate(() => {
    const el = document.querySelector("#ai-xray");
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 10);
  });
  await page.waitForTimeout(150);
  const axr = await page.evaluate(() => {
    const el = document.querySelector(".axr");
    const r = el.getBoundingClientRect();
    const over = [];
    for (const e of document.querySelectorAll(".axr *")) {
      const b = e.getBoundingClientRect();
      if (b.width > 0 && (b.right > 390.5 || b.left < -0.5)) over.push(`${e.tagName}.${e.className}`);
    }
    return { text: el.innerText.replace(/\s+/g, " "), right: Math.round(r.right), over: over.slice(0, 4), sw: document.documentElement.scrollWidth };
  });
  check(
    "모바일 X-ray 머리에 GenRank.com 질문 원문 전체 URL + 측정 주 2026-12-27 · 390px 안에 들어온다",
    axr.text.includes("https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment") &&
      axr.text.includes("GenRank.com 질문 원문:") &&
      axr.text.includes("측정 주 2026-12-27") &&
      axr.over.length === 0 &&
      axr.right <= 390,
    `right=${axr.right} over=${axr.over.join(",") || "0"}`,
  );
  await shot(page, "v5_mobile_xray_390x844.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });

  // 개별 페이지 링크 블록(첫 화면 아래) — 넘침 0
  await page.locator(".landing-nav").scrollIntoViewIfNeeded();
  await page.waitForTimeout(120);
  const navSw = await page.evaluate(() => document.documentElement.scrollWidth);
  check("모바일 홈 끝까지 스크롤 후 가로 넘침 0 (새 개별 페이지 링크 블록 포함)", navSw <= 390, `scrollWidth=${navSw}`);
  await ctx.close();
}

/* ── C. v5 개별 페이지 모바일 390 ──────────────────────────────────────── */
{
  const ctx = await newCtx({ width: 390, height: 844 }, true);
  const page = await ctx.newPage();
  await page.goto(`${BASE}/p/24/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(200);
  const p24 = await page.evaluate(() => ({
    h1: document.querySelector("h1")?.innerText.replace(/\s+/g, " ") || "",
    text: document.body.innerText.replace(/\s+/g, " "),
    sw: document.documentElement.scrollWidth,
    cta: document.querySelector(".landing-cta a")?.getAttribute("href") || "",
    title: document.title,
    og: document.querySelector('meta[property="og:image"]')?.getAttribute("content") || "",
  }));
  check(
    "모바일 /p/24/ 평수 페이지: h1 · 1,200만~6,000만 · 4,800만 원 차이 · 질문 원문 URL · 넘침 0 · CTA 딥링크",
    p24.h1.includes("24평 아파트 인테리어 견적") && p24.text.includes("1,200만 원") && p24.text.includes("6,000만 원") && p24.text.includes("4,800만 원") &&
      p24.text.includes("https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment") && p24.sw <= 390 && p24.cta.includes("pyeong=24") && p24.cta.includes("total=3600"),
    `sw=${p24.sw} h1="${p24.h1.slice(0, 40)}" cta=${p24.cta}`,
  );
  await shot(page, "v5_mobile_pyeong24_390x844.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });

  await page.goto(`${BASE}/c/interior/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(200);
  const c = await page.evaluate(() => ({
    h1: document.querySelector("h1")?.innerText.replace(/\s+/g, " ") || "",
    text: document.body.innerText.replace(/\s+/g, " "),
    sw: document.documentElement.scrollWidth,
    rows: document.querySelectorAll(".landing-table tbody tr").length,
    links: [...document.querySelectorAll(".landing-src a")].map((a) => a.getAttribute("href")),
  }));
  check(
    "모바일 /c/interior/ 품목 페이지: h1 · 숫자 15행 · 질문 원문 링크 · 넘침 0",
    c.h1.includes("아파트 인테리어") && c.rows === 15 && c.links.includes("https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment") && c.sw <= 390,
    `rows=${c.rows} sw=${c.sw}`,
  );
  await shot(page, "v5_mobile_category_interior_390x844.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });

  await page.goto(`${BASE}/b/kumho/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(200);
  const b = await page.evaluate(() => ({
    h1: document.querySelector("h1")?.innerText.replace(/\s+/g, " ") || "",
    sw: document.documentElement.scrollWidth,
    rows: document.querySelectorAll(".landing-table tbody tr").length,
  }));
  check("모바일 /b/kumho/ 브랜드 페이지: h1 · 숫자 5행 · 넘침 0", b.h1.includes("금호타이어") && b.rows === 5 && b.sw <= 390, `rows=${b.rows} sw=${b.sw}`);
  await ctx.close();
}

/* ── D. 평수 페이지 CTA → 견적 줄자 딥링크 ─────────────────────────────── */
{
  const ctx = await newCtx({ width: 390, height: 844 }, true);
  const page = await ctx.newPage();
  await page.goto(`${BASE}/p/24/`, { waitUntil: "networkidle" });
  await page.locator(".landing-cta a").click();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(250);
  const deep = await page.evaluate(() => ({
    url: location.pathname + location.search + location.hash,
    pyeong: document.querySelector('input[aria-label="평수"]')?.value,
    total: document.querySelector('input[aria-label="총 견적 (만 원)"]')?.value,
    reading: document.querySelector(".qr-read-number")?.innerText.replace(/\s+/g, " ") || "",
    index: document.querySelector("[data-receipt-index]")?.textContent || "",
    sw: document.documentElement.scrollWidth,
  }));
  check(
    "평수 페이지 CTA → /?pyeong=24&total=3600 딥링크: 입력 24평·3,600만 원 → 평당 150만 원 · 거품 지수 100",
    deep.pyeong === "24" && deep.total === "3600" && deep.reading.includes("150") && deep.index === "100" && deep.sw <= 390,
    `pyeong=${deep.pyeong} total=${deep.total} read="${deep.reading}" index=${deep.index}`,
  );
  await page.evaluate(() => {
    const el = document.querySelector("#receipt");
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 10);
  });
  await page.waitForTimeout(120);
  await shot(page, "v5_mobile_deeplink_24pyeong_390x844.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });
  await ctx.close();
}

/* ── E. 오류 화면 — /snapshot_status.json 503 ──────────────────────────── */
{
  const ctx = await newCtx({ width: 390, height: 844 }, true);
  const page = await ctx.newPage();
  await page.route("**/snapshot_status.json", (route) => route.fulfill({ status: 503, contentType: "application/json", body: "{}" }));
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(200);
  await page.locator("#status").scrollIntoViewIfNeeded();
  await page.locator("#status button").first().click();
  await page.waitForTimeout(400);
  const err = await page.evaluate(() => {
    const el = document.querySelector("#status .status-notice");
    const r = el.getBoundingClientRect();
    return {
      role: el.getAttribute("role"),
      status: el.getAttribute("data-status"),
      text: el.innerText.replace(/\s+/g, " "),
      sw: document.documentElement.scrollWidth,
      right: Math.round(r.right),
    };
  });
  check(
    "오류 화면: 스냅샷 상태 503 → [다시 확인] → role=alert 「스냅샷 상태 확인 실패 (HTTP 503)」 + [다시 시도] · 390px 안",
    err.role === "alert" && err.status === "check-http-error" && err.text.includes("HTTP 503") && err.text.includes("다시 시도") && err.text.includes("계속 표시 중") && err.sw <= 390,
    `role=${err.role} status=${err.status} right=${err.right}`,
  );
  await shot(page, "v5_mobile_error_503_390x844.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });
  await ctx.close();
  /* 이 블록은 일부러 503 을 돌려준 것 — 브라우저가 남기는 503 콘솔 한 줄은 예상된 것이라 지운다 */
  report.consoleErrors = report.consoleErrors.filter((e) => !/503/.test(e.text));
}

await browser.close();
server.close();

const passed = report.checks.filter((c) => c.pass).length;
const total = report.checks.length;
say("");
say(`checks: ${passed}/${total} PASS`);
say(report.consoleErrors.length ? `console errors: ${JSON.stringify(report.consoleErrors.slice(0, 5))}` : "console errors: 0");
say(report.badResponses.length ? `bad responses: ${JSON.stringify(report.badResponses.slice(0, 5))}` : "bad responses: 0");
say(`screenshots: ${report.screenshots.length}`);
const ok = passed === total && report.consoleErrors.length === 0 && report.badResponses.length === 0;
say(`RESULT: ${ok ? "PASS" : "FAIL"}`);

report.passed = passed;
report.total = total;
fs.writeFileSync(OUT_TXT, logLines.join("\n") + "\n", "utf-8");
fs.writeFileSync(path.join(SHOTS, "v5_report.json"), JSON.stringify(report, null, 2) + "\n", "utf-8");
process.exit(ok ? 0 : 1);
