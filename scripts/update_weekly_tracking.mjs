#!/usr/bin/env node
/**
 * 주간 꼬리표 추적 반영 CLI (v2.4 · 치명 #2)
 *
 *   node scripts/update_weekly_tracking.mjs                         # data/snapshots/*\/observed_claims.json 전부를 주 순서로 재적용
 *   node scripts/update_weekly_tracking.mjs --week 2027-01-03       # 그 주까지
 *   node scripts/update_weekly_tracking.mjs --observed data/snapshots/2027-01-03/observed_claims.json
 *
 * - 기준(base)은 빌더가 쓴 첫 주 기록(tag.firstSeenWeek)이다. 매번 base 로 되돌린 뒤 관측 스냅샷을 주 순서로 다시 적용하므로
 *   몇 번을 돌려도 결과가 같다(멱등). 과거 주 기록은 지워지지 않는다.
 * - 관측 파일이 없으면 아무것도 쓰지 않는다(부분 결과 커밋 금지).
 * - applyWeek(): 참고. 응답 누락·관측 목록 없음 → not_checked, 관측이 있는데 대상·값이 없을 때만 not_found.
 * - updateIndexFromTags(): 최근 주 evidence 로 공개 색인 claim 을 다시 만든다(claimId·tailPath 유지, 최초 인용은 꼬리표 claimSnapshot 보존).
 * - 갱신 대상: public/t/*.json · src/data/public_index_v2_7.json · src/data/tail_registry.json · src/data/tail_status_v2_7.json
 */
import fs from "node:fs";
import path from "node:path";
import { applyWeek, updateIndexFromTags } from "./lib/tracking.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

function arg(name, def) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : def;
}

const weekArg = arg("week", "");
const observedArg = arg("observed", "");
const dryRun = process.argv.includes("--dry-run");

const tagsDir = path.join(ROOT, "public", "t");
const registryPath = path.join(ROOT, "src", "data", "tail_registry.json");
const indexPaths = [path.join(ROOT, "src", "data", "public_index_v2_7.json"), path.join(ROOT, "src", "data", "public_index_v2_7.json")];
const indexPath = indexPaths.find((p) => fs.existsSync(p));
const statusPath = path.join(ROOT, "src", "data", "tail_status_v2_7.json");

if (!indexPath) {
  console.error("public_index_v2_7.json 이 없습니다 — 먼저 contract/build_numtrail_v2_7.py 를 실행하세요.");
  process.exit(1);
}

// 1) base 로 되돌리기 (멱등)
const tags = {};
for (const f of fs.readdirSync(tagsDir).filter((x) => /^clm_[0-9a-f]{12}\.json$/.test(x))) {
  const t = JSON.parse(fs.readFileSync(path.join(tagsDir, f), "utf-8"));
  const baseWeek = t.firstSeenWeek || (t.weeks && t.weeks[0] && t.weeks[0].week);
  if (baseWeek) t.weeks = (t.weeks || []).filter((w) => w.week === baseWeek);
  t.weeks = (t.weeks || []).map((w) => ({ ...w, evidence: w.evidence ?? null, source: w.source ?? null }));
  t.weekCount = t.weeks.length;
  t.latestStatus = t.weeks.length ? t.weeks[t.weeks.length - 1].status : "present";
  t.trackingComparison = "single_week_no_comparison";
  tags[f.replace(/\.json$/, "")] = t;
}
const registry = JSON.parse(fs.readFileSync(registryPath, "utf-8"));
const baseWeek = registry.base_week || registry.generated_for_week;

// 2) 관측 파일 목록 (주 순서)
const snapDir = path.join(ROOT, "data", "snapshots");
let files = [];
if (observedArg) {
  files = [path.resolve(ROOT, observedArg)];
} else if (fs.existsSync(snapDir)) {
  for (const d of fs.readdirSync(snapDir).sort()) {
    const f = path.join(snapDir, d, "observed_claims.json");
    if (fs.existsSync(f)) files.push(f);
  }
}
const snapshots = [];
for (const f of files) {
  const data = JSON.parse(fs.readFileSync(f, "utf-8"));
  if (!data.week) {
    console.error(`observed 파일에 week 가 없습니다: ${f}`);
    process.exit(1);
  }
  if (!Array.isArray(data.claims)) {
    console.error(`observed_claims.json 에 claims 배열이 없습니다(부분 실패 — 커밋하지 않습니다): ${f}`);
    process.exit(1);
  }
  if (weekArg && data.week > weekArg) continue;
  snapshots.push({ week: data.week, claims: data.claims, file: f });
}
snapshots.sort((a, b) => a.week.localeCompare(b.week));

if (snapshots.length === 0) {
  console.log("적용할 관측 스냅샷이 없습니다 — 꼬리표는 측정 시점 고정 기록 그대로 둡니다.");
  process.exit(0);
}

let curTags = tags;
let curRegistry = registry;
for (const snap of snapshots) {
  const res = applyWeek({ tags: curTags, registry: curRegistry, week: snap.week, observedClaims: snap.claims });
  curTags = res.tags;
  curRegistry = res.registry;
  const s = res.summary;
  console.log(`WEEKLY TRACKING ${snap.week}: checked=${s.checked} present=${s.present} value_changed=${s.value_changed} conditions_changed=${s.conditions_changed} not_found=${s.not_found} ambiguous=${s.ambiguous} not_checked=${s.not_checked} new_claims=${s.new_claims}`);
}

// 3) 공개 색인 갱신
const index = JSON.parse(fs.readFileSync(indexPath, "utf-8"));
const { index: newIndex, updatedClaimIds } = updateIndexFromTags(index, curTags, baseWeek);
console.log(`INDEX: updated claims ${updatedClaimIds.length} · generated_for_week ${newIndex.generated_for_week} · evaluated weeks ${JSON.stringify(newIndex.weekly_tracking.measured_weeks)}`);

if (dryRun) {
  console.log("dry-run — 파일을 쓰지 않았습니다.");
  process.exit(0);
}

for (const [cid, tag] of Object.entries(curTags)) {
  fs.writeFileSync(path.join(tagsDir, `${cid}.json`), JSON.stringify(tag, null, 2) + "\n");
}
curRegistry.generated_for_week = newIndex.generated_for_week;
fs.writeFileSync(registryPath, JSON.stringify(curRegistry, null, 2) + "\n");
fs.writeFileSync(indexPath, JSON.stringify(newIndex, null, 2) + "\n");

const statuses = {};
for (const [cid, tag] of Object.entries(curTags)) {
  const last = tag.weeks[tag.weeks.length - 1];
  statuses[cid] = {
    latestStatus: tag.latestStatus,
    weekCount: tag.weeks.length,
    latestWeek: last ? last.week : baseWeek,
    trackingComparison: tag.trackingComparison,
  };
}
fs.writeFileSync(
  statusPath,
  JSON.stringify({ schema_version: "2.6", generated_for_week: newIndex.generated_for_week, statuses }, null, 2) + "\n",
);
console.log(`WROTE ${Object.keys(curTags).length} tags · registry ${Object.keys(curRegistry.entries).length} · ${path.basename(indexPath)}`);
