/**
 * 개인정보·키 점검 토큰 목록 로더 (v2.5)
 *
 * v2.4까지 check_privacy.mjs · check_public_repo.mjs · verify_v2_7.py 안에 실제 개인정보 문자열
 * (성명·회사명·메일 일부·전화 일부·키 접두사)이 하드코딩되어 있었다(6차 QA 치명 #1).
 * v2.5부터 토큰 목록은 **저장소 밖(미추적) 또는 Actions Secret** 에서만 읽는다.
 *
 * 우선순위:
 *   1) 환경변수 PRIVATE_TOKENS  (쉼표·줄바꿈 구분 — 항목 안 공백은 보존. 쉼표·줄바꿈 없이 공백만으로 구분한 목록도 지원. GitHub Actions Secret 으로 주입)
 *   2) 환경변수 PRIVACY_TOKENS_FILE 이 가리키는 JSON 파일
 *   3) <root>/.local/privacy_tokens.json   (gitignore 대상 · 로컬 작업 전용)
 *   4) <root>/../.local/privacy_tokens.json
 *
 * 파일 형식:
 *   { "private_tokens": ["…"], "allow_env_ref": ["…"], "allow_email": ["…"], "env_ref_tokens": ["…"] }
 *
 * 목록이 없으면 null 을 돌려준다. 호출한 검사 스크립트가 안내를 출력하고 안전하게(exit 1) 멈춘다.
 * 이 파일에는 실제 토큰 값이 들어가지 않는다.
 */
import fs from "node:fs";
import path from "node:path";

function splitEnvList(raw) {
  // v2.6: 공백으로 구분한 Secret 도 토큰별로 나눈다
  // v2.7 배포: 쉼표·줄바꿈이 있으면 그 둘만 구분자로 쓰고 항목 안 공백은 보존한다
  //            (공백이 든 토큰이 단어별로 쪼개져 공개 자료의 제품명 따위에 오탐하지 않게)
  const s = String(raw || "");
  if (/[,\n]/.test(s)) {
    return s
      .split(/[\n,]+/)
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return s
    .split(/[\s,]+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

/** 환경변수 이름 참조를 허용하는 파일 기본 목록 — 토큰 이름(GENRANK_KEY 등)이 목록에 있어도 앱이 멈추지 않는다 */
const DEFAULT_ALLOW_ENV_REF = ["scripts/fetch_snapshot.mjs", "scripts/resolve_week.mjs", ".github/workflows/weekly-snapshot.yml"];
const DEFAULT_ALLOW_EMAIL = [".github/workflows/weekly-snapshot.yml"];

function mergeAllow(rawList, defaults) {
  const set = new Set(defaults);
  if (Array.isArray(rawList)) for (const x of rawList.map(String)) if (x) set.add(x);
  return set;
}

export function privacyTokensGuidance(root) {
  return [
    "개인정보 점검 토큰 목록을 찾지 못했습니다. 검사를 건너뛰지 않고 안전하게 중단합니다.",
    "  방법 1) 환경변수 PRIVATE_TOKENS=\"토큰1,토큰2,...\" (GitHub Actions Secret: PRIVATE_TOKENS)",
    "  방법 2) 미추적 로컬 파일 " + path.join(root, ".local", "privacy_tokens.json"),
    "          {\"private_tokens\":[\"…\"],\"allow_env_ref\":[\"…\"],\"allow_email\":[\"…\"]}",
    "  (.local/ 는 .gitignore 에 들어 있어 저장소에 커밋되지 않습니다.)",
  ].join("\n");
}

/**
 * @param {string} root 검사 대상 저장소 루트
 * @returns {{tokens: string[], allowEnvRef: Set<string>, allowEmail: Set<string>, source: string} | null}
 */
export function loadPrivacyTokens(root) {
  const envRaw = process.env.PRIVATE_TOKENS;
  if (envRaw && splitEnvList(envRaw).length > 0) {
    return {
      tokens: splitEnvList(envRaw),
      allowEnvRef: mergeAllow(null, DEFAULT_ALLOW_ENV_REF),
      allowEmail: mergeAllow(null, DEFAULT_ALLOW_EMAIL),
      envRefTokens: new Set(splitEnvList(process.env.PRIVATE_ENV_REF_TOKENS)),
      source: "env:PRIVATE_TOKENS",
    };
  }
  const candidates = [];
  if (process.env.PRIVACY_TOKENS_FILE) candidates.push(path.resolve(process.env.PRIVACY_TOKENS_FILE));
  candidates.push(path.join(root, ".local", "privacy_tokens.json"));
  candidates.push(path.join(root, "..", ".local", "privacy_tokens.json"));
  for (const file of candidates) {
    try {
      if (!fs.existsSync(file)) continue;
      const data = JSON.parse(fs.readFileSync(file, "utf-8"));
      const tokens = Array.isArray(data.private_tokens) ? data.private_tokens.map(String).filter(Boolean) : [];
      if (tokens.length === 0) continue;
      return {
        tokens,
        allowEnvRef: mergeAllow(data.allow_env_ref, DEFAULT_ALLOW_ENV_REF),
        allowEmail: mergeAllow(data.allow_email, DEFAULT_ALLOW_EMAIL),
        envRefTokens: new Set(Array.isArray(data.env_ref_tokens) ? data.env_ref_tokens.map(String) : []),
        source: "file:" + path.relative(root, file).replace(/\\/g, "/"),
      };
    } catch {
      // 형식이 깨진 파일은 무시하고 다음 후보로 넘어간다(값을 출력하지 않는다).
    }
  }
  return null;
}
