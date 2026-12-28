#!/usr/bin/env node
/**
 * 「숫자 비교 자격표 · 견적 줄자」 UI 검증 (2026-12-29 고도화 1순위 · AI 3사 합의)
 *
 * 로컬 정적 export(out/)를 127.0.0.1 HTTP 로 띄우고 Playwright(chrome-headless-shell)로 실제 화면을 확인한다 — 외부 네트워크 0.
 *
 *   1) 첫 HTML(서버 렌더): 「같은 원(₩)이라고, 같은 기준일까요?」 · 86개 중 56개(65.1%) · 둘 다 복원 5개 · 평당 125만 원 · 기본 대조 판정
 *   2) 견적 줄자 24평·3,000만 원 → Claude '고급형' + Gemini '기본형/가성비' 두 구간에만 든다
 *   3) 32평 → 평당 93.75만 원 → Claude '중급형' + Google '부분/실속형' (Gemini 는 '보다 낮음')
 *   4) 0평 → role=alert 안내 · 매칭 0
 *   5) 두 숫자 자격 대조 — 기본 쌍 판정 '비교 기준 다름' · 같은 숫자 두 번 → '비교 보류' + 기준 시점 사유
 *   6) [확인해야 할 조건 복사] → 클립보드에 질문 목록 · role=status 확인 문구
 *   7) 데이터 옆 GenRank.com ↗ 링크(감사 문장 · A · B) · 꼬리표 링크 13개 · 소문자 URL
 *   8) 모바일 390 가로 넘침 0 · 콘솔 오류 0 · 4xx 리소스 0
 *
 * 실행: CHROME_BIN=... LD_LIBRARY_PATH=... node scripts/compare_check.mjs
 * 출력: docs/compare_ui_output.txt · docs/screenshots/compare_report.json · docs/screenshots/compare_*.png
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
const OUT_TXT = path.join(ROOT, "docs", "compare_ui_output.txt");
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
      if (m.type() === "error") report.consoleErrors.push({ url: p.url(), text: m.text() });
    });
    p.on("pageerror", (e) => report.consoleErrors.push({ url: p.url(), text: String(e) }));
    p.on("response", (r) => {
      if (r.status() >= 400) report.badResponses.push({ url: r.url(), status: r.status() });
    });
  });
  return ctx;
}

// ── Desktop 1280×900 ─────────────────────────────────────────────────────
{
  const ctx = await newCtx({ width: 1280, height: 900 });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });

  const firstHtml = await (await fetch(BASE + "/")).text();
  const start = firstHtml.indexOf('<section class="compare-board"');
  const boardHtml = firstHtml.slice(start, firstHtml.indexOf("</section>", start) + 10).replace(/<!-- -->/g, "");
  check(
    "첫 HTML(서버 렌더): 「같은 원(₩)이라고, 같은 기준일까요?」 · 86개 중 56개(65.1%) · 둘 다 복원 5개 · 측정 주 2026-12-27",
    boardHtml.includes("같은 원(₩)이라고, 같은 기준일까요?") &&
      boardHtml.includes("86") &&
      boardHtml.includes("56개(65.1%)") &&
      boardHtml.includes("둘 다 복원된 숫자는") &&
      boardHtml.includes("5") &&
      boardHtml.includes("2026-12-27"),
  );
  check(
    "첫 HTML 기본 상태: 24평·3,000만 원 → 평당 125만 원 · Claude '고급형' 과 Gemini '기본형/가성비' 두 구간만 is-hit",
    boardHtml.includes("평당 125") &&
      boardHtml.includes("1,250,000원") &&
      (boardHtml.match(/tier-chip is-hit/g) || []).length === 2 &&
      boardHtml.includes("내 평당가 포함: <strong>아파트 인테리어 고급형</strong>") &&
      boardHtml.includes("내 평당가 포함: <strong>아파트 인테리어 기본형/가성비(올수리)</strong>"),
  );
  check(
    "첫 HTML 기본 대조: 판정 data-verdict=different_basis (비교 기준 다름) — Claude 고급형 vs Gemini 기본형/가성비",
    boardHtml.includes('data-verdict="different_basis"') && boardHtml.includes("판정: 비교 기준 다름"),
  );
  const board = page.locator("#compare");
  const boardText = await board.innerText();
  const auditText = await page.locator("#compare [data-audit='headline']").innerText();
  check(
    "감사 문장: 86개 중 56개(65.1%) · 둘 다 복원된 숫자는 5개뿐 · GenRank.com 원문 ↗ 링크",
    auditText.includes("56개(65.1%)") && auditText.includes("둘 다 복원된 숫자는 5개뿐") && auditText.includes("GenRank.com 원문 ↗"),
    auditText.replace(/\n/g, " ").slice(0, 110),
  );
  await shot(page, "compare_01_board_desktop.png", { clip: { x: 0, y: 0, width: 1280, height: 900 } });
  await page.locator("#compare").screenshot({ path: path.join(SHOTS, "compare_02_board_full.png") });
  report.screenshots.push("docs/screenshots/compare_02_board_full.png");

  // 32평 → 93.75만 원
  await page.getByLabel("평수", { exact: true }).fill("32");
  await page.waitForTimeout(200);
  const r32 = await page.locator(".ruler-result").innerText();
  const hits32 = await page.locator("#compare .tier-chip.is-hit").allInnerTexts();
  const tierGroups = await page.locator("#compare .tier-group").allInnerTexts();
  const geminiGroup = tierGroups.find((t) => t.includes("Gemini")) || "";
  check(
    "32평 · 3,000만 원 → 평당 93.75만 원 · hit = Claude 중급형 + Google 부분/실속형 (2개) · Gemini 는 '기본형/가성비 … 보다 낮음'",
    r32.includes("93.75만 원") &&
      hits32.length === 2 &&
      hits32.some((t) => t.includes("중급형")) &&
      hits32.some((t) => t.includes("부분/실속형")) &&
      !hits32.some((t) => t.includes("기본형/가성비")) &&
      geminiGroup.includes("보다 낮음"),
    `hits=${hits32.map((t) => t.trim()).join(" | ")}`,
  );
  await shot(page, "compare_03_ruler_32pyeong.png", { clip: { x: 0, y: 0, width: 1280, height: 900 } });

  // 0평 → role=alert
  await page.getByLabel("평수", { exact: true }).fill("0");
  await page.waitForTimeout(150);
  const invalid = page.locator('#compare [data-notice="ruler-invalid"]');
  const invalidRole = await invalid.getAttribute("role");
  const invalidText = await invalid.innerText();
  const hits0 = await page.locator("#compare .tier-chip.is-hit").count();
  check(
    "0평 입력 → role=alert 「평수와 총 견적을 0보다 큰 숫자로 넣어 주세요」 · 구간 강조 0",
    invalidRole === "alert" && invalidText.includes("0보다 큰 숫자") && hits0 === 0,
    `role=${invalidRole} hits=${hits0}`,
  );
  await shot(page, "compare_04_ruler_alert.png", { clip: { x: 0, y: 0, width: 1280, height: 900 } });
  await page.getByLabel("평수", { exact: true }).fill("24");
  await page.waitForTimeout(150);

  // 두 숫자 자격 대조 — 같은 숫자 두 번 → 비교 보류
  await page.getByLabel("숫자 B").selectOption({ value: "clm_99d412a0045f" });
  await page.waitForTimeout(200);
  const verdictHold = page.locator("#compare .verdict");
  const holdVerdict = await verdictHold.getAttribute("data-verdict");
  const holdText = await verdictHold.innerText();
  const holdRole = await verdictHold.getAttribute("role");
  check(
    "같은 숫자를 두 번 고르면 판정 '비교 보류'(data-verdict=hold · role=status) — 기준 시점이 원문에 없어 차액 계산 보류",
    holdVerdict === "hold" && holdRole === "status" && holdText.includes("비교 보류") && holdText.includes("기준 시점") && holdText.includes("보류"),
    holdText.replace(/\n/g, " ").slice(0, 100),
  );
  await shot(page, "compare_05_pair_hold.png", { clip: { x: 0, y: 0, width: 1280, height: 900 } });

  // 기본 쌍으로 되돌리고 질문 복사
  await page.getByLabel("숫자 B").selectOption({ value: "clm_096be62cbc8f" });
  await page.waitForTimeout(150);
  const rowsStatus = await page.locator("#compare .compare-table tbody tr").evaluateAll((trs) =>
    trs.map((tr) => `${tr.getAttribute("data-row")}:${tr.getAttribute("data-status")}`),
  );
  check(
    "자격 대조 5행(대상·지표 / 단위·분모 / 기준 시점 / 범위·모집단 / 추가 조건) — 지표 다름 · 단위 일치 · 기준 시점 원문에 없음",
    rowsStatus.join(",") === "subject:diff,unit:match,as_of:unknown,population:unknown,extra:unknown",
    rowsStatus.join(","),
  );
  await page.getByRole("button", { name: /확인해야 할 조건 복사/ }).click();
  await page.waitForTimeout(200);
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  const copyNote = await page.locator("#compare .pair-actions [role='status']").innerText();
  check(
    "[확인해야 할 조건 복사] → 클립보드에 질문 목록(어느 시점·범위·모집단·공식 원자료) · role=status 확인 문구",
    clip.includes("어느 시점") && clip.includes("범위·모집단") && clip.includes("공식 원자료") && /확인 질문 \d+개를 복사했습니다/.test(copyNote),
    `clip=${clip.split("\n").length}줄 · note=${copyNote}`,
  );

  // 링크 확인
  const links = await page.locator("#compare a").evaluateAll((as) =>
    as.map((a) => ({ href: a.getAttribute("href") || "", text: (a.textContent || "").trim() })),
  );
  const genrankLinks = links.filter((l) => l.text.includes("GenRank.com"));
  const tailLinks = links.filter((l) => l.href.includes("/t/clm_"));
  const badGenrank = genrankLinks.filter((l) => !/^https:\/\/www\.genrank\.com\/ko-kr\/q\//.test(l.href) || /chokwangyeon|[A-Z]/.test(l.href.replace(/[A-Z]/g, (m) => (l.href.indexOf(m) < 8 ? "" : m))));
  check(
    "데이터 옆 GenRank.com ↗ 링크: 감사 문장 1 + 숫자 A·B 2 = 3개 이상 · 모두 https://www.genrank.com/ko-kr/q/… 원문 · 대문자 사용자명 0",
    genrankLinks.length >= 3 && badGenrank.length === 0 && genrankLinks.every((l) => !/chokwangyeon/.test(l.href)),
    `genrank=${genrankLinks.length} tail=${tailLinks.length} bad=${badGenrank.length}`,
  );
  check("꼬리표 링크: AI별 평당 구간 칩 13개 모두 내부 /t/clm_… 로 연결", tailLinks.length >= 13, `tailLinks=${tailLinks.length}`);
  check("첫 화면 텍스트에 공식 원자료 미대조 고지(과장 금지) — 「공식 원자료 … 86/86 미대조」", (boardText + auditText).includes("86/86 미대조") && boardText.includes("사실 여부") && (boardText.includes("판정하지 않으며") || boardText.includes("판정하지 않고")), "");

  await ctx.close();
}

// ── Mobile 390 ───────────────────────────────────────────────────────────
{
  const ctx = await newCtx({ width: 390, height: 844 }, true);
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const overflowM = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const boardBox = await page.locator("#compare").boundingBox();
  check(
    "mobile 390: 자격표 화면 폭 안(가로 넘침 0) · 첫 화면에 제목 「같은 원(₩)이라고, 같은 기준일까요?」 보임",
    overflowM <= 0 && boardBox !== null && boardBox.width <= 390 && (await page.locator("#compare h1").isVisible()),
    `overflow=${overflowM}`,
  );
  await shot(page, "compare_06_mobile_top.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });
  await page.locator("#compare").scrollIntoViewIfNeeded();
  await shot(page, "compare_07_mobile_board.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });
  const overflowM2 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("mobile 390: 자격표 전체 렌더 후에도 가로 넘침 0", overflowM2 <= 0, `overflow=${overflowM2}`);
  await ctx.close();
}

await browser.close();
server.close();
report.consoleErrors = report.consoleErrors.filter((e) => !e.text.includes("favicon"));
report.badResponses = report.badResponses.filter((r) => !r.url.includes("favicon"));
check("브라우저 콘솔 오류 0", report.consoleErrors.length === 0, JSON.stringify(report.consoleErrors.slice(0, 3)));
check("4xx/5xx 리소스 응답 0", report.badResponses.length === 0, JSON.stringify(report.badResponses.slice(0, 3)));

fs.writeFileSync(path.join(SHOTS, "compare_report.json"), JSON.stringify(report, null, 2));
const passed = report.checks.filter((c) => c.pass).length;
const total = report.checks.length;
say(`\n${passed}/${total} compare checks PASS · screenshots ${report.screenshots.length}`);
fs.writeFileSync(OUT_TXT, logLines.join("\n") + "\n");
if (passed !== total) process.exit(1);
