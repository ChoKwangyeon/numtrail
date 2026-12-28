/**
 * 절(clause) 경계 추출 (v2.4 — 숫자별 절 귀속 + 문맥 절)
 *
 * 절 경계: 문장 종결(. ! ? + 공백/끝), 줄바꿈, 쉼표(천 단위 쉼표 '1,234' 제외), 세미콜론,
 * 연결어미(이고·이며·이지만·하지만·그런데·그리고·반면) 뒤.
 *
 * v2.4: 경계의 종류(sepBefore)를 함께 돌려준다. 매처는 숫자의 절 옆에 붙은
 * '숫자가 없는 절'(쉼표·연결어미로 이어진 앞뒤 절)을 문맥 절로 붙여 조건·부정을 버리지 않는다.
 * 예: "205/55R16 기준, TA21은 94,000원입니다" · "TA21은 94,000원이며 장착비 포함입니다" ·
 *     "TA21은 94,000원이라는 말이 있지만, 사실이 아닙니다".
 */
export type ClauseSep = "start" | "sentence" | "newline" | "comma" | "semicolon" | "connector";

const CONNECTORS = ["이지만", "하지만", "그런데", "그리고", "반면에", "반면", "이며", "이고"];
const PUNCT_END = new Set([".", "!", "?"]);

export interface ClauseSpan {
  start: number;
  end: number;
  index: number;
}

export interface ClauseSegment extends ClauseSpan {
  sepBefore: ClauseSep;
  /** 이 절이 속한 문장(문장 종결·줄바꿈 기준)의 [start, end) */
  sentenceStart: number;
  sentenceEnd: number;
}

function isThousandCommaAt(text: string, i: number): boolean {
  if (text[i] !== ",") return false;
  let s = i - 1;
  while (s >= 0 && /[\d.]/.test(text[s])) s--;
  let e = i + 1;
  while (e < text.length && /[\d.]/.test(text[e])) e++;
  const left = text.slice(s + 1, i);
  const right = text.slice(i + 1, e);
  return /^\d{1,3}$/.test(left) && /^\d{3}(\.\d+)?$/.test(right);
}

/** 절 경계 목록 — [{pos, sepBefore}] */
export function clauseBoundaryList(text: string): { pos: number; sep: ClauseSep }[] {
  const list: { pos: number; sep: ClauseSep }[] = [{ pos: 0, sep: "start" }];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\n") {
      list.push({ pos: i + 1, sep: "newline" });
      continue;
    }
    if (PUNCT_END.has(ch)) {
      const next = i + 1 < text.length ? text[i + 1] : "";
      if (next === "" || /\s/.test(next)) {
        list.push({ pos: i + 1, sep: "sentence" });
      }
      continue;
    }
    if (ch === ",") {
      if (isThousandCommaAt(text, i)) continue;
      list.push({ pos: i + 1, sep: "comma" });
      continue;
    }
    if (ch === ";") {
      list.push({ pos: i + 1, sep: "semicolon" });
      continue;
    }
    for (const c of CONNECTORS) {
      if (text.startsWith(c, i)) {
        const after = i + c.length;
        const next = after < text.length ? text[after] : "";
        if (next === "" || /[\s,.;:!?]/.test(next)) {
          list.push({ pos: after, sep: "connector" });
          i += c.length - 1;
        }
        break;
      }
    }
  }
  // 중복 위치 제거(예: '있다. ' 뒤 공백) — 먼저 기록된 sep 유지
  const seen = new Set<number>();
  const uniq = list.filter((b) => (seen.has(b.pos) ? false : (seen.add(b.pos), true)));
  if (uniq[uniq.length - 1].pos !== text.length) uniq.push({ pos: text.length, sep: "sentence" });
  return uniq;
}

export function clauseBoundaries(text: string): number[] {
  return clauseBoundaryList(text).map((b) => b.pos);
}

/** 텍스트의 절 전체 목록 — 각 절의 sepBefore 와 문장 범위 */
export function clausesOf(text: string): ClauseSegment[] {
  const bounds = clauseBoundaryList(text);
  const out: ClauseSegment[] = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    const start = bounds[i].pos;
    const end = bounds[i + 1].pos;
    if (end <= start) continue;
    out.push({ start, end, index: out.length, sepBefore: bounds[i].sep, sentenceStart: start, sentenceEnd: end });
  }
  // 문장 범위: sentence/newline 경계로 구분되는 연속 절 묶음
  let gStart = 0;
  for (let i = 0; i < out.length; i++) {
    if (i > 0 && (out[i].sepBefore === "sentence" || out[i].sepBefore === "newline")) gStart = i;
    out[i].sentenceStart = out[gStart].start;
  }
  let gEnd = out.length - 1;
  for (let i = out.length - 1; i >= 0; i--) {
    if (i < out.length - 1 && (out[i + 1].sepBefore === "sentence" || out[i + 1].sepBefore === "newline")) gEnd = i;
    out[i].sentenceEnd = out[gEnd].end;
  }
  return out;
}

/** pos(토큰 시작)를 포함하는 절의 [start, end) */
export function extractClauseSpan(text: string, pos: number, _end?: number): ClauseSpan {
  const bounds = clauseBoundaries(text);
  let idx = 0;
  for (let i = 0; i < bounds.length; i++) {
    if (bounds[i] <= pos) idx = i;
    else break;
  }
  const start = bounds[idx];
  const end = bounds[Math.min(idx + 1, bounds.length - 1)];
  return { start, end: Math.max(end, pos), index: idx };
}
