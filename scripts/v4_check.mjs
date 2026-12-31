#!/usr/bin/env node
/**
 * v4 「거품·호갱 지수」 영수증 · 「정중한 네고 1줄」 · 모바일 390px 완성도 UI 검증 (2026-12-31)
 *
 * 로컬 정적 export(out/)를 127.0.0.1 HTTP 로 띄우고 Playwright(chrome-headless-shell)로 실제 화면을 확인한다 — 외부 네트워크 0.
 *
 *   A) 첫 HTML(서버 렌더)에 영수증 카드(번호·하한 중앙값·지수 83·출처·측정일·표본)와 네고 1줄이 들어 있는지 +
 *      AI 6곳 견적 편차 X-ray(6모델·13구간·Naver AI Briefing 평당 단가 미제시·Naver AI Tab 가격 숫자 0개·출처)가 들어 있는지
 *   B) 데스크톱 1280×800: 첫 화면 접힘 유지(버튼 bottom ≤ 800) · 영수증 값(24평·3,000만 → 평당 125만 · 하한 중앙값 150만 ·
 *      하한 최저 50만 · 상한 중앙값 190만 · 상한 최고 250만 이상 · −25만 원/평 · −600만 원 · 2/13곳 · 지수 83) ·
 *      지어낸 「호갱 %」 없음 · 출처/측정일/표본 표기 · GenRank.com 링크 · X-ray 6모델·13구간·같은 구간 이름 3곳·편차 4,800만 원·
 *      데스크톱 두 기둥(영수증 ↔ 네고+X-ray) 밑선 정렬
 *   C) 입력을 바꾸면 영수증도 바뀐다(32평 → 93.8만·지수 63·2/13곳) · 다섯 구간 판정(상한 초과/상위/중간/하한 중앙값 아래/하한 최저 아래)과
 *      그에 맞는 네고 1줄 · 0평이면 영수증 자리 안내
 *   D) 영수증 복사(클립보드 + 토스트) · 네고 1줄 복사(클립보드 + 토스트, 줄바꿈 없음) · 클립보드 거부 시 execCommand fallback ·
 *      둘 다 실패하면 직접 복사 상자 · 영수증 PNG 저장(다운로드 파일 PNG 서명·크기·720px 폭)
 *   E) 모바일 390×844: 첫 화면 접힘 유지 · 가로 넘침 0 · 터치 영역 ≥44px(버튼·입력·셀렉트·summary·체크박스 행·링크) ·
 *      영수증·네고 카드 390px 안에 들어옴 · 비교함 2곳 · 네고 복사 토스트 화면
 *   F) 콘솔 오류 0 · 4xx/5xx 리소스 0
 *
 * 실행: CHROME_BIN=... LD_LIBRARY_PATH=... node scripts/v4_check.mjs
 * 출력: docs/v4_ui_output.txt · docs/screenshots/v4_report.json · docs/screenshots/v4_*.png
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
const OUT_TXT = path.join(ROOT, "docs", "v4_ui_output.txt");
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
async function elementShot(page, sel, name) {
  const p = path.join(SHOTS, name);
  await page.locator(sel).first().screenshot({ path: p });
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
    acceptDownloads: true,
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

async function box(page, sel) {
  return page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { top: Math.round(b.top + window.scrollY), bottom: Math.round(b.bottom + window.scrollY), h: Math.round(b.height), w: Math.round(b.width) };
  }, sel);
}

async function setQuote(page, pyeong, total, name = "") {
  await page.fill('input[aria-label="평수"]', String(pyeong));
  await page.fill('input[aria-label="총 견적 (만 원)"]', String(total));
  await page.fill('input[aria-label="업체 이름 (선택)"]', name);
  await page.waitForTimeout(120);
}

/* ── A·B·C·D: 데스크톱 1280×800 ─────────────────────────────────────────── */
{
  const ctx = await newCtx({ width: 1280, height: 800 });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });

  /* A) 첫 HTML(서버 렌더) */
  const firstHtml = (await (await fetch(BASE + "/")).text()).replace(/<!-- -->/g, "");
  check(
    "첫 HTML(서버 렌더)에 영수증 카드: 번호 NT-261227-24-125 · 하한 중앙값 150만 원/평 · 지수 83 · 출처 GenRank.com · 측정일 2026-12-27 · 표본 13개",
    firstHtml.includes("견적 진단 영수증") &&
      firstHtml.includes("No. NT-261227-24-125") &&
      firstHtml.includes("150만 원/평") &&
      firstHtml.includes("100 = 하한 중앙값") &&
      firstHtml.includes("출처 GenRank.com · 측정일 2026-12-27 · 방법론 7.3") &&
      firstHtml.includes("표본 AI 4곳 평당 단가 13개 · 공식 원자료 대조 0/13(전부 미대조)"),
  );
  check(
    "첫 HTML 에 네고 1줄(사장님, 24평 3,000만 원 · 하한 중앙값 150만 원/평)과 영수증 복사·PNG 저장·네고 복사 버튼이 들어 있다",
    firstHtml.includes("사장님께 보낼 정중한 네고 1줄") &&
      firstHtml.includes("24평 3,000만 원(평당 125만 원)") &&
      firstHtml.includes("하한 중앙값(150만 원/평)보다 낮아") &&
      firstHtml.includes('data-action="copy-receipt"') &&
      firstHtml.includes('data-action="save-receipt-png"') &&
      firstHtml.includes('data-action="copy-nego"'),
  );
  check(
    "첫 HTML(서버 렌더)에 AI 6곳 견적 편차 X-ray: 6모델·13구간 · Claude 기본형 50~80만 ~ Gemini/Google 250만 이상 · Naver AI Briefing 평당 단가 미제시(총액만 1,500만 ~ 3,000만) · Naver AI Tab 가격 숫자 0개(95자) · 출처 GenRank.com · 측정일 2026-12-27",
    firstHtml.includes('class="axr"') &&
      firstHtml.includes('id="ai-xray"') &&
      firstHtml.includes('data-xray-models="6"') &&
      firstHtml.includes('data-xray-segments="13"') &&
      firstHtml.includes("같은 질문에 AI 6곳 중 4곳만 평당 단가를 숫자로 말했습니다") &&
      firstHtml.includes("기본형 50~80만 원") &&
      firstHtml.includes("구조변경/확장형 200만 ~ 250만 원 이상") &&
      firstHtml.includes("평당 단가 미제시 — 총 공사비만 (원/건)") &&
      firstHtml.includes("20평대 약 1,500만 ~ 3,000만 원") &&
      firstHtml.includes("가격 숫자 0개 — 평당·총액 모두 없음") &&
      firstHtml.includes("지역을 먼저 되묻는 답변(95자)") &&
      firstHtml.includes("출처 GenRank.com · 측정일 2026-12-27 · 방법론 7.3 · 표본 AI 6곳 응답 중 평당 단가 13개(AI 4곳)"),
  );

  /* B) 첫 화면 접힘 유지 + 영수증 값 */
  await page.waitForTimeout(200);
  const b = {
    title: await box(page, ".qr-title"),
    pyeong: await box(page, 'input[aria-label="평수"]'),
    total: await box(page, 'input[aria-label="총 견적 (만 원)"]'),
    read: await box(page, ".qr-read-number"),
    ruler: await box(page, ".qr-ruler"),
    finding: await box(page, '[data-finding="label-flip"]'),
    kakao: await box(page, '[data-action="copy-kakao"]'),
    save: await box(page, '[data-action="save-quote"]'),
  };
  const foldOk = Object.values(b).every((x) => x && x.top >= 0 && x.bottom <= 800);
  check(
    "PC 1280×800 첫 화면(above the fold) 유지: 제목·입력·평당가·줄자·발견·카톡 복사·내 견적 저장 모두 bottom ≤ 800",
    foldOk,
    `title ${b.title?.bottom} · pyeong ${b.pyeong?.bottom} · read ${b.read?.bottom} · ruler ${b.ruler?.bottom} · finding ${b.finding?.bottom} · kakao ${b.kakao?.bottom} · save ${b.save?.bottom}`,
  );
  await shot(page, "v4_01_desktop_fold_1280x800.png", { clip: { x: 0, y: 0, width: 1280, height: 800 } });

  const rcptText = (await page.locator(".rcpt").innerText()).replace(/\s+/g, " ");
  check(
    "영수증 값: 24평 · 3,000만 원 · 125만 원/평 / 하한 중앙값 150만 · 하한 최저 50만 · 상한 중앙값 190만 · 상한 최고 250만 원/평 이상",
    rcptText.includes("24평") &&
      rcptText.includes("3,000만 원") &&
      rcptText.includes("125만 원/평") &&
      rcptText.includes("하한 중앙값 150만 원/평") &&
      rcptText.includes("하한 최저 50만 원/평") &&
      rcptText.includes("상한 중앙값 190만 원/평") &&
      rcptText.includes("상한 최고 250만 원/평 이상"),
  );
  check(
    "영수증 대조: 하한 중앙값 대비 −25만 원/평 · 24평 환산 −600만 원 낮음 · 드는 AI 구간 2 / 13곳 (Claude 고급형 · Gemini 기본형/가성비)",
    rcptText.includes("하한 중앙값 대비 −25만 원/평") &&
      rcptText.includes("24평 환산 −600만 원 낮음") &&
      rcptText.includes("드는 AI 구간 2 / 13곳") &&
      rcptText.includes("Claude 고급형 120~180만 원") &&
      rcptText.includes("Gemini 기본형/가성비 120만 ~ 150만 원"),
  );
  check(
    "거품·호갱 지수 83 (100 = 하한 중앙값 · 내 평당가 ÷ 하한 중앙값(150만 원/평) × 100) · 판정 「하한 중앙값(150만 원/평)보다 낮음」",
    (await page.locator("[data-receipt-index]").innerText()) === "83" &&
      rcptText.includes("100 = 하한 중앙값") &&
      rcptText.includes("내 평당가 ÷ 하한 중앙값(150만 원/평) × 100") &&
      rcptText.includes("판정 하한 중앙값(150만 원/평)보다 낮음"),
  );
  check(
    "카드 하단 정직 표기: 출처 GenRank.com · 측정일 2026-12-27 · 방법론 7.3 / 표본 AI 4곳 평당 단가 13개 · 공식 원자료 대조 0/13 / 사실 판정 아님",
    rcptText.includes("출처 GenRank.com · 측정일 2026-12-27 · 방법론 7.3") &&
      rcptText.includes("표본 AI 4곳 평당 단가 13개 · 공식 원자료 대조 0/13(전부 미대조)") &&
      rcptText.includes("사실 판정이 아니라 AI 답변 구간 위에서의 위치 비교입니다"),
  );
  const genrankLinks = await page.locator(".rcpt-foot a.genrank-link").evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  check(
    "영수증 출처 옆 GenRank.com 질문 원문 링크(https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment)",
    genrankLinks.length === 1 && genrankLinks[0] === "https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment",
  );
  check(
    "지어낸 「호갱 %」 같은 허위 통계 없음 — 카드·네고 문구에 「호갱 N%」·「N% 호갱」 패턴 0",
    !/호갱\s*\d+\s*%/.test(rcptText) && !/\d+\s*%\s*(가|이)?\s*호갱/.test(rcptText) && !/%\s*호갱/.test(rcptText),
  );

  /* X-ray — AI 6곳 견적 편차 (2026-12-31) */
  const axrRows = await page.locator(".axr-row").evaluateAll((els) =>
    els.map((e) => ({
      model: e.getAttribute("data-model"),
      status: e.getAttribute("data-status"),
      badge: e.querySelector("[data-xray-badge]")?.textContent?.trim(),
      segs: e.querySelectorAll(".axr-seg").length,
      text: e.innerText.replace(/\s+/g, " "),
    })),
  );
  const axrText = (await page.locator(".axr").innerText()).replace(/\s+/g, " ");
  check(
    "X-ray — AI 6곳 모델 행 6개: 평당 제시 4곳(Claude·Google·GPT-6·Gemini) + Naver AI Briefing(총액만) + Naver AI Tab(가격 없음) · 막대 13개",
    axrRows.length === 6 &&
      axrRows.map((r) => r.status).join(",") === "per_pyeong,per_pyeong,per_pyeong,per_pyeong,total_only,no_price" &&
      axrRows.map((r) => r.segs).join(",") === "5,3,2,3,0,0" &&
      axrRows[0].model === "anthropic/claude-haiku-5.5" &&
      axrRows[4].model === "serpapi/naver-ai-overview" &&
      axrRows[5].model === "serpapi/naver-ai-mode",
    axrRows.map((r) => `${String(r.model).split("/")[1]}:${r.segs}`).join(" · "),
  );
  check(
    "X-ray 모델별 견적 분포: Claude 5구간 50~250만+ · Google 3구간 80~250만+ · GPT-6 2구간 100~200만 · Gemini 3구간 120~250만+ (구간 이름·금액 원문 그대로)",
    axrRows[0].badge === "5구간 · 50만~250만+" &&
      axrRows[0].text.includes("기본형 50~80만 원") &&
      axrRows[0].text.includes("프리미엄 180만 원 이상") &&
      axrRows[0].text.includes("올수리(턴키) 200~250만 원") &&
      axrRows[1].badge === "3구간 · 80만~250만+" &&
      axrRows[1].text.includes("부분/실속형 80만 ~ 120만 원") &&
      axrRows[1].text.includes("구조변경/확장형 200만 ~ 250만 원 이상") &&
      axrRows[2].badge === "2구간 · 100만~200만" &&
      axrRows[2].text.includes("32평 베이직 약 100만 원") &&
      axrRows[2].text.includes("마감 중심 공사 150만~200만 원") &&
      axrRows[3].badge === "3구간 · 120만~250만+" &&
      axrRows[3].text.includes("기본형/가성비 120만 ~ 150만 원") &&
      axrRows[3].text.includes("고급형 200만 ~ 250만 원 이상"),
  );
  check(
    "X-ray 정직 표기: Naver AI Briefing 「평당 단가 미제시 · 총액만 2개」 — 총 공사비 20평대 1,500만~3,000만 · 30평대 2,500만~5,000만(원/건 · 평당 아님) · Naver AI Tab 「가격 숫자 0개」 — 지역을 먼저 되묻는 답변(95자)",
    axrRows[4].badge === "평당 단가 미제시 · 총액만 2개" &&
      axrRows[4].text.includes("평당 단가 미제시 — 총 공사비만 (원/건)") &&
      axrRows[4].text.includes("20평대 약 1,500만 ~ 3,000만 원") &&
      axrRows[4].text.includes("30평대 약 2,500만 ~ 5,000만 원") &&
      axrRows[4].text.includes("원/건 · 평당 아님") &&
      axrRows[5].badge === "가격 숫자 0개" &&
      axrRows[5].text.includes("가격 숫자 0개 — 평당·총액 모두 없음") &&
      axrRows[5].text.includes("지역을 먼저 되묻는 답변(95자)"),
  );
  check(
    "X-ray 발견: 가장 낮은 구간 Claude 기본형 50~80만 ↔ 가장 높은 구간 Gemini 고급형·Google 구조변경/확장형 200만~250만 원 이상 · 같은 150만~200만 구간을 3곳이 서로 다른 이름으로(Gemini 표준형 · Google 표준 전체 올수리 · GPT-6 마감 중심 공사) · 80만~120만 2곳 · 200만~250만 이상 2곳 · 24평이면 1,200만~6,000만 원(4,800만 원 차이)",
    axrText.includes("가장 낮은 구간 Claude ‘기본형’ 50~80만 원 ↔ 가장 높은 구간 Gemini ‘고급형’ · Google ‘구조변경/확장형’ 200만 ~ 250만 원 이상") &&
      axrText.includes("Claude ‘올수리(턴키)’는 200~250만 원") &&
      axrText.includes("같은 80만 ~ 120만 구간을 2곳이 서로 다른 이름으로 — Claude ‘중급형’ · Google ‘부분/실속형’") &&
      axrText.includes("같은 150만 ~ 200만 구간을 3곳이 서로 다른 이름으로 — Gemini ‘표준형’ · Google ‘표준 전체 올수리’ · GPT-6 ‘마감 중심 공사’") &&
      axrText.includes("같은 200만 ~ 250만 이상 구간을 2곳이 서로 다른 이름으로 — Gemini ‘고급형’ · Google ‘구조변경/확장형’") &&
      axrText.includes("50만 ~ 250만 원/평(이상 구간 포함)") &&
      axrText.includes("24평이면 1,200만 ~ 6,000만 원 (4,800만 원 차이)"),
  );
  check(
    "X-ray 출처·표본·정직 표기: 출처 GenRank.com · 측정일 2026-12-27 · 방법론 7.3 · 표본 AI 6곳 응답 중 평당 단가 13개(AI 4곳) + 총 공사비 2개(AI 1곳) · 가격 숫자 없음 1곳 · 공식 원자료 대조 0/13 · 13개 전부 기준 시점·지역·범위 원문에 없음(13/13) · 숫자 채우지 않고 그대로 표시 · % 없음",
    axrText.includes("출처 GenRank.com · 측정일 2026-12-27 · 방법론 7.3 · 표본 AI 6곳 응답 중 평당 단가 13개(AI 4곳) + 총 공사비 2개(AI 1곳) · 가격 숫자 없음 1곳 · 공식 원자료 대조 0/13") &&
      axrText.includes("평당 단가 13개 전부 기준 시점·지역·범위가 원문에 없음(13/13)") &&
      axrText.includes("평당 단가를 말하지 않은 2곳은 숫자를 채우지 않고 그대로 표시") &&
      !axrText.includes("%") &&
      !axrText.includes("호갱"),
  );
  const axrLinks = await page.locator(".axr-sub a.genrank-link").evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  check(
    "X-ray 머리 바로 옆 GenRank.com 원문 링크(질문 URL) + 질문 원문·측정 주 2026-12-27 · 방법론 7.3",
    axrLinks.length === 1 &&
      axrLinks[0] === "https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment" &&
      axrText.includes("아파트 인테리어 평당 단가 합리적인 업체 추천해 줘") &&
      axrText.includes("측정 주 2026-12-27 · 방법론 7.3"),
  );
  const colBottom = await page.evaluate(() => {
    const a = document.querySelector(".rcpt").getBoundingClientRect();
    const b = document.querySelector(".axr").getBoundingClientRect();
    const n = document.querySelector(".nego").getBoundingClientRect();
    return {
      rcptBottom: Math.round(a.bottom),
      axrBottom: Math.round(b.bottom),
      negoBottom: Math.round(n.bottom),
      axrTop: Math.round(b.top),
      gap: Math.round(b.top - n.bottom),
      axrHeight: Math.round(b.height),
    };
  });
  check(
    "데스크톱 여백 정리: 네고 박스 아래 오른쪽 빈칸을 AI 6곳 X-ray 가 채우고(간격 10~20px), 왼쪽 영수증 카드와 오른쪽 기둥(X-ray)의 밑선이 1px 안으로 정렬",
    colBottom.gap >= 10 && colBottom.gap <= 20 && Math.abs(colBottom.rcptBottom - colBottom.axrBottom) <= 1,
    `nego bottom ${colBottom.negoBottom} → xray top ${colBottom.axrTop} (gap ${colBottom.gap}) · rcpt bottom ${colBottom.rcptBottom} / axr bottom ${colBottom.axrBottom} · axr h ${colBottom.axrHeight}`,
  );

  await page.locator(".rcpt").scrollIntoViewIfNeeded();
  await elementShot(page, ".rcpt", "v4_02_desktop_receipt_card.png");
  await elementShot(page, ".nego", "v4_03_desktop_nego_box.png");
  await elementShot(page, ".axr", "v4_18_desktop_xray_card.png");

  /* C) 입력을 바꾸면 영수증도 바뀐다 */
  await setQuote(page, 32, 3000);
  await page.waitForFunction(() => document.querySelector("[data-receipt-index]")?.textContent === "63");
  const rcpt32 = (await page.locator(".rcpt").innerText()).replace(/\s+/g, " ");
  check(
    "32평 3,000만 원 → 평당 93.8만 원/평 · 지수 63 · −56.3만 원/평 · 32평 환산 −1,800만 원 낮음 · 드는 AI 구간 2/13곳(Claude 중급형 · Google 부분/실속형) · 번호 NT-261227-32-94",
    rcpt32.includes("93.8만 원/평") &&
      rcpt32.includes("하한 중앙값 대비 −56.3만 원/평") &&
      rcpt32.includes("32평 환산 −1,800만 원 낮음") &&
      rcpt32.includes("드는 AI 구간 2 / 13곳") &&
      rcpt32.includes("Claude 중급형 80~120만 원") &&
      rcpt32.includes("Google 부분/실속형 80만 ~ 120만 원") &&
      (await page.locator(".rcpt-serial").innerText()).includes("NT-261227-32-94"),
  );

  const cases = [
    {
      key: "above_max",
      pyeong: 24,
      total: 6120,
      expectIndex: "170",
      expectVerdict: "AI 13개 상한(250만 원/평)보다 높음",
      expectNego: ["상한이 평당 250만 원 이상이었는데", "평당 255만 원", "조정 가능한 부분"],
      toneLabel: "상한 초과 — 정중한 조율 요청",
    },
    {
      key: "above_upper_median",
      pyeong: 24,
      total: 4800,
      expectIndex: "133",
      expectVerdict: "상한 중앙값(190만 원/평)보다 높음",
      expectNego: ["상한 중앙값이 평당 190만 원", "평당 200만 원"],
      toneLabel: "상위 구간 — 정중한 조율 요청",
    },
    {
      key: "mid",
      pyeong: 24,
      total: 3600,
      expectIndex: "100",
      expectVerdict: "하한 중앙값~상한 중앙값 사이",
      expectNego: ["하한 중앙값 150만 원과 상한 중앙값 190만 원 사이"],
      toneLabel: "중간 구간 — 포함 범위 확인",
    },
    {
      key: "below_lower_median",
      pyeong: 24,
      total: 3000,
      expectIndex: "83",
      expectVerdict: "하한 중앙값(150만 원/평)보다 낮음",
      expectNego: ["하한 중앙값(150만 원/평)보다 낮아", "합리적인 편이에요"],
      toneLabel: "하한 중앙값 아래 — 적정·저렴 확인",
    },
    {
      key: "below_min",
      pyeong: 24,
      total: 960,
      expectIndex: "27",
      expectVerdict: "하한 최저(50만 원/평)보다 낮음",
      expectNego: ["하한 최저(50만 원/평)보다 낮아서", "빠진 부분은 없는지"],
      toneLabel: "하한 최저 아래 — 포함 범위 확인 필요",
    },
  ];
  let verdictOk = true;
  const verdictDetail = [];
  for (const c of cases) {
    await setQuote(page, c.pyeong, c.total, "A업체");
    await page.waitForFunction((v) => document.querySelector("[data-receipt-index]")?.textContent === v, c.expectIndex);
    const v = await page.locator("[data-receipt-verdict]").getAttribute("data-receipt-verdict");
    const vText = (await page.locator(".rcpt-verdict").innerText()).replace(/\s+/g, " ");
    const toneLabel = await page.locator("[data-nego-tone-label]").innerText();
    const negoText = await page.locator("[data-nego-text]").innerText();
    const ok =
      v === c.key &&
      vText.includes(c.expectVerdict) &&
      toneLabel === c.toneLabel &&
      c.expectNego.every((s) => negoText.includes(s)) &&
      negoText.startsWith("A업체 사장님,") &&
      !negoText.includes("\n");
    if (!ok) verdictOk = false;
    verdictDetail.push(`${c.key}:${v === c.key ? "ok" : "FAIL(" + v + ")"}`);
  }
  check(
    "다섯 구간 판정·지수·네고 1줄: 255만(상한 초과·170) / 200만(상위·133) / 150만(중간·100) / 125만(하한 중앙값 아래·83) / 40만(하한 최저 아래·27) — 모두 그 위치에 맞는 문구·업체명·한 줄",
    verdictOk,
    verdictDetail.join(" · "),
  );
  await setQuote(page, 24, 6120, "A업체");
  await page.waitForFunction(() => document.querySelector("[data-receipt-index]")?.textContent === "170");
  await elementShot(page, ".rcpt", "v4_04_desktop_receipt_high_255.png");
  await elementShot(page, ".nego", "v4_05_desktop_nego_high_255.png");

  // 0평 → 영수증 자리 안내
  await page.fill('input[aria-label="평수"]', "0");
  await page.waitForSelector('[data-notice="receipt-invalid"]');
  check(
    "0평 입력 → 영수증 자리에 role=status (data-notice=receipt-invalid) 안내 · AI 6곳 X-ray 는 그대로 표시",
    (await page.locator('[data-notice="receipt-invalid"]').getAttribute("role")) === "status" &&
      (await page.locator('[data-notice="receipt-invalid"]').innerText()).includes("영수증이 발급됩니다") &&
      (await page.locator(".rcpt-wrap-invalid .axr").count()) === 1 &&
      (await page.locator(".axr-row").count()) === 6 &&
      (await page.locator(".axr-seg").count()) === 13,
  );

  /* D) 복사·토스트·fallback·PNG */
  await setQuote(page, 24, 3000, "A업체");
  await page.waitForFunction(() => document.querySelector("[data-receipt-index]")?.textContent === "83");
  await page.click('[data-action="copy-receipt"]');
  await page.waitForSelector('.qr-toast[data-toast-show="1"]');
  const clipReceipt = await page.evaluate(() => navigator.clipboard.readText());
  const toastReceipt = await page.locator(".qr-toast").innerText();
  check(
    "「영수증 복사」 → 클립보드에 영수증 텍스트(번호·하한 중앙값 150만 원/평·지수 83·출처·측정일·표본) + 완료 토스트",
    clipReceipt.includes("No. NT-261227-24-125") &&
      clipReceipt.includes("하한 중앙값  150만 원/평") &&
      clipReceipt.includes("거품·호갱 지수  83") &&
      clipReceipt.includes("출처 GenRank.com · 측정일 2026-12-27") &&
      clipReceipt.includes("표본 AI 4곳 평당 단가 13개") &&
      toastReceipt.includes("영수증을 복사했습니다") &&
      (await page.locator(".qr-toast").getAttribute("data-toast")) === "ok",
    clipReceipt.split("\n")[0] + " …",
  );
  await shot(page, "v4_06_desktop_receipt_copied_toast.png", { clip: { x: 0, y: 0, width: 1280, height: 800 } });

  await page.click('[data-action="copy-nego"]');
  await page.waitForFunction(() => document.querySelector(".qr-toast")?.textContent?.includes("네고 1줄을 복사했습니다"));
  const clipNego = await page.evaluate(() => navigator.clipboard.readText());
  const negoShown = await page.locator("[data-nego-text]").innerText();
  check(
    "「네고 1줄 복사」 → 클립보드 = 화면 문구 그대로 · 줄바꿈 없음 · A업체 사장님 · 24평 3,000만 원(평당 125만 원) + 완료 토스트",
    clipNego === negoShown &&
      !clipNego.includes("\n") &&
      clipNego.startsWith("A업체 사장님, 24평 3,000만 원(평당 125만 원)") &&
      (await page.locator(".qr-toast").innerText()).includes("네고 1줄을 복사했습니다"),
    clipNego.slice(0, 60) + "…",
  );
  await page.locator(".nego").scrollIntoViewIfNeeded();
  await shot(page, "v4_07_desktop_nego_copied_toast.png");

  // PNG 저장
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click('[data-action="save-receipt-png"]')]);
  const pngPath = path.join(SHOTS, "v4_receipt_png_sample.png");
  await dl.saveAs(pngPath);
  const buf = fs.readFileSync(pngPath);
  const sigOk = buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const pngW = sigOk ? buf.readUInt32BE(16) : 0;
  const pngH = sigOk ? buf.readUInt32BE(20) : 0;
  report.screenshots.push("docs/screenshots/v4_receipt_png_sample.png");
  check(
    "「영수증 PNG 저장」 → 다운로드 파일(numtrail-receipt-NT-261227-24-125.png) 이 PNG 서명 · 720px 폭 · 20KB 이상",
    dl.suggestedFilename() === "numtrail-receipt-NT-261227-24-125.png" && sigOk && pngW === 720 && pngH > 900 && buf.length > 20000,
    `${buf.length} bytes · ${pngW}×${pngH}`,
  );

  // fallback 1단계: clipboard API 거부 → execCommand 로 복사
  await page.evaluate(() => {
    window.__origWrite = navigator.clipboard.writeText.bind(navigator.clipboard);
    navigator.clipboard.writeText = () => Promise.reject(new Error("denied for test"));
  });
  await page.click('[data-action="copy-nego"]');
  await page.waitForTimeout(250);
  const clipFallback = await page.evaluate(() => navigator.clipboard.readText());
  const toastFallback = await page.locator(".qr-toast").innerText();
  check(
    "클립보드 API 가 거부되면 execCommand fallback 으로 복사 성공 + 완료 토스트",
    clipFallback === negoShown && toastFallback.includes("네고 1줄을 복사했습니다"),
    `toast=${toastFallback}`,
  );

  // fallback 2단계: 둘 다 실패 → 직접 복사 상자
  await page.evaluate(() => {
    document.execCommand = () => false;
  });
  await page.click('[data-action="copy-nego"]');
  await page.waitForSelector('[data-fallback="copy"]');
  const fbText = await page.locator('[data-fallback="copy"] textarea').inputValue();
  const toastFail = await page.locator(".qr-toast").innerText();
  check(
    "클립보드·execCommand 둘 다 실패하면 직접 복사 상자(data-fallback=copy)에 문구가 담기고 경고 토스트(warn)",
    fbText === negoShown && toastFail.includes("클립보드에 접근하지 못했습니다") && (await page.locator(".qr-toast").getAttribute("data-toast")) === "warn",
  );
  await page.locator(".rcpt-fallback").scrollIntoViewIfNeeded();
  await shot(page, "v4_08_desktop_copy_fallback_box.png");

  await page.locator("#genrank-api").scrollIntoViewIfNeeded();
  await shot(page, "v4_09_desktop_evidence.png");
  await page.screenshot({ path: path.join(SHOTS, "v4_17_desktop_full.png"), fullPage: true });
  report.screenshots.push("docs/screenshots/v4_17_desktop_full.png");
  await ctx.close();
}

/* ── E: 모바일 390×844 ──────────────────────────────────────────────────── */
{
  const ctx = await newCtx({ width: 390, height: 844 }, true);
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(200);

  const b = {
    title: await box(page, ".qr-title"),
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
    `title ${b.title?.bottom} · pyeong ${b.pyeong?.bottom} · total ${b.total?.bottom} · read ${b.read?.bottom} · ruler ${b.ruler?.bottom} · finding ${b.finding?.bottom} · kakao ${b.kakao?.bottom} · save ${b.save?.bottom}`,
  );
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  check("모바일 390 가로 넘침 0 (첫 화면)", sw <= 390, `scrollWidth=${sw}`);
  await shot(page, "v4_10_mobile_fold_390x844.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });

  // 영수증·네고 카드 — 390px 안에 들어오는지 + 값
  await page.locator(".rcpt").scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  const fit = await page.evaluate(() => {
    const rc = document.querySelector(".rcpt").getBoundingClientRect();
    const ng = document.querySelector(".nego").getBoundingClientRect();
    const over = [];
    for (const el of document.querySelectorAll(".rcpt *, .nego *")) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && (r.right > 390.5 || r.left < -0.5)) over.push(`${el.tagName}.${el.className}`);
    }
    return {
      rcW: Math.round(rc.width),
      ngW: Math.round(ng.width),
      rcRight: Math.round(rc.right),
      ngRight: Math.round(ng.right),
      over: over.slice(0, 5),
      sw: document.documentElement.scrollWidth,
    };
  });
  check(
    "모바일에서 영수증·네고 카드가 390px 안에 들어온다(넘침 0 · scrollWidth 390)",
    fit.sw <= 390 && fit.over.length === 0 && fit.rcRight <= 390 && fit.ngRight <= 390,
    `rcpt w=${fit.rcW} right=${fit.rcRight} · nego w=${fit.ngW} right=${fit.ngRight} · over=${fit.over.join(",") || "0"}`,
  );
  const rcptMobile = (await page.locator(".rcpt").innerText()).replace(/\s+/g, " ");
  check(
    "모바일 영수증에도 같은 값: 하한 중앙값 150만 원/평 · 지수 83 · 출처·측정일 2026-12-27 · 표본 13개",
    rcptMobile.includes("하한 중앙값 150만 원/평") &&
      rcptMobile.includes("100 = 하한 중앙값") &&
      rcptMobile.includes("출처 GenRank.com · 측정일 2026-12-27 · 방법론 7.3") &&
      rcptMobile.includes("표본 AI 4곳 평당 단가 13개"),
  );
  await shot(page, "v4_11_mobile_receipt_card.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });
  await elementShot(page, ".rcpt", "v4_11b_mobile_receipt_element.png");
  // X-ray — 모바일 390px 안에 들어오는지 + 핵심 문구 + 스크린샷
  const axrMobile = (await page.locator(".axr").innerText()).replace(/\s+/g, " ");
  const axrFit = await page.evaluate(() => {
    const el = document.querySelector(".axr");
    const r = el.getBoundingClientRect();
    const over = [];
    for (const e of document.querySelectorAll(".axr *")) {
      const b = e.getBoundingClientRect();
      if (b.width > 0 && (b.right > 390.5 || b.left < -0.5)) over.push(`${e.tagName}.${e.className}`);
    }
    return {
      w: Math.round(r.width),
      right: Math.round(r.right),
      over: over.slice(0, 5),
      segs: document.querySelectorAll(".axr-seg").length,
      rows: document.querySelectorAll(".axr-row").length,
      sw: document.documentElement.scrollWidth,
    };
  });
  check(
    "모바일 X-ray 카드가 390px 안에 들어온다(넘침 0 · 6모델 · 막대 13개) · 평당 단가 미제시·가격 숫자 0개·출처 그대로",
    axrFit.sw <= 390 &&
      axrFit.right <= 390 &&
      axrFit.over.length === 0 &&
      axrFit.rows === 6 &&
      axrFit.segs === 13 &&
      axrMobile.includes("평당 단가 미제시 — 총 공사비만 (원/건)") &&
      axrMobile.includes("가격 숫자 0개 — 평당·총액 모두 없음") &&
      axrMobile.includes("출처 GenRank.com · 측정일 2026-12-27 · 방법론 7.3"),
    `w=${axrFit.w} right=${axrFit.right} rows=${axrFit.rows} segs=${axrFit.segs} over=${axrFit.over.join(",") || "0"}`,
  );
  await page.locator(".axr").scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  await shot(page, "v4_19_mobile_xray_scrolled.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });
  await elementShot(page, ".axr", "v4_20_mobile_xray_element.png");
  await page.locator(".nego").scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  await shot(page, "v4_12_mobile_nego_box.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });
  await elementShot(page, ".nego", "v4_12b_mobile_nego_element.png");

  // 영수증·네고 버튼 터치 영역 + 복사 토스트 (모바일)
  await page.click('[data-action="copy-nego"]');
  await page.waitForSelector('.qr-toast[data-toast-show="1"]');
  const clipM = await page.evaluate(() => navigator.clipboard.readText());
  check(
    "모바일 「네고 1줄 복사」 → 클립보드 = 화면 문구 · 완료 토스트 화면 하단에 표시",
    clipM === (await page.locator("[data-nego-text]").innerText()) && (await page.locator(".qr-toast").innerText()).includes("네고 1줄을 복사했습니다"),
  );
  await shot(page, "v4_13_mobile_nego_copied_toast.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });

  // 저장 2곳 → 비교함(터치 영역 확인용 버튼들도 생김)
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
  check("모바일에서도 2곳 저장 → 비교표·차액(평당 20만 원 · 480만 원)", gapText.includes("평당 20만 원") && gapText.includes("480만 원"), gapText.replace(/\n/g, " "));

  // 터치 영역 전수 측정 (열려 있는 화면의 버튼·입력·셀렉트·summary·체크박스 행·링크)
  const touch = await page.evaluate(() => {
    const small = [];
    const isHidden = (el) => {
      let n = el;
      while (n && n !== document.body) {
        const st = getComputedStyle(n);
        if (st.display === "none" || st.visibility === "hidden") return true;
        n = n.parentElement;
      }
      return false;
    };
    const checkEl = (el, label) => {
      if (isHidden(el)) return;
      if (el.closest("details:not([open])")) return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      if (r.height < 43.5) small.push(`${label} "${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 14)}" h=${Math.round(r.height)}`);
    };
    for (const el of document.querySelectorAll("button, select, input:not([type=checkbox]), textarea, summary")) {
      if (el.closest(".site-main details:not([open])")) continue;
      checkEl(el, el.tagName);
    }
    for (const el of document.querySelectorAll(".top-nav a, .qr-questions .qr-q-list label, .qr-hit-links a, .qr-finding-source a, .rcpt-foot a, .axr-sub a, .rcpt-actions button, .nego-actions button, .qr-mini")) {
      checkEl(el, el.tagName === "A" ? "A" : el.tagName === "LABEL" ? "LABEL" : el.tagName);
    }
    return { small, sw: document.documentElement.scrollWidth };
  });
  check(
    "모바일 터치 영역 ≥44px: 버튼·입력·셀렉트·summary·체크박스 행·꼬리표/GenRank 링크·X-ray GenRank 링크·비교함 버튼 전부(44px 미만 0개)",
    touch.small.length === 0,
    touch.small.slice(0, 8).join(" | ") || "0개",
  );
  check("모바일 가로 넘침 0 (끝까지 스크롤 후)", touch.sw <= 390, `scrollWidth=${touch.sw}`);

  await page.locator(".rcpt").scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  await shot(page, "v4_14_mobile_receipt_scrolled.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });
  await page.locator(".qr-saved").scrollIntoViewIfNeeded();
  await shot(page, "v4_15_mobile_compare_box.png", { clip: { x: 0, y: 0, width: 390, height: 844 } });
  await page.screenshot({ path: path.join(SHOTS, "v4_16_mobile_full.png"), fullPage: true });
  report.screenshots.push("docs/screenshots/v4_16_mobile_full.png");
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
fs.writeFileSync(path.join(SHOTS, "v4_report.json"), JSON.stringify(report, null, 2) + "\n", "utf-8");
process.exit(passed === total && report.consoleErrors.length === 0 && report.badResponses.length === 0 ? 0 : 1);
