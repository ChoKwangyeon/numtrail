#!/usr/bin/env node
/**
 * 공개 저장소 push 전 점검 (v2.6)
 *
 *   node scripts/check_public_repo.mjs
 *
 * - git 저장소면 `git ls-files --cached --others --exclude-standard` 로 **추적 파일 + 아직 add 되지 않은
 *   (gitignore 아닌) 새 파일** 까지 본다(주간 신규 스냅샷이 add 전에 검사를 빠져나가지 않게).
 *   v2.6: 인덱스에 올라간 **스테이징 blob(`git show :path`)** 도 따로 읽어 검사한다 —
 *         "스테이징에만 민감 토큰을 넣고 작업 트리에서 지우는" 경우를 잡는다.
 *   git 저장소가 아니면 .gitignore 규칙에 해당하는 것(.local·contract/api_scan 등)을 뺀 파일 전체를 본다.
 * - v2.6: gitignore 로 빠지는 정적 빌드 산출물 **out/** 도 검사 대상에 넣는다(개인정보 토큰·이메일·전화·응답 원문 필드).
 * - 실패 조건: contract/api_scan/results(응답 원문 대조 입력) · response_text 필드 · 개인정보/키 토큰 ·
 *   .env·키 파일(*.pem·*.key·.env*) · 이메일·전화 패턴(봇 noreply 주소만 예외).
 * - v2.5: 개인정보 토큰 목록은 코드에 하드코딩하지 않는다. PRIVATE_TOKENS 환경변수 또는 gitignore 된
 *   .local/privacy_tokens.json 에서 읽는다. 목록이 없으면 안내를 출력하고 exit 1(안전 중단).
 * - v2.5: 검사 스크립트 자신을 예외 처리하지 않는다.
 * - 통과하면 exit 0, 실패하면 exit 1 (deploy 전 워크플로·pre-push 에서 실행).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { loadPrivacyTokens, privacyTokensGuidance } from "./lib/privacy_tokens.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
// v2.7: .svg 도 텍스트로 검사한다(out/·public/ 의 SVG 에 민감 토큰을 넣어 빠져나가는 구멍 차단)
const EXT = new Set([".ts", ".tsx", ".js", ".mjs", ".json", ".html", ".txt", ".xml", ".css", ".md", ".yml", ".yaml", ".py", ".csv", ".svg"]);
const SKIP_DIRS = new Set(["node_modules", ".next", "out", ".git", ".local"]);
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE_RE = /\b01[016789][\s-]?\d{3,4}[\s.-]?\d{4}\b/;

const loaded = loadPrivacyTokens(ROOT);
if (!loaded) {
  console.error(privacyTokensGuidance(ROOT));
  console.error("PUBLIC REPO CHECK: FAIL (개인정보 토큰 목록 없음 — 하드코딩 목록을 쓰지 않는다)");
  process.exit(1);
}
const PRIVATE = loaded.tokens;
const ALLOW_ENV_REF = loaded.allowEnvRef;
const ALLOW_EMAIL = loaded.allowEmail;
const API_KEY_ENV_NAMES = loaded.envRefTokens;
const RT_NAME = "response" + "_text";
const RESPONSE_TEXT_FIELD_RE = new RegExp('"' + RT_NAME + '"\\s*:');

function tryGit(args, cwd = ROOT) {
  try {
    return execFileSync("git", args, { cwd, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 });
  } catch {
    return null;
  }
}

// v2.7: 앱이 저장소 하위 폴더여도 스테이징 blob(:path) 은 저장소 루트 기준 경로로 읽는다
const GIT_TOP_RAW = tryGit(["rev-parse", "--show-toplevel"]);
const GIT_TOP = GIT_TOP_RAW !== null ? GIT_TOP_RAW.trim() : null;
const repoPathOf = (rel) => {
  if (!GIT_TOP) return rel;
  return path.relative(GIT_TOP, path.join(ROOT, rel)).replace(/\\/g, "/");
};

function listFiles() {
  const all = tryGit(["ls-files", "-z", "--cached", "--others", "--exclude-standard"]);
  if (all !== null) {
    const seen = new Set();
    const list = [];
    for (const f of all.split("\0").filter(Boolean)) {
      if (seen.has(f)) continue;
      seen.add(f);
      list.push({ rel: f, tracked: true });
    }
    if (list.length > 0) return list;
  }
  const acc = [];
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (SKIP_DIRS.has(ent.name)) continue;
      const p = path.join(dir, ent.name);
      const rel = path.relative(ROOT, p).replace(/\\/g, "/");
      if (rel === "contract/api_scan" || rel.startsWith("contract/api_scan/")) continue; // .gitignore 대상
      if (ent.isDirectory()) walk(p);
      else if (!/\.tsbuildinfo$|^next-env\.d\.ts$/.test(ent.name)) acc.push({ rel, tracked: false });
    }
  };
  walk(ROOT);
  return acc;
}

const files = listFiles();
const errors = [];
const errSeen = new Set();
const pushErr = (msg) => {
  if (!errSeen.has(msg)) {
    errSeen.add(msg);
    errors.push(msg);
  }
};
let scanned = 0;

function isSyntheticE2e(rel) {
  // v2.5: 로컬 합성 E2E 복사본(E2E_SYNTHETIC=1)의 가짜 응답 fixture 만 예외 — 워크플로에서는 설정하지 않는다
  return process.env.E2E_SYNTHETIC === "1" && /^tests\/fixtures\/week_\d{4}-\d{2}-\d{2}\.json$/.test(rel);
}

function scanText(rel, txt, sourceLabel) {
  const where = sourceLabel ? `${rel} [${sourceLabel}]` : rel;
  if (RESPONSE_TEXT_FIELD_RE.test(txt) && !isSyntheticE2e(rel)) pushErr(`응답 원문 필드(raw-response field)가 있습니다: ${where}`);
  if (EMAIL_RE.test(txt) && !ALLOW_EMAIL.has(rel)) pushErr(`이메일 패턴이 있습니다: ${where}`);
  if (PHONE_RE.test(txt)) pushErr(`전화번호 패턴이 있습니다: ${where}`);
  for (const tok of PRIVATE) {
    if (!txt.includes(tok)) continue;
    if (isEnvNameRef(tok)) continue;
    if (API_KEY_ENV_NAMES.has(tok) && ALLOW_ENV_REF.has(rel)) continue;
    pushErr(`개인정보·키 토큰(#${PRIVATE.indexOf(tok) + 1}): ${where}`);
    break;
  }
}

// v2.7: 이름참조 목록에 들어 있는 값 중 '환경변수 이름'(대문자·숫자·밑줄)은 비밀이 아니라 이름이므로 어디서나 허용한다.
//       GENRANK_KEY 를 토큰·이름참조 목록에 함께 넣어도 README·privacy_tokens.mjs 가 오탐되지 않는다.
//       소문자가 섞인 키 접두사 값은 이름이 아니므로 기존 허용 파일 제한을 그대로 적용한다.
const isEnvNameRef = (tok) => API_KEY_ENV_NAMES.has(tok) && /^[A-Z][A-Z0-9_]*$/.test(tok);

const stagedRels = new Set();
const gitMode = files.some((f) => f.tracked);
if (gitMode) {
  const staged = tryGit(["ls-files", "-z", "--cached"]);
  if (staged !== null) for (const f of staged.split("\0").filter(Boolean)) stagedRels.add(f);
}

let stagedScanned = 0;
for (const { rel } of files) {
  if (rel === "contract/api_scan/results" || rel.startsWith("contract/api_scan/results/")) {
    pushErr(`응답 원문 대조 입력이 추적 대상입니다: ${rel}`);
    continue;
  }
  if (/(^|\/)\.env(\.|$)|\.pem$|\.key$|id_rsa/.test(rel)) {
    pushErr(`키·환경 파일이 추적 대상입니다: ${rel}`);
    continue;
  }
  if (!EXT.has(path.extname(rel))) continue;
  // v2.6: 스테이징 blob 검사(인덱스에만 있는 내용도 본다)
  if (gitMode && stagedRels.has(rel)) {
    const blob = tryGit(["show", `:${repoPathOf(rel)}`], GIT_TOP || ROOT);
    if (blob === null) {
      // v2.7: blob 을 읽지 못했는데 조용히 통과시키지 않는다
      pushErr(`스테이징 blob을 읽지 못했습니다: ${rel}`);
    } else {
      scanned++;
      stagedScanned++;
      scanText(rel, blob, "staged");
    }
  }
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) continue;
  scanned++;
  scanText(rel, fs.readFileSync(full, "utf-8"), "");
}

// v2.6: gitignore 로 빠지는 정적 빌드 산출물 out/ 도 검사한다
let outScanned = 0;
const OUT = path.join(ROOT, "out");
if (fs.existsSync(OUT)) {
  const walkOut = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walkOut(p);
      else if (EXT.has(path.extname(ent.name))) {
        const rel = path.relative(ROOT, p).replace(/\\/g, "/");
        outScanned++;
        scanText(rel, fs.readFileSync(p, "utf-8"), "out");
      }
    }
  };
  walkOut(OUT);
}

let historyNote = "git 저장소 아님(작업 폴더 스캔) — 공개 전 이력 없는 새 저장소로 첫 push";
if (gitMode) {
  try {
    const n = execFileSync("git", ["rev-list", "--count", "HEAD"], { cwd: ROOT, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    historyNote = Number(n) > 0 ? `git 커밋 ${n}개 존재 — 과거 이력의 토큰은 이 검사로 잡지 못하므로 이력 없는 새 저장소 첫 push 를 권장` : "git 저장소(커밋 0개)";
  } catch {
    historyNote = "git 저장소(커밋 없음)";
  }
}
console.log(`public repo check: ${files.length} files listed · ${scanned} text files scanned${gitMode ? ` (staged blobs ${stagedScanned})` : " (workspace walk — .gitignore 규칙 적용)"} · out/ ${outScanned} files scanned`);
console.log(`token source: ${loaded.source} (${PRIVATE.length} tokens) · ${historyNote}`);
if (errors.length) {
  console.error("PUBLIC REPO CHECK: FAIL");
  for (const e of errors.slice(0, 30)) console.error("  - " + e);
  process.exit(1);
}
console.log(`PUBLIC REPO CHECK: PASS (api_scan/results 0 · raw-response field 0 · key files 0 · private tokens 0 · email/phone 0 · staged blob ${stagedScanned} · out/ ${outScanned})`);
