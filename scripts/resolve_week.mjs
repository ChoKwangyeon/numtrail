#!/usr/bin/env node
/**
 * 최신 완료 주 판별 (v2.4) — 하드코딩 주 제거
 *
 *   node scripts/resolve_week.mjs            # /runs 로 완료된 최신 주를 찾아 week=<YYYY-MM-DD> 출력
 *   node scripts/resolve_week.mjs --from-file runs.json   # 로컬 검증용(네트워크 없이)
 *
 * - 현재 저장본(src/data/public_index_v2_7.json)의 generated_for_week 보다 나중에 완료된 주가 있으면 그 최신 주를 고른다.
 * - 새 완료 주가 없으면 week= (빈 값) — 워크플로는 수집·커밋을 건너뛰고 직전 주 스냅샷을 유지한다.
 * - 키는 환경변수 GENRANK_KEY 로만 받는다.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const BASE = process.env.GENRANK_API_BASE || "https://www.genrank.com/api/v2";

function arg(name, def) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : def;
}

const index = JSON.parse(fs.readFileSync(path.join(ROOT, "src", "data", "public_index_v2_7.json"), "utf-8"));
const current = index.generated_for_week;

let runs;
try {
  const fromFile = arg("from-file", "");
  if (fromFile) {
    runs = JSON.parse(fs.readFileSync(fromFile, "utf-8"));
  } else {
    const KEY = process.env.GENRANK_KEY;
    if (!KEY) {
      console.error("GENRANK_KEY 환경변수가 없습니다.");
      process.exit(2);
    }
    const res = await fetch(`${BASE}/runs?language=ko&scope=national&weeks=4`, {
      headers: { Authorization: `Bearer ${KEY}`, Accept: "application/json" },
    });
    if (!res.ok) {
      console.error(`/runs HTTP ${res.status}`);
      process.exit(1);
    }
    runs = await res.json();
  }
} catch (e) {
  console.error(`/runs 확인 실패: ${e.message}`);
  process.exit(1);
}

const list = runs.runs || runs.data || [];
const completed = list
  .filter((r) => {
    const w = r.week_start || r.week;
    const status = String(r.status || "completed").toLowerCase();
    return w && w > current && (status === "completed" || status === "done" || status === "succeeded");
  })
  .map((r) => r.week_start || r.week)
  .sort();

const week = completed.length ? completed[completed.length - 1] : "";
console.log(`RESOLVE_WEEK current=${current} completed_candidates=${JSON.stringify(completed)} → week=${week || "(none)"}`);
if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `week=${week}\n`);
}
console.log(week);
