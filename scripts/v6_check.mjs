#!/usr/bin/env node
/**
 * v6 (2027-01-02) UI·정적 페이지 검증 — 「평당가 역산 견적 영수증」 + 「누락 공정 감지기」 + 런타임 API 배지
 *
 * 로컬 정적 export(out/)를 127.0.0.1 HTTP 로 띄우고 Playwright(chrome-headless-shell)로 확인한다 — 외부 네트워크 0.
 *
 *   A) 정적 HTML(파일): v6 개별 페이지 12개 — 평수 /py/{7} · 공정 /scope/{5}
 *      각각 고유 <title> · <meta name="description"> · og:image(/og/py|scope/…) · canonical · h1 1개 · noindex 없음.
 *      OG 이미지 13장(og.png 포함, 1200×630 PNG) · sitemap 131 URL · 홈 첫 HTML 링크(/py/24/ · /scope/kitchen/ …).
 *   B) 모바일 390×844 (DPR 2):
 *      첫 화면 above the fold — 제목 「평당가 역산 견적 영수증」 · 평수/총 견적 입력 · 역산 영수증(.rv) ·
 *      누락 공정 5칩(.rv-chips) · [카톡 한 줄 복사] · [내 견적 저장] bottom ≤ 844 · 가로 넘침 0.
 *      누락 공정 칩 탭(철거 → 4/5 · 방수·보양·전기증설·폐기물 → 5/5 포함 확인) · 미확인 문구 · 한 줄 복사 토스트.
 *      평수·총액 변경(32평 4,800만 → 평당 150만 · 차이 0) · 0평 alert · 구간 밖 no-tier status.
 *      내 견적 비교 보관함: 최대 5곳 저장(6번째 안내 오류) · 기준 시점(첫 저장) 대비 가격 변화 행 · localStorage 유지.
 *      런타임 API 배지: 「스냅샷(2026-12-27)」 (로컬 정적 빌드 — 직접 호출은 응답 읽기 불가 → 폴백) · [지금 갱신].
 *      스크린샷: v6_mobile_fold_390x844.png · v6_mobile_reverse_receipt_390x844.png · v6_mobile_missing_process_390x844.png
 *               v6_mobile_py24_390x844.png · v6_mobile_scope_kitchen_390x844.png · v6_mobile_pyeong24_390x844.png
 *   C) 데스크톱 1280×800: above the fold(제목·역산 영수증·행동) · 스크린샷 v6_desktop_fold_1280x800.png · v6_desktop_full.png
 *   D) 콘솔 오류: 앱 오류 0 (GenRank 공개 API 직접 호출의 401 네트워크 로그는 예상된 프로브로 따로 기록) · 4xx/5xx 리소스 0.
 *
 * 실행: CHROME_BIN=... LD_LIBRARY_PATH=... node scripts/v6_check.mjs
 * 출력: docs/v6_ui_output.txt · docs/screenshots/v6_report.json · docs/screenshots/v6_*.png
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
const OUT_TXT = path.join(ROOT, "docs", "v6_ui_output.txt");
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
const BASE = `http://127.0.0.1:${server.address().port}`;

const report = { base: BASE, checks: [], screenshots: [], consoleErrors: [], probeConsoleNotes: [], badResponses: [] };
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
function pngSize(file) {
  try {
    const b = fs.readFileSync(file);
    if (b.length < 24 || b.toString("ascii", 1, 4) !== "PNG") return null;
    return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  } catch {
    return null;
  }
}

/* ── A. 정적 HTML · 메타데이터 (브라우저 없이 파일에서) ─────────────────── */
const PY_PYEONGS = [10, 15, 20, 24, 30, 32, 34];
const SCOPES = ["kitchen", "bath", "wallpaper", "flooring", "full"];
const PAGES = [
  ...PY_PYEONGS.map((n) => ({ path: `/py/${n}/`, og: `/og/py/${n}.png`, kind: "py" })),
  ...SCOPES.map((s) => ({ path: `/scope/${s}/`, og: `/og/scope/${s}.png`, kind: "scope" })),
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
    "v6 개별 정적 페이지 12개(/py 7 · /scope 5) 모두 존재 · h1 1개 · noindex 없음",
    metas.every((x) => x.html.length > 5000 && x.m.h1 === 1 && !/noindex/i.test(x.html)),
    `pages=${metas.length}`,
  );
  check(
    "v6 페이지마다 고유 <title> 12/12 · 고유 <meta description> 12/12",
    new Set(metas.map((x) => x.m.title)).size === 12 && new Set(metas.map((x) => x.m.desc)).size === 12,
    `titles=${new Set(metas.map((x) => x.m.title)).size}`,
  );
  check(
    "v6 페이지마다 고유 og:image(/og/py/{n}.png · /og/scope/{slug}.png) · canonical 자기 주소",
    metas.every((x) => x.m.og.endsWith(x.p.og) && x.m.canonical.endsWith(x.p.path)),
  );
  check(
    "v6 평수 페이지 /py/24/: 평당가 역산 · 1,200만~6,000만 · 4,800만 차이 · 누락 공정 5종 · 질문 원문 URL · 측정 주",
    (() => {
      const h = readPage("/py/24/");
      return (
        h.includes("24평 인테리어 견적") &&
        h.includes("평당가 역산 견적 영수증") &&
        h.includes("1,200만 원") &&
        h.includes("6,000만 원") &&
        h.includes("4,800만 원") &&
        h.includes("철거") &&
        h.includes("방수") &&
        h.includes("보양") &&
        h.includes("전기증설") &&
        h.includes("폐기물") &&
        h.includes("https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment") &&
        h.includes("2026-12-27")
      );
    })(),
  );
  check(
    "v6 공정 페이지 /scope/kitchen/ · /scope/bath/: 누락 공정 · '전체 시공 기준' 정직 표기 · 표준계약서 체크 · 질문 원문 URL",
    (() => {
      const k = readPage("/scope/kitchen/");
      const b = readPage("/scope/bath/");
      return (
        k.includes("주방 인테리어 견적") &&
        k.includes("누락 공정") &&
        k.includes("전체 시공") &&
        k.includes("표준계약서") &&
        k.includes("ftc.go.kr") &&
        k.includes("kca.go.kr") &&
        k.includes("https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment") &&
        b.includes("욕실 인테리어 견적") &&
        b.includes("방수") &&
        b.includes("하자담보")
      );
    })(),
  );
  check("v6 페이지별 제목에 페이지 주제가 들어간다(주방/욕실/도배·벽지/마루·바닥/전체 올수리)", ["kitchen", "bath", "wallpaper", "flooring", "full"].every((s, i) => {
    const ko = ["주방", "욕실", "도배·벽지", "마루·바닥", "전체 올수리"][i];
    return metaOf(readPage(`/scope/${s}/`)).title.includes(ko);
  }));

  const ogFiles = [
    "public/og.png",
    ...PY_PYEONGS.map((n) => `public/og/py/${n}.png`),
    ...SCOPES.map((s) => `public/og/scope/${s}.png`),
  ];
  const ogOk = ogFiles.every((f) => {
    const sz = pngSize(path.join(ROOT, f));
    return sz && sz.w === 1200 && sz.h === 630;
  });
  check("OG 이미지 13장(첫 화면 og.png + /py 7 + /scope 5) PNG 1200×630 실제 파일", ogOk, `files=${ogFiles.length}`);

  const sm = fs.readFileSync(path.join(OUT, "sitemap.xml"), "utf-8");
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  check(
    "sitemap.xml 131 URL — /py/ 7 · /scope/ 5 · /p/ 7 · /c/ 6 · /b/ 4 · /t/ 86 · /q/ 7 · 사례 6 · 홈/방법론/my",
    locs.length === 131 &&
      locs.filter((u) => u.includes("/py/")).length === 7 &&
      locs.filter((u) => u.includes("/scope/")).length === 5 &&
      locs.filter((u) => u.includes("/p/")).length === 7 &&
      locs.filter((u) => u.includes("/c/")).length === 6 &&
      locs.filter((u) => u.includes("/b/")).length === 4 &&
      locs.filter((u) => u.includes("/t/clm_")).length === 86,
    `total=${locs.length} py=${locs.filter((u) => u.includes("/py/")).length} scope=${locs.filter((u) => u.includes("/scope/")).length}`,
  );

  const home = fs
    .readFileSync(path.join(OUT, "index.html"), "utf-8")
    .replace(/<!-- -->/g, "")
    .replace(/&amp;/g, "&");
  check(
    "홈 첫 HTML — 제목 「평당가 역산 견적 영수증」 · 누락 공정 5종 · 실시간/스냅샷 배지 · 두 버튼",
    home.includes("평당가 역산 견적 영수증") &&
      home.includes("누락 공정 감지기") &&
      home.includes("철거") &&
      home.includes("방수") &&
      home.includes("보양") &&
      home.includes("전기증설") &&
      home.includes("폐기물") &&
      home.includes("실시간") &&
      home.includes("스냅샷(2026-12-27)") &&
      home.includes("카톡 한 줄 복사") &&
      home.includes("내 견적 저장"),
  );
  check(
    "홈 첫 HTML — 런타임 공개 API 경로·문서·릴레이 env·스냅샷 폴백 안내",
    home.includes("https://www.genrank.com/api/v2/questions/home-remodeling-transactional-apartment/results?language=ko&week=2026-12-27") &&
      home.includes("NEXT_PUBLIC_GENRANK_RELAY") &&
      home.includes("실시간") &&
      home.includes("스냅샷") &&
      home.includes("docs.md"),
  );
  check(
    "홈 첫 HTML — GenRank 질문 원문 전체 URL·측정 주·개별 페이지 링크(/py/24/ · /p/24/ · /scope/kitchen/ · /c/interior/ · /b/kumho/)",
    home.includes("https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment") &&
      home.includes("GenRank.com 질문 원문:") &&
      home.includes("측정 주 2026-12-27") &&
      /href="[^"]*\/py\/24\/"/.test(home) &&
      /href="[^"]*\/p\/24\/"/.test(home) &&
      /href="[^"]*\/scope\/kitchen\/"/.test(home) &&
      /href="[^"]*\/c\/interior\/"/.test(home) &&
      /href="[^"]*\/b\/kumho\/"/.test(home) &&
      home.includes("답장 직전 30초"),
  );
  check("홈 첫 HTML — 「기준 시점 대비」 보관함 문구·최대 5곳·공정위 표준계약서·소비자원 링크", home.includes("기준 시점") && home.includes("5곳") && home.includes("ftc.go.kr") && home.includes("kca.go.kr"));
}

/* ── B. 모바일 390×844 ─────────────────────────────────────────────────── */
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, args: ["--no-sandbox", "--disable-gpu"] });
const isProbeLog = (t) => /genrank\.com/.test(t) || /status of 401/.test(t) || /ERR_FAILED/.test(t);

{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "ko-KR", isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    if (isProbeLog(m.text())) report.probeConsoleNotes.push({ url: page.url(), text: m.text() });
    else report.consoleErrors.push({ url: page.url(), text: m.text() });
  });
  page.on("pageerror", (e) => report.consoleErrors.push({ url: page.url(), text: String(e) }));
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().startsWith(BASE)) report.badResponses.push({ url: r.url(), status: r.status() });
  });

  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(600);

  const fold = await page.evaluate(() => {
    const rect = (sel) => {
      const e = document.querySelector(sel);
      if (!e) return null;
      const b = e.getBoundingClientRect();
      return { top: Math.round(b.top + scrollY), bottom: Math.round(b.bottom + scrollY), h: Math.round(b.height), w: Math.round(b.width) };
    };
    return {
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth,
      title: rect(".qr-title"),
      inputs: rect(".qr-inputs"),
      rv: rect(".rv"),
      rvChips: rect(".rv-chips"),
      actions: rect(".qr-actions"),
      kakao: rect('[data-action="copy-kakao"]'),
      save: rect('[data-action="save-quote"]'),
      h1: document.querySelector("h1")?.textContent?.trim() || "",
      liveState: document.querySelector(".livebar")?.getAttribute("data-live-state"),
      badge: document.querySelector(".livebar-badge")?.textContent?.trim() || "",
      chipCount: document.querySelectorAll(".rv-chip").length,
      reading: document.querySelector("[data-reading]")?.getAttribute("data-reading") || "",
    };
  });
  check("모바일 390 첫 화면: h1 「평당가 역산 견적 영수증」 · 가로 넘침 0", fold.h1 === "평당가 역산 견적 영수증" && fold.sw <= 390, `h1=${fold.h1} sw=${fold.sw}`);
  check(
    "모바일 390 above the fold — 입력·역산 영수증·누락 공정 5칩·[카톡 한 줄 복사]·[내 견적 저장] 이 844px 안",
    fold.inputs && fold.rv && fold.actions && fold.actions.bottom <= 844 && fold.inputs.top < fold.rv.top && fold.rv.top < fold.actions.top,
    `inputs.top=${fold.inputs?.top} rv.bottom=${fold.rv?.bottom} actions.bottom=${fold.actions?.bottom}`,
  );
  check("모바일 390 누락 공정 칩 5개(철거·방수·보양·전기증설·폐기물)", fold.chipCount === 5, `chips=${fold.chipCount}`);
  check(
    "모바일 390 런타임 API 배지 — 기본 표시 「스냅샷(2026-12-27)」 (직접 호출 응답 읽기 불가 → 폴백)",
    fold.liveState === "snapshot" && fold.badge === "스냅샷(2026-12-27)",
    `state=${fold.liveState} badge=${fold.badge}`,
  );
  check("모바일 390 기본값 24평·3,000만 원 → 평당 125만 원(1,250,000원/평)", fold.reading === "1250000" && fold.reading === "1250000", fold.reading);
  await shot(page, "v6_mobile_fold_390x844.png");

  // 역산 영수증 텍스트
  const rvText = await page.locator(".rv").innerText();
  check(
    "역산 영수증 — 하한 최저 1,200만 · 하한 중앙값 3,600만 · 상한 최고 6,000만 원 이상 · −600만 원 · 지수 83",
    rvText.includes("1,200만 원") && rvText.includes("3,600만 원") && rvText.includes("6,000만 원 이상") && rvText.includes("−600만 원") && rvText.includes("83"),
    rvText.slice(0, 80).replace(/\n/g, " "),
  );
  check("역산 영수증에 공정위 표준계약서·소비자원 링크가 있다", (await page.locator('.rv-basis a[href*="ftc.go.kr"]').count()) === 1 && (await page.locator('.rv-basis a[href*="kca.go.kr"]').count()) === 1);

  // 누락 공정 감지기 — 하나씩 탭
  const status0 = await page.locator("[data-missing-status]").innerText();
  await page.locator('[data-process="demolition"]').click();
  const status1 = await page.locator("[data-missing-status]").innerText();
  const count1 = await page.locator("[data-missing-count]").innerText();
  check(
    "누락 공정 감지 — 기본 '미확인 5공정' → 철거 탭 후 '미확인 4공정: 방수·보양·전기증설·폐기물' · 1/5 포함 확인",
    status0.includes("미확인 5공정") && status1.includes("미확인 4공정") && status1.includes("방수·보양·전기증설·폐기물") && count1.trim() === "1/5 포함 확인" && (await page.locator('[data-process="demolition"]').getAttribute("aria-pressed")) === "true",
    count1.trim(),
  );
  await page.locator('[data-action="copy-missing-processes"]').click();
  await page.waitForTimeout(200);
  const toast1 = await page.locator(".qr-toast").innerText();
  const note1 = await page.locator("[data-missing-copy-note]").innerText();
  check("누락 공정 확인 한 줄 복사 — 토스트·상태 문구 표시", toast1.includes("누락 공정 확인 한 줄을 복사") && note1.includes("복사"), toast1.slice(0, 30));

  for (const id of ["waterproof", "protection", "electrical", "waste"]) await page.locator(`[data-process="${id}"]`).click();
  const statusAll = await page.locator("[data-missing-status]").innerText();
  const countAll = await page.locator("[data-missing-count]").innerText();
  check("누락 공정 5개 모두 탭 → '5공정 모두 견적서에 포함 확인' · 5/5 포함 확인", statusAll.includes("5공정 모두 견적서에 포함 확인") && countAll.trim() === "5/5 포함 확인", countAll.trim());
  await shot(page, "v6_mobile_reverse_receipt_390x844.png");
  await page.locator(".rv").scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  await shot(page, "v6_mobile_missing_process_390x844.png");
  for (const id of ["demolition", "waterproof", "protection", "electrical", "waste"]) await page.locator(`[data-process="${id}"]`).click();

  // 입력 변경
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await page.locator('input[aria-label="평수"]').fill("32");
  await page.locator('input[aria-label="총 견적 (만 원)"]').fill("4800");
  await page.waitForTimeout(150);
  const read32 = await page.locator("[data-reading]").getAttribute("data-reading");
  const rv32 = await page.locator(".rv").innerText();
  check("32평 4,800만 원 → 평당 150만 원(1,500,000원/평) · 하한 중앙값과 같아 차이 0만 원", read32 === "1500000" && rv32.includes("0만 원") && rv32.includes("같음"), `${read32} · ${rv32.split("\n").slice(-1)[0]}`);
  check("32평 기준 역산 — 하한 중앙값 4,800만 · 상한 최고 8,000만 원 이상", rv32.includes("4,800만 원") && rv32.includes("8,000만 원 이상"));

  await page.locator('input[aria-label="평수"]').fill("0");
  await page.waitForTimeout(120);
  const invalid = page.locator('[data-notice="ruler-invalid"]');
  check("0평 입력 → role=alert 빈 입력 알림(ruler-invalid)", (await invalid.count()) === 1 && (await invalid.getAttribute("role")) === "alert", await invalid.innerText().catch(() => ""));
  await page.locator('input[aria-label="평수"]').fill("24");
  await page.locator('input[aria-label="총 견적 (만 원)"]').fill("600");
  await page.waitForTimeout(120);
  const noTier = page.locator('[data-notice="ruler-no-tier"]');
  check("구간 밖(24평 600만 = 평당 25만) → role=status no-tier 알림", (await noTier.count()) === 1 && (await noTier.getAttribute("role")) === "status");

  // 내 견적 비교 보관함 — 최대 5곳 · 기준 시점 대비 가격 변화
  await ctx.clearCookies();
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const saveQuote = async (name, pyeong, total) => {
    await page.locator('input[aria-label="업체 이름 (선택)"]').fill(name);
    await page.locator('input[aria-label="평수"]').fill(String(pyeong));
    await page.locator('input[aria-label="총 견적 (만 원)"]').fill(String(total));
    await page.locator('[data-action="save-quote"]').click();
    await page.waitForTimeout(80);
  };
  await page.locator(".qr-adv > summary").click();
  await saveQuote("A업체", 24, 3000);
  await saveQuote("B업체", 24, 3600);
  await saveQuote("C업체", 24, 2520);
  await saveQuote("D업체", 24, 3240);
  await saveQuote("E업체", 24, 2760);
  const savedLabel = await page.locator("[data-saved-count-label]").innerText();
  await saveQuote("F업체", 24, 3000);
  const saveNote = await page.locator("[data-save-status]").innerText();
  check("보관함 최대 5곳 저장 — 5/5 저장 후 6번째는 '최대 5곳' 안내 오류", savedLabel.trim() === "5/5곳 저장" && saveNote.includes("최대 5곳"), `${savedLabel.trim()} · ${saveNote}`);
  const deltaRow = await page.locator('[data-cmp-row="baseline-delta"]').innerText();
  const baseNote = await page.locator("[data-baseline-note]").innerText();
  check(
    "기준 시점 대비 가격 변화 — 첫 저장 A업체가 '기준', B업체(+25만/평·+20%)·C업체(−20만/평·−16%) 변화 표시",
    deltaRow.includes("기준") && deltaRow.includes("+25만/평") && deltaRow.includes("(+20%)") && deltaRow.includes("−20만/평") && deltaRow.includes("(−16%)") && baseNote.includes("기준 시점 = 첫 저장 견적 A업체"),
    deltaRow.replace(/\n/g, " | ").slice(0, 90),
  );
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const persisted = await page.locator("[data-saved-count]").getAttribute("data-saved-count");
  check("새로고침 뒤에도 보관함 5곳 유지(localStorage)", persisted === "5", `saved=${persisted}`);

  // 아래쪽 섹션(상세 영수증·X-ray) 스크린샷 · 가로 넘침
  await page.locator("#ai-xray").scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  const swBottom = await page.evaluate(() => document.documentElement.scrollWidth);
  check("모바일 390 끝까지 스크롤 후 가로 넘침 0", swBottom <= 390, `scrollWidth=${swBottom}`);
  await ctx.close();
}

/* ── C. 데스크톱 1280×800 ──────────────────────────────────────────────── */
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "ko-KR" });
  const page = await ctx.newPage();
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    if (isProbeLog(m.text())) report.probeConsoleNotes.push({ url: page.url(), text: m.text() });
    else report.consoleErrors.push({ url: page.url(), text: m.text() });
  });
  page.on("pageerror", (e) => report.consoleErrors.push({ url: page.url(), text: String(e) }));
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().startsWith(BASE)) report.badResponses.push({ url: r.url(), status: r.status() });
  });
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  const fold = await page.evaluate(() => {
    const rect = (sel) => {
      const e = document.querySelector(sel);
      if (!e) return null;
      const b = e.getBoundingClientRect();
      return { top: Math.round(b.top + scrollY), bottom: Math.round(b.bottom + scrollY) };
    };
    return { title: rect(".qr-title"), rv: rect(".rv"), actions: rect(".qr-actions"), sw: document.documentElement.scrollWidth };
  });
  check("데스크톱 1280 첫 화면: 제목·역산 영수증·행동 버튼이 800px 안 · 가로 넘침 0", fold.title && fold.rv && fold.actions && fold.actions.bottom <= 800 && fold.sw <= 1280, `rv.bottom=${fold.rv?.bottom} actions.bottom=${fold.actions?.bottom}`);
  await shot(page, "v6_desktop_fold_1280x800.png");
  await shot(page, "v6_desktop_full.png", { fullPage: true });
  const body = await page.locator("body").innerText();
  check(
    "데스크톱 본문 — 상세 진단 영수증 · 정중한 네고 1줄 · AI 6곳 X-ray · 확인 질문 5개 · 비교 보관함",
    body.includes("견적 진단 영수증") && body.includes("사장님께 보낼 정중한 네고 1줄") && body.includes("AI 6곳 견적 편차 X-ray") && body.includes("업체에 보낼 확인 질문 5개") && body.includes("내 견적 비교 보관함"),
  );
  await ctx.close();
}

/* ── D. 개별 페이지 모바일 390 캡처 · 확인 ─────────────────────────────── */
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "ko-KR", isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => report.consoleErrors.push({ url: page.url(), text: String(e) }));
  for (const [route, name, needle] of [
    ["/py/24/", "v6_mobile_py24_390x844.png", "24평 인테리어 견적"],
    ["/scope/kitchen/", "v6_mobile_scope_kitchen_390x844.png", "주방 인테리어 견적"],
    ["/p/24/", "v6_mobile_pyeong24_390x844.png", "24평 아파트 인테리어 견적"],
  ]) {
    await page.goto(BASE + route, { waitUntil: "networkidle" });
    await page.waitForTimeout(250);
    const info = await page.evaluate(() => ({ h1: document.querySelector("h1")?.textContent || "", sw: document.documentElement.scrollWidth }));
    check(`모바일 390 ${route} — h1 · 가로 넘침 0 · 캡처`, info.h1.includes(needle) && info.sw <= 390, `sw=${info.sw}`);
    await shot(page, name);
  }
  // 평수 페이지 CTA → 첫 화면 역산 영수증 딥링크
  await page.goto(BASE + "/py/24/", { waitUntil: "networkidle" });
  await page.locator(".landing-cta a").first().click();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
  const deep = await page.evaluate(() => ({
    reading: document.querySelector("[data-reading]")?.getAttribute("data-reading") || "",
    rv: document.querySelector(".rv")?.textContent || "",
    badge: document.querySelector(".livebar-badge")?.textContent?.trim() || "",
  }));
  check("평수 페이지 CTA → 첫 화면 딥링크(?pyeong=24&total=3600) → 평당 150만 원 · 하한 중앙값과 같음 · 배지 유지", deep.reading === "1500000" && deep.rv.includes("같음") && deep.badge === "스냅샷(2026-12-27)", deep.reading);
  await ctx.close();
}

await browser.close();
server.close();

report.done = true;
fs.writeFileSync(OUT_TXT, logLines.join("\n") + "\n", "utf-8");
fs.writeFileSync(path.join(SHOTS, "v6_report.json"), JSON.stringify(report, null, 2), "utf-8");

const passed = report.checks.filter((c) => c.pass).length;
const total = report.checks.length;
say(`\n${passed}/${total} checks PASS · screenshots ${report.screenshots.length} · app console errors ${report.consoleErrors.length} · expected GenRank probe logs ${report.probeConsoleNotes.length} · bad responses ${report.badResponses.length}`);
const ok = passed === total && report.consoleErrors.length === 0 && report.badResponses.length === 0;
if (!ok) {
  say("V6 UI CHECK: FAIL");
  fs.writeFileSync(OUT_TXT, logLines.join("\n") + "\n", "utf-8");
  process.exit(1);
}
say("V6 UI CHECK: PASS");
fs.writeFileSync(OUT_TXT, logLines.join("\n") + "\n", "utf-8");
