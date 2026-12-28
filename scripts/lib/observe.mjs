/**
 * 주간 관측기 — 응답 '전체 문자열' 검사 대신 문장·표 행 단위로 대상과 숫자를 함께 본다 (v2.5 · 6차 QA 치명)
 *
 * v2.3 버그: fetch_snapshot.mjs 가 text.includes(rawNumber)·text.includes(alias) 로 응답 전체를 검사해
 *   "TA21 110,000원 / 다른 제품 94,000원" 같은 다음 주 응답에서도 present 로 오판했다.
 * v2.4: 숫자 정규화는 교열기(src/lib/normalize.ts)와 같은 규칙을 JS 로 옮긴 파서(tokenize)를 쓰고,
 *       대상 이름과 숫자가 같은 문장(또는 같은 표 행) 안에 있을 때만 그 숫자 주장의 관측으로 본다.
 *
 * - tests/observe.test.ts 가 normalize.ts extractNumericTokens 와 이 파일 tokenize 의 결과가 같은지 대조한다(파리티 테스트).
 * - 응답 원문 전문은 저장하지 않는다. 관측 결과는 값·≤120자 발췌·위치(span)·앵커·응답 해시만 담는다.
 *
 * v2.5 수정 (6차 QA 주간 관측 오판 — ChatGPT·Claude 재현):
 *  - 같은 문장·행 안에서도 **절(쉼표·연결어미) 단위로 귀속**한다: 'TA21은 110,000원이고 다른 제품은 94,000원입니다' 의
 *    94,000원은 '다른 제품' 절이라 TA21 값으로 보지 않는다. '다른 제품·타 제품·~과 달리' 표현도 거른다.
 *  - 다른 대상/다른 지표/다른 표 열 거르기: 같은 질문의 다른 꼬리표(제품) 이름이 그 절에 있거나, 지표가 다르면
 *    (장착비·배송비·사용면적 등) 그 숫자를 이 주장의 값으로 보지 않는다. 표는 **머리글의 같은 열**만 본다.
 *  - 표 캡션(바로 앞 제목 줄)에 대상이 있으면 행에 대상명이 없어도 그 표의 값을 본다(산후조리원 표).
 *  - 조건(모집단·시점·규격)은 응답 전체가 아니라 **값이 있는 문장·표 열(머리글 포함)** 에서 확인한다 —
 *    다른 문장의 '전국 기준'을 끌어와 present 로 오판하지 않는다.
 *  - 부정된 값('94,000원이 아니라 110,000원')은 기대 값이 아니라 변경 후보로 본다.
 *  - 금액 파서는 normalize.ts 와 같은 위치 지도(map)·경계 검사(TA21 9만4000원=94,021 금지, 9만 4,000원=94,000)를 쓴다.
 */
import crypto from "node:crypto";

// ── 숫자 정규화 (src/lib/normalize.ts v2.4 와 같은 규칙) ─────────────────────────
const UNIT_WORDS = [
  ["만 원", "만원"], ["만원", "만원"], ["천 원", "천원"], ["천원", "천원"],
  ["제곱미터", "㎡"], ["m²", "㎡"], ["m^2", "㎡"], ["m2", "㎡"], ["㎡", "㎡"],
  ["평", "평"], ["％", "%"], ["%", "%"], ["점", "점"], ["배", "배"], ["원", "원"],
];
const UNIT_RE_SRC = "(?:만\\s*원|천\\s*원|만원|천원|제곱미터|m²|m\\^2|m2|㎡|평|％|%|점|배|원)";
const NUM_SRC = "(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?";
const MAG_CHARS = "억만천백십";
const MAG = { 억: 1e8, 만: 1e4, 천: 1e3, 백: 100, 십: 10 };
const PYEONG_CONTINUATION = new Set(["균", "가", "일", "범", "형", "생", "소", "화", "등", "당", "면", "수", "판"]);
const WORD_CHAR_RE = /[A-Za-z0-9가-힣]/;
// v2.5: 같은 규칙(src/lib/normalize.ts) — 배율 뒤에 띄어 쓴 숫자 조각도 한 금액(9만 4,000원=94,000원)
const SINGLE_BODY = `${NUM_SRC}(?:\\s*[${MAG_CHARS}]+(?:\\s*${NUM_SRC}(?:\\s*[${MAG_CHARS}]+)?)?)*`;
// v2.6: 금액 앞 접두어(약·대략·약간·총·₩) — normalize.ts 와 같은 규칙
const APPROX_PREFIX_RE = /(약|대략|약간)\s*$/;
const TOTAL_PREFIX_RE = /총\s*$/;
const CURRENCY_PREFIX_RE = /[₩￦]\s*$/;
const PREFIX_BEFORE_RE = /[\s(,;:"'“”‘’\[\]]/;
function extendPrefix(text, start) {
  const pre = text.slice(0, start);
  const am = pre.match(APPROX_PREFIX_RE);
  const tm = pre.match(TOTAL_PREFIX_RE);
  const cm = pre.match(CURRENCY_PREFIX_RE);
  const m = am ? { m: am, kind: "approx" } : tm ? { m: tm, kind: "total" } : cm ? { m: cm, kind: "cur" } : null;
  if (!m) return { start, approx: false };
  const wStart = start - m.m[0].length;
  const before = wStart > 0 ? text[wStart - 1] : "";
  if (before && !PREFIX_BEFORE_RE.test(before)) return { start, approx: false };
  return { start: wStart, approx: m.kind === "approx" };
}

function fixFloat(n) {
  return Number(n.toPrecision(12));
}
function normUnit(unitRaw) {
  const src = (unitRaw || "").replace(/\s+/g, "");
  for (const [k, v] of UNIT_WORDS) {
    if (src === k.replace(/\s+/g, "")) return v === "만원" || v === "천원" ? "원" : v;
  }
  return "원";
}
function unitMultiplier(unitRaw) {
  const src = (unitRaw || "").replace(/\s+/g, "");
  if (src === "만원") return 1e4;
  if (src === "천원") return 1e3;
  return 1;
}
function parseKoreanAmount(body, unitRaw) {
  const re = new RegExp(`(\\d[\\d,]*(?:\\.\\d+)?)\\s*([${MAG_CHARS}]*)`, "g");
  let total = 0;
  let hadMag = false;
  let count = 0;
  let m;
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
function validNumberText(num) {
  const m = num.match(/^\d{1,3}((?:,\d+)+)?$/);
  if (!m) return true;
  return !m[1] || m[1].split(",").slice(1).every((g) => g.length === 3);
}
function validBody(body) {
  const nums = body.match(/\d[\d,]*/g) ?? [];
  return nums.every((n) => validNumberText(n));
}
export function normalizeInputText(text) {
  return normalizeWithMap(text).text;
}
/** 정규화 문자열 + 위치 지도(map[i] = 원문 인덱스) — normalize.ts normalizeWithMap 과 같은 규칙 */
/** v2.7: 전각 숫자(０-９)·전각 쉼표(，)·전각 마침표(．)를 반각으로 바꾼다 — '９４，０００원' 인식 */
function toHalfWidthChar(ch) {
  const code = ch.charCodeAt(0);
  if (code >= 0xff10 && code <= 0xff19) return String.fromCharCode(code - 0xfee0);
  if (ch === "，") return ",";
  if (ch === "．") return ".";
  return ch;
}
export function normalizeWithMap(input) {
  let text = "";
  const map = [];
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === "\\" && i + 1 < input.length && /[~∼\-–—]/.test(input[i + 1])) continue;
    text += toHalfWidthChar(ch);
    map.push(i);
  }
  return { text, map };
}

/** src/lib/normalize.ts extractNumericTokens 와 같은 입력·같은 출력(key·value·min/max·unit·approx·negative·span은 원문 기준) */
export function tokenize(input) {
  const { text, map } = normalizeWithMap(input);
  const toOrigStart = (i) => (i >= 0 && i < map.length ? map[i] : i);
  const toOrigEnd = (i) => (i > 0 && i - 1 < map.length ? map[i - 1] + 1 : i);
  const tokens = [];
  const consumed = [];
  // v2.6: normalize.ts 와 같은 규칙 — 앞 경계는 영문·숫자·쉼표·소수점만 막는다(가격은94,000원·약94,000원 → 0원 회귀 수정)
  //      복합 금액 범위('9만 4천 원에서 11만 원') · 접두어(약·총·₩) 포함
  const rangeRe = new RegExp(
    `(?<![A-Za-z0-9.])(${SINGLE_BODY})\\s*(${UNIT_RE_SRC})?\\s*(~|∼|-|–|—|에서)\\s*(${SINGLE_BODY})\\s*(${UNIT_RE_SRC})`,
    "g",
  );
  let rm;
  while ((rm = rangeRe.exec(text)) !== null) {
    const [full, body1, u1, _sep, body2, u2] = rm;
    const start = rm.index;
    const end = rm.index + full.length;
    const prevCh = start > 0 ? text[start - 1] : "";
    if (prevCh && WORD_CHAR_RE.test(prevCh)) {
      rangeRe.lastIndex = start + 1;
      continue;
    }
    const unit = normUnit(u2);
    const unitRaw = (u2 || "").trim();
    if (u1 && normUnit(u1) !== unit) continue;
    if (u2 === "평" && end < text.length && PYEONG_CONTINUATION.has(text[end])) continue;
    if (!validNumberText(body1) || !validNumberText(body2)) continue;
    const hasOwn1 = /[억만천백십]/.test(body1) || Boolean(u1);
    let v1;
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
    let negative = false;
    if (start > 0 && /[-−－]/.test(text[start - 1])) {
      const before = start >= 2 ? text[start - 2] : "";
      if (start === 1 || /[\s(,;:·]/.test(before)) negative = true;
    }
    v1 = negative ? -v1 : v1;
    const min = Math.min(v1, v2);
    const max = Math.max(v1, v2);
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
  let masked = text;
  for (const [s, e] of consumed) masked = masked.slice(0, s) + " ".repeat(e - s) + masked.slice(e);
  const singleRe = new RegExp(`(?<![A-Za-z0-9.])(${SINGLE_BODY})\\s*(${UNIT_RE_SRC})`, "g");
  let sm;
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
  // 2b) 통화 기호('₩94,000')만 있고 단위 글자가 없는 금액
  const curRe = new RegExp(`[₩￦]\\s*(${SINGLE_BODY})`, "g");
  let cm;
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
  const out = [];
  let lastEnd = -1;
  for (const t of tokens) {
    if (t.start < lastEnd) continue;
    out.push(t);
    lastEnd = t.end;
  }
  return out;
}

// ── 문장·표 행 단위 나누기 ───────────────────────────────────────────────
/** 응답 텍스트를 문장(또는 표 행) 단위로 나눈다. offsets 는 원문 기준. */
export function unitsOf(text) {
  const units = [];
  let lineStart = 0;
  for (let i = 0; i <= text.length; i++) {
    if (i === text.length || text[i] === "\n") {
      const lineEnd = i;
      const line = text.slice(lineStart, lineEnd);
      const t = line.trim();
      if (t.length > 0) {
        if (t.startsWith("|") && line.includes("|")) {
          units.push({ start: lineStart, end: lineEnd, kind: "row", text: line });
        } else {
          // 문장 종결(. ! ?) 뒤에 공백/끝이면 문장 경계 — 소수점('47.3')·URL·'…' 은 문장 경계가 아니다
          let s = lineStart;
          for (let j = lineStart; j < lineEnd; j++) {
            const ch = text[j];
            if (ch === "." || ch === "!" || ch === "?") {
              const prev = j > lineStart ? text[j - 1] : "";
              const next = j + 1 < lineEnd ? text[j + 1] : "";
              if (/\d/.test(prev) && /\d/.test(next)) continue; // 소수점
              if (ch === "." && next === ".") continue;
              if (next === "" || /\s/.test(next)) {
                if (text.slice(s, j + 1).trim().length > 0) units.push({ start: s, end: j + 1, kind: "sentence", text: text.slice(s, j + 1) });
                s = j + 1;
              }
            }
          }
          if (text.slice(s, lineEnd).trim().length > 0) units.push({ start: s, end: lineEnd, kind: "sentence", text: text.slice(s, lineEnd) });
        }
      }
      lineStart = i + 1;
    }
  }
  return units;
}

function sha256(text) {
  return crypto.createHash("sha256").update(text, "utf-8").digest("hex");
}
function normCompact(s) {
  return String(s || "").toLowerCase().replace(/\s+/g, "");
}
function nearestAliasUnit(occByUnit, uIdx) {
  let best = null;
  let bestDist = Infinity;
  for (const k of occByUnit.keys()) {
    const d = Math.abs(k - uIdx);
    if (d < bestDist) {
      bestDist = d;
      best = k;
    }
  }
  return best;
}

function occurrenceStarts(textLower, needleLower) {
  const out = [];
  if (!needleLower) return out;
  let from = 0;
  while (from <= textLower.length - needleLower.length) {
    const i = textLower.indexOf(needleLower, from);
    if (i < 0) break;
    out.push(i);
    from = i + Math.max(1, needleLower.length);
  }
  return out;
}

/** 값 키(claim 스타일: "94000|원" · "110000~130000|원") — 관측 evidence.valueKey 는 이 형식을 쓴다 */
export function claimStyleValueKey(tok) {
  if (tok.kind === "range") return `${tok.min}~${tok.max}|${tok.unit}`;
  return `${tok.value}|${tok.unit}`;
}
/** 토큰 키(normalize.ts 형식: "point:94000|원" · "range:110000|130000|원") */
export function tokenKey(tok) {
  if (tok.kind === "range") return `range:${tok.min}|${tok.max}|${tok.unit}`;
  return `point:${tok.value}|${tok.unit}`;
}
function claimValueToTokenKey(vk, unit) {
  // claim.valueKey 형식: "94000|원" · "1700000~2500000|원" · (일부) "point:94000|원"/"range:110000|130000|원"
  const s = String(vk || "");
  if (s.startsWith("range:")) {
    const body = s.slice(6).split("|");
    if (body.length >= 3) return `range:${body[0]}|${body[1]}|${body[2]}`;
    return `range:${body[0]}|${body[1]}|${unit}`;
  }
  if (s.startsWith("point:")) {
    const body = s.slice(6).split("|");
    return `point:${body[0]}|${body[1] || unit}`;
  }
  const [v, u] = s.split("|");
  const uu = u || unit;
  if (v.includes("~")) return `range:${v.replace("~", "|")}|${uu}`;
  return `point:${v}|${uu}`;
}

function excerptAround(text, unit, vs, ve) {
  const MAX = 120;
  let s = Math.max(unit.start, vs - 50);
  let e = Math.min(unit.end, s + MAX);
  if (e - s < MAX) s = Math.max(unit.start, e - MAX);
  // 앞뒤 공백 정리
  while (s < vs && /\s/.test(text[s])) s++;
  while (e > ve && /\s/.test(text[e - 1])) e--;
  if (e - s > MAX) e = s + MAX;
  return { start: s, end: e, text: text.slice(s, e) };
}

function citationStatusFor(text, citations) {
  const n = Array.isArray(citations) ? citations.length : 0;
  if (n === 0) return "none";
  return /\[\d+(?:\s*,\s*\d+)*\]/.test(text) ? "unresolved" : "answer_level";
}

/**
 * 한 응답 텍스트에 대해 이 질문·모델의 꼬리표(tags) 전부의 관측을 만든다.
 * 응답이 없거나 status 가 ok 가 아니면 responseStatus='missing'|'failed' 로 표시한다(applyWeek 가 not_checked 로 처리).
 *
 * @param {object} args
 * @param {string|null} args.text 응답 원문 (없으면 null)
 * @param {string} [args.responseStatus] "ok"|"missing"|"failed"
 * @param {Array<object>} args.tags tail tag 객체들 (같은 questionId·modelId)
 * @param {Array<object>} [args.citations]
 * @param {string|null} [args.measuredAt]
 * @param {string|null} [args.methodologyVersion]
 * @returns {Array<object>} observations
 */
const POP_TERMS = [
  "서울 일반실", "서울 강남", "민간 일반실", "공공산후조리원", "10km 이내", "같은 시·군·구 내",
  "비수도권", "수도권", "전국", "서울", "인천", "경기", "강남", "민간", "공공", "평일", "주말",
  "부산", "대구", "대전", "울산", "세종", "광주", "경북", "경남", "전북", "전남", "충북", "충남", "강원", "제주",
];
const COMPETING_METRICS = [
  "장착비", "배송비", "설치비", "철거비", "운반비", "사용면적", "청정면적", "청정 면적", "적정 청정 공간", "가격대", "정가", "할인가", "시작가",
  "총공사비", "총 공사비", "평당 단가", "판매가", "상품 가격", "검색 가격", "평균", "중간값", "중간가격", "중앙값", "최고", "최저", "최대", "최소",
  // v2.6: 다른 지표 어휘(공임·렌탈료 등)
  "공임", "렌탈료", "월 렌탈료", "교체비",
];
const OTHER_TARGET_RE = /(?:과|와)\s*달리|다른\s*(?:제품|모델|브랜드|상품|타이어|제조사)|타\s*(?:제품|모델|브랜드|사)|타사/;
const VALUE_NEG_AFTER_RE = /^\s*(?:이|가|은|는|도|라는|이라는|이라는\s*말은)?\s*아니(?:라|고|며|다|라서|면)|^\s*(?:이|가|은|는|도)?\s*아닌/;
const CONNECTORS = ["이지만", "하지만", "그런데", "그리고", "반면에", "반면", "이며", "이고"];

function normFlat(s) {
  return String(s || "").toLowerCase().replace(/[\s·,.'"“”‘’()[\]{}<>「」『』:;!?~∼\-–—/\\]/g, "");
}
function normLoose(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[.,·'"“”‘’()[\]{}<>「」『』:;!?~∼\-–—/\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function aliasFoundIn(hayLoose, alias) {
  const a = normLoose(alias);
  if (!a) return false;
  let from = 0;
  while (from <= hayLoose.length - a.length) {
    const i = hayLoose.indexOf(a, from);
    if (i < 0) return false;
    const before = i > 0 ? hayLoose[i - 1] : "";
    const after = i + a.length < hayLoose.length ? hayLoose[i + a.length] : "";
    const firstOk = !/[a-z0-9]/.test(a[0]) || !/[a-z0-9]/.test(before);
    const lastOk = !/[a-z0-9]/.test(a[a.length - 1]) || !/[a-z0-9]/.test(after);
    if (firstOk && lastOk) return true;
    from = i + 1;
  }
  return false;
}
function findAliasOccurrence(textLoose, aliasLoose) {
  if (!aliasLoose) return -1;
  let from = 0;
  while (from <= textLoose.length - aliasLoose.length) {
    const i = textLoose.indexOf(aliasLoose, from);
    if (i < 0) return -1;
    const before = i > 0 ? textLoose[i - 1] : "";
    const after = i + aliasLoose.length < textLoose.length ? textLoose[i + aliasLoose.length] : "";
    const firstOk = !/[a-z0-9]/.test(aliasLoose[0]) || !/[a-z0-9]/.test(before);
    const lastOk = !/[a-z0-9]/.test(aliasLoose[aliasLoose.length - 1]) || !/[a-z0-9]/.test(after);
    if (firstOk && lastOk) return i;
    from = i + 1;
  }
  return -1;
}
function detectPopulations(text) {
  const n = normFlat(text);
  const found = [];
  const sorted = [...POP_TERMS].sort((a, b) => b.length - a.length);
  for (const p of sorted) {
    const pn = normFlat(p);
    if (!pn || !n.includes(pn)) continue;
    if (found.some((f) => normFlat(f).includes(pn))) continue;
    found.push(p);
  }
  return found;
}

// ── v2.7: 조건 라벨(모집단·시점·규격 + 분모 + 지표 핵심어) ────────────────────────────────
// 값·조건이 함께 바뀐 주에서 문장에 없어진 분모('2주'·'개당')·지표('평균'·'최저'·'범위')가
// missingConditions [] 로 통과해 다음 주 claim.metric·unitDenominator 로 승계되던 결함을 막는다.
const METRIC_CORE_OBS = ["평균가", "평균 가격", "평균", "중간가격", "중간값", "중앙값", "최저가", "최저", "최고가", "최고", "최대", "최소", "평당", "비율", "범위", "시작가", "총공사비", "총 공사비", "공사비", "차이"];
const METRIC_CORE_ALTS = {
  "평균가": ["평균가", "평균"], "평균 가격": ["평균가격", "평균"], "평균": ["평균"],
  "중간가격": ["중간가격", "중간값", "중앙값"], "중간값": ["중간값", "중간가격", "중앙값"], "중앙값": ["중앙값", "중간값", "중간가격"],
  "최저가": ["최저가", "최저"], "최저": ["최저가", "최저"], "최고가": ["최고가", "최고"], "최고": ["최고가", "최고"], "최대": ["최대", "최고"], "최소": ["최소", "최저"],
  "평당": ["평당"], "비율": ["비율", "배"], "범위": ["범위"], "시작가": ["시작가", "부터"], "총공사비": ["총공사비", "공사비"], "총 공사비": ["총공사비", "공사비"], "공사비": ["공사비"], "차이": ["차이"],
};
const DENOM_PERIOD_LABELS = [
  ["2주", /2\s*주/], ["1주", /(?<!\d)1\s*주|한\s*주/], ["3주", /3\s*주|세\s*주/], ["1개월", /1\s*개월|한\s*달/],
  ["개당", /개당/], ["평당", /평당/], ["본당", /본당/],
];
function denominatorLabelsFor(tag, snap) {
  const ud = parseUnitDenominatorObs(tag.unitDenominator);
  const metric = String(tag.metric || "");
  const excerpt = String(snap?.publicExcerpt || "");
  const labels = [];
  const add = (l) => { if (l && !labels.includes(l)) labels.push(l); };
  for (const [label, re] of DENOM_PERIOD_LABELS) if (re.test(metric)) add(label);
  // 기간 분모(2주·1개월…)는 메트릭 라벨에 없어도 원문 발췌에 적혀 있으면 조건 라벨로 본다(단위·분모가 같은 기간일 때만)
  if (ud.unit && ["주", "개월", "일", "년"].includes(ud.unit)) {
    const qty = ud.qty ?? 1;
    const label = `${qty}${ud.unit}`;
    const re = new RegExp(`(?:^|[^0-9])${qty}\\s*${ud.unit}`);
    if (re.test(metric) || re.test(excerpt)) add(label);
  }
  return labels;
}
function metricCoreLabelsFor(tag) {
  const metric = String(tag.metric || "");
  const out = [];
  const sorted = [...METRIC_CORE_OBS].sort((a, b) => b.length - a.length);
  for (const term of sorted) {
    if (!metric.includes(term)) continue;
    if (out.some((o) => o.includes(term) || term.includes(o))) continue;
    out.push(term);
  }
  return out;
}
function condLabelPresent(label, compactText) {
  const alts = METRIC_CORE_ALTS[label];
  if (alts) return alts.some((a) => compactText.includes(normCompact(a)));
  return compactText.includes(normCompact(label));
}
function conditionLabelsFor(tag, snap) {
  return [
    snap.populationLabel,
    snap.asOfLabel,
    snap.spec,
    ...denominatorLabelsFor(tag, snap),
    ...metricCoreLabelsFor(tag),
  ].filter(Boolean);
}
/** v2.7: 이 문장(또는 응답 전체)에 있는 인용 번호 [n] — citationSentenceFor 가 [1] 을 하드코딩하지 않게 실제 번호를 담는다 */
function citationNumbersIn(text) {
  const out = [];
  const re = /\[(\d+(?:\s*,\s*\d+)*)\]/g;
  let m;
  while ((m = re.exec(String(text || ""))) !== null) {
    for (const part of m[1].split(",")) {
      const v = part.trim();
      if (v && !out.includes(v)) out.push(v);
    }
  }
  return out;
}

// ── v2.6: 관측기 의미 규칙 — 교열기(matcher.ts)와 같은 수량·범위·한정·다른 제품 거르기 ────────────────
const METRIC_SYNONYM_GROUPS = [
  ["가격", "가격대", "판매가", "정가", "할인가", "시작가", "금액", "단가"],
  ["평균", "평균가", "평균 가격", "평균 비용"],
  ["중간값", "중간가격", "중앙값"],
  ["최저", "최저가"], ["최고", "최대"],
  // v2.7: 사용면적·청정면적·적정 청정 공간은 교열기에서 비동의어(확인 필요)다 — 같은 면적 동의어로 묶지 않는다
  ["면적", "사용면적", "사용 면적"], ["청정면적", "청정 면적"], ["적정 청정 공간"],
  ["공사비", "총공사비", "총 공사비"],
];
const BOUND_OBS = ["미만", "이하", "초과", "이상", "넘게", "넘는", "넘습니다", "넘어", "보다", "이내", "부터", "최소", "최대", "적어도"];
const OTHER_BRAND_OBS = ["키너지", "한국타이어", "넥센", "엔페라", "엔프리즈", "미쉐린", "콘티넨탈", "피렐리", "브리지스톤", "굿이어", "던롭", "요코하마", "위닉스", "샤오미", "다이슨", "쿠쿠", "퓨리케어", "비스포크"];
const QTY_UNIT_OBS = "개|세트|박스|병|건|회|벌|종|장|조각|켤레|쌍|짝|팩|묶음|롤|입|통|봉|대|본";
const QTY_FOLLOW_OBS = "(?=$|[\\s,.!?;:()\\[\\]]|에|당|씩|짜리|기준|정도|분|만|의|도|는|은|이|가|를|을|로|와|과|나)";
const QTY_OBS_RE = new RegExp(`(?<![A-Za-z0-9가-힣])(\\d+)\\s*(${QTY_UNIT_OBS})${QTY_FOLLOW_OBS}`, "g");
const KOREAN_NUM_OBS = { 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10 };
const KOREAN_QTY_OBS_RE = new RegExp(`(?<![A-Za-z0-9가-힣])(${Object.keys(KOREAN_NUM_OBS).join("|")})\\s*(${QTY_UNIT_OBS})${QTY_FOLLOW_OBS}`, "g");
const INDEF_QTY_OBS_RE = new RegExp(`(?<![A-Za-z0-9가-힣])(두세|두\\s*세|몇|여러|수)\\s*(${QTY_UNIT_OBS})${QTY_FOLLOW_OBS}`, "g");
const PERIOD_UNIT_OBS = "개월|달|주일|주|일|년|시간";
const PERIOD_OBS_RE = new RegExp(`(?<![A-Za-z0-9가-힣])(\\d+)\\s*(${PERIOD_UNIT_OBS})${QTY_FOLLOW_OBS}`, "g");
const KOREAN_PERIOD_OBS_RE = /(?<![A-Za-z0-9가-힣])(일주일|이주일|한\s*주일|한\s*주|두\s*주|세\s*주|한\s*달|두\s*달|세\s*달|하루|이틀|사흘|한\s*해|일\s*년|이\s*년)/g;
const KOREAN_PERIOD_OBS_MAP = [[/^일주일$/, 1, "주"], [/^이주일$/, 2, "주"], [/^한\s*주일$/, 1, "주"], [/^한\s*주$/, 1, "주"], [/^두\s*주$/, 2, "주"], [/^세\s*주$/, 3, "주"], [/^한\s*달$/, 1, "개월"], [/^두\s*달$/, 2, "개월"], [/^세\s*달$/, 3, "개월"], [/^하루$/, 1, "일"], [/^이틀$/, 2, "일"], [/^사흘$/, 3, "일"], [/^한\s*해$/, 1, "년"], [/^일\s*년$/, 1, "년"], [/^이\s*년$/, 2, "년"]];

function parseUnitDenominatorObs(ud) {
  const m = String(ud || "").replace(/\s+/g, "").match(/\/(\d+)?([가-힣]+)/);
  if (!m) return { qty: null, unit: null };
  return { qty: m[1] ? parseInt(m[1], 10) : 1, unit: m[2] === "주일" ? "주" : m[2] === "달" ? "개월" : m[2] };
}
function segmentQuantityConflict(segText, denom) {
  const found = [];
  QTY_OBS_RE.lastIndex = 0;
  let m;
  while ((m = QTY_OBS_RE.exec(segText)) !== null) found.push({ qty: parseInt(m[1], 10), unit: m[2] });
  KOREAN_QTY_OBS_RE.lastIndex = 0;
  while ((m = KOREAN_QTY_OBS_RE.exec(segText)) !== null) found.push({ qty: KOREAN_NUM_OBS[m[1]], unit: m[2] });
  INDEF_QTY_OBS_RE.lastIndex = 0;
  while ((m = INDEF_QTY_OBS_RE.exec(segText)) !== null) found.push({ qty: -1, unit: m[2] });
  for (const q of found) {
    const sameUnit = denom.unit && (denom.unit === q.unit || (denom.unit === "쌍" && q.unit === "짝") || (denom.unit === "짝" && q.unit === "쌍"));
    if (!sameUnit || denom.qty !== q.qty) return true;
  }
  return false;
}
function segmentPeriodConflict(segText, denom) {
  const found = [];
  PERIOD_OBS_RE.lastIndex = 0;
  let m;
  while ((m = PERIOD_OBS_RE.exec(segText)) !== null) {
    const u = m[2] === "달" ? "개월" : m[2] === "주일" ? "주" : m[2];
    if (u === "년" && m[1].length >= 3) continue;
    if (u === "일") {
      const before = segText.slice(Math.max(0, m.index - 6), m.index);
      if (/\d{1,2}\s*월\s*$/.test(before)) continue; // '12월 27일' 날짜
    }
    found.push({ n: parseInt(m[1], 10), unit: u });
  }
  KOREAN_PERIOD_OBS_RE.lastIndex = 0;
  while ((m = KOREAN_PERIOD_OBS_RE.exec(segText)) !== null) {
    for (const [re, n, unit] of KOREAN_PERIOD_OBS_MAP) {
      if (re.test(m[1])) {
        found.push({ n, unit });
        break;
      }
    }
  }
  for (const p of found) {
    const sameUnit = denom.unit && (denom.unit === p.unit || (denom.unit === "개월" && p.unit === "달"));
    if (!sameUnit || denom.qty !== p.n) return true;
  }
  return false;
}

/** v2.6: normLoose + 원문 위치 지도(map) — 별칭이 원문 어디서 시작/끝나는지 정확히 잡는다(앵커 span '  TA' 오귀속 수정) */
function normLooseWithMap(s) {
  let text = "";
  const map = [];
  let prevSpace = true;
  for (let i = 0; i < s.length; i++) {
    let ch = s[i].toLowerCase();
    if (/[.,·'"“”‘’()[\]{}<>「」『』:;!?~∼\-–—/\\]/.test(ch)) ch = " ";
    if (/\s/.test(ch)) {
      if (prevSpace) continue;
      prevSpace = true;
      text += " ";
      map.push(i);
    } else {
      prevSpace = false;
      text += ch;
      map.push(i);
    }
  }
  while (text.endsWith(" ")) {
    text = text.slice(0, -1);
    map.pop();
  }
  return { text, map };
}

function isThousandCommaAt(text, i) {
  if (text[i] !== ",") return false;
  let s = i - 1;
  while (s >= 0 && /[\d.]/.test(text[s])) s--;
  let e = i + 1;
  while (e < text.length && /[\d.]/.test(text[e])) e++;
  const left = text.slice(s + 1, i);
  const right = text.slice(i + 1, e);
  return /^\d{1,3}$/.test(left) && /^\d{3}(\.\d+)?$/.test(right);
}

/** 단위(문장) 안의 절 조각 — 쉼표(천 단위 제외)·세미콜론·연결어미로 나눈다 */
function segmentsOf(text) {
  const out = [];
  let start = 0;
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    // v2.6: 괄호 안 쉼표('(2026년 9월, 전국)')는 절 경계가 아니다
    if (ch === "(" || ch === "[" || ch === "（" || ch === "「") depth++;
    else if ((ch === ")" || ch === "]" || ch === "）" || ch === "」") && depth > 0) depth--;
    let cut = -1;
    if (ch === ",") {
      if (depth === 0 && !isThousandCommaAt(text, i)) cut = i + 1;
    } else if (ch === ";") {
      if (depth === 0) cut = i + 1;
    } else if (depth === 0) {
      for (const c of CONNECTORS) {
        if (text.startsWith(c, i)) {
          const after = i + c.length;
          const next = after < text.length ? text[after] : "";
          if (next === "" || /[\s,.;:!?]/.test(next)) cut = after;
          break;
        }
      }
    }
    if (cut > start) {
      out.push({ start, end: cut, text: text.slice(start, cut) });
      start = cut;
      i = Math.max(i, cut - 1);
    }
  }
  if (start < text.length) out.push({ start, end: text.length, text: text.slice(start) });
  return out.length ? out : [{ start: 0, end: text.length, text }];
}

function cellsOf(rowText) {
  const pipes = [];
  for (let i = 0; i < rowText.length; i++) if (rowText[i] === "|") pipes.push(i);
  const cells = [];
  for (let k = 0; k < pipes.length - 1; k++) {
    const s = pipes[k] + 1;
    const e = pipes[k + 1];
    cells.push({ start: s, end: e, text: rowText.slice(s, e) });
  }
  return cells;
}
function isSeparatorRow(rowText) {
  const cells = cellsOf(rowText).map((c) => c.text.trim());
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

/**
 * 한 응답 텍스트에 대해 이 질문·모델의 꼬리표(tags) 전부의 관측을 만든다.
 * 응답이 없거나 status 가 ok 가 아니면 responseStatus='missing'|'failed' 로 표시한다(applyWeek 가 not_checked 로 처리).
 * v2.5: 같은 질문의 모든 꼬리표(allTags)를 넘기면 다른 제품 별칭을 걸러 내는 데 쓴다(없으면 tags 로 대체).
 *
 * @param {object} args
 * @param {string|null} args.text 응답 원문 (없으면 null)
 * @param {string} [args.responseStatus] "ok"|"missing"|"failed"
 * @param {Array<object>} args.tags tail tag 객체들 (같은 questionId·modelId)
 * @param {Array<object>} [args.allTags] 같은 질문의 모든 꼬리표(다른 모델 포함 — 다른 제품 별칭 차단용)
 * @param {Array<object>} [args.citations]
 * @param {string|null} [args.measuredAt]
 * @param {string|null} [args.methodologyVersion]
 * @returns {Array<object>} observations
 */
export function observeResponse({ text, responseStatus = "ok", tags, allTags = [], citations = [], measuredAt = null, methodologyVersion = null, week = "" }) {
  const status = text ? responseStatus : responseStatus === "ok" ? "missing" : responseStatus;
  const base = {
    questionId: tags[0]?.trackingKey?.questionId ?? null,
    questionSlug: tags[0]?.questionSlug ?? null,
    modelId: tags[0]?.modelId ?? null,
    aiSurface: tags[0]?.aiSurface ?? null,
    measuredAt,
    methodologyVersion,
    responseStatus: status,
  };
  if (status !== "ok" || !text) {
    return tags.map((t) => ({
      ...base,
      trackingKeyCanonical: t.trackingKeyCanonical,
      target: t.target,
      metric: t.metric,
      responseStatus: status,
      targetMentioned: false,
      valueFound: false,
      candidateValues: [],
      conditionChanged: false,
      missingConditions: [],
      observed: null,
      verified_at_collection: false,
      note: status === "failed" ? "이 주 응답을 받지 못했습니다(실패)" : "이 주 응답이 수집 목록에 없습니다",
    }));
  }

  const responseHash = sha256(text);
  const units = unitsOf(text);
  const unitLooseMaps = units.map((u) => normLooseWithMap(u.text));
  const unitLoose = unitLooseMaps.map((m) => m.text);
  const unitTokens = units.map((u) => tokenize(u.text).map((tok) => ({ ...tok, gStart: tok.start + u.start, gEnd: tok.end + u.start })));
  const unitSegs = units.map((u) => (u.kind === "row" ? cellsOf(u.text).map((c) => ({ start: c.start, end: c.end, text: c.text })) : segmentsOf(u.text)));
  const citStatus = citationStatusFor(text, citations);
  // v2.7: 응답 전체에서 찾은 인용 번호 — 문장에 없을 때의 대체값
  const responseCitationNumbers = citationNumbersIn(text);

  // 표 구조: 머리글 행(다음 줄이 구분선인 행)과 캡션(바로 앞 제목 줄)
  const rowTables = new Array(units.length).fill(null);
  for (let i = 0; i < units.length; i++) {
    if (units[i].kind !== "row") continue;
    let headerIdx = -1;
    // i 가 구분선이면 그 앞 행이 머리글
    if (isSeparatorRow(units[i].text)) continue;
    if (i + 1 < units.length && units[i + 1].kind === "row" && isSeparatorRow(units[i + 1].text)) headerIdx = i;
    if (headerIdx >= 0) {
      const headerCells = cellsOf(units[headerIdx].text).map((c) => c.text.trim());
      const captionIdx = headerIdx - 1 >= 0 && units[headerIdx - 1].kind !== "row" ? headerIdx - 1 : -1;
      // 머리글 뒤 구분선 다음 행부터 이 표에 속한다
      for (let j = headerIdx + 2; j < units.length && units[j].kind === "row"; j++) {
        rowTables[j] = { headerCells, headerIdx, captionIdx };
      }
      continue;
    }
    // 머리글 없는 표: 직전 행이 같은 표 블록이면 그 블록 정보를 잇는다
    const prev = i - 1 >= 0 && units[i - 1].kind === "row" ? rowTables[i - 1] : null;
    if (prev) rowTables[i] = prev;
  }

  const OTHER_ALIAS_STOP = new Set(["", "타이어", "공기청정기", "산후조리원", "스드메", "원룸 이사", "인테리어"]);
  const allTagList = Array.from(new Map([...(allTags || []), ...tags].map((t) => [t.claimId, t])).values());

  const observations = [];
  for (const tag of tags) {
    const snap = tag.claimSnapshot || {};
    const aliases = Array.from(new Set([tag.target, ...(snap.targetAliases || [])].filter(Boolean))).map(String).sort((a, b) => b.length - a.length);
    const aliasLooses = aliases.map(normLoose).filter(Boolean);
    const ownKeys = new Set([tag.claimId, tag.trackingKeyCanonical, tag.evidenceId].filter(Boolean));
    const otherAliasLooses = [];
    for (const t of allTagList) {
      if (ownKeys.has(t.claimId)) continue;
      if (t.trackingKeyCanonical && t.trackingKeyCanonical === tag.trackingKeyCanonical) continue;
      for (const a of [t.target, ...(t.claimSnapshot?.targetAliases || [])]) {
        if (!a || OTHER_ALIAS_STOP.has(a)) continue;
        const L = normLoose(a);
        if (L.length >= 2 && !aliasLooses.includes(L)) otherAliasLooses.push(L);
      }
    }
    const metricFlat = normFlat(tag.metric || "");
    const metricWords = String(tag.metric || "").toLowerCase().split(/[^0-9a-z가-힣]+/).filter((w) => w.length >= 2);
    const popLabel = snap.populationLabel || null;
    const popLabelFlat = popLabel ? normFlat(popLabel) : "";
    // v2.7: 모집단 포함 검사는 정확한 라벨·낱말 단위로 — '비수도권'.includes('수도권') 같은 부분 문자열 오판 차단
    const popLabelTokens = new Set([popLabelFlat, ...String(popLabel || "").split(/[^0-9A-Za-z가-힣]+/).map((x) => normFlat(x)).filter(Boolean)]);
    const popCovers = (p) => {
      const pf = normFlat(p);
      if (!pf || !popLabelFlat) return false;
      if (pf === popLabelFlat) return true;
      if (popLabelTokens.has(pf)) return true;
      // '비수도권' ↔ '수도권' 은 포함 관계여도 다른 모집단이다
      if (/^비/.test(pf) !== /^비/.test(popLabelFlat)) return false;
      return pf.includes(popLabelFlat) || popLabelFlat.includes(pf); // '공공산후조리원' 안의 '공공'
    };
    const ownPopCtxTokens = new Set(String([tag.metric || "", snap.populationLabel || "", snap.asOfLabel || "", snap.spec || ""].join(" ")).split(/[^0-9A-Za-z가-힣]+/).map((x) => normFlat(x)).filter(Boolean));
    const ownPopCtxCovers = (p) => {
      const toks = String(p).split(/[^0-9A-Za-z가-힣]+/).map((x) => normFlat(x)).filter(Boolean);
      return toks.length > 0 && toks.every((t) => ownPopCtxTokens.has(t));
    };
    // 이 꼬리표의 지표·조건 라벨에 들어 있는 어휘('일반실'·'1톤'·'공공' 등)는 다른 제품 이름으로 보지 않는다
    const ownContextFlat = normFlat([tag.metric || "", popLabel || "", snap.asOfLabel || "", snap.spec || ""].join(" "));

    // 대상 이름 등장 위치 → 어느 문장/행에 속하는지 (표 캡션의 대상도 그 표 행의 문맥으로 본다)
    // v2.6: normLoose 위치를 원문 위치 지도(map)로 옮겨 앵커 span 이 정확히 대상 텍스트를 가리키게 한다
    const occSpanFromLoose = (uIdx, pos, lenLoose) => {
      const mp = unitLooseMaps[uIdx].map;
      const s0 = mp[pos] ?? 0;
      const e0 = (mp[pos + lenLoose - 1] ?? s0) + 1;
      return { start: units[uIdx].start + s0, end: units[uIdx].start + e0 };
    };
    const occByUnit = new Map();
    for (let uIdx = 0; uIdx < units.length; uIdx++) {
      for (const aL of aliasLooses) {
        const pos = findAliasOccurrence(unitLoose[uIdx], aL);
        if (pos >= 0) {
          occByUnit.set(uIdx, occSpanFromLoose(uIdx, pos, aL.length));
          break;
        }
      }
    }
    for (let i = 0; i < units.length; i++) {
      if (units[i].kind !== "row" || occByUnit.has(i)) continue;
      const info = rowTables[i];
      if (!info || info.captionIdx < 0) continue;
      if (occByUnit.has(info.captionIdx)) occByUnit.set(i, occByUnit.get(info.captionIdx));
      else {
        for (const aL of aliasLooses) {
          const pos = findAliasOccurrence(unitLoose[info.captionIdx], aL);
          if (pos >= 0) {
            occByUnit.set(i, occSpanFromLoose(info.captionIdx, pos, aL.length));
            occByUnit.set(info.captionIdx, occByUnit.get(i));
            break;
          }
        }
      }
    }

    // 기대 값 키: claim.valueKey(정규화 값) + claimSnapshot.rawNumber 를 교열기 파서로 읽은 키
    const expectedKeys = new Set([claimValueToTokenKey(snap.valueKey || tag.valueKey, tag.unit)]);
    for (const rt of tokenize(snap.rawNumber || tag.rawNumber || "")) expectedKeys.add(tokenKey(rt));
    const expectedKeysSet = expectedKeys;
    // 문맥 창: 대상이 나온 문장/행과 그 앞뒤 2문장(같은 단락으로 본다)
    const windowSet = new Set();
    for (const uIdx of occByUnit.keys()) {
      for (let k = Math.max(0, uIdx - 2); k <= Math.min(units.length - 1, uIdx + 2); k++) windowSet.add(k);
    }

    // 대상 이름이 여러 문장/행에 나오면(포괄 대상) 지표 어휘가 더 많이 겹치는 문장/행만 strong 후보로 좁힌다.
    let strongUnits = new Set(occByUnit.keys());
    let strongNarrowed = false;
    if (strongUnits.size > 1 && metricWords.length > 0) {
      let best = 0;
      const scored = new Map();
      for (const uIdx of strongUnits) {
        const ut = normFlat(units[uIdx].text);
        let sc = 0;
        for (const w of metricWords) if (ut.includes(w)) sc++;
        // 표 행은 같은 열 머리글만 본다(v2.7: headerCells.join(' ') 전 열 합침 제거)
        const info = rowTables[uIdx];
        if (info) {
          const cells = cellsOf(units[uIdx].text);
          const matched = new Set();
          for (let ci = 0; ci < cells.length; ci++) {
            const cellFlat = normFlat(cells[ci].text);
            const hdrFlat = normFlat(info.headerCells[ci] ?? "");
            for (const w of metricWords) {
              if (matched.has(w)) continue;
              if (cellFlat.includes(w) || hdrFlat.includes(w)) matched.add(w);
            }
          }
          sc = Math.max(sc, matched.size);
        }
        scored.set(uIdx, sc);
        if (sc > best) best = sc;
      }
      if (best > 0) {
        strongUnits = new Set(Array.from(strongUnits).filter((uIdx) => scored.get(uIdx) === best));
        strongNarrowed = strongUnits.size < occByUnit.size;
      }
    }
    let strongHasAnySameUnit = false;
    for (const uIdx of strongUnits) {
      if (unitTokens[uIdx].some((tok) => tok.unit === tag.unit)) strongHasAnySameUnit = true;
    }

    const headerCompatible = (headerCell) => {
      if (!headerCell) return false;
      const cellFlat = normFlat(headerCell);
      const pops = detectPopulations(headerCell);
      if (popLabelFlat) {
        if (pops.length > 0) {
          const ok = pops.every((p) => popCovers(p) || ownPopCtxCovers(p));
          if (!ok) return false;
        } else if (!cellFlat.includes(popLabelFlat)) {
          return false;
        }
      }
      for (const m of COMPETING_METRICS) {
        if (normFlat(headerCell).includes(normFlat(m)) && !metricFlat.includes(normFlat(m))) return false;
      }
      // v2.6: 머리글 표현 차이('가격대' ↔ '가격' 등)를 동의어 그룹으로 맞춘다
      if (metricWords.length > 0) {
        const metricWordMatches = (w) => {
          if (cellFlat.includes(w)) return true;
          for (const grp of METRIC_SYNONYM_GROUPS) {
            if (grp.some((g) => w.includes(normFlat(g)) || normFlat(g).includes(w))) {
              if (grp.some((g) => cellFlat.includes(normFlat(g)))) return true;
            }
          }
          return false;
        };
        if (!metricWords.some(metricWordMatches)) return false;
      }
      return true;
    };

    // v2.5: 자기 대상 별칭이 겹쳐 있는 경우('스드메 패키지' 안의 '드메 패키지') 다른 대상으로 오인하지 않는다
    const stripOwnAliases = (segLoose) => {
      let out = segLoose;
      for (const aL of aliasLooses) {
        let from = 0;
        while (from <= out.length - aL.length) {
          const i = findAliasOccurrence(out, aL);
          if (i < 0) break;
          out = out.slice(0, i) + " ".repeat(aL.length) + out.slice(i + aL.length);
          from = i + aL.length;
        }
      }
      return out;
    };
    // v2.7: 다른 별칭이 자기 별칭 안에 들어 있는 경우('스드메 패키지' 안 '드메 패키지')만 제외하고,
    //       자기 별칭이 다른 별칭의 일부인 경우('포장 이사' ⊂ '반포장 이사')는 다른 제품으로 잡는다
    //       ownContext 도 자기 별칭을 먼저 지운 뒤 비교한다(반포장이사 안의 포장이사를 자기 문맥으로 보지 않는다)
    const ownContextNoAliasLoose = stripOwnAliases(normLoose([tag.metric || "", popLabel || "", snap.asOfLabel || "", snap.spec || ""].join(" ")));
    const otherAliasInSeg = (segLoose) => {
      const ownOcc = [];
      for (const aL of aliasLooses) {
        let from = 0;
        while (from <= segLoose.length - aL.length) {
          const i = findAliasOccurrence(segLoose.slice(from), aL);
          if (i < 0) break;
          const os = from + i;
          // 왼쪽이 다른 한글·영숫자에 붙은 것은 자기 별칭이 아니다('반포장이사' 안의 '포장이사')
          const leftBoundary = os === 0 || !/[0-9A-Za-z가-힣]/.test(segLoose[os - 1]);
          if (leftBoundary) ownOcc.push([os, os + aL.length]);
          from = os + aL.length;
        }
      }
      for (const oa of otherAliasLooses) {
        if (aliasLooses.includes(oa)) continue; // 같은 별칭을 다른 제품 이름으로 보지 않는다
        if (ownContextNoAliasLoose.includes(oa)) continue;
        let from = 0;
        while (from <= segLoose.length - oa.length) {
          const i = findAliasOccurrence(segLoose.slice(from), oa);
          if (i < 0) break;
          const s = from + i;
          const e = s + oa.length;
          // 자기 별칭과 겹치는 자리(자기 별칭 안이거나 자기 별칭을 품은 구)는 다른 제품 이름이 아니다
          const overlapsOwn = ownOcc.some(([a, b]) => s < b && e > a);
          if (!overlapsOwn) return oa;
          from = s + 1;
        }
      }
      return null;
    };
    // v2.6: 이 주장의 단위·분모·숫자 표현·이름 — 관측기 의미 규칙에서 쓴다
    const denomObs = parseUnitDenominatorObs(tag.unitDenominator);
    const ownNameFlat = normFlat([tag.target, ...(snap.targetAliases || [])].join(" "));
    const rawFlat = normFlat(tag.rawNumber || snap.rawNumber || "");
    // v2.6: 지표·조건 이름 안의 어휘('10km 이내'·'마제스티9 개당')가 의미 검사에 걸리지 않도록 자기 이름·지표·조건 문구를 뺀다
    const ownPhrases = [tag.target, tag.metric, popLabel || "", snap.asOfLabel || "", snap.spec || "", ...(snap.targetAliases || [])]
      .filter((x) => x && String(x).length >= 2)
      .map(String)
      .sort((a, b) => b.length - a.length);
    const stripOwnPhrases = (t) => {
      let out = t;
      for (const ph of ownPhrases) out = out.split(new RegExp(ph.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi")).join(" ");
      return out;
    };
    const segmentConflict = (segText) => {
      if (OTHER_TARGET_RE.test(segText)) return true;
      const segLoose = normLoose(segText);
      // 다른 제품(같은 질문의 다른 꼬리표) 이름이 이 절에 있으면 이 대상의 값이 아니다(자기 별칭 안쪽은 제외)
      const segWithoutOwn = stripOwnAliases(segLoose);
      if (otherAliasInSeg(segLoose)) return true;
      // 다른 지표 어휘(장착비·배송비·사용면적·공임·렌탈료 등)가 이 절에 있으면 이 지표의 값이 아니다
      for (const m of COMPETING_METRICS) {
        if (normFlat(segText).includes(normFlat(m)) && !metricFlat.includes(normFlat(m))) return true;
      }
      // v2.6: 색인 밖 다른 제품 브랜드(한국 키너지 등) · 모델명 토큰(AU5·KU50·TA210)
      for (const b of OTHER_BRAND_OBS) {
        if (ownNameFlat.includes(normFlat(b)) || ownContextFlat.includes(normFlat(b))) continue;
        if (findAliasOccurrence(segWithoutOwn, normLoose(b)) >= 0) return true;
      }
      if (/[a-z]{2,}\d/.test(segWithoutOwn.replace(/\s+/g, ""))) return true;
      // v2.6: 범위·비교 표현(이상·최소·넘습니다…)이 이 주장의 숫자 표현에 없으면 이 값이 아니다
      const segRules = stripOwnPhrases(segText);
      const segRulesLoose = normLoose(segRules);
      for (const bw of BOUND_OBS) {
        if (segRulesLoose.includes(bw) && !rawFlat.includes(bw)) return true;
      }
      // v2.6: 수량·기간 분모('4개에'·'일주일')가 이 주장의 unitDenominator 와 다르면 이 값이 아니다
      if (segmentQuantityConflict(segRules, denomObs)) return true;
      if (segmentPeriodConflict(segRules, denomObs)) return true;
      // 모집단이 원문 표 열과 다른 절이면 이 열의 값이 아니다
      if (popLabelFlat) {
        const pops = detectPopulations(segText);
        if (pops.length > 0) {
          // 내 지표·조건 라벨에 이미 들어 있는 모집단 어휘(예: 지표 '지역 평균 (민간)')는 충돌로 보지 않는다
          const ok = pops.every((p) => popCovers(p) || ownPopCtxCovers(p));
          if (!ok) return true;
        }
      }
      return false;
    };
    const negatedAfter = (tok, unitText, unitStart) => {
      const after = unitText.slice(tok.gStart - unitStart + tok.raw.length, tok.gStart - unitStart + tok.raw.length + 16);
      return VALUE_NEG_AFTER_RE.test(after);
    };

    // v2.6: 조건 검사 범위 — 표는 값 셀 + 같은 열 머리글만, 문장은 값이 있는 절(segment)만
    const conditionScopeFor = (item) => {
      const unit = item.unit;
      if (unit.kind === "row") {
        const cells = cellsOf(unit.text);
        const localStart = item.tok.gStart - unit.start;
        const ci = cells.findIndex((c) => localStart >= c.start && localStart < c.end);
        const cellText = ci >= 0 ? cells[ci].text : unit.text;
        const info = rowTables[item.uIdx];
        const headerCell = info && ci >= 0 ? info.headerCells[ci] ?? "" : "";
        return `${cellText} ${headerCell}`;
      }
      return item.seg ? item.seg.text : unit.text;
    };

    const OTHER_METRIC_WORDS_OBS = ["가격 범위", "가격대", "범위", "평균", "최저", "최고", "최대", "최소", "중간값", "중간가격", "중앙값", "비율", "평당", "시작가", "총공사비", "총 공사비", "공사비", "차이", "합계", "총액", "단가"];
    // v2.7: 다른 지표 어휘('범위'·'최저'·'평균' 등)가 붙은 절은 이 claim 의 값이 아니다(기대 값이 아닌 후보 토큰에만 적용)
    const ownMetricCtxFlat = normFlat([tag.metric || "", tag.rawNumber || "", snap.publicExcerpt || "", tag.target || "", ...(snap.targetAliases || [])].join(" "));
    const orderedUnits = [];
    for (const uIdx of windowSet) orderedUnits.push(uIdx);
    orderedUnits.sort((a, b) => a - b);
    const attributeUnits = (unitSet) => {
      const outStrong = [];
      const outWeak = [];
      for (const uIdx of orderedUnits) {
      if (!unitSet.has(uIdx) && !strongUnits.has(uIdx)) continue;
      const unit = units[uIdx];
      const isStrong = unitSet.has(uIdx);
      if (!isStrong && strongHasAnySameUnit) continue; // 옆 문장 숫자는 쓰지 않는다
      const occ = occByUnit.get(uIdx) || null;
      const info = rowTables[uIdx];
      const segs = unitSegs[uIdx];
      for (const tok of unitTokens[uIdx]) {
        if (tok.unit !== tag.unit) continue;
        // 어느 절/셀에 속하는지
        const localStart = tok.gStart - unit.start;
        const segIdx = Math.max(0, segs.findIndex((sg) => localStart >= sg.start && localStart < sg.end));
        const seg = segs[segIdx] || segs[segs.length - 1] || { start: 0, end: unit.text.length, text: unit.text };
        let okAttrib = true;
        let cellIdx = -1;
        if (info && info.headerCells) {
          cellIdx = cellsOf(unit.text).findIndex((c) => localStart >= c.start && localStart < c.end);
          const hc = cellIdx >= 0 ? info.headerCells[cellIdx] : null;
          if (!hc || !headerCompatible(hc)) okAttrib = false;
        }
        if (okAttrib && segmentConflict(seg.text)) okAttrib = false;
        if (okAttrib && !expectedKeysSet.has(tokenKey(tok))) {
          const scText = info && info.headerCells && cellIdx >= 0 ? `${cellsOf(unit.text)[cellIdx]?.text ?? ""} ${info.headerCells[cellIdx] ?? ""}` : seg.text;
          const scFlat = normFlat(scText);
          if (OTHER_METRIC_WORDS_OBS.some((term) => scFlat.includes(normFlat(term)) && !ownMetricCtxFlat.includes(normFlat(term)))) okAttrib = false;
        }
        // v2.5: 약한(옆 문장) 관측은 숫자 앞에 다른 제품 이름(영문 모델명 등)이 붙은 절이면 쓰지 않는다
        if (okAttrib && !isStrong) {
          const beforeTok = seg.text.slice(0, Math.max(0, localStart - seg.start));
          if (/[A-Za-z]{2,}/.test(beforeTok)) okAttrib = false;
        }
        if (okAttrib && negatedAfter(tok, unit.text, unit.start)) okAttrib = false;
        // 이 문장이 아닌 바로 다음 문장이 이 값을 부정하면(사실이 아닙니다) 건너뛴다
        if (okAttrib && isStrong && uIdx + 1 < units.length && units[uIdx + 1].kind === "sentence" && unitTokens[uIdx + 1].length === 0) {
          if (/(사실|말|것|그렇|그 값|그 가격|이 값|이 가격).{0,8}아니|^사실이\s*아닙니다/.test(units[uIdx + 1].text.trim())) okAttrib = false;
        }
        if (!okAttrib) continue;
        const item = { tok, unit, uIdx, occ, seg, segIdx, scopeKey: `${uIdx}:${segIdx}` };
        if (isStrong) outStrong.push(item);
        else outWeak.push(item);
      }
      }
      return { strong: outStrong, weak: outWeak };
    };
    let attributedStrong = [];
    let attributedWeak = [];
    {
      const att = attributeUnits(strongUnits);
      attributedStrong = att.strong;
      attributedWeak = att.weak;
    }
    // v2.7: 지표 어휘가 더 많은 문장으로 좁힌 결과 값이 하나도 귀속되지 않으면(그 문장은 다른 모집단·다른 지표라 버려짐)
    //       좁히기 전 대상 문장 전체로 한 번 더 본다 — 값이 바뀐 주가 아니라며 놓치는 일 방지
    if (attributedStrong.length === 0 && strongNarrowed) {
      const attAll = attributeUnits(new Set(occByUnit.keys()));
      if (attAll.strong.length > 0) {
        attributedStrong = attAll.strong;
        attributedWeak = attAll.weak;
      }
    }
    // v2.6: 같은 절/셀(scope)에 서로 다른 값이 함께 있으면 present 로 확정하지 않는다(ambiguous)
    const pickFound = (items) => {
      const byScope = new Map();
      for (const it of items) {
        const arr = byScope.get(it.scopeKey) || [];
        arr.push(it);
        byScope.set(it.scopeKey, arr);
      }
      let found = null;
      const cands = [];
      for (const arr of byScope.values()) {
        const keys = new Set(arr.map((x) => tokenKey(x.tok)));
        const hasExpected = arr.some((x) => expectedKeys.has(tokenKey(x.tok)));
        if (hasExpected && keys.size === 1) {
          if (!found || arr[0].uIdx < found.uIdx) found = arr[0];
        } else {
          for (const x of arr) cands.push(x);
        }
      }
      return { found, cands };
    };
    const sPick = pickFound(attributedStrong);
    const wPick = pickFound(attributedWeak);
    const strongFound = sPick.found;
    const strongCandidates = sPick.cands;
    let weakFound = wPick.found;
    const weakCandidates = wPick.cands.slice(0, 20);
    if (weakFound) {
      const near = nearestAliasUnit(occByUnit, weakFound.uIdx);
      weakFound = { ...weakFound, occ: occByUnit.get(near) };
    }
    for (const c of weakCandidates) {
      const near = nearestAliasUnit(occByUnit, c.uIdx);
      c.occ = occByUnit.get(near);
    }

    // v2.7: 절·문장 간 상충 값 — 'TA21은 94,000원입니다. TA21은 110,000원입니다.' 를 present 로 확정하지 않는다(ambiguous)
    //       다른 지표·다른 모집단·다른 메트릭 변형(출처 A/B)이 붙은 절은 다른 값으로 보고 충돌로 치지 않는다
    const ownMetricContextFlat = normFlat([tag.metric || "", tag.rawNumber || "", snap.publicExcerpt || "", tag.target || "", ...(snap.targetAliases || [])].join(" "));
    const isGenuineConflict = (it) => {
      const sc = conditionScopeFor(it);
      const scFlat = normFlat(sc);
      for (const term of OTHER_METRIC_WORDS_OBS) {
        const tf = normFlat(term);
        if (scFlat.includes(tf) && !ownMetricContextFlat.includes(tf)) return false;
      }
      const pops = detectPopulations(sc);
      if (pops.length > 0 && popLabelFlat) {
        const ok = pops.every((p) => popCovers(p) || ownPopCtxCovers(p));
        if (!ok) return false;
      } else if (pops.length > 0) {
        if (!ownMetricContextFlat.includes(normFlat(pops[0]))) return false;
      }
      for (const pm of sc.match(/\([^()]+\)/g) || []) {
        const pf = normFlat(pm.replace(/[()]/g, ""));
        if (pf && !ownMetricContextFlat.includes(pf)) return false;
      }
      return true;
    };
    const strongKeySet = new Set(attributedStrong.map((x) => tokenKey(x.tok)));
    const conflictKeys = new Set();
    if (strongFound) {
      const fk = tokenKey(strongFound.tok);
      if (strongKeySet.size > 1) {
        for (const it of attributedStrong) {
          const k = tokenKey(it.tok);
          if (k === fk) continue;
          if (it.unit.kind !== "sentence") continue; // 표는 행·열 머리글이 다르면 다른 지표다(같은 셀 복수 값은 pickFound 가 잡는다)
          if (isGenuineConflict(it)) conflictKeys.add(k);
        }
      }
    }

    const responseId = `${base.questionSlug}:${tag.modelId}:${week}`;
    const quoteId = `w${String(week).replace(/-/g, "")}-${tag.evidenceId}`;
    const pickEvidence = ({ tok, unit, occ, relationOverride }) => {
      const ex = excerptAround(text, unit, tok.gStart, tok.gEnd);
      const relation = relationOverride || (unit.kind === "row" ? "same_row" : "same_sentence");
      const targetOcc = occ || { start: unit.start, end: unit.end };
      const anchors = [
        {
          responseId,
          quoteId,
          start: targetOcc.start,
          end: targetOcc.end,
          text: text.slice(targetOcc.start, targetOcc.end),
          role: "target",
          relation,
          responseHash,
        },
        {
          responseId,
          quoteId,
          start: tok.gStart,
          end: tok.gEnd,
          text: text.slice(tok.gStart, tok.gEnd),
          role: "unit_denominator",
          relation,
          responseHash,
        },
      ];
      for (const an of anchors) {
        if (text.slice(an.start, an.end) !== an.text) throw new Error("anchor span mismatch at collection time");
        if (an.end <= an.start) throw new Error("anchor span empty");
      }
      if (!ex.text.includes(text.slice(tok.gStart, tok.gEnd))) throw new Error("excerpt lacks value span");
      if (ex.text.length > 120) throw new Error("excerpt > 120");
      return {
        responseId,
        quoteId,
        rawNumber: text.slice(tok.gStart, tok.gEnd).trim(),
        normalizedValue: tok.kind === "point" ? tok.value : null,
        min: tok.kind === "range" ? tok.min : null,
        max: tok.kind === "range" ? tok.max : null,
        unit: tok.unit,
        valueKey: claimStyleValueKey(tok),
        approx: Boolean(tok.approx),
        excerpt: ex.text.trim(),
        excerptSpan: { start: ex.start, end: ex.end },
        sentenceSpan: { start: unit.start, end: unit.end },
        quoteSpan: { start: unit.start, end: unit.end },
        valueSpan: { start: tok.gStart, end: tok.gEnd },
        anchors,
        responseHash,
        citationStatus: citStatus,
        // v2.7: 이 문장(없으면 응답 전체)의 실제 인용 번호 — [1] 하드코딩 제거
        citationNumbers: citationNumbersIn(unit.text).length > 0 ? citationNumbersIn(unit.text) : responseCitationNumbers,
        sentenceKind: unit.kind,
        relation,
      };
    };

    const match = strongFound || (weakFound ? { ...weakFound, relationOverride: "same_paragraph" } : null);
    // v2.7: 조건 라벨 = 모집단·시점·규격 + 분모('2주'·'개당'·'평당'…) + 지표 핵심어('평균'·'최저'·'범위'…)
    const condLabels = conditionLabelsFor(tag, snap);
    if (match && conflictKeys.size > 0) {
      // 상충 값이 함께 있으면 present 대신 ambiguous(여러 값 중 어느 것인지 확정하지 못함)
      const evidence = pickEvidence(match);
      const distinct = Array.from(new Set([tokenKey(match.tok), ...conflictKeys]));
      observations.push({
        ...base,
        trackingKeyCanonical: tag.trackingKeyCanonical,
        target: tag.target,
        metric: tag.metric,
        responseStatus: "ok",
        targetMentioned: true,
        valueFound: false,
        conditionChanged: false,
        missingConditions: [],
        candidateValues: distinct,
        candidateValueKeys: distinct,
        observed: evidence,
        verified_at_collection: true,
        note: "같은 응답에 서로 다른 값이 함께 있어 확정하지 못했습니다",
      });
    } else if (match) {
      const evidence = pickEvidence(match);
      // v2.6: 조건(모집단·기준 시점·규격)은 값이 있는 절(문장)·값 셀 + 같은 열 머리글에서만 확인한다
      //       (머리글 전 열 합치기·다른 절 모집단 끌어오기 금지)
      const checkComp = normCompact(conditionScopeFor(match));
      const missingConditions = condLabels.filter((c) => !condLabelPresent(c, checkComp));
      observations.push({
        ...base,
        trackingKeyCanonical: tag.trackingKeyCanonical,
        target: tag.target,
        metric: tag.metric,
        responseStatus: "ok",
        targetMentioned: true,
        valueFound: true,
        conditionChanged: missingConditions.length > 0,
        missingConditions,
        candidateValues: [],
        observed: evidence,
        verified_at_collection: true,
      });
    } else {
      const cands = strongCandidates.length > 0 ? strongCandidates : weakCandidates.map((c) => ({ ...c, relationOverride: "same_paragraph" }));
      const distinct = Array.from(new Set(cands.map((c) => c.tok.key)));
      const evidence = cands.length > 0 ? pickEvidence(cands[0]) : null;
      // v2.6: 후보(값 변경) 분기에서도 조건 검사를 수행 — 값과 조건이 동시에 바뀌어도 사라진 조건이 승계되지 않는다
      let candMissing = [];
      if (cands.length > 0) {
        const cc = normCompact(conditionScopeFor(cands[0]));
        candMissing = condLabels.filter((c) => !condLabelPresent(c, cc));
      }
      observations.push({
        ...base,
        trackingKeyCanonical: tag.trackingKeyCanonical,
        target: tag.target,
        metric: tag.metric,
        responseStatus: "ok",
        targetMentioned: occByUnit.size > 0,
        valueFound: false,
        conditionChanged: candMissing.length > 0,
        missingConditions: candMissing,
        candidateValues: distinct,
        candidateValueKeys: distinct,
        observed: evidence,
        verified_at_collection: evidence ? true : false,
      });
    }
  }
  return observations;
}

export { sha256 };
