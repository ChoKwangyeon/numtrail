import fs from "node:fs";
import path from "node:path";
import type { StatusManifest } from "./stability";

/**
 * 빌드 전용(서버) — 첫 화면을 렌더할 때(page.tsx) 빌드의 GenRank.com API 확인 결과를
 * public/snapshot_status.json 으로 남긴다.
 *
 * - 이 파일은 "최신 스냅샷 다시 확인" 버튼이 브라우저에서 fetch 하는 정적 상태 파일이다.
 *   (브라우저는 GenRank.com API 를 직접 부르지 않는다 — API 키 비노출)
 * - 비밀 정보 없음: 측정 주 · 방법론 · 빌드 시각 · 응답 SHA-256 대조 수 · 모드(live/fallback)만.
 * - gitignore 대상(public/snapshot_status.json) — 커밋하지 않고, npm run build 뒤
 *   scripts/check_build_output.mjs 가 out/ 로 복사·확인한다.
 */
export function writeStatusManifest(manifest: StatusManifest): { ok: boolean; file: string; error?: string } {
  if (process.env.NODE_ENV !== "production") {
    return { ok: false, file: "", error: "dev 모드에서는 상태 파일을 쓰지 않습니다(next build 때 생성)" };
  }
  const file = path.join(process.cwd(), "public", "snapshot_status.json");
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + "\n", "utf-8");
    return { ok: true, file };
  } catch (e) {
    return { ok: false, file, error: e instanceof Error ? e.message : String(e) };
  }
}
