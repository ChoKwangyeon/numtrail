/**
 * 한국어 숫자·단위 토큰 추출·정규화 (v2.5) + 절(clause) 경계 추출
 *
 * v2.3 수정: 복합 배율(1억 2천만 원=120,000,000원) · 음수 부호 유지 · m²/㎡ · 혼합 단위 범위 분리 · '평균'의 '평' 오인 금지 · '원대' 근사 · 소수 정밀도
 * v2.4 수정: '9만4000원'=94,000원 · 'TA21 - 94,000원'=94,000원 · '-1~2㎡' 부호 유지 · '10.001㎡' 유지 · 천 단위 쉼표는 3자리 묶음만(1,2원→2원)
 *
 * v2.5 수정 (6차 QA 재현 버그):
 *  - 금액 본문 앞에 글자·숫자가 붙어 있으면 금액으로 읽지 않는다(v2.5 당시 앞 경계 규칙 — v2.6에서 영문·숫자·소수점만 막도록 정정) —
 *    'TA21 9만4000원' 이 94,021원(21+9만+4000)으로 읽히던 버그.
 *  - 배율 뒤에 띄어 쓴 숫자 조각도 한 금액으로 합친다 — '9만 4,000원' · '9만 4천원' → 94,000원.
 *  - 백슬래시 이스케이프('11\\~13만원')를 지울 때 **원문 위치 지도(map)** 를 함께 만들어
 *    토큰의 start/end/raw 를 항상 원문 기준으로 돌려준다(정규화 문자열 위치로 원문을 자르던 span 불일치 수정).
 *
 * v2.6 수정 (7차 QA — 금액 앞 경계 회귀):
 *  - 앞 글자 경계는 **영문·숫자·쉼표·소수점만** 막는다(?<![A-Za-z0-9.,]) — '가격은94,000원'·'약94,000원'·
 *    '총371만원' 이 0원('000원')으로 잘리던 v2.5 회귀를 없앤다. 'TA21 9만4000원' 경계는 그대로 유지.
 *  - '약·대략·약간·총' 접두어와 '₩' 기호를 한 금액에 포함한다('약 371만 원' → raw '약 371만 원' · approx).
 *  - 복합 금액 범위('9만 4천 원에서 11만 원' → 94,000~110,000원)를 한 범위로 읽는다.
 */
import { extractClauseSpan } from "./clause";

export type NumUnit = "원" | "㎡" | "평" | "%" | "점" | "배";

export interface NumToken {
  raw: string;
  start: number;
  end: number;
  kind: "point" | "range";
  value?: number;
  min?: number;
  max?: number;
  unit: NumUnit;
  unitRaw: string;
  key: string; // "point:94000|원" | "range:400000|550000|원"
  approx?: boolean;
  negative?: boolean;
}

const UNIT_WORDS: [string, NumUnit | "만원" | "천원"][] = [
  ["만 원", "만원"],
  ["만원", "만원"],
  ["천 원", "천원"],
  ["천원", "천원"],
  ["제곱미터", "㎡"],
  ["m²", "㎡"],
  ["m^2", "㎡"],
  ["m2", "㎡"],
  ["㎡", "㎡"],
  ["평", "평"],
  ["％", "%"],
  ["%", "%"],
  ["점", "점"],
  ["배", "배"],
  ["원", "원"],
];

const UNIT_RE_SRC = "(?:만\\s*원|천\\s*원|만원|천원|제곱미터|m²|m\\^2|m2|㎡|평|％|%|점|배|원)";
/**
 * 숫자 하나 — 천 단위 쉼표는 3자리 묶음만 인정한다(1,234,567). '1,2' 나 '12,34' 같은 묶음은 숫자 하나가 아니다.
 * 소수는 자릿수 제한 없이 그대로 보존한다(10.001).
 */
const NUM_SRC = "(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?";
const MAG_CHARS = "억만천백십";
const MAG: Record<string, number> = { 억: 1e8, 만: 1e4, 천: 1e3, 백: 100, 십: 10 };

/** 부동소수 곱셈에서 생기는 꼬리(0.30000000000000004)만 정리하고, 원문 소수 정밀도는 그대로 둔다 */
function fixFloat(n: number): number {
  return Number(n.toPrecision(12));
}

function normUnit(unitRaw: string | null | undefined): NumUnit {
  const src = (unitRaw || "").replace(/\s+/g, "");
  for (const [k, v] of UNIT_WORDS) {
    if (src === k.replace(/\s+/g, "")) return v === "만원" || v === "천원" ? "원" : v;
  }
  return "원";
}

function unitMultiplier(unitRaw: string | null | undefined): number {
  const src = (unitRaw || "").replace(/\s+/g, "");
  if (src === "만원") return 1e4;
  if (src === "천원") return 1e3;
  return 1;
}

/** "1억 2천만" → 120,000,000 · "5만 3천" → 53000 · "9만4000" → 94000 · "55만9천" → 559000 */
function parseKoreanAmount(body: string, unitRaw: string | null): number {
  const re = new RegExp(`(\\d[\\d,]*(?:\\.\\d+)?)\\s*([${MAG_CHARS}]*)`, "g");
  let total = 0;
  let hadMag = false;
  let count = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) {
    const num = parseFloat(m[1].replace(/,/g, ""));
    if (Number.isNaN(num)) continue;
    let mult = 1;
    for (const ch of m[2]) mult *= MAG[ch];
    if (m[2]) hadMag = true;
    total += num * mult;
    count++;
  }
  if (count === 0) return NaN;
  if (!hadMag) total *= unitMultiplier(unitRaw);
  return fixFloat(total);
}

/** 범위 표기의 백슬래시 이스케이프( '\~' ) 정리 — 정규화 문자열만 돌려준다 */
export function normalizeInputText(text: string): string {
  return normalizeWithMap(text).text;
}

/**
 * 정규화 문자열 + 위치 지도. map[i] = 정규화 문자열 i번째 글자의 **원문** 인덱스.
 * 백슬래시 이스케이프는 건너뛰므로 정규화 문자열이 원문보다 짧을 수 있다.
 */
/** v2.7: 전각 숫자(０-９)·전각 쉼표(，)·전각 마침표(．)를 반각으로 바꾼다 — '９４，０００원' 인식(관측기와 같은 규칙) */
function toHalfWidthChar(ch: string): string {
  const code = ch.charCodeAt(0);
  if (code >= 0xff10 && code <= 0xff19) return String.fromCharCode(code - 0xfee0);
  if (ch === "，") return ",";
  if (ch === "．") return ".";
  return ch;
}

export function normalizeWithMap(input: string): { text: string; map: number[] } {
  let text = "";
  const map: number[] = [];
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === "\\" && i + 1 < input.length && /[~∼\-–—]/.test(input[i + 1])) continue;
    text += toHalfWidthChar(ch);
    map.push(i);
  }
  return { text, map };
}

// 첫 조각은 숫자. 뒤따르는 조각은 **배율(만·억·천…)을 동반한 경우에만** 앞 금액에 합친다.
// 배율 바로 뒤에 띄어 쓰거나 붙여 쓴 숫자 조각은 한 금액으로 합친다(9만4000 · 9만 4,000 · 9만 4천 → 94000 · 1억 2천만 → 120000000).
// "TA21 55,000원" 처럼 배율 없는 두 숫자를 한 금액으로 합치지 않는다.
const SINGLE_BODY = `${NUM_SRC}(?:\\s*[${MAG_CHARS}]+(?:\\s*${NUM_SRC}(?:\\s*[${MAG_CHARS}]+)?)?)*`;

/** '평' 뒤에 바로 이어지는 글자가 단어(평균·평가·평일·평당·평형…)를 만들면 면적 단위가 아니다 */
const PYEONG_CONTINUATION = new Set(["균", "가", "일", "범", "형", "생", "소", "화", "등", "당", "면", "수", "판"]);

const WORD_CHAR_RE = /[A-Za-z0-9가-힣]/;
const APPROX_PREFIX_RE = /(약|대략|약간)\s*$/;
const TOTAL_PREFIX_RE = /총\s*$/;
const CURRENCY_PREFIX_RE = /[₩￦]\s*$/;
const PREFIX_BEFORE_RE = /[\s(,;:"'“”‘’\[\]]/;

/** 금액 앞의 '약·총·₩' 접두어를 한 토큰에 포함한다. 시작 위치와 approx 여부를 돌려준다 */
function extendPrefix(text: string, start: number): { start: number; approx: boolean } {
  let s = start;
  let approx = false;
  const pre = text.slice(0, s);
  const am = pre.match(APPROX_PREFIX_RE);
  const tm = pre.match(TOTAL_PREFIX_RE);
  const cm = pre.match(CURRENCY_PREFIX_RE);
  const m = am ? { m: am, kind: "approx" } : tm ? { m: tm, kind: "total" } : cm ? { m: cm, kind: "cur" } : null;
  if (!m) return { start, approx };
  const wStart = s - m.m[0].length;
  const before = wStart > 0 ? text[wStart - 1] : "";
  if (before && !PREFIX_BEFORE_RE.test(before)) return { start, approx };
  if (m.kind === "approx") approx = true;
  return { start: wStart, approx };
}

export function extractNumericTokens(input: string): NumToken[] {
  const { text, map } = normalizeWithMap(input);
  const toOrigStart = (i: number) => (i >= 0 && i < map.length ? map[i] : i);
  const toOrigEnd = (i: number) => (i > 0 && i - 1 < map.length ? map[i - 1] + 1 : i);
  const tokens: NumToken[] = [];
  const consumed: [number, number][] = [];

  // 1) 범위: X [단위·배율] ~ Y 단위  (또는 'X에서 Y')
  // v2.6: 첫 쪽도 복합 금액(SINGLE_BODY)을 허용한다 — '9만 4천 원에서 11만 원' → 94,000~110,000원
  const rangeRe = new RegExp(
    `(?<![A-Za-z0-9.])(${SINGLE_BODY})\\s*(${UNIT_RE_SRC})?\\s*(~|∼|-|–|—|에서)\\s*(${SINGLE_BODY})\\s*(${UNIT_RE_SRC})`,
    "g",
  );
  let rm: RegExpExecArray | null;
  while ((rm = rangeRe.exec(text)) !== null) {
    const [full, body1, u1, sep, body2, u2] = rm;
    const start = rm.index;
    const end = rm.index + full.length;
    // 범위의 첫 숫자 앞에 글자·숫자가 붙어 있으면 범위가 아니다(TA21 - 94,000원 → 21~94,000 범위 오인 금지)
    const prevCh = start > 0 ? text[start - 1] : "";
    if (prevCh && WORD_CHAR_RE.test(prevCh)) {
      rangeRe.lastIndex = start + 1;
      continue;
    }
    const unit = normUnit(u2);
    const unitRaw = (u2 || "").trim();
    // 단위가 양쪽에 다 있으면 같은 단위일 때만 범위로 본다 (1㎡~2평 병합 금지)
    if (u1 && normUnit(u1) !== unit) continue;
    // '평' 뒤 단어 이어짐 거부
    if (u2 === "평" && end < text.length && PYEONG_CONTINUATION.has(text[end])) continue;
    // 쉼표 묶음이 잘못된 숫자(1,2)는 범위 숫자로 쓰지 않는다
    if (!validNumberText(body1) || !validNumberText(body2)) continue;
    void sep;

    const hasOwn1 = /[억만천백십]/.test(body1) || Boolean(u1);
    let v1: number;
    if (hasOwn1) {
      v1 = parseKoreanAmount(body1, u1 ? u1.replace(/\s+/g, "") : null);
    } else {
      const n1num = parseFloat(body1.replace(/,/g, ""));
      const mag2 = body2.match(/[억만천백십]+/g);
      if (mag2) {
        let mult = 1;
        for (const g of mag2) for (const ch of g) mult *= MAG[ch];
        v1 = fixFloat(n1num * mult);
      } else {
        v1 = fixFloat(n1num * unitMultiplier(unitRaw));
      }
    }
    let v2 = parseKoreanAmount(body2, unitRaw.replace(/\s+/g, ""));
    if (!Number.isFinite(v1) || !Number.isFinite(v2)) continue;

    // 범위의 첫 숫자 음수 부호 유지 (-1~2㎡ → min -1, max 2)
    let negative = false;
    if (start > 0 && /[-−－]/.test(text[start - 1])) {
      const before = start >= 2 ? text[start - 2] : "";
      if (start === 1 || /[\s(,;:·]/.test(before)) negative = true;
    }
    v1 = negative ? -v1 : v1;

    const min = Math.min(v1, v2);
    const max = Math.max(v1, v2);
    // v2.6: '약 10만 원에서 20만 원' 접두어 포함
    const pre = negative ? { start: start - 1, approx: false } : extendPrefix(text, start);
    const origStart = toOrigStart(pre.start);
    const origEnd = toOrigEnd(end);
    tokens.push({
      raw: input.slice(origStart, origEnd).trim(),
      start: origStart,
      end: origEnd,
      kind: "range",
      min,
      max,
      unit,
      unitRaw,
      key: `range:${min}|${max}|${unit}`,
      ...(pre.approx ? { approx: true } : {}),
      ...(negative ? { negative: true } : {}),
    });
    consumed.push([start, end]);
  }

  // 2) 단일 값 (범위로 이미 소비한 구간은 마스킹)
  let masked = text;
  for (const [s, e] of consumed) {
    masked = masked.slice(0, s) + " ".repeat(e - s) + masked.slice(e);
  }
  // v2.6: 금액 앞 경계는 영문·숫자·쉼표·소수점만 막는다 — '가격은94,000원'·'약94,000원' 이 0원('000원')으로 잘리지 않는다.
  //      'TA21 9만4000원' 의 21 경계(영문·숫자)는 그대로 막는다.
  const singleRe = new RegExp(`(?<![A-Za-z0-9.])(${SINGLE_BODY})\\s*(${UNIT_RE_SRC})`, "g");
  let sm: RegExpExecArray | null;
  while ((sm = singleRe.exec(masked)) !== null) {
    const [full, body, uRaw] = sm;
    // v2.6: 천 단위 쉼표 뒤에서 시작한 조각은 금액이 아니다(TA2194,000원 의 '000원' 0원 오추출 금지) — '1,2원' 의 '2원' 은 유지
    if (sm.index > 0 && text[sm.index - 1] === "," && /^\d{3}(?!\d)/.test(text.slice(sm.index))) continue;
    const afterIdx = sm.index + full.length;
    if (uRaw === "평" && afterIdx < text.length && PYEONG_CONTINUATION.has(text[afterIdx])) continue;
    if (!validBody(body)) continue;
    const value0 = parseKoreanAmount(body, uRaw.replace(/\s+/g, ""));
    if (!Number.isFinite(value0)) continue;
    const unit = normUnit(uRaw);
    let start = sm.index;
    const end = afterIdx;
    let negative = false;
    if (start > 0 && /[-−－]/.test(text[start - 1])) {
      const before = start >= 2 ? text[start - 2] : "";
      if (start === 1 || /[\s(,;:·]/.test(before)) {
        negative = true;
        start -= 1;
      }
    }
    let approx = false;
    let endEff = end;
    // '94,000원대' · '11만 원대' — 어림 표현
    if (endEff < text.length && text[endEff] === "대") {
      approx = true;
      endEff += 1;
    }
    if (!negative) {
      const pre = extendPrefix(text, start);
      start = pre.start;
      if (pre.approx) approx = true;
    }
    const value = negative ? -value0 : value0;
    const origStart = toOrigStart(start);
    const origEnd = toOrigEnd(endEff);
    tokens.push({
      raw: input.slice(origStart, origEnd).trim(),
      start: origStart,
      end: origEnd,
      kind: "point",
      value,
      unit,
      unitRaw: uRaw.trim(),
      key: `point:${value}|${unit}`,
      ...(approx ? { approx: true } : {}),
      ...(negative ? { negative: true } : {}),
    });
  }
  // 2b) v2.6: 통화 기호('₩94,000')만 있고 단위 글자가 없는 금액 — 단위를 '원'으로 본다
  const curRe = new RegExp(`[₩￦]\\s*(${SINGLE_BODY})`, "g");
  let cm: RegExpExecArray | null;
  while ((cm = curRe.exec(text)) !== null) {
    const after = cm.index + cm[0].length;
    if (after < text.length && new RegExp(`^\\s*${UNIT_RE_SRC}`).test(text.slice(after))) continue;
    if (!validBody(cm[1])) continue;
    const cv = parseKoreanAmount(cm[1], "원");
    if (!Number.isFinite(cv)) continue;
    const cStart = toOrigStart(cm.index);
    const cEnd = toOrigEnd(after);
    tokens.push({
      raw: input.slice(cStart, cEnd).trim(),
      start: cStart,
      end: cEnd,
      kind: "point",
      value: cv,
      unit: "원",
      unitRaw: "₩",
      key: `point:${cv}|원`,
    });
  }
  tokens.sort((a, b) => a.start - b.start);
  // 겹침 제거
  const out: NumToken[] = [];
  let lastEnd = -1;
  for (const t of tokens) {
    if (t.start < lastEnd) continue;
    out.push(t);
    lastEnd = t.end;
  }
  return out;
}

/** '1,234' · '12,3456' 같은 쉼표 묶음 검증 — 묶음이 있으면 3자리씩이어야 한다 */
function validNumberText(num: string): boolean {
  const m = num.match(/^\d{1,3}((?:,\d+)+)?$/);
  if (!m) return true; // 소수 등 다른 형식은 정규식 단계에서 이미 검증됨
  return !m[1] || m[1].split(",").slice(1).every((g) => g.length === 3);
}

/** 본문 안의 모든 숫자 조각의 쉼표 묶음이 유효한지 */
function validBody(body: string): boolean {
  const nums = body.match(/\d[\d,]*/g) ?? [];
  return nums.every((n) => validNumberText(n));
}

/** 문장의 i 위치 쉼표가 천 단위 묶음 쉼표인지 (1,234) — 아니면 '1,2' 같은 잘못된 묶음이므로 절 경계로 본다 */
export function isThousandComma(text: string, i: number): boolean {
  if (text[i] !== ",") return false;
  let s = i - 1;
  while (s >= 0 && /[\d.]/.test(text[s])) s--;
  let e = i + 1;
  while (e < text.length && /[\d.]/.test(text[e])) e++;
  const left = text.slice(s + 1, i);
  const right = text.slice(i + 1, e);
  return /^\d{1,3}$/.test(left) && /^\d{3}(\.\d+)?$/.test(right);
}

/** 문장 조건 체크리스트 — 입력 문장 자체에서 기간·범위·기준·단위를 본다 (매칭 상태와 무관) */
export interface SentenceConditions {
  period: string[];
  scope: string[];
  basis: string[];
  units: string[];
}

export function extractSentenceConditions(input: string, tokens: NumToken[]): SentenceConditions {
  const period: string[] = [];
  const scope: string[] = [];
  const basis: string[] = [];
  const periodRe = /(\d{4}년(?:\s*\d{1,2}월)?|\d{1,2}월\s*기준|현재|올해|작년|최근|이번\s*주|기준)/g;
  const scopeRe = /(전국|서울\s*일반실|서울\s*강남|서울|수도권|비수도권|인천|경기|강남|민간\s*일반실|민간|공공산후조리원|공공|개당|평당|1인|2주\s*기준|2주|1톤|10km\s*이내|평일|주말|\d{3}\/\d{2}R\d{2}|규격)/g;
  const basisRe = /(평균|중간값|중간가격|중앙값|최저|최고|최대|최소|정가|할인가|회원\s*할인가|시작가|별도|포함|VAT|부가세|기준)/g;
  for (const m of input.matchAll(periodRe)) if (m[0] !== "기준") period.push(m[0].trim());
  for (const m of input.matchAll(scopeRe)) scope.push(m[0].trim());
  for (const m of input.matchAll(basisRe)) if (m[0] !== "기준") basis.push(m[0].trim());
  const units = Array.from(new Set(tokens.map((t) => t.unit)));
  return { period: Array.from(new Set(period)), scope: Array.from(new Set(scope)), basis: Array.from(new Set(basis)), units };
}

export interface TokenClause {
  start: number;
  end: number;
  text: string;
}

/** 숫자 토큰이 속한 절(clause) — 문장부호·연결어미로 분리한 span */
export function clauseForToken(input: string, token: NumToken): TokenClause {
  const span = extractClauseSpan(input, token.start, token.end);
  return { start: span.start, end: span.end, text: input.slice(span.start, span.end) };
}
