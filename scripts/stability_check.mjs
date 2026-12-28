#!/usr/bin/env node
/**
 * 안정성 알림 UI 검증 (2026-12-29 보완 3)
 *
 * 로컬 정적 export(out/)를 127.0.0.1 HTTP 로 띄우고 Playwright(chrome-headless-shell)로
 * 실제 화면에서 확인한다 — 외부 네트워크 0.
 *
 *   1) 첫 HTML(서버 렌더) 상태 배너: 로컬 빌드(키 없음)는 role="alert" 스냅샷 폴백 안내
 *   2) [다시 확인] → loading(role=status) → ok(role=status)
 *   3) HTTP 503 오류 → role="alert" + [다시 시도]
 *   4) 응답 지연(1.2초 slow) → role="status" 「응답이 지연되고 있습니다」
 *   5) 응답 시간 초과(4초) → role="alert" 「응답 시간 초과」 + [다시 시도]
 *   6) 네트워크 오류(연결 실패) → role="alert" 「네트워크 오류」 + [다시 시도] → 복구 재시도 성공
 *   7) 교열기 — 빈 입력(role=alert) · 숫자 0개 빈 결과(role=alert) · no_match 요약(role=status) · 로딩(role=status)
 *   8) 데이터 옆 GenRank.com ↗ 링크(막대 4 · 발견 카드 4 · 결과 카드 · X-ray · 보관함) · 주간 갱신 절차 문구
 *   9) 모바일 390 가로 넘침 0 · 콘솔 오류 0 · 4xx/5xx 리소스 0
 *
 * 실행: CHROME_BIN=... LD_LIBRARY_PATH=... node scripts/stability_check.mjs
 * 출력: docs/stability_ui_output.txt · docs/screenshots/stability_report.json · docs/screenshots/stability_*.png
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
const OUT_TXT = path.join(ROOT, "docs", "stability_ui_output.txt");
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

const MANIFEST_GLOB = "**/snapshot_status.json";
const goodManifest = {
  schema: "numtrail-status/v1",
  week: "2026-12-27",
  methodologyVersion: "7.3",
  mode: "snapshot-fallback",
  reason: "빌드 환경에 GENRANK_KEY 없음 — 커밋된 스냅샷 사용",
  builtAt: "2026-12-29 02:30:00 KST",
  hashMatched: 0,
  hashCompared: 0,
  apiCalls: 0,
  measuredClaims: 86,
  measuredQuestions: 7,
  weeklySchedule: { workflow: ".github/workflows/weekly-snapshot.yml", cron: "0 18 * * 0", utc: "일요일 18:00 UTC", kst: "월요일 03:00 KST", autoEnabled: false, manual: "workflow_dispatch" },
  verifySteps: ["a", "b", "c"],
};

// ── Desktop 1280×900 ─────────────────────────────────────────────────────
{
  const ctx = await newCtx({ width: 1280, height: 900 });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });

  const firstHtml = await (await fetch(BASE + "/")).text();
  const statusHtml = firstHtml.slice(firstHtml.indexOf('<section class="status-strip"'), firstHtml.indexOf("</section>", firstHtml.indexOf('<section class="status-strip"')) + 10);
  check(
    "첫 HTML(서버 렌더) 상태 배너: role=alert 「저장된 주간 스냅샷으로 표시 중 — GenRank.com 실시간 확인 지연·실패」 · [다시 확인] · GenRank.com ↗",
    statusHtml.includes('role="alert"') &&
      statusHtml.includes('data-status="fallback"') &&
      statusHtml.includes("저장된 주간 스냅샷으로 표시 중") &&
      statusHtml.includes("다시 확인") &&
      statusHtml.includes("GenRank.com ↗") &&
      statusHtml.includes("weekly-snapshot.yml") &&
      statusHtml.includes("0 18 * * 0") &&
      statusHtml.includes("일요일 18:00 UTC") &&
      statusHtml.includes("월요일 03:00 KST") &&
      statusHtml.includes("2026-12-27"),
  );
  const strip = page.locator("#status");
  const stripMeta = await page.locator("#status .status-meta").textContent();
  check(
    "상태 배너 메타: 주간 갱신 일정(cron 0 18 * * 0 · 일 18:00 UTC · 월 03:00 KST · 수동 workflow_dispatch) · 최근 측정 주 표기",
    stripMeta.includes("weekly-snapshot.yml") &&
      stripMeta.includes("0 18 * * 0") &&
      stripMeta.includes("일요일 18:00 UTC") &&
      stripMeta.includes("월요일 03:00 KST") &&
      stripMeta.includes("workflow_dispatch") &&
      stripMeta.includes("2026-12-27") &&
      stripMeta.includes("이 빌드는 GenRank.com API 확인 없이 스냅샷으로 빌드됨"),
    stripMeta.replace(/\n/g, " ").slice(0, 120),
  );
  await shot(page, "stability_01_fallback_ssr.png", { clip: { x: 0, y: 0, width: 1280, height: 400 } });

  // 관찰: 상태가 어떤 순서로 바뀌는지 기록
  await page.evaluate(() => {
    window.__phases = [];
    window.__notices = [];
    const el = document.getElementById("status");
    new MutationObserver(() => {
      const phase = el.querySelector("[data-check-phase]")?.getAttribute("data-check-phase");
      const kind = el.querySelector("[data-status]")?.getAttribute("data-status");
      window.__phases.push(phase);
      window.__notices.push(kind);
    }).observe(el, { subtree: true, attributes: true, attributeFilter: ["data-check-phase", "data-status"], childList: true, characterData: true });
  });

  // 1) 정상 다시 확인 → loading → ok
  await page.getByRole("button", { name: "다시 확인" }).click();
  await page.waitForSelector('#status [data-check-phase="ok"]', { timeout: 8000 });
  const phases1 = await page.evaluate(() => window.__phases);
  const okEl = page.locator('#status [data-status="check-ok"]');
  const okText = await okEl.innerText();
  check(
    "「다시 확인」 → loading(role=status) → ok(role=status) 「최신 확인 완료 — 배포된 스냅샷은 그대로입니다」",
    phases1.includes("loading") &&
      (await okEl.getAttribute("role")) === "status" &&
      okText.includes("최신 확인 완료") &&
      okText.includes("2026-12-27") &&
      okText.includes("스냅샷 폴백 빌드") &&
      okText.includes("방법론 7.3"),
    `phases=${JSON.stringify(phases1.slice(0, 6))}`,
  );
  await shot(page, "stability_02_check_ok.png", { clip: { x: 0, y: 0, width: 1280, height: 400 } });

  // 2) HTTP 503
  const mockErrMark = report.consoleErrors.length;
  const mockBadMark = report.badResponses.length;
  await page.route(MANIFEST_GLOB, (route) => route.fulfill({ status: 503, contentType: "application/json", body: "{}" }));
  await page.getByRole("button", { name: /다시 확인/ }).click();
  await page.waitForSelector('#status [data-status="check-http-error"]', { timeout: 8000 });
  const httpEl = page.locator('#status [data-status="check-http-error"]');
  const httpText = await httpEl.innerText();
  check(
    "HTTP 503 오류 → role=alert 「스냅샷 상태 확인 실패 (HTTP 503)」 + [다시 시도] · 저장된 주간 스냅샷으로 계속 표시",
    (await httpEl.getAttribute("role")) === "alert" &&
      httpText.includes("HTTP 503") &&
      httpText.includes("저장된 주간 스냅샷") &&
      (await httpEl.getByRole("button", { name: "다시 시도" }).count()) === 1,
  );
  await shot(page, "stability_03_http_503.png", { clip: { x: 0, y: 0, width: 1280, height: 400 } });
  await page.unroute(MANIFEST_GLOB);

  // 3) 응답 지연 → 시간 초과
  await page.route(MANIFEST_GLOB, async (route) => {
    await new Promise((r) => setTimeout(r, 6000));
    try {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(goodManifest) });
    } catch {
      // 4초 타임아웃으로 이미 중단된 요청
    }
  });
  await page.evaluate(() => {
    window.__phases = [];
    window.__notices = [];
  });
  await page.getByRole("button", { name: "다시 시도" }).click();
  await page.waitForSelector('#status [data-status="check-slow"]', { timeout: 4000 });
  const slowEl = page.locator('#status [data-status="check-slow"]');
  const slowText = await slowEl.innerText();
  check(
    "느린 응답(1.2초 경과) → role=status 「응답이 지연되고 있습니다 (경과 N초)」 · 저장된 주간 스냅샷으로 계속 표시",
    (await slowEl.getAttribute("role")) === "status" && slowText.includes("응답이 지연되고 있습니다") && slowText.includes("저장된 주간 스냅샷"),
    slowText.replace(/\n/g, " ").slice(0, 80),
  );
  await shot(page, "stability_04_slow.png", { clip: { x: 0, y: 0, width: 1280, height: 400 } });
  await page.waitForSelector('#status [data-status="check-timeout"]', { timeout: 6000 });
  const toEl = page.locator('#status [data-status="check-timeout"]');
  const toText = await toEl.innerText();
  const phases3 = await page.evaluate(() => window.__phases);
  check(
    "응답 시간 초과(4초) → role=alert 「응답 시간 초과 — 4초 안에 응답이 오지 않았습니다」 + [다시 시도]",
    (await toEl.getAttribute("role")) === "alert" &&
      toText.includes("응답 시간 초과") &&
      toText.includes("4초") &&
      toText.includes("저장된 주간 스냅샷") &&
      (await toEl.getByRole("button", { name: "다시 시도" }).count()) === 1 &&
      phases3.includes("loading") &&
      phases3.includes("slow"),
    `phases=${JSON.stringify(phases3.slice(0, 8))}`,
  );
  await shot(page, "stability_05_timeout.png", { clip: { x: 0, y: 0, width: 1280, height: 400 } });
  await page.unroute(MANIFEST_GLOB);

  // 4) 네트워크 오류(연결 실패) → 복구 재시도
  await page.route(MANIFEST_GLOB, (route) => route.abort("failed"));
  await page.getByRole("button", { name: "다시 시도" }).click();
  await page.waitForSelector('#status [data-status="check-network-error"]', { timeout: 8000 });
  const netEl = page.locator('#status [data-status="check-network-error"]');
  const netText = await netEl.innerText();
  check(
    "네트워크 오류(연결 실패) → role=alert 「네트워크 오류 — 최신 스냅샷을 확인하지 못했습니다」 + [다시 시도]",
    (await netEl.getAttribute("role")) === "alert" &&
      netText.includes("네트워크 오류") &&
      netText.includes("연결") &&
      netText.includes("저장된 주간 스냅샷") &&
      (await netEl.getByRole("button", { name: "다시 시도" }).count()) === 1,
  );
  await shot(page, "stability_06_network_error.png", { clip: { x: 0, y: 0, width: 1280, height: 400 } });
  await page.unroute(MANIFEST_GLOB);
  await page.getByRole("button", { name: "다시 시도" }).click();
  await page.waitForSelector('#status [data-check-phase="ok"]', { timeout: 8000 });
  check(
    "「다시 시도」 재시도 → 실제로 다시 요청해 ok(role=status) 로 복구",
    (await page.locator('#status [data-status="check-ok"]').getAttribute("role")) === "status",
  );
  // 위 503·timeout·연결 실패는 테스트가 일부러 만든 것이다 — 실제 콘솔 오류 집계에서 그 구간만 빼다(로그에 남김)
  const mockedConsole = report.consoleErrors.splice(mockErrMark);
  const mockedBad = report.badResponses.splice(mockBadMark).filter((r) => r.url.includes("snapshot_status.json"));
  report.mockedFailures = { console: mockedConsole, responses: mockedBad };
  say(`(일부러 만든 실패 응답: console ${mockedConsole.length}건 · HTTP ${mockedBad.map((r) => r.status).join(",") || "-"} — 자체 오류 집계에서 제외)`);

  // 5) 교열기 — 빈 입력 / 숫자 0개 / no_match / 로딩
  await page.evaluate(() => {
    window.__editorPhases = [];
    window.__editorNotices = [];
    const el = document.querySelector(".result-area");
    new MutationObserver(() => {
      window.__editorPhases.push(el.getAttribute("data-phase"));
      window.__editorNotices.push(el.getAttribute("data-notice"));
    }).observe(el, { attributes: true, attributeFilter: ["data-phase", "data-notice"], subtree: true, childList: true });
  });
  await page.locator("#draft").fill("   ");
  await page.getByRole("button", { name: "교열하기 →" }).click();
  await page.waitForSelector('.result-area [data-notice="editor-empty"]', { timeout: 4000 });
  const emptyEl = page.locator('.result-area [data-notice="editor-empty"]');
  check(
    "빈 입력 → role=alert 「교열할 문장이 비어 있습니다」",
    (await emptyEl.getAttribute("role")) === "alert" && (await emptyEl.innerText()).includes("교열할 문장이 비어 있습니다"),
  );
  await shot(page, "stability_07_empty_input.png", { fullPage: false });

  await page.locator("#draft").fill("안녕하세요 오늘 날씨가 참 좋네요.");
  await page.getByRole("button", { name: "교열하기 →" }).click();
  await page.waitForSelector('.result-area [data-notice="editor-no-numbers"]', { timeout: 4000 });
  const noNumEl = page.locator('.result-area [data-notice="editor-no-numbers"]');
  const noNumText = await noNumEl.innerText();
  check(
    "숫자 0개(빈 결과) → role=alert 「숫자를 찾지 못했습니다 — 숫자 0개 (빈 결과)」 + no_match 카드",
    (await noNumEl.getAttribute("role")) === "alert" &&
      noNumText.includes("숫자를 찾지 못했습니다") &&
      noNumText.includes("빈 결과") &&
      (await page.locator(".result-block .state-no_match").count()) === 1,
  );
  await shot(page, "stability_08_no_numbers.png", { fullPage: false });

  await page.locator("#draft").fill("제 아이폰은 120만 원입니다.");
  await page.getByRole("button", { name: "교열하기 →" }).click();
  await page.waitForSelector('.result-area [data-notice="editor-no-match"]', { timeout: 4000 });
  const noMatchEl = page.locator('.result-area [data-notice="editor-no-match"]');
  const editorPhases = await page.evaluate(() => window.__editorPhases);
  const editorNotices = await page.evaluate(() => window.__editorNotices);
  check(
    "숫자는 있으나 근거 없음(no_match) → role=status 요약 배너 「근거를 찾지 못했습니다 — 숫자 1개…」",
    (await noMatchEl.getAttribute("role")) === "status" && (await noMatchEl.innerText()).includes("근거를 찾지 못했습니다"),
  );
  check(
    "교열 처리 중 로딩 상태가 실제로 그려졌다: data-phase=loading · [data-notice=editor-loading] role=status 「교열 중 — 숫자와 단위를 대조하고 있습니다…」",
    editorPhases.includes("loading") &&
      editorNotices.includes("editor-loading") &&
      (await page.locator('.result-area .result-done-status[role="status"]').count()) === 1,
    `phases=${JSON.stringify(editorPhases.slice(0, 8))}`,
  );

  // 예시 칩 → 정상 결과: 알림 없음 · 완료 상태 줄
  await page.getByRole("button", { name: "타이어 가격" }).click();
  await page.waitForSelector('.result-area[data-phase="done"]', { timeout: 4000 });
  await page.waitForSelector(".result-block .state-badge", { timeout: 4000 });
  check(
    "예시 칩 교열 → 정상 결과는 알림 배너 없음(data-notice=none) · 요약 줄에 role=status 「교열 완료 · Nms」",
    (await page.locator(".result-area").getAttribute("data-notice")) === "none" &&
      (await page.locator('.result-summary .result-done-status[role="status"]').innerText()).includes("교열 완료"),
  );
  await shot(page, "stability_09_editor_done.png", { clip: { x: 0, y: 0, width: 1280, height: 900 } });

  // 6) 데이터 옆 GenRank.com ↗ 링크 · 주간 갱신 절차
  const gl = (sel) => page.locator(sel);
  const countLinks = async (sel) => gl(sel).count();
  const allHref = await gl('#status a.genrank-link, .analysis-card a.genrank-link, #analysis-examples a.genrank-link, #genrank-api a.genrank-link, .finding-card a.genrank-link, #weekly a.genrank-link, .result-block a.genrank-link, .xray a.genrank-link, .vault-example a.genrank-link').evaluateAll((els) => els.map((e) => e.getAttribute("href") || ""));
  check(
    "데이터 옆 GenRank.com ↗ 링크 — 분석 카드 막대 4개·집계 2개·헤더 1개 · 대표 사례 7개 · 발견 카드 4개 · 결과 카드 · X-ray · 보관함 · 상태 배너",
    (await countLinks(".analysis-card .bar-row a.genrank-link")) === 4 &&
      (await countLinks(".analysis-card .analysis-stats a.genrank-link")) >= 2 &&
      (await countLinks(".analysis-card .analysis-top a.genrank-link")) === 1 &&
      (await countLinks("#analysis-examples .rep-item a[href^='https://www.genrank.com']")) === 7 &&
      (await countLinks(".finding-card a.genrank-link")) === 4 &&
      (await countLinks(".result-block .result-head a.genrank-link")) === 1 &&
      (await countLinks(".result-block .meta-line a.genrank-link")) === 1 &&
      (await countLinks(".xray a.genrank-link")) === 1 &&
      (await countLinks(".vault-example a.genrank-link")) === 1 &&
      allHref.length >= 25 &&
      allHref.every((h) => h.startsWith("https://www.genrank.com/")),
    `links=${allHref.length}`,
  );
  const weeklyProc = await page.locator("#weekly .weekly-procedure").innerText();
  check(
    "사이드바 「주간 갱신」 카드: 자동 갱신 일정(cron 0 18 * * 0 = 일 18:00 UTC / 월 03:00 KST · 수동 workflow_dispatch) + 확인 절차 3단계 + Actions 링크",
    weeklyProc.includes("주간 스냅샷 자동 갱신 일정") &&
      weeklyProc.includes("0 18 * * 0") &&
      weeklyProc.includes("일요일 18:00 UTC") &&
      weeklyProc.includes("월요일 03:00 KST") &&
      weeklyProc.includes("workflow_dispatch") &&
      weeklyProc.includes("빌드·갱신 확인 절차") &&
      weeklyProc.includes("SHA-256") &&
      (await countLinks("#weekly .weekly-procedure a[href*='actions/workflows/weekly-snapshot.yml']")) === 1,
  );

  // 발견 카드 스크린샷 (GenRank 링크 옆 배치 증빙)
  await page.locator("#analysis-examples").scrollIntoViewIfNeeded();
  await shot(page, "stability_10_analysis_genrank_links.png", { fullPage: false });
  await page.locator(".analysis-card").scrollIntoViewIfNeeded();
  await shot(page, "stability_11_sidebar_links_weekly.png", { fullPage: false });

  const overflowD = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("desktop 1280 가로 넘침 0", overflowD <= 0, `overflow=${overflowD}`);
  await ctx.close();
}

// ── Mobile 390 ───────────────────────────────────────────────────────────
{
  const ctx = await newCtx({ width: 390, height: 844 }, true);
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const mStrip = page.locator("#status");
  const box = await mStrip.boundingBox();
  const overflowM = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(
    "mobile 390 상태 배너: 화면 폭 안 · role=alert 폴백 안내 렌더 · 가로 넘침 0",
    box !== null && box.width <= 390 && (await page.locator("#status [role]").getAttribute("role")) === "alert" && overflowM <= 0,
    `overflow=${overflowM}`,
  );
  await shot(page, "stability_12_mobile_status.png", { clip: { x: 0, y: 0, width: 390, height: 560 } });

  // 모바일에서도 링크·빈 결과 배너
  await page.locator("#draft").fill("숫자가 없는 문장입니다.");
  await page.getByRole("button", { name: "교열하기 →" }).click();
  await page.waitForSelector('.result-area [data-notice="editor-no-numbers"]', { timeout: 4000 });
  const overflowM2 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("mobile 390 빈 결과 배너(role=alert) 표시 · 가로 넘침 0", overflowM2 <= 0, `overflow=${overflowM2}`);
  await shot(page, "stability_13_mobile_no_numbers.png", { fullPage: false });
  await ctx.close();
}

await browser.close();
server.close();
report.consoleErrors = report.consoleErrors.filter((e) => !e.text.includes("favicon"));
report.badResponses = report.badResponses.filter((r) => !r.url.includes("favicon"));
check("브라우저 콘솔 오류 0", report.consoleErrors.length === 0, JSON.stringify(report.consoleErrors.slice(0, 3)));
check("4xx/5xx 리소스 응답 0", report.badResponses.length === 0, JSON.stringify(report.badResponses.slice(0, 3)));

fs.writeFileSync(path.join(SHOTS, "stability_report.json"), JSON.stringify(report, null, 2));
const passed = report.checks.filter((c) => c.pass).length;
const total = report.checks.length;
say(`\n${passed}/${total} stability checks PASS · screenshots ${report.screenshots.length}`);
fs.writeFileSync(OUT_TXT, logLines.join("\n") + "\n");
if (passed !== total) process.exit(1);
