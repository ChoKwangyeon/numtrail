#!/usr/bin/env node
/**
 * v3 「인테리어 견적 줄자」 UI 검증 (2026-12-30 · 첫 화면 대개편)
 *
 * 로컬 정적 export(out/)를 127.0.0.1 HTTP 로 띄우고 Playwright(chrome-headless-shell)로 실제 화면을 확인한다 — 외부 네트워크 0.
 *
 *   A) 첫 화면(above the fold) — PC 1280×800 · 모바일 390×844
 *      1) 한 줄 제목 「같은 원이라도, 같은 기준일까?」 2) 평수·총액·비교 숫자 입력 3) 평당가·줄자·발견 4) 카톡 복사·내 견적 저장 버튼이
 *      첫 화면 안(bottom ≤ 800 / ≤ 844)에 들어오는지 bounding box 로 실측한다.
 *   B) 작동 — 32평 전환 · AI 필터 · 0평 alert · 구간 밖(no-tier) status · 카톡 한 줄 클립보드 · 질문 체크 복사 ·
 *      내 견적 저장 2곳 → 비교표·차액 · 새로고침 뒤 유지(localStorage) · 불러오기·삭제
 *   C) 데이터 옆 GenRank.com ↗ 링크 · 꼬리표 링크 · 측정 주 표기
 *   D) 접힌 보조 도구(#pair · #editor · #analysis) · SnapshotStatus(#status) 정상/HTTP 503 오류 알림
 *   E) 모바일 390 가로 넘침 0 · 콘솔 오류 0 · 4xx/5xx 리소스 0
 *
 * 실행: CHROME_BIN=... LD_LIBRARY_PATH=... node scripts/v3_check.mjs
 * 출력: docs/v3_ui_output.txt · docs/screenshots/v3_report.json · docs/screenshots/v3_*.png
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
const OUT_TXT = path.join(ROOT, "docs", "v3_ui_output.txt");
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
let expect503 = false;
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

const executablePath = process.env.CHROME_BIN;
if (!executablePath) throw new Error("CHROME_BIN is required");
const browser = await chromium.launch({
  executablePath,
  args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--font-render-hinting=none"],
});

async function newCtx(viewport, mobile = false) {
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
      if (expect503 && m.text().includes("503")) return; // 의도한 SnapshotStatus 오류 응답 테스트
      report.consoleErrors.push({ url: p.url(), text: m.text() });
    });
    p.on("pageerror", (e) => report.consoleErrors.push({ url: p.url(), text: String(e) }));
    p.on("response", (r) => {
      if (r.status() >= 400 && !/snapshot_status\.json/.test(r.url())) report.badResponses.push({ url: r.url(), status: r.status() });
    });
  });
  return ctx;
}

async function box(page, sel) {
  return page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { top: Math.round(b.top + window.scrollY), bottom: Math.round(b.bottom + window.scrollY), h: Math.round(b.height) };
  }, sel);
}

/* ── A·B·C·D: 데스크톱 1280×800 ─────────────────────────────────────────── */
{
  const ctx = await newCtx({ width: 1280, height: 800 });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });

  const firstHtml = (await (await fetch(BASE + "/")).text()).replace(/<!-- -->/g, "");
  check(
    "첫 HTML(서버 렌더): 한 줄 제목 · 평당 125만 원 · Claude 고급형 / Gemini 기본형·가성비 · 1,680만 원 · 13/13 · GenRank.com · 측정 주",
    firstHtml.includes("같은 원이라도, 같은 기준일까?") &&
      firstHtml.includes("125") &&
      firstHtml.includes("고급형") &&
      firstHtml.includes("기본형/가성비") &&
      firstHtml.includes("1,680만 원") &&
      firstHtml.includes("13/13") &&
      firstHtml.includes("GenRank.com") &&
      firstHtml.includes("2026-12-27"),
  );
  check(
    "첫 HTML 에 <h1> 은 견적 줄자 제목 1개뿐 (교열기 제목은 h2 로 내림)",
    (firstHtml.match(/<h1[\s>]/g) || []).length === 1 && firstHtml.includes("같은 원이라도, 같은 기준일까?") && firstHtml.includes("<h2 class=\"editor-lead-title\">"),
  );

  const b = {
    h1: await box(page, ".qr-title"),
    pyeong: await box(page, 'input[aria-label="평수"]'),
    total: await box(page, 'input[aria-label="총 견적 (만 원)"]'),
    ai: await box(page, 'select[aria-label="비교할 AI 표"]'),
    read: await box(page, ".qr-read-number"),
    ruler: await box(page, ".qr-ruler"),
    finding: await box(page, '[data-finding="label-flip"]'),
    kakao: await box(page, '[data-action="copy-kakao"]'),
    save: await box(page, '[data-action="save-quote"]'),
  };
  const foldOk = Object.values(b).every((x) => x && x.top >= 0 && x.bottom <= 800);
  check(
    "PC 1280×800 첫 화면(above the fold): 제목·평수·총액·비교 숫자·평당가·줄자·발견·카톡 복사·내 견적 저장 모두 bottom ≤ 800",
    foldOk,
    `title ${b.h1?.bottom} · pyeong ${b.pyeong?.bottom} · total ${b.total?.bottom} · ai ${b.ai?.bottom} · read ${b.read?.bottom} · ruler ${b.ruler?.bottom} · finding ${b.finding?.bottom} · kakao ${b.kakao?.bottom} · save ${b.save?.bottom}`,
  );
  await shot(page, "v3_01_desktop_fold_1280x800.png", { clip: { x: 0, y: 0, width: 1280, height: 800 } });

  const readText = await page.locator(".qr-read").innerText();
  const flipText = await page.locator('[data-finding="label-flip"]').innerText();
  const sameWord = await page.locator('[data-finding="same-word-gap"]').innerText();
  const rangeGap = await page.locator('[data-finding="range-gap"]').innerText();
  check(
    "기본값 24평·3,000만 원 → 평당 125만 원 (1,250,000원/평) · 같은 금액 다른 등급 이름 · 같은 '기본형' 1,680만 원 차이 · 4,800만 원 차이",
    readText.includes("125") && readText.includes("1,250,000원/평") && flipText.includes("고급형") && flipText.includes("기본형/가성비") && sameWord.includes("1,680만 원 차이") && rangeGap.includes("4,800만 원 차이"),
  );
  const hits = page.locator(".qr-hit.is-hit");
  check("줄자 적중 2곳: Claude 고급형 · Gemini 기본형/가성비 (나머지 2곳은 가장 가까운 구간)", (await hits.count()) === 2 && (await page.locator(".qr-hit.is-near").count()) === 2);
  const hitLinks = await page.locator(".qr-hit.is-hit a.genrank-link").evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  const tailLinks = await page.locator(".qr-hit.is-hit a[href^='/t/']").evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  const sourceLink = await page.locator(".qr-finding-source a.genrank-link").getAttribute("href");
  check(
    "데이터 옆 GenRank.com ↗ 원문 링크(질문 URL) + 꼬리표(/t/…) 링크 · 측정 주 표기",
    hitLinks.length === 2 && hitLinks.every((h) => h === "https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment") && tailLinks.length === 2 && tailLinks.every((h) => /^\/t\/clm_[0-9a-f]{12}\/$/.test(h)) && sourceLink === "https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment" && (await page.locator(".qr-finding-source").innerText()).includes("측정 주 2026-12-27"),
  );
  const rulerLabel = await page.locator(".qr-seg-label").allInnerTexts();
  check("줄자 검은 칸 라벨: 고급형 · 기본형/가성비", rulerLabel.includes("고급형") && rulerLabel.includes("기본형/가성비"), rulerLabel.join(" / "));

  // 32평 전환
  await page.fill('input[aria-label="평수"]', "32");
  await page.fill('input[aria-label="총 견적 (만 원)"]', "3000");
  await page.waitForFunction(() => document.querySelector("[data-reading]")?.getAttribute("data-reading") === "937500");
  const read32 = await page.locator(".qr-read").innerText();
  const hits32 = await page.locator(".qr-hit.is-hit").allInnerTexts();
  check(
    "32평·3,000만 원 → 평당 93.75만 원 · Claude 중급형 + Google 부분/실속형 적중",
    read32.includes("93.75") && hits32.some((t) => t.includes("Claude") && t.includes("중급형")) && hits32.some((t) => t.includes("Google") && t.includes("부분/실속형")),
    hits32.join(" | ").replace(/\n/g, " "),
  );
  await shot(page, "v3_02_desktop_32pyeong.png", { clip: { x: 0, y: 0, width: 1280, height: 800 } });

  // 비교 숫자(AI 표) 필터
  await page.selectOption('select[aria-label="비교할 AI 표"]', "Claude Haiku 5.5");
  await page.waitForFunction(() => document.querySelectorAll(".qr-hit").length === 1);
  check("비교 숫자 = Claude 만 고르면 적중 1곳(Claude 중급형)만 표시", (await page.locator(".qr-hit").count()) === 1 && (await page.locator(".qr-hit.is-hit").innerText()).includes("중급형"));
  await page.selectOption('select[aria-label="비교할 AI 표"]', "ALL");
  await page.fill('input[aria-label="평수"]', "24");
  await page.waitForFunction(() => document.querySelector("[data-reading]")?.getAttribute("data-reading") === "1250000");

  // 0평 → role=alert
  await page.fill('input[aria-label="평수"]', "0");
  await page.waitForSelector('[data-notice="ruler-invalid"]');
  const invalid = page.locator('[data-notice="ruler-invalid"]');
  check("0평 입력 → role=alert (data-notice=ruler-invalid) 안내", (await invalid.getAttribute("role")) === "alert" && (await invalid.innerText()).includes("0보다 큰"));

  // 구간 밖 → role=status no-tier
  await page.fill('input[aria-label="평수"]', "24");
  await page.fill('input[aria-label="총 견적 (만 원)"]', "500");
  await page.waitForSelector('[data-notice="ruler-no-tier"]');
  const noTier = page.locator('[data-notice="ruler-no-tier"]');
  check("어느 AI 구간에도 없는 평당가(24평 500만 원 → 20.8만 원) → role=status (data-notice=ruler-no-tier) + 근접 구간 안내", (await noTier.getAttribute("role")) === "status" && (await page.locator(".qr-hit.is-near").count()) === 4);

  // 기본값 복귀 → 카톡 한 줄 복사
  await page.fill('input[aria-label="총 견적 (만 원)"]', "3000");
  await page.waitForFunction(() => document.querySelector("[data-reading]")?.getAttribute("data-reading") === "1250000");
  await page.fill('input[aria-label="업체 이름 (선택)"]', "A업체");
  await page.click('[data-action="copy-kakao"]');
  const clip1 = await page.evaluate(() => navigator.clipboard.readText());
  check(
    "「카톡 한 줄 복사」 → 클립보드에 줄바꿈 없는 한 줄(업체명·24평·3,000만 원·평당 125만 원·네 가지 질문) + role=status 확인 문구",
    clip1.length > 40 && !clip1.includes("\n") && clip1.includes("A업체 24평 3,000만 원(평당 125만 원)") && clip1.includes("① 몇 월 기준") && clip1.includes("④ 부가세") && (await page.locator("[data-copy-status]").innerText()).includes("카톡 한 줄을 복사했습니다"),
    clip1.slice(0, 70) + "…",
  );

  // 확인 질문 체크 → 복사
  await page.check('[data-question="as_of"]');
  await page.check('[data-question="extras"]');
  const qBtn = page.locator('[data-action="copy-questions"]');
  const qLabel = await qBtn.innerText();
  await qBtn.click();
  const clip2 = await page.evaluate(() => navigator.clipboard.readText());
  check(
    "확인 질문 2개 체크 → 「체크한 질문 복사 (2)」 → 클립보드 2줄(몇 월 기준 · 부가세)",
    qLabel.includes("(2)") && clip2.split("\n").length === 2 && clip2.includes("몇 월 기준") && clip2.includes("부가세"),
  );

  // 내 견적 저장 ×2 → 비교표·차액
  await page.click('[data-action="save-quote"]');
  await page.waitForSelector('[data-saved-count="1"]');
  check("내 견적 저장 1건 → 비교함 1곳 저장 · localStorage 저장", (await page.locator("[data-saved-count-label]").innerText()).includes("1곳 저장") && (await page.evaluate(() => localStorage.getItem("numtrail.quotes.v3")?.includes("A업체"))) === true);

  await page.fill('input[aria-label="업체 이름 (선택)"]', "B업체");
  await page.fill('input[aria-label="총 견적 (만 원)"]', "3480");
  await page.waitForFunction(() => document.querySelector("[data-reading]")?.getAttribute("data-reading") === "1450000");
  await page.click('[data-action="save-quote"]');
  await page.waitForSelector('[data-saved-count="2"]');
  const cmpText = await page.locator(".qr-cmp").innerText();
  const gapText = await page.locator("[data-gap]").innerText();
  check(
    "2곳 저장 → 나란히 비교표(평수·총액·평당·AI 등급) + 차액 「평당 20만 원 · 24평 기준 480만 원」",
    cmpText.includes("A업체") && cmpText.includes("B업체") && cmpText.includes("145만") && cmpText.includes("고급형") && gapText.includes("평당 20만 원") && gapText.includes("480만 원"),
    gapText.replace(/\n/g, " "),
  );
  await page.locator(".qr-saved").scrollIntoViewIfNeeded();
  await shot(page, "v3_03_desktop_compare_box.png");
  await page.locator(".qr-saved").screenshot({ path: path.join(SHOTS, "v3_03b_desktop_compare_box_element.png") });
  report.screenshots.push("docs/screenshots/v3_03b_desktop_compare_box_element.png");

  // 새로고침 뒤 유지(localStorage → 재방문 이유)
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForFunction(() => document.querySelector("[data-saved-count]")?.getAttribute("data-saved-count") === "2");
  check("새로고침 뒤에도 비교함 2곳 유지(localStorage · 재방문해도 남음)", (await page.locator(".qr-cmp").innerText()).includes("A업체") && (await page.locator(".qr-cmp").innerText()).includes("B업체"));

  // 불러오기 · 삭제
  await page.locator('[data-action="load-quote"]').first().click();
  await page.waitForFunction(() => document.querySelector("[data-reading]")?.getAttribute("data-reading") === "1250000");
  check("「불러오기」 → 그 견적(24평·3,000만 원)을 입력칸으로 다시 읽어 평당 125만 원", (await page.inputValue('input[aria-label="평수"]')) === "24" && (await page.inputValue('input[aria-label="총 견적 (만 원)"]')) === "3000" && (await page.inputValue('input[aria-label="업체 이름 (선택)"]')) === "A업체");
  await page.locator('[data-action="remove-quote"]').last().click();
  await page.waitForSelector('[data-saved-count="1"]');
  check("「삭제」 → 1곳 남고 「한 곳 더 저장하면 차액을 계산해 드립니다」", (await page.locator(".qr-gap").innerText()).includes("한 곳 더 저장하면"));
  await page.click('[data-action="clear-quotes"]');
  await page.waitForSelector('[data-notice="saved-empty"]');
  check("「전체 지우기」 → 빈 비교함 안내(data-notice=saved-empty) + localStorage 비움", (await page.locator('[data-notice="saved-empty"]').innerText()).includes("아직 저장한 견적이 없습니다") && (await page.evaluate(() => JSON.parse(localStorage.getItem("numtrail.quotes.v3") || "[]").length)) === 0);

  // 접힌 보조 도구 + 상태 배너
  const folds = { pair: await page.locator("details#pair").count(), editor: await page.locator("details#editor").count(), analysis: await page.locator("details#analysis").count() };
  const closed = await page.evaluate(() => ["pair", "editor", "analysis"].every((id) => !document.getElementById(id).open));
  check("보조 도구 3개는 접힌 details(#pair · #editor · #analysis) — 첫 화면을 차지하지 않음", folds.pair === 1 && folds.editor === 1 && folds.analysis === 1 && closed);
  await page.click("details#pair > summary");
  await page.waitForSelector("#pair-board");
  check("두 숫자 비교 자격표 펼침 → 판정(data-verdict=different_basis) + 확인 질문 복사 버튼", (await page.locator("[data-verdict]").getAttribute("data-verdict")) === "different_basis" && (await page.locator(".pair-actions button").count()) === 1);
  await page.click("details#editor > summary");
  await page.waitForSelector("#draft");
  check("「꼬리까지 복사」 교열기 펼침 → 문장 입력칸(#draft)와 교열하기 버튼", (await page.locator("#draft").count()) === 1);
  await page.click("details#analysis > summary");
  check("86건 전수 분석 펼침 → 대표 사례 섹션", (await page.locator("#analysis-examples").count()) === 1);

  const status = page.locator("#status");
  const statusText = await status.innerText();
  const statusRole = await status.locator("[data-status]").first().getAttribute("role");
  check("상태 배너(#status, 첫 화면 아래) role=status/alert · GenRank.com API v2 확인 문구 · GenRank.com ↗ 링크", ["status", "alert"].includes(statusRole || "") && statusText.includes("GenRank.com") && (await status.locator("a.genrank-link").count()) === 1, `role=${statusRole}`);

  // SnapshotStatus 오류 상태 (HTTP 503) → 다시 시도 → 정상
  expect503 = true;
  await page.route("**/snapshot_status.json", (route) => route.fulfill({ status: 503, contentType: "text/plain", body: "unavailable" }));
  await page.locator("#status button").first().click();
  await page.waitForSelector('#status [data-status="check-http-error"]');
  check("SnapshotStatus 오류 상태 — HTTP 503 이면 role=alert 「스냅샷 상태 확인 실패 (HTTP 503)」 + 다시 시도 버튼", (await page.locator('#status [data-status="check-http-error"]').getAttribute("role")) === "alert" && (await page.locator('#status [data-status="check-http-error"]').innerText()).includes("503"));
  await shot(page, "v3_04_desktop_status_http503.png");
  await page.unroute("**/snapshot_status.json");
  expect503 = false;
  await page.locator("#status button").first().click();
  await page.waitForSelector('#status [data-status="check-ok"]');
  check("SnapshotStatus 다시 시도 → 정상 응답이면 role=status 「최신 확인 완료」로 복귀", (await page.locator('#status [data-status="check-ok"]').getAttribute("role")) === "status");

  await page.locator("#genrank-api").scrollIntoViewIfNeeded();
  await shot(page, "v3_05_desktop_evidence.png");
  await ctx.close();
}

/* ── E: 모바일 390×844 ──────────────────────────────────────────────────── */
{
  const ctx = await newCtx({ width: 390, height: 844 }, true);
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });

  const b = {
    h1: await box(page, ".qr-title"),
    pyeong: await box(page, 'input[aria-label="평수"]'),
    total: await box(page, 'input[aria-label="총 견적 (만 원)"]'),
    read: await box(page, ".qr-read-number"),
    ruler: await box(page, ".qr-ruler"),
    finding: await box(page, '[data-finding="label-flip"]'),
    kakao: await box(page, '[data-action="copy-kakao"]'),
    save: await box(page, '[data-action="save-quote"]'),
  };
  const foldOk = Object.values(b).every((x) => x && x.top >= 0 && x.bottom <= 844);
  check(
    "모바일 390×844 첫 화면(above the fold): 제목·평수·총액·평당가·줄자·발견·카톡 복사·내 견적 저장 모두 bottom ≤ 844",
    foldOk,
    `title ${b.h1?.bottom} · pyeong ${b.pyeong?.bottom} · total ${b.total?.bottom} · read ${b.read?.bottom} · ruler ${b.ruler?.bottom} · finding ${b.finding?.bottom} · kakao ${b.kakao?.bottom} · save ${b.save?.bottom}`,
  );
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  check("모바일 390 가로 넘침 0", sw <= 390, `scrollWidth=${sw}`);
  await shot(page, "v3_06_mobile_fold_390x844.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });

  // 모바일에서도 저장 2곳 → 비교표 확인
  await page.fill('input[aria-label="평수"]', "24");
  await page.fill('input[aria-label="총 견적 (만 원)"]', "3000");
  await page.fill('input[aria-label="업체 이름 (선택)"]', "A업체");
  await page.locator('[data-action="save-quote"]').scrollIntoViewIfNeeded();
  await page.click('[data-action="save-quote"]');
  await page.waitForSelector('[data-saved-count="1"]');
  await page.fill('input[aria-label="업체 이름 (선택)"]', "B업체");
  await page.fill('input[aria-label="총 견적 (만 원)"]', "3480");
  await page.click('[data-action="save-quote"]');
  await page.waitForSelector('[data-saved-count="2"]');
  const gapText = await page.locator("[data-gap]").innerText();
  const sw2 = await page.evaluate(() => document.documentElement.scrollWidth);
  check("모바일에서도 2곳 저장 → 비교표·차액(평당 20만 원 · 480만 원) · 가로 넘침 0", gapText.includes("평당 20만 원") && gapText.includes("480만 원") && sw2 <= 390, `scrollWidth=${sw2}`);
  await page.locator(".qr-saved").scrollIntoViewIfNeeded();
  await shot(page, "v3_07_mobile_compare_box.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });
  await page.locator(".qr-saved").screenshot({ path: path.join(SHOTS, "v3_07b_mobile_compare_box_element.png") });
  report.screenshots.push("docs/screenshots/v3_07b_mobile_compare_box_element.png");

  await page.locator(".qr-questions").scrollIntoViewIfNeeded();
  await shot(page, "v3_08_mobile_questions.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });
  await page.screenshot({ path: path.join(SHOTS, "v3_09_mobile_full.png"), fullPage: true });
  report.screenshots.push("docs/screenshots/v3_09_mobile_full.png");
  await ctx.close();
}

await browser.close();
server.close();

const passed = report.checks.filter((c) => c.pass).length;
const total = report.checks.length;
say("");
say(`checks: ${passed}/${total} PASS`);
if (report.consoleErrors.length) say(`console errors: ${JSON.stringify(report.consoleErrors.slice(0, 5))}`);
else say("console errors: 0");
if (report.badResponses.length) say(`bad responses: ${JSON.stringify(report.badResponses.slice(0, 5))}`);
else say("bad responses: 0");
say(`screenshots: ${report.screenshots.length}`);
say(`RESULT: ${passed === total && report.consoleErrors.length === 0 && report.badResponses.length === 0 ? "PASS" : "FAIL"}`);

report.passed = passed;
report.total = total;
fs.writeFileSync(OUT_TXT, logLines.join("\n") + "\n", "utf-8");
fs.writeFileSync(path.join(SHOTS, "v3_report.json"), JSON.stringify(report, null, 2) + "\n", "utf-8");
process.exit(passed === total && report.consoleErrors.length === 0 && report.badResponses.length === 0 ? 0 : 1);
