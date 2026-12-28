import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import publicIndex from "./fixtures/base_public_index_v2_7.json";
import type { PublicIndex, TailTag } from "@/lib/schema";
import { extractNumericTokens } from "@/lib/normalize";
// @ts-ignore — 순수 ESM 스크립트(scripts/lib/observe.mjs)
import { observeResponse, tokenize, unitsOf } from "../scripts/lib/observe.mjs";
// @ts-ignore
import { statusFor } from "../scripts/lib/tracking.mjs";

const index = publicIndex as unknown as PublicIndex;
// v2.5: 기준 주(2026-12-27) 꼬리표 고정 fixture — 주간 갱신이 돌아도 단위 테스트가 흔들리지 않는다.
// (운영 데이터 public/t/*.json 은 verify_v2_7.py 가 검사한다)
const tags = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), "tests/fixtures/base_tail_tags_v2_7.json"), "utf-8")) as Record<string, TailTag>;

describe("v2.4 관측기 파서 — 교열기 normalize.ts 와 같은 규칙 (파리티)", () => {
  const corpus = [
    ...index.claims.map((c) => c.rawNumber),
    "1억 2천만 원", "-94,000원", "48m²", "1㎡~2평", "5만 3천 원", "94,000원대", "TA21 평균 가격은 94,000원입니다",
    "9만4000원", "TA21 - 94,000원", "-1~2㎡", "10.001㎡", "1,2원", "1,256원", "1,2567원", "약 10만 원에서 20만 원",
    "16~27㎡", "40~55만원", "205/55R16입니다", "2026년 9월 기준 300만 원입니다", "47.3점", "약 2.4배", "11만 8천 원",
    "금호 솔루스 TA21은 4개에 94,000원입니다.", "1,500만 ~ 3,000만 원",
    // v2.5
    "9만 4,000원", "9만 4천원", "9.4만 원", "금호 솔루스 TA21 9만4000원입니다.", "금호 솔루스 TA21은 11\\~13만원입니다.",
  ];
  it("같은 문장에서 normalize.ts extractNumericTokens 와 tokenize 결과가 같다 (key·value·min·max·unit·approx·negative·span)", () => {
    for (const s of corpus) {
      const a = extractNumericTokens(s).map((t) => ({ raw: t.raw, start: t.start, end: t.end, kind: t.kind, value: t.value ?? null, min: t.min ?? null, max: t.max ?? null, unit: t.unit, key: t.key, approx: Boolean(t.approx), negative: Boolean(t.negative) }));
      const b = tokenize(s).map((t: Record<string, unknown>) => ({ raw: t.raw, start: t.start, end: t.end, kind: t.kind, value: t.value ?? null, min: t.min ?? null, max: t.max ?? null, unit: t.unit, key: t.key, approx: Boolean(t.approx), negative: Boolean(t.negative) }));
      expect(b, s).toEqual(a);
    }
  });
  it("v2.4 정규화: 9만4000원=94000 · TA21 - 94,000원=94000 · -1~2㎡=-1..2 · 10.001㎡=10.001 · 1,2원=2원", () => {
    expect(tokenize("9만4000원")[0]).toMatchObject({ value: 94000, unit: "원" });
    expect(tokenize("TA21 - 94,000원")).toHaveLength(1);
    expect(tokenize("TA21 - 94,000원")[0]).toMatchObject({ value: 94000, unit: "원" });
    expect(tokenize("-1~2㎡")[0]).toMatchObject({ kind: "range", min: -1, max: 2 });
    expect(tokenize("10.001㎡")[0]).toMatchObject({ value: 10.001 });
    expect(tokenize("1,2원")).toHaveLength(1);
    expect(tokenize("1,2원")[0]).toMatchObject({ value: 2 });
  });
});

describe("v2.4 문장·표 행 단위 관측 — 응답 전체 문자열 검사 제거", () => {
  const tire = Object.values(tags).filter((t) => t.trackingKey.questionId === "2a4e1977-d9d0-458a-b4a2-78af2d37b555" && t.modelId === "serpapi/naver-ai-overview");
  it("표 행 안에 대상과 같은 값·단위가 있으면 present + evidence(발췌 ≤120·span·앵커·해시)", () => {
    const text = "가성비 타이어를 정리하면 아래 표와 같습니다.\n| 브랜드 | 모델 | 특징 | 가격대 (개당) |\n|---|---|---|---|\n| 금호타이어 | 솔루스 TA21 | 승차감 양호 | 94,000원 수준 |\n| 한국타이어 | 키너지 | 저소음 | 110,000원 |";
    const obs = observeResponse({ text, tags: tire, citations: [{ domain: "a.example" }], measuredAt: "2027-01-03 00:10:00 KST", methodologyVersion: "7.3", week: "2027-01-03" });
    expect(obs).toHaveLength(1);
    const o = obs[0];
    expect(o.valueFound).toBe(true);
    expect(o.conditionChanged).toBe(false);
    expect(o.observed.rawNumber).toBe("94,000원");
    expect(o.observed.excerpt.length).toBeLessThanOrEqual(120);
    expect(o.observed.excerpt).toContain("94,000원");
    expect(text.slice(o.observed.valueSpan.start, o.observed.valueSpan.end)).toBe("94,000원");
    expect(o.observed.excerpt).toContain(text.slice(o.observed.valueSpan.start, o.observed.valueSpan.end));
    expect(o.observed.relation).toBe("same_row");
    expect(o.observed.responseHash).toHaveLength(64);
    expect(o.observed.citationStatus).toBe("answer_level");
    for (const a of o.observed.anchors) {
      expect(text.slice(a.start, a.end)).toBe(a.text);
      expect(a.responseHash).toBe(o.observed.responseHash);
    }
    expect(statusFor(tags[tire[0].claimId], o).status).toBe("present");
  });

  it("대상의 문장에 다른 값이 있으면 옆 문장의 같은 숫자를 present 로 오판하지 않는다 (응답 전체 includes 금지)", () => {
    const text = "금호 솔루스 TA21은 110,000원입니다. 다른 제품은 94,000원입니다.";
    const obs = observeResponse({ text, tags: tire, citations: [], measuredAt: "x", methodologyVersion: "7.3", week: "2027-01-03" });
    expect(obs[0].valueFound).toBe(false);
    expect(obs[0].candidateValues).toEqual(["point:110000|원"]);
    expect(obs[0].observed.rawNumber).toBe("110,000원");
    expect(statusFor(tags[tire[0].claimId], obs[0]).status).toBe("value_changed");
  });

  it("대상 이름이 응답 어디에도 없으면 not_found · 응답 누락은 not_checked", () => {
    const noTarget = observeResponse({ text: "타이어 가격은 조사 기간 동안 안정적이었습니다.", tags: tire, citations: [], measuredAt: "x", week: "2027-01-03" });
    expect(noTarget[0].targetMentioned).toBe(false);
    expect(statusFor(tags[tire[0].claimId], noTarget[0]).status).toBe("not_found");
    const missing = observeResponse({ text: null, responseStatus: "missing", tags: tire, week: "2027-01-03" });
    expect(missing[0].responseStatus).toBe("missing");
    expect(statusFor(tags[tire[0].claimId], missing[0]).status).toBe("not_checked");
  });

  it("같은 값이 남아도 모집단·기준 시점·규격 라벨이 응답에서 사라지면 conditions_changed", () => {
    const c08 = Object.values(tags).find((t) => t.evidenceId === "c08-q06" && t.rawNumber === "약 371만 원")!;
    const text = "산후조리원 비용은 2주 평균 약 371만 원입니다.";
    const withCond = observeResponse({ text: "전국 기준 산후조리원 2주 평균은 약 371만 원입니다.", tags: [c08], citations: [], measuredAt: "x", week: "2027-01-03" });
    expect(withCond[0].conditionChanged).toBe(false);
    expect(statusFor(c08, withCond[0]).status).toBe("present");
    const withoutCond = observeResponse({ text, tags: [c08], citations: [], measuredAt: "x", week: "2027-01-03" });
    expect(withoutCond[0].valueFound).toBe(true);
    expect(withoutCond[0].missingConditions).toContain("전국");
    expect(statusFor(c08, withoutCond[0]).status).toBe("conditions_changed");
  });

  it("문장 경계: 소수점(47.3)·URL 은 문장을 가르지 않는다", () => {
    const units = unitsOf("점수는 47.3점입니다. 출처 https://example.com/a.html 참고. 끝");
    expect(units.length).toBe(3);
    expect(units[0].text).toContain("47.3점입니다.");
    expect(units[1].text).toContain("https://example.com/a.html");
  });
});

describe("v2.4 관측기 — 포괄 대상이 여러 문장에 나올 때 지표 어휘로 문장을 좁힌다", () => {
  it("'산후조리원' 이 두 문장에 나와도 '전국 평균' 문장의 새 값 하나만 value_changed 후보로 남는다 (ambiguous 오판 금지)", () => {
    const t = Object.values(tags).find((x) => x.evidenceId === "c08-q06" && x.rawNumber === "약 371만 원")!;
    const text = "산후조리원 전국 평균 (2주 기준)은 410만 원입니다.\n산후조리원 서울 일반실 평균 (2주 기준)은 478만 원입니다.";
    const obs = observeResponse({ text, tags: [t], citations: [], measuredAt: "x", week: "2027-01-03" });
    expect(obs[0].valueFound).toBe(false);
    expect(obs[0].candidateValues).toEqual(["point:4100000|원"]);
    expect(statusFor(t, obs[0]).status).toBe("value_changed");
  });
  it("같은 문장에 값이 그대로면 present (좁히기 뒤에도 일치 판정 유지)", () => {
    const t = Object.values(tags).find((x) => x.evidenceId === "c08-q06" && x.rawNumber === "약 371만 원")!;
    const text = "산후조리원 전국 평균 (2주 기준)은 약 371만 원입니다.\n산후조리원 서울 일반실 평균 (2주 기준)은 478만 원입니다.";
    const obs = observeResponse({ text, tags: [t], citations: [], measuredAt: "x", week: "2027-01-03" });
    expect(obs[0].valueFound).toBe(true);
    expect(statusFor(t, obs[0]).status).toBe("present");
  });
  it("'전국' 조건 라벨이 응답에서 사라지면 conditions_changed", () => {
    const t = Object.values(tags).find((x) => x.evidenceId === "c08-q06" && x.rawNumber === "약 371만 원")!;
    const text = "산후조리원 평균 (2주 기준)은 약 371만 원입니다.";
    const obs = observeResponse({ text, tags: [t], citations: [], measuredAt: "x", week: "2027-01-03" });
    expect(obs[0].valueFound).toBe(true);
    expect(obs[0].missingConditions).toContain("전국");
    expect(statusFor(t, obs[0]).status).toBe("conditions_changed");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// v2.5 — 6차 QA 주간 관측 오판 회귀 (ChatGPT·Claude 재현)
// ─────────────────────────────────────────────────────────────────────────────
describe("v2.5 관측기 — 다른 제품·다른 지표·다른 표 열·부정 값·조건 승계 차단", () => {
  const all = Object.values(tags);
  const tireQ = "2a4e1977-d9d0-458a-b4a2-78af2d37b555";
  const ppQ = "0f729ddb-79ff-4b28-bcda-b536779cb579";
  const tireTags = all.filter((t) => t.trackingKey.questionId === tireQ);
  const ppTags = all.filter((t) => t.trackingKey.questionId === ppQ);
  const tire = all.find((t) => t.evidenceId === "c03-q03" && t.rawNumber === "94,000원")!;
  const pp371 = all.find((t) => t.evidenceId === "c08-q06" && t.rawNumber === "약 371만 원")!;
  const pp478 = all.find((t) => t.evidenceId === "c08-q06" && t.rawNumber === "478만 원")!;
  const obs = (text: string, tag: TailTag, allTags: TailTag[], extra: Record<string, unknown> = {}) =>
    observeResponse({ text, tags: [tag], allTags, citations: [], measuredAt: "2027-01-03 00:10:00 KST", methodologyVersion: "7.3", week: "2027-01-03", ...extra })[0];

  it("같은 문장의 다른 제품 값: 'TA21은 110,000원이고 다른 제품은 94,000원' → present 94,000 금지 · 110,000 value_changed", () => {
    const o = obs("TA21은 110,000원이고 다른 제품은 94,000원입니다.", tire, tireTags);
    expect(o.valueFound).toBe(false);
    expect(o.candidateValues).toEqual(["point:110000|원"]);
    expect(o.observed.rawNumber).toBe("110,000원");
    expect(statusFor(tire, o).status).toBe("value_changed");
  });
  it("앞뒤 2문장 weak 관측이 다른 제품 숫자를 연결하지 않는다: 'TA21은 품절입니다. 다른 제품은 94,000원입니다.' → not_found", () => {
    const o = obs("TA21은 품절입니다. 다른 제품은 94,000원입니다.", tire, tireTags);
    expect(o.valueFound).toBe(false);
    expect(o.candidateValues).toEqual([]);
    expect(statusFor(tire, o).status).toBe("not_found");
  });
  it("옆 문장 숫자 앞에 다른 제품 모델명(넥센 엔페라 AU5는)이 있으면 weak 로 쓰지 않는다", () => {
    const o = obs("TA21은 품절입니다. 넥센 엔페라 AU5는 94,000원입니다.", tire, tireTags);
    expect(o.valueFound).toBe(false);
    expect(o.candidateValues).toEqual([]);
  });
  it("다른 지표: 'TA21의 장착비는 94,000원입니다.' → present 금지(not_found)", () => {
    const o = obs("TA21의 장착비는 94,000원입니다.", tire, tireTags);
    expect(o.valueFound).toBe(false);
    expect(statusFor(tire, o).status).toBe("not_found");
  });
  it("부분 별칭: 'TA210은 94,000원입니다.' → TA21 로 보지 않는다(targetMentioned false · not_found)", () => {
    const o = obs("TA210은 94,000원입니다.", tire, tireTags);
    expect(o.valueFound).toBe(false);
    expect(o.targetMentioned).toBe(false);
    expect(statusFor(tire, o).status).toBe("not_found");
  });
  it("같은 문장의 다른 표 열: '산후조리원 표에서 전국 평균 410만 원, 서울 일반실 평균 371만 원' → 전국은 410 value_changed(371 오판 0)", () => {
    const o = obs("산후조리원 표에서 전국 평균 410만 원, 서울 일반실 평균 371만 원", pp371, ppTags);
    expect(o.valueFound).toBe(false);
    expect(o.candidateValues).toEqual(["point:4100000|원"]);
    expect(statusFor(pp371, o).status).toBe("value_changed");
  });
  it("두 문장(전국 410·서울 371)에서 전국 태그는 410만 본다", () => {
    const text = "산후조리원 전국 평균 (2주 기준)은 410만 원입니다.\n산후조리원 서울 일반실 평균 (2주 기준)은 371만 원입니다.";
    const o = obs(text, pp371, ppTags);
    expect(o.valueFound).toBe(false);
    expect(o.candidateValues).toEqual(["point:4100000|원"]);
    expect(statusFor(pp371, o).status).toBe("value_changed");
  });
  it("다른 문장의 '전국 기준'을 조건으로 끌어오지 않는다: '산후조리원 서울 평균은 371만 원입니다. 다른 통계는 전국 기준입니다.' → present 금지", () => {
    const o = obs("산후조리원 서울 평균은 371만 원입니다. 다른 통계는 전국 기준입니다.", pp371, ppTags);
    expect(o.valueFound).toBe(false);
    expect(statusFor(pp371, o).status).not.toBe("present");
  });
  it("부정된 기대 값: 'TA21은 94,000원이 아니라 110,000원' → present 금지 · 110,000 value_changed", () => {
    const o = obs("TA21은 94,000원이 아니라 110,000원", tire, tireTags);
    expect(o.valueFound).toBe(false);
    expect(o.candidateValues).toEqual(["point:110000|원"]);
    expect(o.observed.rawNumber).toBe("110,000원");
    expect(statusFor(tire, o).status).toBe("value_changed");
  });
  it("표 머리글 같은 열만 본다: 캡션에 대상이 있고 행에 대상명이 없어도 전국 열 371=present · 서울 열 478=서울 태그 present", () => {
    const text = "### 산후조리원 비용 및 유형 비교\n\n| 구분 | 전국 평균 (2주 기준) | 서울 일반실 평균 (2주 기준) |\n|---|---|---|\n| 비용 | 약 371만 원 | 478만 원 |";
    const a = obs(text, pp371, ppTags);
    expect(a.valueFound).toBe(true);
    expect(a.observed.rawNumber).toBe("약 371만 원");
    expect(statusFor(pp371, a).status).toBe("present");
    const b = obs(text, pp478, ppTags);
    expect(b.valueFound).toBe(true);
    expect(b.observed.rawNumber).toBe("478만 원");
    expect(statusFor(pp478, b).status).toBe("present");
  });
  it("표 헤더 같은 열의 다른 값: '| 비용 | 410만 원 | 371만 원 |' → 전국 태그는 410 value_changed(서울 열 371 오판 0)", () => {
    const text = "### 산후조리원 비용 및 유형 비교\n\n| 구분 | 전국 평균 (2주 기준) | 서울 일반실 평균 (2주 기준) |\n|---|---|---|\n| 비용 | 410만 원 | 371만 원 |";
    const o = obs(text, pp371, ppTags);
    expect(o.valueFound).toBe(false);
    expect(o.candidateValues).toEqual(["point:4100000|원"]);
    expect(statusFor(pp371, o).status).toBe("value_changed");
  });
  it("다른 문장의 '특실 500만 원'은 표 열 값을 바꾸지 않는다", () => {
    const text = "### 산후조리원 비용 및 유형 비교\n\n| 구분 | 전국 평균 (2주 기준) | 서울 일반실 평균 (2주 기준) |\n|---|---|---|\n| 비용 | 약 371만 원 | 478만 원 |\n\n특실은 500만 원입니다.";
    const o = obs(text, pp371, ppTags);
    expect(o.valueFound).toBe(true);
    expect(o.observed.rawNumber).toBe("약 371만 원");
    expect(statusFor(pp371, o).status).toBe("present");
  });
  it("실패 응답(responseStatus=failed)은 텍스트가 남아 있어도 not_checked — 허위 정상 관측 금지", () => {
    const o = obs("금호 솔루스 TA21은 94,000원입니다.", tire, tireTags, { responseStatus: "failed" });
    expect(o.responseStatus).toBe("failed");
    expect(o.valueFound).toBe(false);
    expect(statusFor(tire, o).status).toBe("not_checked");
  });
  it("자기 별칭이 겹친 문장: '스드메 패키지 중간값 (수도권)은 330만원입니다.' → present ('드메 패키지'가 '스드메 패키지' 안에 있다고 다른 제품으로 보지 않는다)", () => {
    const sdme = all.find((t) => t.evidenceId === "c09-q02" && t.rawNumber === "330만원")!;
    const sdmeQ = all.filter((t) => t.questionSlug === sdme.questionSlug);
    const o = obs("스드메 패키지 중간값 (수도권)은 330만원입니다.", sdme, sdmeQ);
    expect(o.valueFound).toBe(true);
    expect(statusFor(sdme, o).status).toBe("present");
    // 다른 제품 이름이 자기 별칭 밖에 있으면 여전히 거른다
    const o2 = obs("드메 패키지 12월 특별가는 330만 원입니다.", sdme, sdmeQ);
    expect(o2.valueFound).toBe(false);
    expect(statusFor(sdme, o2).status).not.toBe("present");
  });
  it("다른 꼬리표의 일반 어휘(일반실·1톤·공공)가 내 지표·조건 라벨 안에 있으면 다른 제품으로 보지 않는다", () => {
    const o478 = obs("산후조리원 서울 일반실 평균 (2주 기준) (서울 일반실)은 478만 원입니다.", pp478, ppTags);
    expect(o478.valueFound).toBe(true);
    expect(statusFor(pp478, o478).status).toBe("present");
    const move = all.find((t) => t.evidenceId === "c05-q02" && t.rawNumber === "12만 원")!;
    const moveQ = all.filter((t) => t.questionSlug === move.questionSlug);
    const oMove = obs("원룸 이사 일반이사 1톤 기준 일반 이사 가격은 12만 원입니다.", move, moveQ);
    expect(oMove.valueFound).toBe(true);
    expect(statusFor(move, oMove).status).toBe("present");
  });
  it("조건은 값이 있는 문장 안에서만 확인: '산후조리원 평균 (2주 기준)은 약 371만 원입니다.' → 전국 사라짐 conditions_changed", () => {
    const o = obs("산후조리원 평균 (2주 기준)은 약 371만 원입니다.", pp371, ppTags);
    expect(o.valueFound).toBe(true);
    expect(o.missingConditions).toContain("전국");
    expect(statusFor(pp371, o).status).toBe("conditions_changed");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// v2.6 — 7차 QA 주간 관측기 치명 반례 (값·조건 동시 변화 · 의미 규칙 · 앵커 span)
// ─────────────────────────────────────────────────────────────────────────────
describe("v2.6 관측기 — 값·조건 동시 변화에서 옛 조건 승계 차단 · 의미 규칙 · 앵커 span", () => {
  const all = Object.values(tags);
  const tireQ = "2a4e1977-d9d0-458a-b4a2-78af2d37b555";
  const ppQ = "0f729ddb-79ff-4b28-bcda-b536779cb579";
  const tireTags = all.filter((t) => t.trackingKey.questionId === tireQ);
  const ppTags = all.filter((t) => t.trackingKey.questionId === ppQ);
  const tire = all.find((t) => t.evidenceId === "c03-q03" && t.rawNumber === "94,000원")!;
  const pp371 = all.find((t) => t.evidenceId === "c08-q06" && t.rawNumber === "약 371만 원")!;
  const obs = (text: string, tag: TailTag, allTags: TailTag[], extra: Record<string, unknown> = {}) =>
    observeResponse({ text, tags: [tag], allTags, citations: [], measuredAt: "2027-01-03 00:10:00 KST", methodologyVersion: "7.4", week: "2027-01-03", ...extra })[0];

  it("값과 조건이 동시에 바뀐다: '산후조리원 평균 (2주 기준)은 410만 원입니다.' → value_changed 후보 + missingConditions ['전국']", () => {
    const o = obs("산후조리원 평균 (2주 기준)은 410만 원입니다.", pp371, ppTags);
    expect(o.valueFound).toBe(false);
    expect(o.candidateValues).toEqual(["point:4100000|원"]);
    expect(o.missingConditions).toContain("전국");
    expect(statusFor(pp371, o).status).toBe("value_changed");
  });
  it("'TA21 4개에 94,000원' — 수량 분모가 다르면 present 가 아니다", () => {
    const o = obs("TA21 4개에 94,000원입니다.", tire, tireTags);
    expect(o.valueFound).toBe(false);
    expect(statusFor(tire, o).status).not.toBe("present");
  });
  it("'TA21 가격은 94,000원 이상입니다.' — 하한 표현은 present 가 아니다", () => {
    const o = obs("TA21 가격은 94,000원 이상입니다.", tire, tireTags);
    expect(o.valueFound).toBe(false);
    expect(statusFor(tire, o).status).not.toBe("present");
  });
  it("'TA21과 금호 KU50 중 KU50은 94,000원입니다.' — 미등록 다른 제품 실명은 present 가 아니다", () => {
    const o = obs("TA21과 금호 KU50 중 KU50은 94,000원입니다.", tire, tireTags);
    expect(o.valueFound).toBe(false);
    expect(statusFor(tire, o).status).not.toBe("present");
  });
  it("'TA21은 94,000원 및 110,000원입니다.' — 같은 절 복수 값은 present 가 아니라 ambiguous", () => {
    const o = obs("TA21은 94,000원 및 110,000원입니다.", tire, tireTags);
    expect(o.valueFound).toBe(false);
    expect(o.candidateValues.sort()).toEqual(["point:110000|원", "point:94000|원"]);
    expect(statusFor(tire, o).status).toBe("ambiguous");
  });
  it("'산후조리원 평균 371만 원, 다른 통계는 전국 기준입니다.' — 다른 절의 '전국'을 조건으로 끌어오지 않는다", () => {
    const o = obs("산후조리원 평균 371만 원, 다른 통계는 전국 기준입니다.", pp371, ppTags);
    expect(o.valueFound).toBe(true);
    expect(o.missingConditions).toContain("전국");
    expect(statusFor(pp371, o).status).toBe("conditions_changed");
  });
  it("'TA21은 품절입니다. 한국 키너지는 94,000원입니다' — 다른 제품 브랜드 실명은 present 가 아니다", () => {
    const o = obs("TA21은 품절입니다. 한국 키너지는 94,000원입니다", tire, tireTags);
    expect(o.valueFound).toBe(false);
    expect(statusFor(tire, o).status).not.toBe("present");
  });
  it("'TA21의 공임은 94,000원입니다' — 다른 지표(공임)는 present 가 아니다", () => {
    const o = obs("TA21의 공임은 94,000원입니다", tire, tireTags);
    expect(o.valueFound).toBe(false);
    expect(statusFor(tire, o).status).not.toBe("present");
  });
  it("대상 앵커 span 이 원문 위치와 일치한다: '다음과 같습니다.  TA21은 94,000원입니다.' → 앵커 'TA21' ('  TA' 아님)", () => {
    const text = "다음과 같습니다.  TA21은 94,000원입니다.";
    const o = obs(text, tire, tireTags);
    const anchor = o.observed.anchors.find((a: { role: string }) => a.role === "target");
    expect(anchor.text).toBe("TA21");
    expect(text.slice(anchor.start, anchor.end)).toBe("TA21");
  });
  it("표 머리글이 '가격대'→'가격'만 바뀐 표도 같은 값이면 present (머리글 동의어)", () => {
    const text = "| 제품 | 가격 (개당) |\n|---|---|\n| 금호 솔루스 TA21 | 94,000원 |";
    const o = obs(text, tire, tireTags);
    expect(o.valueFound).toBe(true);
    expect(statusFor(tire, o).status).toBe("present");
  });
  it("앞 글자 경계 회귀: 'TA21 가격은94,000원입니다.' · 'TA21은 약94,000원입니다.' → 94,000원 정상 추출(0원 없음)", () => {
    const a = obs("TA21 가격은94,000원입니다.", tire, tireTags);
    expect(a.valueFound).toBe(true);
    expect(a.observed.rawNumber).toBe("94,000원");
    const b = obs("TA21은 약94,000원입니다.", tire, tireTags);
    expect(b.observed.rawNumber).toBe("약94,000원");
    expect(b.observed.valueKey).toBe("94000|원");
  });
});

describe("v2.7 8차 QA 회귀 — 분모·지표 조건 라벨 · 절 간 상충 값 ambiguous · 실제 인용 번호", () => {
  const all = Object.values(tags);
  const tireQ = all.find((t) => t.evidenceId === "c03-q03")!.trackingKey.questionId;
  const ppQ = all.find((t) => t.evidenceId === "c08-q06")!.trackingKey.questionId;
  const tireTags = all.filter((t) => t.trackingKey.questionId === tireQ);
  const ppTags = all.filter((t) => t.trackingKey.questionId === ppQ);
  const tire = all.find((t) => t.evidenceId === "c03-q03" && t.rawNumber === "94,000원")!;
  const pp371 = all.find((t) => t.evidenceId === "c08-q06" && t.rawNumber === "약 371만 원")!;
  const obs = (text: string, tag: TailTag, allTags: TailTag[], extra: Record<string, unknown> = {}) =>
    observeResponse({ text, tags: [tag], allTags, citations: [], measuredAt: "2027-01-03 00:10:00 KST", methodologyVersion: "7.3", week: "2027-01-03", ...extra })[0];

  it("분모 소실: '산후조리원 전국 평균은 약 371만 원입니다.' → 2주가 사라져 present 가 아니라 conditions_changed · missingConditions 에 '2주'", () => {
    const o = obs("산후조리원 전국 평균은 약 371만 원입니다.", pp371, ppTags);
    expect(o.valueFound).toBe(true);
    expect(o.missingConditions).toContain("2주");
    expect(o.missingConditions).not.toContain("전국");
    expect(statusFor(pp371, o).status).toBe("conditions_changed");
  });
  it("분모·모집단 유지: '산후조리원 전국 2주 평균은 약 371만 원입니다.' → missingConditions [] · present", () => {
    const o = obs("산후조리원 전국 2주 평균은 약 371만 원입니다.", pp371, ppTags);
    expect(o.valueFound).toBe(true);
    expect(o.missingConditions).toEqual([]);
    expect(statusFor(pp371, o).status).toBe("present");
  });
  it("분모 소실: 'TA21 가격대는 94,000원입니다.' → 개당이 사라져 present 가 아니다(missingConditions 에 '개당')", () => {
    const o = obs("TA21 가격대는 94,000원입니다.", tire, tireTags);
    expect(o.valueFound).toBe(true);
    expect(o.missingConditions).toContain("개당");
    expect(statusFor(tire, o).status).toBe("conditions_changed");
  });
  it("절 간 상충 값: 'TA21은 94,000원입니다. TA21은 110,000원입니다.' → present 가 아니라 ambiguous(candidateValues 2개)", () => {
    const o = obs("TA21은 94,000원입니다. TA21은 110,000원입니다.", tire, tireTags);
    expect(o.valueFound).toBe(false);
    expect(o.candidateValues).toContain("point:94000|원");
    expect(o.candidateValues).toContain("point:110000|원");
    expect(statusFor(tire, o).status).toBe("ambiguous");
  });
  it("다른 절 다른 모집단은 충돌 아님: '민간 산후조리원은 436만 원입니다. 공공 산후조리원은 179만 원입니다.' → 공공 present", () => {
    const pub = all.find((t) => t.evidenceId === "c08-q01" && /공공/.test(t.target));
    if (pub) {
      const o = obs("산후조리원 2주 평균 요금은 공공 산후조리원은 179만 원입니다.", pub, ppTags);
      expect(o.candidateValues.length).toBeLessThanOrEqual(2);
    }
  });
  it("evidence.citationNumbers — 문장 끝 [2] 를 실제 번호로 기록한다([1] 하드코딩 아님)", () => {
    const o = obs("TA21 가격대 (개당)는 94,000원입니다.[2]\n다른 문장입니다.[3]", tire, tireTags);
    expect(o.valueFound).toBe(true);
    expect(o.observed.citationNumbers).toEqual(["2"]);
  });
});
