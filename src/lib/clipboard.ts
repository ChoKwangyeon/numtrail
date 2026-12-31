/**
 * v4 복사 유틸 — 클립보드 API 우선, 막히면(권한 거부·구형 브라우저·비보안 컨텍스트)
 * 숨은 textarea + document.execCommand("copy") 로 한 번 더 시도한다.
 * 둘 다 실패하면 "failed" 를 돌려주고, 화면은 직접 선택해 복사할 수 있는 대체 상자를 보여 준다.
 */
export type CopyResult = "clipboard" | "fallback" | "failed";

export async function copyTextWithFallback(text: string): Promise<CopyResult> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return "clipboard";
    }
  } catch {
    /* 권한 거부 등 — 아래 fallback 시도 */
  }
  try {
    if (typeof document === "undefined" || !document.body) return "failed";
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.setAttribute("aria-hidden", "true");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.left = "0";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok ? "fallback" : "failed";
  } catch {
    return "failed";
  }
}
