#!/usr/bin/env node
/**
 * v6 (2027-01-02) — 선택 사항: GenRank.com 공개 API v2 단일 경로 릴레이 (서버 전용 · 의존성 0)
 *
 * 왜 필요한가:
 *   GenRank.com API v2 문서(https://www.genrank.com/api/v2/docs.md)는
 *   "Call the API from a server. There are no CORS headers, so a browser cannot call it directly,
 *    and a key placed in a page would be public." 라고 안내합니다.
 *   그래서 정적 GitHub Pages 배포본은 브라우저에서 키 없이 직접 호출(no-cors 프로브)만 하고 실패하면 스냅샷으로 폴백합니다.
 *   이 릴레이를 어느 서버(예: 사내 서버 · 작은 VM · 컨테이너)에 띄우면, 사이트가 실행 중(런타임)에
 *   **같은 공개 API 응답**을 받아 스냅샷 숫자와 대조해 첫 화면 배지를 「실시간」으로 바꿉니다.
 *   키는 이 서버의 환경변수 GENRANK_KEY 에만 있고 브라우저로 내려가지 않습니다.
 *
 * 실행:
 *   GENRANK_KEY=<발급받은 키> ALLOW_ORIGIN=https://chokwangyeon.github.io PORT=8787 node server/genrank-relay.mjs
 *
 * 빌드(사이트) env:
 *   NEXT_PUBLIC_GENRANK_RELAY=https://relay.example.com npm run build
 *
 * 허용 경로(그 외 404):
 *   GET /questions/{slug}/results?language=ko&week=YYYY-MM-DD
 *   → https://www.genrank.com/api/v2/questions/{slug}/results?language=ko&week=YYYY-MM-DD 로 중계(키는 서버에서 첨부)
 *   · 4초 타임아웃 · 응답 원문은 저장/로깅하지 않음 · 429/5xx 는 그대로 상태 코드만 돌려줌.
 */
import http from "node:http";

const PORT = Number(process.env.PORT || 8787);
const KEY = String(process.env.GENRANK_KEY || "");
const ALLOW_ORIGIN = String(process.env.ALLOW_ORIGIN || "*");
const API_BASE = String(process.env.GENRANK_API_BASE || "https://www.genrank.com/api/v2").replace(/\/+$/, "");
const TIMEOUT_MS = 4000;
const PATH_RE = /^\/questions\/[a-z0-9-]+\/results$/;

if (!KEY) {
  console.error("GENRANK_KEY 환경변수가 필요합니다 (서버에만 두세요 — 브라우저에 넣지 마세요).");
  process.exit(1);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);
  const headers = {
    "Access-Control-Allow-Origin": ALLOW_ORIGIN,
    Vary: "Origin",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Accept",
    "Cache-Control": "no-store",
  };
  if (req.method === "OPTIONS") {
    res.writeHead(204, headers);
    res.end();
    return;
  }
  if (req.method !== "GET" || !PATH_RE.test(url.pathname)) {
    res.writeHead(404, { ...headers, "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "not found", code: "NOT_FOUND" }));
    return;
  }
  const q = new URLSearchParams();
  for (const k of ["language", "week"]) {
    if (url.searchParams.has(k)) q.set(k, url.searchParams.get(k));
  }
  const target = `${API_BASE}${url.pathname}?${q.toString()}`;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort("timeout"), TIMEOUT_MS);
  try {
    const r = await fetch(target, {
      headers: { Authorization: `Bearer ${KEY}`, Accept: "application/json" },
      signal: ac.signal,
    });
    const text = await r.text();
    res.writeHead(r.status, {
      ...headers,
      "content-type": r.headers.get("content-type") || "application/json; charset=utf-8",
    });
    res.end(text);
  } catch (e) {
    const aborted = ac.signal.aborted && ac.signal.reason === "timeout";
    res.writeHead(aborted ? 504 : 502, { ...headers, "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: aborted ? "upstream timeout" : "upstream error", code: aborted ? "TIMEOUT" : "BAD_GATEWAY" }));
  } finally {
    clearTimeout(timer);
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`genrank-relay listening on :${PORT} (allow-origin ${ALLOW_ORIGIN})`);
});
