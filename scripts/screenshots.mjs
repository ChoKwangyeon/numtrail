#!/usr/bin/env node
/**
 * 로컬 정적 export(out/)를 로컬 HTTP 로 띄워 Playwright(chrome-headless-shell)로 실화면 스크린샷을 찍는다.
 * - 외부 네트워크 0 (127.0.0.1 only) · 공유 브라우저 도구 아님
 * - 실행: CHROME_BIN=... LD_LIBRARY_PATH=... node scripts/screenshots.mjs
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
    const nf = path.join(OUT, "404.html");
    res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
    res.end(fs.existsSync(nf) ? fs.readFileSync(nf) : "not found");
    return;
  }
  const ext = path.extname(f);
  res.writeHead(200, { "content-type": TYPES[ext] || "application/octet-stream", "cache-control": "no-store" });
  fs.createReadStream(f).pipe(res);
});

await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
const BASE = `http://127.0.0.1:${port}`;
const report = { base: BASE, screenshots: [], checks: [], consoleErrors: [] };

function shotPath(name) {
  const p = path.join(SHOTS, name);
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
  });
  return ctx;
}

function check(name, cond, detail = "") {
  report.checks.push({ name, pass: Boolean(cond), detail });
  console.log(`[${cond ? "PASS" : "FAIL"}] ${name}${detail ? " · " + detail : ""}`);
}
const stale = (txt) => /v0\.2\.[456]|스냅샷 v2\.[456]|verify_v2_[456]/.test(txt);

// ── Desktop 1280 ─────────────────────────────────────────────────────────
{
  const ctx = await newCtx({ width: 1280, height: 900 });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.screenshot({ path: shotPath("01_home_desktop_empty.png"), fullPage: true });
  check("desktop 첫 화면: 예시 칩 4개", (await page.locator(".chip").count()) === 4);
  check(
    "desktop 첫 화면: 예시 결과 미리보기 배너 + 교열 결과(근거 찾음)가 미리 채워져 있음",
    (await page.locator(".demo-banner").count()) === 1 &&
      (await page.locator(".demo-banner").innerText()).includes("예시 결과 미리보기") &&
      (await page.locator(".result-block .state-badge").count()) === 1 &&
      (await page.locator(".result-block").first().innerText()).includes("근거 찾음 · 저장 답변과 일치"),
  );
  const firstHtml = await (await fetch(BASE + "/")).text();
  check(
    "첫 HTML(서버 렌더): GenRank.com 질문 페이지 링크 7개 이상 + 데모 결과 문장 포함 (JS 실행 전)",
    (firstHtml.match(/https:\/\/www\.genrank\.com\/ko-kr\/q\//g) || []).length >= 7 &&
      firstHtml.includes("가성비 타이어로 금호 솔루스 TA21은 94,000원입니다.") &&
      firstHtml.includes("예시 결과 미리보기"),
    `q-links=${(firstHtml.match(/https:\/\/www\.genrank\.com\/ko-kr\/q\//g) || []).length}`,
  );
  const evText = await page.locator("#genrank-api").innerText();
  check(
    "GenRank.com API v2 근거 블록: 엔드포인트·HTTP 200·응답 해시 대조·정적 HTML",
    evText.includes("GenRank.com API v2 — 이 화면의 데이터는 이렇게 읽었습니다") &&
      evText.includes("/runs?language=ko&scope=national&weeks=2") &&
      evText.includes("/questions/tires-offer-value-price-ko/results?language=ko&week=2026-12-27") &&
      (evText.includes("HTTP 200") || evText.includes("HTTP\n200") || evText.includes("주입되지 않아")) &&
      evText.includes("응답 해시 대조") &&
      (await page.locator(".finding-card").count()) === 4,
  );

  // ── v2.8 신규: 잘린 꼬리 X-ray · 분석 카드 · 보관함 · 주간 갱신(.ics) ──
  const xrayText = await page.locator(".xray").innerText();
  check(
    "잘린 꼬리 X-ray: 일반 복사(위험) 기본 상태 — 5개 꼬리 경고 칩 + '이게 빠지면' 1줄",
    (await page.locator(".xray").count()) === 1 &&
      xrayText.includes("일반 복사") &&
      xrayText.includes("꼬리까지 복사") &&
      (await page.locator(".xray .tail-chip.is-warn").count()) === 5 &&
      xrayText.includes("이게 빠지면 —") &&
      xrayText.includes("꼬리 0/5"),
  );
  await page.getByRole("tab", { name: /꼬리까지 복사/ }).click();
  const xraySafe = await page.locator(".xray").innerText();
  check(
    "잘린 꼬리 X-ray: 꼬리까지 복사 탭 → 5개 칩이 모두 채워짐/확인 필요로 바뀌고 문장이 교체됨",
    (await page.locator(".xray.xray-safe").count()) === 1 &&
      (await page.locator(".xray .tail-chip.is-ok").count()) + (await page.locator(".xray .tail-chip.is-unknown").count()) === 5 &&
      (await page.locator(".xray .tail-chip.is-warn").count()) === 0 &&
      xraySafe.includes("원문에서 복원") &&
      xraySafe.includes("꼬리표: ") &&
      xraySafe.includes("출처: GenRank.com"),
  );
  await page.getByRole("button", { name: "꼬리까지 복사 문장 복사 (보관함 저장)" }).click();
  const xrayClip = await page.evaluate(() => navigator.clipboard.readText());
  check(
    "잘린 꼬리 X-ray: 꼬리까지 복사 문장이 실제 클립보드로 복사·보관함 저장",
    xrayClip.includes("출처: GenRank.com") &&
      xrayClip.includes("꼬리표: ") &&
      xrayClip.includes("/t/clm_") &&
      (await page.locator(".vault-count strong").innerText()) === "1",
    xrayClip.slice(0, 40),
  );
  check(
    "이번 주 공개 숫자 86건 분석 카드: 막대 4개(81/56/69/86)·비율·안내 링크",
    (await page.locator(".analysis-card .bar-row").count()) === 4 &&
      (await page.locator(".analysis-card .bar-row").nth(0).innerText()).includes("81") &&
      (await page.locator(".analysis-card .bar-row").nth(0).innerText()).includes("94%") &&
      (await page.locator(".analysis-card .bar-row").nth(1).innerText()).includes("56") &&
      (await page.locator(".analysis-card .bar-row").nth(2).innerText()).includes("69") &&
      (await page.locator(".analysis-card .bar-row").nth(3).innerText()).includes("86") &&
      (await page.locator(".analysis-card .bar-fill").evaluateAll((els) => els.map((e) => e.style.width))).join(",") === "94%,65%,80%,100%" &&
      (await page.locator(".analysis-card .analysis-jump").getAttribute("href")) === "#analysis-examples",
  );
  const repCount = await page.locator(".rep-item").count();
  check(
    "질문별 대표 사례 7개: 꼬리표 페이지 링크(/t/clm_…)와 GenRank.com 원문 링크",
    repCount === 7 &&
      (await page.locator(".rep-item .rep-links a[href^='/t/clm_']").count()) === 7 &&
      (await page.locator(".rep-item .rep-num[href^='/t/clm_']").count()) === 7 &&
      (await page.locator(".rep-item a[href^='https://www.genrank.com/ko-kr/q/']").count()) === 7,
    `rep=${repCount}`,
  );
  const weeklyText = await page.locator("#weekly").innerText();
  const icsHref = await page.locator("#weekly a[download]").getAttribute("href");
  const icsRes = await fetch(BASE + icsHref);
  const icsBody = await icsRes.text();
  check(
    "주간 갱신: 이번 주·다음 주·직전 주 상태 + 매주 월요일 .ics 실제 다운로드(200 · VCALENDAR · RRULE)",
    icsHref === "/numtrail-weekly.ics" &&
      icsRes.status === 200 &&
      icsBody.includes("BEGIN:VCALENDAR") &&
      icsBody.includes("RRULE:FREQ=WEEKLY;BYDAY=MO") &&
      weeklyText.includes("2026-12-27") &&
      weeklyText.includes("2027-01-03") &&
      weeklyText.includes("2027-01-04") &&
      weeklyText.includes("매주 월요일 09:00"),
    icsHref,
  );
  check(
    "보관함: 예시 1건은 '저장 안 됨'으로 구분 표시 · X-ray 복사로 저장된 예시는 '담김' 상태",
    (await page.locator(".vault-example .example-badge").innerText()).includes("예시 1건 · 저장 안 됨") &&
      (await page.locator(".vault-example button").innerText()).includes("담김") &&
      (await page.locator(".vault-list .vault-item").count()) === 1,
  );
  await page.locator(".vault-manual summary").click();
  await page.getByLabel("꼬리표 ID 직접 입력").fill("clm_442f6536dfdc");
  await page.getByRole("button", { name: "저장", exact: true }).click();
  const countAfterAdd = await page.locator(".vault-count strong").innerText();
  await page.locator(".vault-list .vault-item").first().getByRole("button", { name: /보관함에서 삭제/ }).click();
  const countAfterRemove = await page.locator(".vault-count strong").innerText();
  check("보관함: claimId 직접 저장 → 2개, 개별 삭제 → 1개 (localStorage 실제 저장·삭제)", countAfterAdd === "2" && countAfterRemove === "1", `${countAfterAdd}→${countAfterRemove}`);
  const homeFooter = await page.locator("footer").innerText();
  check("desktop 푸터 버전: NumTrail v0.2.7 · 스냅샷 v2.7 (구버전 문자열 0)", homeFooter.includes("NumTrail v0.2.7") && homeFooter.includes("스냅샷 v2.7") && !/v0\.2\.[456]|스냅샷 v2\.[456]/.test(homeFooter), homeFooter.replace(/\n/g, " ").trim());
  check("desktop 첫 화면 본문에 구버전 문자열(v0.2.4/5/6 · 스냅샷 v2.4/5/6) 0", !stale(await page.locator("body").innerText()));

  // 타이어 예시 칩
  await page.getByRole("button", { name: "타이어 가격" }).click();
  await page.waitForSelector(".result-block");
  let text = await page.locator(".result-block").first().innerText();
  check("타이어 칩 → '근거 찾음' 교열문 (영문 enum 미노출)", text.includes("94,000원") && text.includes("근거 찾음 · 저장 답변과 일치") && !text.split("판정 코드")[0].includes("exact_match"));
  check("교열문 꼬리표는 지금 서빙 중인 origin 으로 조립 (siteUrl · window.location.origin)", text.includes("출처: GenRank.com") && text.includes(`꼬리표: ${BASE}/t/clm_`) && !text.includes("numtrail.example"));
  check("단일 숫자 결과: 요약 줄 배지 중복 없음(카드 머리에만 배지 1개)", (await page.locator(".result-summary .state-badge").count()) === 0 && (await page.locator(".result-block .state-badge").count()) === 1);
  check("기본 교열문은 짧게 복사 문장(질문 URL 제외 · 꼬리표·출처 유지)", text.includes("짧게 복사") && text.includes("전체 문장 복사") && !text.split("판정 코드")[0].includes("/ko-kr/q/"));

  // ── v2.8 신규: 공유용 진단 카드 (Canvas PNG 저장 + 텍스트 복사 + 미리보기) ──
  check("공유용 진단 카드: 결과 카드 안에 버튼 3개(PNG 저장·미리보기·텍스트 복사)", (await page.locator(".result-block .share-card").count()) === 1 && (await page.locator(".share-card-actions button").count()) === 3);
  await page.getByRole("button", { name: "진단 카드 텍스트 복사" }).first().click();
  const cardClip = await page.evaluate(() => navigator.clipboard.readText());
  check(
    "진단 카드 텍스트 복사: 문장 + 꼬리 5종 + 출처: GenRank.com + 측정 주 + 응답 해시 배지",
    cardClip.startsWith("[숫자꼬리 인용 진단 카드]") &&
      cardClip.includes("문장: ") &&
      cardClip.includes("· 기준 시점: ") &&
      cardClip.includes("· 모집단: ") &&
      cardClip.includes("· 분모/단위: ") &&
      cardClip.includes("· 조건/제외: ") &&
      cardClip.includes("· 방법론: ") &&
      cardClip.includes("출처: GenRank.com · 측정 주 2026-12-27") &&
      cardClip.includes("응답 해시 "),
    cardClip.length,
  );
  const [cardDownload] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "진단 카드 PNG 저장" }).first().click(),
  ]);
  const previewImg = page.locator(".share-card-preview img").first();
  await previewImg.waitFor({ timeout: 5000 });
  const previewInfo = await previewImg.evaluate((el) => ({ src: el.getAttribute("src")?.slice(0, 22), w: el.getAttribute("width"), h: el.getAttribute("height") }));
  check(
    "진단 카드 PNG 저장: 1200×675 PNG 파일 내려받기(numtrail-card-clm_….png) + Canvas 미리보기 렌더",
    cardDownload.suggestedFilename().startsWith("numtrail-card-clm_") &&
      cardDownload.suggestedFilename().endsWith(".png") &&
      previewInfo.src === "data:image/png;base64," &&
      previewInfo.w === "1200" &&
      previewInfo.h === "675",
    `${cardDownload.suggestedFilename()} · ${JSON.stringify(previewInfo)}`,
  );
  await page.screenshot({ path: shotPath("02_home_desktop_tire_exact.png"), fullPage: true });

  // 조건 직접 채우기 → 사용자 조건 문장
  await page.getByLabel("타이어 규격 채우기").fill("205/55R16");
  text = await page.locator(".result-block").first().innerText();
  check("사용자 입력 조건은 별도 문장으로 붙는다", text.includes("아래 조건은 작성자가 덧붙인 것이며 AI 답변에는 없습니다: 타이어 규격 205/55R16."));
  await page.screenshot({ path: shotPath("03_home_desktop_user_condition.png"), fullPage: true });

  // 복사 → 토스트 + localStorage
  await page.getByRole("button", { name: "짧게 복사" }).first().click();
  await page.waitForSelector(".toast");
  const toast = await page.locator(".toast").innerText();
  check("복사 토스트 문구 = 계약 문구 · 인라인(고정 아님 — 조건 슬롯을 가리지 않음)", toast === "출처와 꼬리표 링크가 포함된 문장을 복사했습니다." && (await page.locator(".toast").evaluate((el) => getComputedStyle(el).position)) === "static", toast);
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  check("클립보드 문장에 출처·절대주소 꼬리표 포함 (서빙 origin)", clip.includes("출처: GenRank.com") && clip.includes(`${BASE}/t/clm_`) && clip.includes("꼬리표: "));
  await page.screenshot({ path: shotPath("04_home_desktop_copied_toast.png"), fullPage: false });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("numtrail_my_claims") || "[]").length);
  check("복사한 꼬리표 ID가 브라우저 localStorage 에 저장 (문장 전문 미저장)", saved >= 1 && (await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("numtrail_claim_")).length)) === 0);

  // 스드메 → ambiguous 후보 2개 → 선택 → 교열문
  await page.getByRole("button", { name: "스드메 중간값" }).click();
  await page.waitForSelector(".candidate");
  check("스드메 300만 원 → 후보 2개(후보 선택 상태) · 이전 토스트 즉시 제거", (await page.locator(".candidate").count()) === 2 && (await page.locator(".toast").count()) === 0);
  await page.screenshot({ path: shotPath("05_home_desktop_sdme_ambiguous.png"), fullPage: true });
  await page.locator(".candidate", { hasText: "GPT-6 Luna" }).first().getByRole("button").click();
  await page.waitForFunction(() => document.querySelectorAll(".candidate").length === 0);
  text = await page.locator(".result-block").first().innerText();
  check("후보 선택 후 GPT-6 Luna 교열문 생성(고른 뒤 재검사 결과 반영)", text.includes("GPT-6 Luna") && text.includes("300만 원") && text.includes("짧게 복사"));
  await page.screenshot({ path: shotPath("06_home_desktop_sdme_selected.png"), fullPage: true });

  // 공기청정기 → partial(지표 확인 질문) → 확인 → [1] 문장
  await page.getByRole("button", { name: "공기청정기 청정면적" }).click();
  await page.waitForSelector(".confirm-box");
  const confirmMsg = await page.locator(".confirm-box .confirm-msg").innerText();
  check("공기청정기 청정면적 48㎡ → partial_match + '원문은 사용면적입니다. 같은 뜻으로 쓰셨나요?'", confirmMsg.includes("원문은 '사용면적'입니다. 같은 뜻으로 쓰셨나요?"), confirmMsg);
  await page.screenshot({ path: shotPath("07_home_desktop_air_partial_confirm.png"), fullPage: true });
  await page.getByRole("button", { name: /이 숫자가 맞습니다/ }).click();
  await page.waitForSelector(".sentence");
  text = await page.locator(".result-block").first().innerText();
  const airHtml = await page.locator(".result-block").first().innerHTML();
  check("공기청정기 교열문: 인용 번호 [1] 언급 · 거짓 부재 단정 없음", text.includes("인용 번호 [1]이 있으나") && !/출처는\s*(이\s*)?답변에\s*적혀\s*있지\s*않습니다/.test(text));
  const badgeAfter = await page.locator(".result-block .state-badge").first().innerText();
  check("확인 뒤에는 '확인 필요' 배지가 아니라 '확인한 숫자 · 교열 문장' 배지", badgeAfter.trim() === "확인한 숫자 · 교열 문장", badgeAfter);
  check("조건 슬롯과 같은 이름의 선반 입력칸(기준 시점)이 중복으로 나오지 않는다", (await page.getByLabel("기준 시점 채우기").count()) === 0 && (await page.getByLabel("기준 시점 직접 입력").count()) >= 1);
  void airHtml;
  await page.screenshot({ path: shotPath("08_home_desktop_air_editor.png"), fullPage: true });

  // 내 문장 입력 + no_match
  await page.locator("#draft").fill("제 아이폰은 120만 원입니다.");
  await page.getByRole("button", { name: "교열하기 →" }).click();
  await page.waitForSelector(".state-no_match");
  text = await page.locator(".result-block").first().innerText();
  check("no_match → 체크리스트 4항목 + 'GenRank 근거 없음 · 사용자 입력' · 이전 토스트 없음", text.includes("아래 항목은 입력하신 숫자를 인용할 때 확인할 수 있는 일반적인 조건입니다") && text.includes("GenRank 근거 없음 · 사용자 입력") && (await page.locator(".toast").count()) === 0);
  await page.screenshot({ path: shotPath("09_home_desktop_nomatch.png"), fullPage: true });

  // method · case · t · my
  await page.goto(BASE + "/method/", { waitUntil: "networkidle" });
  await page.screenshot({ path: shotPath("10_method_desktop.png"), fullPage: true });
  await page.goto(BASE + "/w/2026-12-27/cases/case-03-tire-ta21/", { waitUntil: "networkidle" });
  await page.screenshot({ path: shotPath("11_case_tire_desktop.png"), fullPage: true });
  const tLink = await page.locator('a[href^="/t/"]').first().getAttribute("href");
  await page.goto(BASE + tLink, { waitUntil: "networkidle" });
  const tText = await page.locator("body").innerText();
  check("꼬리표 페이지: '측정 시점 고정 기록'(정직 표기) · 미래 주 하드코딩 0 · 복사문 꼬리표는 서빙 origin 으로 조립", tText.includes("측정 시점 고정 기록") && tText.includes("이번 주 답변에 남아 있음") && !tText.includes("2027-01-03") && !tText.includes("not_checked") && tText.includes(`꼬리표: ${BASE}/t/clm_`));
  check("꼬리표 페이지에 자리표시 도메인 0건", !tText.includes("numtrail.example"));
  const tH1 = await page.locator("h1").first().innerText();
  check("꼬리표 상단 제목에는 내부 ID(clm_…)가 아니라 숫자만 · 내부 ID는 접힌 상세에", !tH1.includes("clm_") && tH1.includes("94,000원") && tText.includes("내부 ID · 추적 키") && tText.includes("trackingKey"));
  const tJsonHref = await page.locator('a[href$=".json"]').first().getAttribute("href");
  check("정적 JSON 링크는 withBasePath 로 조립(basePath 없으면 /t/{id}.json)", tJsonHref === `/t/${tLink.split("/")[2]}.json`, String(tJsonHref));
  const headHtml = await page.content();
  const tailOgImage = `/og/claim/${tLink.split("/")[2]}.png`;
  check("꼬리표 페이지 canonical·페이지별 고유 og:image 존재", headHtml.includes('rel="canonical"') && headHtml.includes('property="og:image"') && headHtml.includes(tailOgImage), tailOgImage);
  await page.screenshot({ path: shotPath("12_tail_tag_desktop.png"), fullPage: true });
  await page.goto(BASE + "/my/", { waitUntil: "networkidle" });
  const myText = await page.locator("body").innerText();
  check("/my: 복사한 꼬리표 목록(localStorage)", myText.includes("내가 복사한 숫자 꼬리표") && (await page.locator(".list-clean li").count()) >= 1);
  check("/my: 항목마다 복사 버튼(ClaimCopyBlock)이 있고 문장 전문은 저장하지 않는다", (await page.locator(".list-clean li .copy-button-wrap button").count()) >= 1 && (await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("numtrail_claim_")).length)) === 0);
  await page.screenshot({ path: shotPath("13_my_tags_desktop.png"), fullPage: true });
  await ctx.close();
}

// ── Mobile 390 ───────────────────────────────────────────────────────────
{
  const ctx = await newCtx({ width: 390, height: 844 }, true);
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.screenshot({ path: shotPath("20_home_mobile_empty.png"), fullPage: true });
  await page.getByRole("button", { name: "타이어 가격" }).click();
  await page.waitForSelector(".result-block");
  await page.getByLabel("타이어 규격 채우기").fill("205/55R16");
  await page.screenshot({ path: shotPath("21_home_mobile_tire_result.png"), fullPage: true });
  const overflow1 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("mobile 390 타이어 결과: 가로 넘침 0", overflow1 <= 0, `overflow=${overflow1}`);
  const mobileHomeHtml = await (await fetch(BASE + "/")).text();
  check(
    "mobile 390 첫 HTML(JS 전): X-ray·86건 분석 카드·보관함·주간 갱신(.ics)·진단 카드 모두 포함",
    mobileHomeHtml.includes("잘린 꼬리 X-ray") &&
      mobileHomeHtml.includes("이번 주 공개 숫자 86건 분석") &&
      mobileHomeHtml.includes("내 꼬리표 보관함") &&
      mobileHomeHtml.includes("numtrail-weekly.ics") &&
      mobileHomeHtml.includes("공유용 진단 카드"),
  );
  const xrayFits = await page.locator(".xray").evaluate((el) => ({ w: Math.round(el.getBoundingClientRect().width), vw: window.innerWidth }));
  check("mobile 390 잘린 꼬리 X-ray 폭이 화면을 넘지 않음", xrayFits.w <= xrayFits.vw, JSON.stringify(xrayFits));
  const overflowEv = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const evMobile = await page.locator("#genrank-api").innerText();
  check("mobile 390: GenRank API 근거 블록·질문 링크 표 렌더", evMobile.includes("GenRank.com API v2") && evMobile.includes("genrank.com/ko-kr/q/"), `overflow=${overflowEv}`);
  const mLabel = await page.locator(".dropped-item > span").first().evaluate((el) => getComputedStyle(el).wordBreak);
  check("조건 라벨 단어 중간 줄바꿈 금지(word-break: keep-all)", mLabel === "keep-all");
  const ph = await page.locator('.slot input').first().evaluate((el) => ({ w: el.clientWidth, ph: el.getAttribute("placeholder") }));
  check("mobile 390 조건 입력칸 placeholder 잘림 없음(짧은 문구·전체 폭)", ph.ph === "직접 입력 (선택)" && ph.w >= 100, JSON.stringify(ph));
  await page.getByRole("button", { name: "짧게 복사" }).first().click();
  await page.waitForSelector(".toast");
  check("mobile 390 토스트 인라인(고정 아님)", (await page.locator(".toast").evaluate((el) => getComputedStyle(el).position)) === "static");

  await page.getByRole("button", { name: "공기청정기 청정면적" }).click();
  await page.waitForSelector(".confirm-box");
  await page.getByRole("button", { name: /이 숫자가 맞습니다/ }).click();
  await page.waitForSelector(".sentence");
  await page.screenshot({ path: shotPath("22_home_mobile_air_result.png"), fullPage: true });
  const overflow2 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("mobile 390 공기청정기 결과: 가로 넘침 0", overflow2 <= 0, `overflow=${overflow2}`);

  const claimHref = await page.locator('a[href^="/t/clm_"]').first().getAttribute("href");
  await page.goto(BASE + claimHref, { waitUntil: "networkidle" });
  await page.screenshot({ path: shotPath("23_tail_tag_mobile.png"), fullPage: true });
  const overflow3 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("mobile 390 꼬리표 페이지: 가로 넘침 0", overflow3 <= 0, `overflow=${overflow3}`);
  const titleNowrap = await page.locator("h1.tag-title .nowrap").first().evaluate((el) => ({ ws: getComputedStyle(el).whiteSpace, h: el.getBoundingClientRect().height }));
  check("mobile 390 꼬리표 제목 숫자·단위 한 줄(nowrap)", titleNowrap.ws === "nowrap" && titleNowrap.h < 60, JSON.stringify(titleNowrap));
  const tableMobile = await page.locator(".tag-table").first().evaluate((el) => ({ display: getComputedStyle(el).display }));
  check("mobile 390 주간 표는 세로 카드로 전환(table) · 한 글자 래핑 없음", tableMobile.display === "block", JSON.stringify(tableMobile));

  await page.goto(BASE + "/my/", { waitUntil: "networkidle" });
  await page.screenshot({ path: shotPath("24_my_tags_mobile.png"), fullPage: true });
  await page.goto(BASE + "/q/tires-offer-value-price-ko/", { waitUntil: "networkidle" });
  const qTitle = await page.title();
  check("질문 페이지 title 중복 없음('— 숫자꼬리' 두 번 아님)", qTitle.includes("가성비 좋은 타이어는?") && !/─|— 숫자꼬리.*— 숫자꼬리/.test(qTitle) && !qTitle.includes("— 숫자꼬리 —"), qTitle);
  const qHead = await page.content();
  check(
    "질문 페이지: 페이지별 고유 og:image(/og/question/{slug}.png)·og:title·description·twitter 카드",
    qHead.includes('property="og:image"') &&
      qHead.includes("/og/question/tires-offer-value-price-ko.png") &&
      qHead.includes('name="twitter:card" content="summary_large_image"') &&
      qHead.includes('meta name="description" content="가성비 좋은 타이어는? 질문의 2026-12-27'),
  );
  await page.goto(BASE + "/w/2026-12-27/cases/case-03-tire-ta21/", { waitUntil: "networkidle" });
  const caseText = await page.locator("body").innerText();
  check("사례 페이지에 영문 enum(not_performed) 노출 없음", !caseText.includes("not_performed") && caseText.includes("공식 원자료 미대조"));
  await page.goto(BASE + "/method/", { waitUntil: "networkidle" });
  const methodText = await page.locator("body").innerText();
  check("방법론 페이지: 판정 순서 19단계 · v2.7 정정 corr-25~44", methodText.includes("판정 순서 (19단계 고정)") && methodText.includes("corr-25") && methodText.includes("corr-33") && methodText.includes("corr-34") && methodText.includes("corr-39") && methodText.includes("corr-40") && methodText.includes("corr-44"));
  check("방법론 페이지: 스냅샷 v2.7 · 구버전 문자열 0 · 푸터 v0.2.7", methodText.includes("스냅샷 v2.7") && !stale(methodText) && (await page.locator("footer").innerText()).includes("NumTrail v0.2.7"));
  const overflow4 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("mobile 390 방법론 페이지: 가로 넘침 0", overflow4 <= 0, `overflow=${overflow4}`);
  await page.screenshot({ path: shotPath("25_method_mobile.png"), fullPage: true });
  await ctx.close();
}

await browser.close();
server.close();
report.consoleErrors = report.consoleErrors.filter((e) => !e.text.includes("favicon"));
check("브라우저 콘솔 오류 0", report.consoleErrors.length === 0, JSON.stringify(report.consoleErrors.slice(0, 3)));
fs.writeFileSync(path.join(SHOTS, "report.json"), JSON.stringify(report, null, 2));
console.log(`\n${report.checks.filter((c) => c.pass).length}/${report.checks.length} checks PASS · screenshots ${report.screenshots.length}`);
if (report.checks.some((c) => !c.pass)) process.exit(1);
