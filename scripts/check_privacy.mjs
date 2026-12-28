#!/usr/bin/env node
/**
 * 개인정보·API 키·숨긴 사례 토큰·응답 원문 검증 (src/ public/ out/ data/ scripts/ .github/ contract/ docs/ tests/ + 루트 문서)
 * 통과하지 못하면 exit 1.
 *
 * v2.4 (5차 QA 치명 #3):
 *  - contract/ 도 검사 범위에 넣는다(저장소 안 계약 폴더).
 *  - 응답 원문 필드(response_text) 필드·contract/api_scan/results 가 있으면 실패한다.
 * v2.5 (6차 QA 치명 #1 — Claude TOP1):
 *  - 실제 개인정보 토큰 목록을 코드에 하드코딩하지 않는다. 환경변수 PRIVATE_TOKENS 또는 gitignore 된
 *    로컬 파일(.local/privacy_tokens.json)에서 읽는다. 목록이 없으면 안내를 출력하고 exit 1(안전 중단).
 *  - 검사 스크립트 자신을 예외 처리하지 않는다(자기 파일 예외 제거).
 */
import fs from "node:fs";
import path from "node:path";
import { loadPrivacyTokens, privacyTokensGuidance } from "./lib/privacy_tokens.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const TARGETS = ["src", "public", "out", "data", "scripts", ".github", "contract", "docs", "tests"];
const ROOT_FILES = ["README.md", "CHANGELOG.md", "LICENSE", "package.json", "next.config.mjs", "vitest.config.ts", "tsconfig.json", ".gitignore", "genrank-api.mjs"];
const EXT = new Set([".ts", ".tsx", ".js", ".mjs", ".json", ".html", ".txt", ".xml", ".css", ".md", ".yml", ".yaml", ".py", ".csv", ".svg"]);

const HIDDEN_TOKENS = ["47.3", "travel-airlines", "health-mental", "wedding-venues", "case-01", "case-02", "case-04", "case-06", "case-11", "case-12"];
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE_RE = /\b01[016789][\s-]?\d{3,4}[\s.-]?\d{4}\b/;
const RT_NAME = "response" + "_text";
const RESPONSE_TEXT_FIELD_RE = new RegExp('"' + RT_NAME + '"\\s*:');
// 숨긴 사례 토큰은 공개 산출물(src·public·out·data)에서만 검사한다(계약·검증 코드·테스트·문서의 정정 기록에는 나온다)
const HIDDEN_SCOPE = ["src", "public", "out", "data"];
// 응답 원문 필드 검사는 데이터 계층(contract·data·src·public)에서만
const RESPONSE_TEXT_SCOPE = ["contract", "data", "src", "public", "out"];

const loaded = loadPrivacyTokens(ROOT);
if (!loaded) {
  console.error(privacyTokensGuidance(ROOT));
  console.error("PRIVACY CHECK: FAIL (개인정보 토큰 목록 없음 — 하드코딩 목록을 쓰지 않는다)");
  process.exit(1);
}
const PRIVATE_TOKENS = loaded.tokens;
const ALLOW_API_KEY_ENV_REF = loaded.allowEnvRef;
const ALLOW_EMAIL = loaded.allowEmail;

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === "node_modules" || ent.name === ".next" || ent.name === ".local") continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (EXT.has(path.extname(ent.name))) out.push(p);
  }
  return out;
}

const files = TARGETS.flatMap((t) => walk(path.join(ROOT, t)));
for (const rf of ROOT_FILES) {
  const p = path.join(ROOT, rf);
  if (fs.existsSync(p)) files.push(p);
}
const hits = [];

// 0) 저장소에 원문 대조 입력(api_scan/results)이 남아 있으면 실패
const rawResultsDir = path.join(ROOT, "contract", "api_scan", "results");
if (fs.existsSync(rawResultsDir)) {
  hits.push({ file: "contract/api_scan/results", token: "RAW_SCAN_RESULTS_PRESENT" });
}

const API_KEY_ENV_NAMES = loaded.envRefTokens;
// v2.7: 이름참조 목록 중 환경변수 이름(대문자·숫자·밑줄)만 이름으로 보고 어디서나 허용(소문자가 섞인 키 접두사 값은 기존 허용 파일 제한 유지)
const isEnvNameRef = (tok) => API_KEY_ENV_NAMES.has(tok) && /^[A-Z][A-Z0-9_]*$/.test(tok);
let privateHit = 0;

for (const f of files) {
  const rel = path.relative(ROOT, f).replace(/\\/g, "/");
  const text = fs.readFileSync(f, "utf-8");
  for (const tok of PRIVATE_TOKENS) {
    if (!text.includes(tok)) continue;
    // v2.7: 환경변수 이름 참조는 비밀이 아니다 — 어디서나 허용
    if (isEnvNameRef(tok)) continue;
    if (API_KEY_ENV_NAMES.has(tok) && ALLOW_API_KEY_ENV_REF.has(rel)) continue;
    hits.push({ file: rel, token: "PRIVATE_TOKEN#" + (PRIVATE_TOKENS.indexOf(tok) + 1) });
    privateHit++;
  }
  if (HIDDEN_SCOPE.some((d) => rel.startsWith(d + "/"))) {
    for (const tok of HIDDEN_TOKENS) {
      if (text.includes(tok)) hits.push({ file: rel, token: "HIDDEN_TOKEN" });
    }
  }
  // 이메일·전화 패턴은 공개 산출물·문서·스크립트 전체에서 검사한다(봇 noreply 주소만 예외).
  if (EMAIL_RE.test(text) && !ALLOW_EMAIL.has(rel)) hits.push({ file: rel, token: "EMAIL" });
  if (PHONE_RE.test(text)) hits.push({ file: rel, token: "PHONE" });
  if (RESPONSE_TEXT_SCOPE.some((d) => rel.startsWith(d + "/")) && RESPONSE_TEXT_FIELD_RE.test(text)) {
    hits.push({ file: rel, token: "RAW_RESPONSE_FIELD" });
  }
}

console.log(`scanned files: ${files.length}`);
console.log(`token source: ${loaded.source} (${PRIVATE_TOKENS.length} tokens)`);
if (hits.length) {
  console.error("PRIVACY/HIDDEN TOKEN HITS:");
  for (const h of hits.slice(0, 30)) console.error(`  ${h.file}: ${h.token}`);
  process.exit(1);
}
console.log("PRIVACY CHECK: PASS (private 0 · key 0 · email 0 · phone 0 · hidden-case tokens 0 · raw-response field 0 · api_scan/results absent)");
