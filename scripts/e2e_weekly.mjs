#!/usr/bin/env node
/**
 * 2주+3주 합성 E2E (v2.5) — 네트워크 0
 *
 *   node scripts/e2e_weekly.mjs
 *
 * 임시 폴더에 앱을 복사한 뒤, 합성 주간 응답 fixture 로 실제 파이프라인을 그대로 돌린다:
 *   fetch_snapshot.mjs --fixture (주 2) → contract/build_numtrail_v2_7.py → update_weekly_tracking.mjs → contract/verify_v2_7.py
 *   → 같은 순서로 주 3 재적용 → verify 재실행
 * 확인하는 것:
 *  · 문장·표 행 단위 관측(다른 제품의 같은 숫자로 present 오판 금지)
 *  · present · value_changed · conditions_changed · not_found · not_checked 가 주별로 계산됨
 *  · 꼬리표 weeks[] 누적(주 3에서도 주 2 기록 보존) · evidence 저장 · 꼬리표 메모에 영문 코드 0
 *  · 공개 색인 claim 이 최신 해석 주 evidence 로 갱신되고 claimId·tailPath·최초 인용(claimSnapshot)은 불변
 *  · 멱등(update 두 번 → 같은 결과) · verify_v2_7.py ALL PASS(주 수 고정 조건 없음)
 *  · v2.5: 갱신 뒤 실제 CI 명령까지 확인 — npm test · npm run check:privacy · check_public_repo · npm run build · contract verify
 *         (테스트는 기준 주 fixture 를 읽어 주간 갱신 뒤에도 흔들리지 않는다)
 *
 * 결과는 docs/e2e_weekly_output.txt 에도 저장된다.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(__dirname, "..");
const WORK_ROOT = path.resolve(APP, "..", "_scratch");
const TMP = path.join(WORK_ROOT, "e2e_work");
const LOG = [];
const log = (s) => {
  LOG.push(s);
  console.log(s);
};
const errors = [];
const expect = (cond, msg) => {
  if (cond) log(`[PASS] ${msg}`);
  else {
    log(`[FAIL] ${msg}`);
    errors.push(msg);
  }
};

function run(cmd, args, opts = {}) {
  try {
    const out = execFileSync(cmd, args, { cwd: TMP, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, ...(opts.env || {}) } });
    return { code: 0, out };
  } catch (e) {
    return { code: e.status ?? 1, out: `${e.stdout || ""}\n${e.stderr || ""}` };
  }
}

// 1) 임시 폴더에 앱 복사 (node_modules·.next 제외)
fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(WORK_ROOT, { recursive: true });
fs.cpSync(APP, TMP, {
  recursive: true,
  filter: (src) => {
    const rel = path.relative(APP, src);
    if (!rel) return true;
    if (rel.split(path.sep).some((p) => p === "node_modules" || p === ".next")) return false;
    if (rel.startsWith("_scratch")) return false;
    return true;
  },
});
log(`E2E workdir: ${path.relative(APP, TMP)}`);
// v2.5: 임시 복사본에서도 npm test · next build 가 돌도록 node_modules 를 빌려 쓴다(복사하지 않음)
try {
  fs.symlinkSync(path.join(APP, "node_modules"), path.join(TMP, "node_modules"), "dir");
} catch {
  /* 이미 있으면 무시 */
}

const WEEK1 = "2026-12-27";
const WEEK2 = "2027-01-03";
const WEEK3 = "2027-01-10";

const tags = {};
for (const f of fs.readdirSync(path.join(TMP, "public", "t")).filter((x) => x.endsWith(".json"))) {
  const t = JSON.parse(fs.readFileSync(path.join(TMP, "public", "t", f), "utf-8"));
  tags[t.claimId] = t;
}
const slugs = JSON.parse(fs.readFileSync(path.join(TMP, "data", "support-slugs.json"), "utf-8"));
const byQuoteRaw = (q, raw) => Object.values(tags).find((t) => t.evidenceId === q && t.rawNumber === raw);

// 합성 시나리오 대상
const CHANGED = byQuoteRaw("c08-q06", "약 371만 원"); // 주2: 410만 원 → value_changed, 주3: 약 371만 원 → present
const CONDS = byQuoteRaw("c03-q04", "11~13만원"); // 주2·3: 모집단 라벨(225/60R17 기준) 삭제 → conditions_changed
const ABSENT = byQuoteRaw("c05-q01", "5만 3천 원"); // 주2: 응답에서 빠짐 → not_found, 주3: 복귀 → present
// 조건 라벨('225/60R17 기준')이 같은 응답의 다른 줄에도 들어 있어, 그 라벨을 쓰는 줄 전부에서 라벨을 뺀다(응답 전체에서 사라져야 conditions_changed)
const CONDS_GROUP = new Set(
  Object.values(tags)
    .filter((t) => t.questionSlug === CONDS.questionSlug && t.modelId === CONDS.modelId && t.claimSnapshot?.populationLabel === CONDS.claimSnapshot?.populationLabel)
    .map((t) => t.claimId),
);
const MISSING_MODEL_QUESTION = "home-remodeling-transactional-apartment";
const MISSING_MODEL = "serpapi/google-ai-overview"; // 주2: 응답 자체 없음 → not_checked, 주3: 정상

// v2.7: 합성 문장이 분모('2주' 기준)·지표 핵심어를 빠뜨리지 않게 unitDenominator 에서 분모 문구를 만든다
function denomPhrase(tag) {
  const ud = String(tag.unitDenominator || "");
  const m = ud.match(/\/(\d+)?([가-힣]+)/);
  if (!m) return "";
  const q = m[1] || "1";
  const u = m[2];
  if (u === "주") return `${q}주 기준`;
  if (u === "개월") return `${q}개월 기준`;
  if (u === "개") return "개당";
  if (u === "평") return "평당";
  if (u === "본") return "본당";
  return "";
}

function lineFor(tag, week) {
  const snap = tag.claimSnapshot || {};
  const target = tag.target;
  if (CHANGED && tag.claimId === CHANGED.claimId) {
    if (week === WEEK2) {
      // v2.6: 값(410만 원)과 조건('전국')이 동시에 바뀌는 주 — 옛 조건이 승계되면 안 된다
      // v2.7: 분모('2주')도 함께 사라지는 8차 QA 반례 문장 — '전국 평균 (2주 기준)' → '평균'
      const metric = String(tag.metric).replace("전국", "").replace(/\(2주 기준\)/, "").replace(/\s+/g, " ").trim();
      return `${target} ${metric}은 410만 원입니다.`;
    }
    return `${target} ${tag.metric}은 약 371만 원입니다.`;
  }
  if (CONDS && CONDS_GROUP.has(tag.claimId)) {
    const pop = String(tag.claimSnapshot?.populationLabel || "");
    const metric = String(tag.metric).replace(`(${pop})`, "").replace(pop, "").replace(/\s+/g, " ").trim();
    return `${target} ${metric}은 ${tag.rawNumber}입니다.`; // 모집단 라벨 생략
  }
  if (ABSENT && tag.claimId === ABSENT.claimId && week === WEEK2) return null; // 주2 에는 없음
  const conds = [snap.populationLabel, snap.asOfLabel, snap.spec].filter(Boolean);
  const condText = conds.length ? ` (${conds.join(", ")})` : "";
  const dp = denomPhrase(tag);
  const dText = dp && !String(tag.metric).includes(dp.replace(" 기준", "").replace("당", "")) ? ` ${dp}` : "";
  return `${target} ${tag.metric}${dText}${condText}은 ${tag.rawNumber}입니다.`;
}

function makeFixture(week) {
  const results = {};
  const qIds = {};
  for (const t of Object.values(tags)) {
    qIds[t.questionSlug] = { id: t.trackingKey.questionId, text: t.questionText, url: t.genrankQuestionUrl };
  }
  for (const slug of slugs) {
    const meta = qIds[slug] || { id: `synthetic-${slug}`, text: `합성 질문 ${slug}` };
    const qTags = Object.values(tags).filter((t) => t.questionSlug === slug);
    const models = Array.from(new Set(qTags.map((t) => t.modelId)));
    const responses = [];
    for (const model of models) {
      if (week === WEEK2 && slug === MISSING_MODEL_QUESTION && model === MISSING_MODEL) continue; // 응답 누락
      const mTags = qTags.filter((t) => t.modelId === model);
      const lines = [`질문: ${meta.text}`];
      for (const t of mTags) {
        const ln = lineFor(t, week);
        if (ln) lines.push(ln);
      }
      // 문장 단위 관측 확인용 잡음(다른 제품의 같은 숫자) — 문장이 분리돼 있어 오판하면 안 된다
      lines.push("참고로 다른 제품의 가격은 94,000원입니다.");
      responses.push({
        model_id: model,
        response_text: lines.join("\n"),
        measured_at: `${week} 00:20:00 KST`,
        status: "completed",
        citations: [{ domain: "example.kr" }],
      });
    }
    results[slug] = {
      json: {
        question: { id: meta.id, text: meta.text },
        week_start: week,
        methodology_version: "7.3",
        responses,
      },
    };
  }
  return {
    runs: {
      runs: [
        { week_start: WEEK1, status: "completed" },
        { week_start: WEEK2, status: "completed" },
        { week_start: WEEK3, status: "completed" },
      ],
    },
    results,
  };
}
fs.mkdirSync(path.join(TMP, "tests", "fixtures"), { recursive: true });
fs.writeFileSync(path.join(TMP, "tests", "fixtures", `week_${WEEK2}.json`), JSON.stringify(makeFixture(WEEK2)));
fs.writeFileSync(path.join(TMP, "tests", "fixtures", `week_${WEEK3}.json`), JSON.stringify(makeFixture(WEEK3)));

const readTags = () => {
  const out = {};
  for (const f of fs.readdirSync(path.join(TMP, "public", "t")).filter((x) => x.endsWith(".json"))) {
    const t = JSON.parse(fs.readFileSync(path.join(TMP, "public", "t", f), "utf-8"));
    out[t.claimId] = t;
  }
  return out;
};
const readIndex = () => JSON.parse(fs.readFileSync(path.join(TMP, "src", "data", "public_index_v2_7.json"), "utf-8"));
// v2.5: 갱신된 temp 복사본에서 실제 CI 와 같은 순서(테스트 → 개인정보·공개 저장소 → 빌드 → verify)를 돌린다
function runCiChecks(label) {
  const t = run("npm", ["test"]);
  expect(t.code === 0, `${label} npm test PASS (기준 주 fixture 로 주간 갱신 뒤에도 통과)`);
  if (t.code !== 0) log("NPMTEST-TAIL: " + t.out.replace(/\n/g, " ⏎ ").slice(-1200));
  const p = run("node", ["scripts/check_privacy.mjs"]);
  expect(p.code === 0 && p.out.includes("PRIVACY CHECK: PASS"), `${label} check_privacy PASS (토큰 목록은 .local 또는 PRIVATE_TOKENS 에서)`);
  if (p.code !== 0) log("PRIVACY-TAIL: " + p.out.replace(/\n/g, " ⏎ ").slice(-600));
  const pr = run("node", ["scripts/check_public_repo.mjs"], { env: { E2E_SYNTHETIC: "1" } });
  expect(pr.code === 0 && pr.out.includes("PUBLIC REPO CHECK: PASS"), `${label} check_public_repo PASS (미추적 새 파일 포함)`);
  if (pr.code !== 0) log("PUBREPO-TAIL: " + pr.out.replace(/\n/g, " ⏎ ").slice(-600));
  const b = run("npm", ["run", "build"]);
  expect(b.code === 0 && b.out.includes("BUILD GUARD: PASS"), `${label} npm run build PASS (정적 export + BUILD GUARD)`);
  if (b.code !== 0) log("BUILD-TAIL: " + b.out.replace(/\n/g, " ⏎ ").slice(-1200));
  const v = run("python3", ["contract/verify_v2_7.py"], { env: { E2E_INNER: "1" } });
  const vout = (v.out || "") + fs.readFileSync(path.join(TMP, "contract", "verify_v2_7_output.txt"), "utf-8");
  expect(v.code === 0 && vout.includes("RESULT: ALL PASS"), `${label} verify_v2_7.py ALL PASS`);
  if (v.code !== 0 || !vout.includes("RESULT: ALL PASS")) {
    log("VERIFY-FAIL-LINES: " + vout.split("\n").filter((x) => x.includes("[FAIL]")).join(" ⏎ ").slice(0, 1800));
    log("VERIFY-TAIL: " + vout.replace(/\n/g, " ⏎ ").slice(-1200));
  }
}

// ── 주 2 ────────────────────────────────────────────────────────────────
let r = run("node", ["scripts/fetch_snapshot.mjs", "--week", WEEK2, "--fixture", `tests/fixtures/week_${WEEK2}.json`]);
expect(r.code === 0 && r.out.includes(`observed_claims`), `week2 fetch_snapshot --fixture 성공`);
const obs2 = JSON.parse(fs.readFileSync(path.join(TMP, "data", "snapshots", WEEK2, "observed_claims.json"), "utf-8")).claims;
expect(obs2.length >= 86, `week2 관측 ${obs2.length}건(꼬리표 86개 이상) · 응답 누락 모델 관측 포함`);
expect(obs2.some((o) => o.responseStatus === "missing"), "week2 응답이 없는 모델은 responseStatus=missing 으로 남는다");

r = run("python3", ["contract/build_numtrail_v2_7.py"]);
expect(r.code === 0 && r.out.includes("claims 86"), "week2 기준 주 색인 재빌드(build_numtrail_v2_7.py)");
r = run("node", ["scripts/update_weekly_tracking.mjs", "--week", WEEK2]);
expect(r.code === 0, "week2 update_weekly_tracking 실행");
log(r.out.trim().split("\n").map((x) => "   " + x).join("\n"));

let T = readTags();
let I = readIndex();
expect(T[CHANGED.claimId].weeks.map((w) => w.status).join(",") === "present,value_changed", `week2 ${CHANGED.claimId}: present → value_changed`);
expect(T[CHANGED.claimId].weeks[1].evidence?.rawNumber === "410만 원" && T[CHANGED.claimId].weeks[1].evidence.excerpt.length <= 120, "week2 value_changed evidence(410만 원·발췌 ≤120) 저장");
expect(T[CHANGED.claimId].claimSnapshot.rawNumber === "약 371만 원", "week2 최초 인용(claimSnapshot) 불변 · 371만 원");
expect([...CONDS_GROUP].every((cid) => T[cid].weeks[1].status === "conditions_changed"), `week2 조건 라벨이 사라진 ${CONDS_GROUP.size}개 꼬리표: conditions_changed`);
expect(T[ABSENT.claimId].weeks[1].status === "not_found", `week2 ${ABSENT.claimId}: not_found`);
const missingTags = Object.values(T).filter((t) => t.trackingKey.questionId && t.trackingKey.modelId === MISSING_MODEL && t.questionSlug === MISSING_MODEL_QUESTION);
expect(missingTags.length > 0 && missingTags.every((t) => t.weeks[1].status === "not_checked" && t.weeks[1].source === "response_missing"), `week2 응답 누락 모델 꼬리표 ${missingTags.length}개: not_checked(response_missing)`);
const others = Object.values(T).filter((t) => ![CHANGED.claimId, CONDS.claimId, ...CONDS_GROUP, ABSENT.claimId].includes(t.claimId) && !(t.questionSlug === MISSING_MODEL_QUESTION && t.modelId === MISSING_MODEL));
expect(others.every((t) => t.weeks[1].status === "present"), `week2 나머지 ${others.length}개 꼬리표: present (아닌 것: ${others.filter((t) => t.weeks[1].status !== "present").map((t) => `${t.claimId}/${t.evidenceId}/${t.rawNumber}>${t.weeks[1].status}`).join(", ")})`);
expect(Object.values(T).every((t) => !["present", "value_changed", "conditions_changed", "not_found", "ambiguous", "not_checked"].some((c) => (t.trackingNote || "").includes(c))), "week2 꼬리표 메모에 영문 상태 코드 0");
const c2 = I.claims.find((c) => c.claimId === CHANGED.claimId);
expect(c2.rawNumber === "410만 원" && c2.measuredWeek === WEEK2 && c2.firstMeasuredWeek === WEEK1 && c2.tailPath === `/t/${CHANGED.claimId}/`, "week2 색인 claim 이 410만 원·주 2 로 갱신 · claimId·tailPath·firstMeasuredWeek 유지");
expect(c2.copySentence.includes("410만 원") && c2.copySentence.includes("출처: GenRank.com") && c2.copySentence.includes(`꼬리표: ${c2.tailPath}`), "week2 갱신 claim copySentence(새 값·출처·꼬리표)");
expect((I.value_unit_keys["point:4100000|원"] ?? []).includes(CHANGED.claimId) && !(I.value_unit_keys["point:3710000|원"] ?? []).includes(CHANGED.claimId), "week2 value_unit_keys 재구성(4100000 키에 포함·3710000 키에서 제외)");
// v2.6: 값+조건 동시 변화에서 사라진 조건이 승계되지 않는다 · 최초 인용 키 보존 · 예시 칩 검색 유지
expect(T[CHANGED.claimId].weeks[1].missingConditions.includes("전국"), `week2 값+조건 동시 변화: missingConditions ['전국'] 기록 (실제 ${JSON.stringify(T[CHANGED.claimId].weeks[1].missingConditions)})`);
// v2.7: 분모('2주')·지표 승계 차단 — '전국 평균 (2주 기준)' → '평균', unitDenominator '원/2주' → '원'
expect(T[CHANGED.claimId].weeks[1].missingConditions.includes("2주"), `week2 분모 소실: missingConditions 에 '2주' 기록 (실제 ${JSON.stringify(T[CHANGED.claimId].weeks[1].missingConditions)})`);
expect(c2.metric === "평균" && c2.unitDenominator === "원" && !c2.sentenceCore.includes("2주 기준") && !(c2.metricAliases ?? []).includes("2주 평균"), `week2 분모·지표 라벨 갱신: metric='${c2.metric}' · unitDenominator='${c2.unitDenominator}' · sentenceCore='${c2.sentenceCore}'`);
expect(c2.originalClaim?.rawNumber === "약 371만 원" && c2.originalClaim?.measuredWeek === WEEK1 && c2.originalClaim?.claimId === CHANGED.claimId, "week2 최초 인용 원본(originalClaim) 분리 보존 — 최신 claim(410만 원)과 별도 객체");
expect(!(I.value_unit_keys["point:3710000|원"] ?? []).includes(CHANGED.claimId) && (I.original_value_unit_keys["point:3710000|원"] ?? []).includes(CHANGED.claimId), "week2 최초 인용 키(3710000)는 original_value_unit_keys 에만 · 현재 키(4100000)에는 최신 claim");
expect(c2.populationLabel === null && !(c2.sourceConditions ?? []).some((x) => x.includes("전국")) && !c2.sentenceCore.includes("전국") && c2.sentenceCore.includes("적었습니다") && c2.sentenceCore.includes("410만 원"), `week2 사라진 조건 '전국' 을 최신 claim 에 승계하지 않는다 (populationLabel=${c2.populationLabel})`);
expect(c2.firstRawNumber === "약 371만 원" && c2.firstValueKey === "3710000|원", "week2 최초 인용 값·키 보존(firstRawNumber·firstValueKey)");
expect((I.original_value_unit_keys["point:3710000|원"] ?? []).includes(CHANGED.claimId), "week2 original_value_unit_keys 3710000 키로 최초 인용 검색 유지");
expect(I.weekly_tracking.week_count === 2 && I.weekly_tracking.comparison_available === true && I.weekly_tracking.honest_label === "주간 생존 기록", "week2 weekly_tracking: 주 2개 · 비교 가능 · '주간 생존 기록'");
expect(I.claims.find((c) => c.claimId === ABSENT.claimId).rawNumber === "5만 3천 원" && I.claims.find((c) => c.claimId === ABSENT.claimId).measuredWeek === WEEK1, "week2 not_found 꼬리표는 색인 값을 바꾸지 않는다");

runCiChecks("week2");

// 멱등성: update 한 번 더
const before = JSON.stringify(readTags());
r = run("node", ["scripts/update_weekly_tracking.mjs", "--week", WEEK2]);
expect(r.code === 0 && JSON.stringify(readTags()) === before, "week2 update 재실행 멱등(같은 결과)");

// ── 주 3 ────────────────────────────────────────────────────────────────
r = run("node", ["scripts/fetch_snapshot.mjs", "--week", WEEK3, "--fixture", `tests/fixtures/week_${WEEK3}.json`]);
expect(r.code === 0, "week3 fetch_snapshot --fixture 성공");
r = run("python3", ["contract/build_numtrail_v2_7.py"]);
expect(r.code === 0, "week3 기준 주 색인 재빌드");
r = run("node", ["scripts/update_weekly_tracking.mjs", "--week", WEEK3]);
expect(r.code === 0, "week3 update_weekly_tracking 실행(관측 스냅샷 전부 주 순서 재적용)");
log(r.out.trim().split("\n").map((x) => "   " + x).join("\n"));

T = readTags();
I = readIndex();
expect(T[CHANGED.claimId].weeks.map((w) => w.week).join(",") === `${WEEK1},${WEEK2},${WEEK3}`, `week3 과거 주 기록 보존: weeks ${T[CHANGED.claimId].weeks.length}개`);
expect(T[CHANGED.claimId].weeks.map((w) => w.status).join(",") === "present,value_changed,present", `week3 ${CHANGED.claimId}: present → value_changed → present(약 371만 원 복귀)`);
expect(T[ABSENT.claimId].weeks.map((w) => w.status).join(",") === "present,not_found,present", `week3 ${ABSENT.claimId}: present → not_found → present(복귀)`);
expect([...CONDS_GROUP].every((cid) => T[cid].weeks.map((w) => w.status).join(",") === "present,conditions_changed,conditions_changed"), `week3 조건 라벨 없는 ${CONDS_GROUP.size}개 꼬리표: conditions_changed 유지`);
expect(missingTags.every((t) => T[t.claimId].weeks.map((w) => w.status).join(",") === "present,not_checked,present"), `week3 응답 누락 모델: present → not_checked → present (실제 ${missingTags.map((t) => T[t.claimId].weeks.map((w) => w.status).join(">")).join(" · ")})`);
const c3 = I.claims.find((c) => c.claimId === CHANGED.claimId);
expect(c3.rawNumber === "약 371만 원" && c3.measuredWeek === WEEK3 && c3.firstMeasuredWeek === WEEK1, `week3 색인 claim 이 약 371만 원·주 3 으로 갱신 · 최초 인용 주 보존 (실제 ${c3.rawNumber} · ${c3.measuredWeek} · first ${c3.firstMeasuredWeek})`);
expect((I.value_unit_keys["point:3710000|원"] ?? []).includes(CHANGED.claimId) && !(I.value_unit_keys["point:4100000|원"] ?? []).includes(CHANGED.claimId), "week3 value_unit_keys 복귀(3710000 키)");
expect(c3.populationLabel === "전국" && c3.metric === "전국 평균 (2주 기준)" && c3.unitDenominator === "원/2주" && c3.sentenceCore.includes("전국 평균 (2주 기준)") && c3.sentenceCore.includes("약 371만 원") && c3.sentenceCore.includes("적었습니다") && c3.citationStatus === "answer_level", `week3 조건 '전국'·분모 '2주' 복귀 · metric '${c3.metric}' · '약 371만 원' 보존 · 인용 문장 유지 (${c3.sentenceCore})`);
expect((I.original_value_unit_keys["point:3710000|원"] ?? []).includes(CHANGED.claimId) && I.methodology_by_week[WEEK1] === "7.3" && I.methodology_by_week[WEEK3] === "7.3" && I.methodology_version === "7.3", "week3 original_value_unit_keys·methodology_by_week 정합성");
expect(I.weekly_tracking.measured_weeks.join(",") === `${WEEK1},${WEEK2},${WEEK3}` && I.weekly_tracking.week_count === 3, "week3 weekly_tracking.measured_weeks 3주");
runCiChecks("week3");

// 정리 (E2E_KEEP=1 이면 디버깅용으로 남긴다)
if (!process.env.E2E_KEEP) fs.rmSync(TMP, { recursive: true, force: true });

log("");
if (errors.length === 0) {
  log("E2E WEEKLY: PASS (week2 · week3 · idempotent · npm test·privacy·public·build·verify ×2)");
} else {
  log(`E2E WEEKLY: FAIL (${errors.length})`);
}
fs.writeFileSync(path.join(APP, "docs", "e2e_weekly_output.txt"), LOG.join("\n") + "\n");
process.exit(errors.length === 0 ? 0 : 1);
