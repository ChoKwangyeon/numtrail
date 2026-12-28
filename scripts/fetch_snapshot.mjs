#!/usr/bin/env node
/**
 * 주 1회 GenRank.com API v2 스냅샷 수집 (GitHub Actions 전용 · 로컬 실행 시 키 필요) — v2.5
 *
 *   node scripts/fetch_snapshot.mjs --week 2027-01-03 --slugs-file data/support-slugs.json
 *   node scripts/fetch_snapshot.mjs --week 2027-01-03 --fixture tests/fixtures/week_2027-01-03.json   # 네트워크 없이 같은 경로를 시험(2주 E2E)
 *
 * v2.4 변경 (5차 QA 치명 #2 — 허위 생존 판정 + 갱신 사슬):
 *  - 응답 전체 text.includes(rawNumber/alias) 검사 제거 → scripts/lib/observe.mjs 의 문장·표 행 단위 관측으로 교체.
 *    대상 이름과 숫자가 같은 문장(또는 같은 표 행, 없으면 앞뒤 2문장 문맥) 안에 있을 때만 그 숫자 주장의 관측으로 본다.
 *  - /runs 응답에 요청 주가 없거나 완료가 아니면 수집하지 않는다(exit 3).
 *  - 질문 결과의 week_start 가 요청 주와 다르거나 X-GenRank-Stale 헤더가 오면 실패한다(부분 커밋 금지).
 *  - 응답이 아예 없거나 status 실패인 모델은 그 모델의 꼬리표에 responseStatus=missing|failed 로 남긴다
 *    → update_weekly_tracking 이 not_checked 로 구분한다(숫자 소실 not_found 와 구분).
 *  - 관측 evidence(값·≤120자 발췌·위치 span·앵커·응답 해시·인용 상태)를 observed_claims.json 에 저장하고,
 *    public_excerpts.json 에도 질문·모델·꼬리표별 새 발췌를 기록한다(원문 전문은 저장·커밋하지 않는다).
 *  - 수집 시점에 앵커 span 이 원문과 일치하는지 observe.mjs 가 강제 확인한다.
 * v2.5 (6차 QA 치명):
 *  - status 가 실패(failed·error·unavailable·timeout)면 응답 텍스트가 남아 있어도 responseStatus="failed" → not_checked.
 *    (텍스트가 비어 있지 않다는 이유로 ok 로 기록하던 허위 정상 관측을 막는다)
 *  - 같은 질문의 모든 꼬리표(allTags)를 observeResponse 에 넘겨 다른 제품 이름이 있는 절의 숫자를 거른다.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { observeResponse } from "./lib/observe.mjs";

const BASE = process.env.GENRANK_API_BASE || "https://www.genrank.com/api/v2";
const KEY = process.env.GENRANK_KEY;
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

function arg(name, def) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : def;
}
const week = arg("week", "");
const slugsFile = arg("slugs-file", "data/support-slugs.json");
const fixturePath = arg("fixture", "");

if (!week) {
  console.error("--week 가 없습니다. scripts/resolve_week.mjs 가 판별한 완료 주를 넘겨야 합니다(하드코딩 금지).");
  process.exit(2);
}
if (!fixturePath && !KEY) {
  console.error("GENRANK_KEY 환경변수가 없습니다. GitHub Actions Secret 으로만 주입하세요.");
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let callCount = 0;
const fixture = fixturePath ? JSON.parse(fs.readFileSync(path.resolve(ROOT, fixturePath), "utf-8")) : null;

async function getJson(urlPath, tries = 3) {
  if (fixture) {
    callCount++;
    const m = urlPath.match(/^\/questions\/([^/]+)\/results/);
    if (m) {
      const slug = decodeURIComponent(m[1]);
      const res = fixture.results && fixture.results[slug];
      if (!res) throw new Error(`fixture 에 결과가 없습니다: ${slug}`);
      return { json: res.json ?? res, bytes: null, quota: {}, headers: res.headers ?? {} };
    }
    if (urlPath.startsWith("/runs")) return { json: fixture.runs, bytes: null, quota: {}, headers: {} };
    throw new Error(`fixture 모드에서 지원하지 않는 경로: ${urlPath}`);
  }
  let lastErr;
  for (let attempt = 1; attempt <= tries; attempt++) {
    await sleep(callCount === 0 ? 0 : 1200);
    callCount++;
    const res = await fetch(BASE + urlPath, {
      headers: { Authorization: `Bearer ${KEY}`, Accept: "application/json" },
    });
    if (res.status === 429) {
      // 429 는 Retry-After 헤더(초)만큼 기다렸다 재시도한다(최대 60초 · 최대 3회, 실패 시 부분 커밋 없음)
      const ra = Number(res.headers.get("retry-after") || 10);
      if (attempt < tries) {
        await sleep(Math.min(Math.max(ra, 1), 60) * 1000);
        continue;
      }
    }
    if (res.status >= 500) {
      lastErr = new Error(`HTTP ${res.status} ${urlPath}`);
      if (attempt < tries) {
        await sleep(2000 * attempt);
        continue;
      }
      throw lastErr;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status} ${urlPath}`);
    const quota = {
      remaining_day: res.headers.get("x-quota-remaining"),
      limit_day: res.headers.get("x-quota-limit"),
      remaining_month: res.headers.get("x-quota-month-remaining"),
      ratelimit_remaining: res.headers.get("x-ratelimit-remaining"),
      ratelimit_limit: res.headers.get("x-ratelimit-limit"),
    };
    const stale = res.headers.get("x-genrank-stale");
    return { json: await res.json(), bytes: null, quota, headers: { "x-genrank-stale": stale } };
  }
  throw lastErr || new Error("request failed");
}

function sha256(text) {
  return crypto.createHash("sha256").update(text, "utf-8").digest("hex");
}

const slugs = JSON.parse(fs.readFileSync(path.join(ROOT, slugsFile), "utf-8"));

// 기존 꼬리표 로드 (trackingKey 로 같은 숫자 주장을 찾는다)
const tagsDir = path.join(ROOT, "public", "t");
const tags = fs
  .readdirSync(tagsDir)
  .filter((f) => /^clm_[0-9a-f]{12}\.json$/.test(f))
  .map((f) => JSON.parse(fs.readFileSync(path.join(tagsDir, f), "utf-8")));

// 1) /runs 로 새 주 완료 확인 (1콜)
const runs = await getJson(`/runs?language=ko&scope=national&weeks=2`);
const runList = runs.json.runs || runs.json.data || [];
const weekRun = runList.find((r) => (r.week_start || r.week) === week);
if (!weekRun || !["completed", "done", "succeeded"].includes(String(weekRun.status || "completed").toLowerCase())) {
  console.error(`/runs 에서 주 ${week} 의 완료된 실행을 찾지 못했습니다(status=${weekRun ? weekRun.status : "없음"}). 직전 주 스냅샷을 유지합니다.`);
  process.exit(3);
}

const manifest = {
  week,
  fetched_at_kst: new Date().toLocaleString("sv-SE", { timeZone: "Asia/Seoul" }),
  source: "GenRank.com API v2",
  api_base: fixture ? "(fixture)" : BASE,
  runs_check: { week, found: true, status: weekRun.status ?? "completed" },
  quota_first: runs.quota,
  call_count: 0,
  questions: [],
  notes: [
    "응답 원문(response_text) 전문·전체 citations 덤프는 저장하지 않는다.",
    "response_sha256 은 질문 결과 JSON 직렬화 문자열의 SHA-256, responses[].response_sha256 은 응답 텍스트의 SHA-256 이다.",
    "observed_claims.json 은 문장·표 행 단위 관측(값·≤120자 발췌·위치 span·앵커·응답 해시)만 담는다.",
    "주간 수집이 일부라도 실패하면 이 파일을 커밋하지 않는다(직전 주 스냅샷 유지).",
  ],
};

// 2) 공개 질문별 결과
const excerpts = { week, questions: {} };
const observations = [];
for (const slug of slugs) {
  const r = await getJson(`/questions/${encodeURIComponent(slug)}/results?language=ko&week=${encodeURIComponent(week)}`);
  const staleHeader = r.headers && r.headers["x-genrank-stale"];
  if (staleHeader && !["0", "false", "no"].includes(String(staleHeader).toLowerCase())) {
    console.error(`질문 ${slug} 응답이 stale 입니다(X-GenRank-Stale=${staleHeader}). 이 주는 커밋하지 않습니다.`);
    process.exit(4);
  }
  const j = r.json;
  if (j.week_start && j.week_start !== week) {
    console.error(`질문 ${slug} 응답 week_start(${j.week_start})가 요청 주(${week})와 다릅니다. 이 주는 커밋하지 않습니다.`);
    process.exit(5);
  }
  const rawText = JSON.stringify(j);
  const q = j.question || {};
  const responses = j.responses || [];
  const entry = {
    slug,
    question_id: q.id ?? null,
    question_text: q.text ?? null,
    week_start: j.week_start ?? week,
    methodology_version: j.methodology_version ?? null,
    response_sha256: sha256(rawText),
    measured_at: responses.map((x) => ({ model_id: x.model_id, measured_at: x.measured_at ?? null, status: x.status ?? null, response_chars: (x.response_text || "").length })),
    responses: responses.map((x) => ({
      model_id: x.model_id,
      response_sha256: sha256(x.response_text || ""),
      status: x.status ?? null,
      citations_count: (x.citations || []).length,
      citation_domains: Array.from(new Set((x.citations || []).map((c) => c.domain).filter(Boolean))).slice(0, 30),
    })),
  };
  manifest.questions.push(entry);

  // 3) 같은 질문·같은 모델 응답의 조각들 → 문장·표 행 단위 관측
  const qTags = tags.filter((t) => t.trackingKey && t.trackingKey.questionId === q.id);
  const qExcerpt = { questionId: q.id, questionSlug: slug, models: {} };
  const seenModels = new Set();
  for (const x of responses) {
    seenModels.add(x.model_id);
    const mTags = qTags.filter((t) => t.modelId === x.model_id);
    if (mTags.length === 0) continue;
    const text = String(x.response_text || "");
    const statusStr = String(x.status || "ok").toLowerCase();
    const failed = ["failed", "error", "unavailable", "timeout"].includes(statusStr);
    // v2.5: 상태가 실패면 텍스트가 남아 있어도 ok 로 보지 않는다(허위 정상 관측 금지)
    const responseStatus = failed ? "failed" : !text ? "missing" : "ok";
    const obs = observeResponse({
      text: text || null,
      responseStatus,
      tags: mTags,
      allTags: qTags,
      citations: x.citations || [],
      measuredAt: x.measured_at ?? null,
      methodologyVersion: j.methodology_version ?? null,
      week,
    });
    observations.push(...obs);
    qExcerpt.models[x.model_id] = {
      responseStatus,
      response_sha256: sha256(text),
      citations_count: (x.citations || []).length,
      citationStatus: text ? obs[0]?.observed?.citationStatus ?? null : null,
      observations: obs.map((o) => ({
        trackingKeyCanonical: o.trackingKeyCanonical,
        target: o.target,
        status: o.valueFound ? (o.conditionChanged ? "conditions_changed" : "present") : o.targetMentioned ? (o.candidateValues.length ? (o.candidateValues.length > 1 ? "ambiguous" : "value_changed") : "not_found") : "not_found",
        rawNumber: o.observed?.rawNumber ?? null,
        excerpt: o.observed?.excerpt ?? null,
        sentenceSpan: o.observed?.sentenceSpan ?? null,
        responseHash: o.observed?.responseHash ?? null,
      })),
    };
  }
  // 응답 자체가 없는 모델(모델 목록이 바뀌었거나 응답이 빠짐) → responseStatus=missing
  for (const t of qTags) {
    if (seenModels.has(t.modelId)) continue;
    observations.push({
      questionId: q.id,
      questionSlug: slug,
      modelId: t.modelId,
      aiSurface: t.aiSurface ?? null,
      measuredAt: null,
      methodologyVersion: j.methodology_version ?? null,
      responseStatus: "missing",
      trackingKeyCanonical: t.trackingKeyCanonical,
      target: t.target,
      metric: t.metric,
      targetMentioned: false,
      valueFound: false,
      candidateValues: [],
      conditionChanged: false,
      observed: null,
      verified_at_collection: false,
      note: "이 주 응답 수집 목록에 이 모델이 없습니다",
    });
  }
  excerpts.questions[slug] = qExcerpt;
}

manifest.call_count = callCount;
const outDir = path.join(ROOT, "data", "snapshots", week);
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
fs.writeFileSync(path.join(outDir, "public_excerpts.json"), JSON.stringify(excerpts, null, 2) + "\n");
fs.writeFileSync(
  path.join(outDir, "observed_claims.json"),
  JSON.stringify({ week, extractor: "observe.mjs/v2.6-clause-cell", claims: observations }, null, 2) + "\n",
);
console.log(`WROTE data/snapshots/${week}/manifest.json · observed_claims(${observations.length}) · public_excerpts · questions=${manifest.questions.length} · calls=${callCount}`);
console.log(`다음 단계: node scripts/update_weekly_tracking.mjs --week ${week} → python3 contract/build_numtrail_v2_7.py → node scripts/update_weekly_tracking.mjs → npm test && npm run build → python3 contract/verify_v2_7.py`);
