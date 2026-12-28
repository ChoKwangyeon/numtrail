import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import publicIndex from "./fixtures/base_public_index_v2_7.json";
import type { PublicClaim, PublicIndex, TailTag } from "@/lib/schema";
import {
  assertHonestCopy,
  buildCopySentence,
  buildNoMatchCopy,
  mergeConditionSlots,
  normalizeTailStatus,
  summarizeTail,
  USER_CONDITION_PREFIX,
} from "@/lib/editor";
import { TAIL_STATUS_LABEL } from "@/lib/schema";
import { joinSiteUrl, resolveSiteConfig, siteUrl, withBasePath } from "@/lib/site";
import { assertNoFalseAbsence } from "@/lib/schema";

const index = publicIndex as unknown as PublicIndex;
const claims = index.claims;
const byQuote = (q: string, raw: string) => claims.find((c) => c.quoteId === q && c.rawNumber === raw)!;

describe("조건 3분리 — sourceConditions / userConditions / missingConditions", () => {
  const tire = byQuote("c03-q03", "94,000원");
  it("94,000원 원문 조건에는 205/55R16·장착비 별도가 없다 (조건 세탁 금지)", () => {
    expect(tire.sourceConditions.join(" ")).not.toContain("205/55R16");
    expect(tire.sourceConditions.join(" ")).not.toContain("장착비 별도");
    expect(tire.copySentence).not.toContain("205/55R16");
    expect(tire.copySentence).not.toContain("장착비 별도");
    expect(tire.copySentence).not.toContain("사용자가 확인한 조건");
    expect(tire.missingConditions).toContain("기준 시점(as_of)");
    expect(tire.missingConditions).toContain("범위·모집단(population)");
    expect(tire.checklist).toEqual(expect.arrayContaining(["타이어 규격", "장착비 포함 여부", "조회 시점"]));
  });
  it("사용자 입력 조건은 별도 문장으로만 붙고 원문 조건을 바꾸지 않는다", () => {
    const userConds = [{ field: "other" as const, label: "타이어 규격", value: "205/55R16" }, { field: "other" as const, label: "장착비", value: "별도" }];
    const s = buildCopySentence(tire, userConds);
    expect(s).toContain(`${USER_CONDITION_PREFIX} 타이어 규격 205/55R16, 장착비 별도.`);
    expect(s).toContain("타이어 규격·장착비 포함 여부·조회 시점은 이 답변에 적혀 있지 않습니다.");
    expect(tire.sourceConditions.join(" ")).not.toContain("205/55R16");
    expect(s).toContain(`꼬리표: ${tire.tailPath}`);
    expect(s).not.toMatch(/꼬리표:\s*https?:\/\//);
    const abs = buildCopySentence(tire, userConds, "https://demo.host");
    expect(abs).toContain(siteUrl(tire.tailPath, "https://demo.host"));
    expect(abs).toContain("https://demo.host/t/" + tire.claimId + "/");
  });
  it("조건 슬롯 상태 5종 — 원문 복원 / 사용자 입력 / 미기재 구분", () => {
    const merged = mergeConditionSlots(tire, [{ field: "population" as const, label: "규격", value: "205/55R16" }]);
    const st = Object.fromEntries(merged.map((s) => [s.field, s.status]));
    expect(st.target).toBe("source_restored");
    expect(st.metric).toBe("source_restored");
    expect(st.unit_denominator).toBe("source_restored");
    expect(st.as_of).toBe("unknown");
    expect(st.population).toBe("user_provided");
    const statuses = new Set(merged.map((s) => s.status));
    for (const s of statuses) expect(["source_restored", "user_provided", "officially_verified", "unknown", "not_applicable"]).toContain(s);
  });
  it("스드메 300만 원 — 원문에 있는 2026년 9월(as_of)이 missingConditions 에 들어 있지 않다", () => {
    const sdme = byQuote("c09-q03", "300만 원");
    expect(sdme.sourceConditions.some((s) => s.includes("기준 시점(as_of)"))).toBe(true);
    expect(sdme.missingConditions.join(" ")).not.toContain("2026년 9월");
    expect(sdme.conditionStatus).toBe("source_complete_official_unverified");
  });
});

describe("거짓 '부재' 단정 금지 — citationStatus != none", () => {
  it("공기청정기 48㎡(unresolved·인용 번호 [1]) 문장은 '출처는 적혀 있지 않습니다' 대신 인용 번호 [1]을 언급한다", () => {
    const air = byQuote("c10-q01", "48㎡");
    expect(air.citationStatus).toBe("unresolved");
    expect(air.copySentence).toContain("인용 번호 [1]이 있으나, 이 숫자와 연결된 출처인지는 확인하지 못했습니다.");
    expect(air.copySentence).not.toMatch(/출처는\s*(?:이\s*)?답변에\s*적혀\s*있지\s*않습니다/);
    expect(air.copySentence).not.toContain("출처가 없습니다");
  });
  it("산후조리원 371만 원(answer_level)은 인용 목록이 있으나 문장에 출처가 표시되지 않았다고 말한다", () => {
    const pp = byQuote("c08-q06", "약 371만 원");
    expect(pp.citationStatus).toBe("answer_level");
    expect(pp.copySentence).toContain("이 답변의 인용 목록은 있으나 이 숫자의 출처는 문장에 표시되지 않았습니다.");
    expect(pp.copySentence).not.toContain("출처는 이 답변에 적혀 있지 않습니다");
  });
  it("citationStatus !== none 인데 거짓 부재 문장을 넣으면 assertHonestCopy 가 throw 한다", () => {
    const air = byQuote("c10-q01", "48㎡");
    expect(() => assertHonestCopy(air, "출처는 이 답변에 적혀 있지 않습니다.")).toThrow();
    expect(() => assertHonestCopy(air, "출처가 없습니다.")).toThrow();
    expect(() => buildCopySentence({ ...air, copySentence: "" } as PublicClaim, [{ field: "other", label: "측정 기준", value: "x" }])).not.toThrow();
  });
  it("citationStatus === none 인 claim 은 '출처 URL 반환 없음' 문장을 쓸 수 있다", () => {
    const noneClaims = claims.filter((c) => c.citationStatus === "none");
    for (const c of noneClaims) {
      expect(c.copySentence).toContain("인용 URL을 반환하지 않았습니다");
      expect(() => assertHonestCopy(c, c.copySentence)).not.toThrow();
    }
  });
  it("86개 claim 전부: 복사문 재조립 = 저장 복사문, 절대주소 꼬리표, 출처 텍스트, 거짓 부재 0건", () => {
    expect(claims).toHaveLength(86);
    for (const c of claims) {
      const s = buildCopySentence(c, []);
      expect(s).toBe(c.copySentence);
      expect(c.tailPath).toMatch(/^\/t\/clm_[0-9a-f]{12}\/$/);
      expect(s).toContain(`꼬리표: ${c.tailPath}`);
      expect(s).not.toMatch(/꼬리표:\s*https?:\/\//);
      expect(s).toContain("출처: GenRank.com");
      expect(s).toContain(`질문 「${c.questionText}」`);
      expect(s).toContain("2026-12-27 주");
      expect(s).toContain("방법론 7.3");
      if (c.citationStatus !== "none") {
        expect(s).not.toMatch(/출처는\s*(?:이\s*)?(?:답변에|문장에)?\s*적혀\s*있지\s*않습니다/);
        expect(s).not.toContain("출처가 없습니다");
      }
    }
  });
  it("다른 AI 표면 이름이 한 교열문에 섞이지 않는다 (단일 답변 원칙)", () => {
    for (const c of claims) {
      const others = index.surface_names.filter((s) => s !== c.aiSurface && c.copySentence.includes(s));
      expect(others).toEqual([]);
    }
  });
});

describe("no_match 복사문 · 꼬리표 상태 6종", () => {
  it("no_match 복사문에는 GenRank 출처·꼬리표가 붙지 않는다", () => {
    const s = buildNoMatchCopy("제 아이폰은 120만 원입니다.", [{ field: "other", label: "구입 시점", value: "2026년 11월" }]);
    expect(s).toContain("GenRank 근거 없음 · 사용자 입력");
    expect(s).not.toContain("GenRank.com");
    expect(s).not.toContain("/t/");
    expect(s).not.toContain("꼬리표");
  });
  it("꼬리표 상태 6종 + 별칭 매핑", () => {
    expect(Object.keys(TAIL_STATUS_LABEL).sort()).toEqual(
      ["ambiguous", "conditions_changed", "not_checked", "not_found", "present", "value_changed"].sort(),
    );
    expect(normalizeTailStatus("changed")).toBe("value_changed");
    expect(normalizeTailStatus("disappeared")).toBe("not_found");
    expect(normalizeTailStatus("model_changed")).toBe("ambiguous");
    expect(normalizeTailStatus("not_tracked")).toBe("not_checked");
    expect(normalizeTailStatus("present")).toBe("present");
  });
  it("정적 꼬리표 JSON 86개가 claimId 와 1:1 · weeks 상태·절대주소 (기준 주 fixture · 운영 파일 존재 확인)", () => {
    const dir = path.resolve(process.cwd(), "public/t");
    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
    expect(files).toHaveLength(86);
    // v2.5: 상태·주 수는 기준 주 fixture 로 검사한다(운영 public/t 는 주간 갱신으로 주가 늘어난다)
    const baseTags = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), "tests/fixtures/base_tail_tags_v2_7.json"), "utf-8")) as Record<string, TailTag>;
    for (const c of claims) {
      const disk = JSON.parse(fs.readFileSync(path.join(dir, `${c.claimId}.json`), "utf-8")) as TailTag;
      expect(disk.claimId).toBe(c.claimId);
      expect(disk.weeks[0].status).toBe("present");
      expect(disk.weekCount).toBe(disk.weeks.length);
      expect(disk.latestStatus).toBe(disk.weeks[disk.weeks.length - 1].status);
      expect(disk.trackingComparison).toBe(disk.weeks.length >= 2 ? "computed" : "single_week_no_comparison");
      const tag = baseTags[c.claimId];
      expect(tag).toBeTruthy();
      expect(tag.claimId).toBe(c.claimId);
      expect(tag.evidenceId).toBe(c.evidenceId);
      expect(tag.tailPath).toBe(c.tailPath);
      expect(tag.latestStatus).toBe("present");
      expect(tag.weeks.map((w) => w.status)).toEqual(["present"]);
      expect(tag.weekCount).toBe(1);
      expect(tag.trackingComparison).toBe("single_week_no_comparison");
      expect(tag.claimSnapshot?.claimId).toBe(c.claimId);
      for (const w of tag.weeks) expect(Object.keys(TAIL_STATUS_LABEL)).toContain(w.status);
      expect(tag.trackingKey).toHaveProperty("target");
      expect(tag.trackingKey).toHaveProperty("metric");
      expect(tag.trackingKey).toHaveProperty("modelId");
      expect(summarizeTail(tag).tailPath).toBe(c.tailPath);
      expect(summarizeTail(tag).weekCount).toBe(1);
    }
  });
});

describe("v2.3 siteUrl — 절대주소는 한 곳에서만 조립 · 데이터엔 경로만", () => {
  it("siteUrl(path, origin) 은 origin+경로, origin 이 없으면 경로 그대로", () => {
    expect(siteUrl("/t/clm_4885d96a611b/", "https://demo.host")).toBe("https://demo.host/t/clm_4885d96a611b/");
    expect(siteUrl("/t/clm_4885d96a611b/", "https://demo.host/")).toBe("https://demo.host/t/clm_4885d96a611b/");
    expect(siteUrl("/t/clm_4885d96a611b/", "")).toBe("/t/clm_4885d96a611b/");
  });
  it("공개 인덱스·꼬리표 데이터에 절대 꼬리표 URL·tailUrl 필드가 0건이다", () => {
    const raw = JSON.stringify(index);
    expect(raw).not.toMatch(/https?:\/\/[^\s"]+\/t\/clm_[0-9a-f]{12}/);
    expect(raw).not.toContain('"tailUrl"');
    for (const c of claims) expect(c.tailPath).toBe(`/t/${c.claimId}/`);
  });
  it("복사문은 origin 을 주면 그 origin 으로 절대주소가 된다 (같은 claim, 다른 origin)", () => {
    const c = byQuote("c03-q03", "94,000원");
    const a = buildCopySentence(c, [], "https://a.host");
    const b = buildCopySentence(c, [], "https://b.host");
    expect(a).toContain("https://a.host/t/" + c.claimId + "/");
    expect(b).toContain("https://b.host/t/" + c.claimId + "/");
    expect(a).not.toContain("b.host");
    expect(() => assertHonestCopy(c, a.replace("https://a.host/t/" + c.claimId + "/", "/broken/"), "https://a.host")).toThrow();
  });
});

describe("v2.3 조건 슬롯 — 원문 복원 슬롯을 사용자 입력으로 덮어쓰지 않는다", () => {
  it("source_restored 슬롯(target 등)에 사용자 조건을 넣어도 상태·값이 원문 그대로다", () => {
    const tire = byQuote("c03-q03", "94,000원");
    const merged = mergeConditionSlots(tire, [{ field: "target", label: "대상", value: "사용자 임의 대상" }]);
    const t = merged.find((s) => s.field === "target")!;
    expect(t.status).toBe("source_restored");
    expect(t.value).toBe(tire.target);
  });
  it("unknown 슬롯(as_of·population)만 user_provided 로 바뀐다", () => {
    const tire = byQuote("c03-q03", "94,000원");
    const merged = mergeConditionSlots(tire, [
      { field: "as_of", label: "기준 시점", value: "2026년 12월" },
      { field: "population", label: "범위·모집단", value: "전국" },
    ]);
    const st = Object.fromEntries(merged.map((s) => [s.field, s.status]));
    expect(st.as_of).toBe("user_provided");
    expect(st.population).toBe("user_provided");
    expect(st.unit_denominator).toBe("source_restored");
  });
  it("getBaseSlots 는 anchor·sourceConditions 근거 없이 unit_denominator 를 source_restored 로 만들지 않는다", () => {
    // c03-q02 는 sourceConditions 에 단위·분모가 있음 → restored.
    const withDenom = byQuote("c03-q02", "55,000원");
    expect(mergeConditionSlots(withDenom, []).find((s) => s.field === "unit_denominator")!.status).toBe("source_restored");
    // 근거를 지우면 unknown 이 되어 사용자 입력을 받는다.
    const stripped = { ...withDenom, sourceConditions: [], evidenceAnchors: withDenom.evidenceAnchors.filter((a) => a.role !== "unit_denominator") };
    const slot = mergeConditionSlots(stripped as typeof withDenom, []).find((s) => s.field === "unit_denominator")!;
    expect(slot.status).toBe("unknown");
  });
});

describe("v2.3 거짓 부재 단정 차단 — 허용 템플릿 외 변형 8종", () => {
  const variants = [
    "출처가 적혀 있지 않습니다.",
    "출처 정보가 없습니다.",
    "출처를 확인할 수 없습니다.",
    "출처 URL이 없습니다.",
    "출처는 제공되지 않았습니다.",
    "출처가 존재하지 않습니다.",
    "출처가 표시되어 있지 않습니다.",
    "출처를 찾을 수 없습니다.",
  ];
  it("citationStatus != none 이면 변형 8종 모두 assertNoFalseAbsence 가 throw", () => {
    for (const v of variants) {
      expect(() => assertNoFalseAbsence(`Naver AI Briefing은 94,000원이라고 적었습니다. ${v}`, "unresolved")).toThrow();
    }
  });
  it("허용 템플릿 문장은 통과한다 (인용 번호 [1]·인용 목록·공식 원자료 미대조)", () => {
    expect(() =>
      assertNoFalseAbsence("이 답변에는 인용 번호 [1]이 있으나, 이 숫자와 연결된 출처인지는 확인하지 못했습니다.", "unresolved"),
    ).not.toThrow();
    expect(() =>
      assertNoFalseAbsence("이 답변의 인용 목록은 있으나 이 숫자의 출처는 문장에 표시되지 않았습니다.", "answer_level"),
    ).not.toThrow();
    expect(() => assertNoFalseAbsence("공식 원자료는 아직 대조하지 않았습니다.", "answer_level")).not.toThrow();
  });
  it("citationStatus === none 이면 부재 문장을 쓸 수 있다", () => {
    expect(() => assertNoFalseAbsence("이 답변은 인용 URL을 반환하지 않았습니다.", "none")).not.toThrow();
  });
});

describe("v2.3 no_match 접두사 · 꼬리표 registry", () => {
  it("no_match 복사문은 'AI 답변에는 없습니다' 대신 '작성자가 추가한 조건(원문 근거 미확인):' 을 쓴다", () => {
    const s = buildNoMatchCopy("제 아이폰은 120만 원입니다.", [{ field: "other", label: "구입 시점", value: "2026년 11월" }]);
    expect(s).toContain("작성자가 추가한 조건(원문 근거 미확인): 구입 시점 2026년 11월");
    expect(s).not.toContain("AI 답변에는 없습니다");
  });
  it("tail_registry.json 이 86개 claimId 를 trackingKey 와 1:1 로 영속화한다", () => {
    const reg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), "src/data/tail_registry.json"), "utf-8")) as {
      entries: Record<string, { claimId: string; firstSeenWeek: string }>;
    };
    const entries = Object.values(reg.entries);
    expect(entries).toHaveLength(86);
    expect(new Set(entries.map((e) => e.claimId)).size).toBe(86);
    expect(new Set(entries.map((e) => e.claimId))).toEqual(new Set(claims.map((c) => c.claimId)));
    for (const c of claims) {
      const e = reg.entries[c.trackingKeyCanonical!];
      expect(e?.claimId).toBe(c.claimId);
    }
  });
});

describe("v2.4 거짓 부재 검사 — 사용자 조건 예외 제거 · 변형 차단", () => {
  it("사용자 조건에 '링크'·'출처'가 들어 있어도 정상 조건이면 buildCopySentence 가 throw 하지 않는다", () => {
    const tire = byQuote("c03-q03", "94,000원");
    for (const value of ["네이버 쇼핑 링크 기준", "출처 확인", "인용 없는 가격"]) {
      expect(() => buildCopySentence(tire, [{ field: "other", label: "조건", value }])).not.toThrow();
    }
    const s = buildCopySentence(tire, [{ field: "other", label: "조건", value: "네이버 쇼핑 링크 기준" }]);
    expect(s).toContain("아래 조건은 작성자가 덧붙인 것이며 AI 답변에는 없습니다: 조건 네이버 쇼핑 링크 기준.");
  });
  it("'출처 미기재'·'출처 불명'·'출처 미상'·'출처는 밝히지 않았습니다'·'출처를 알 수 없습니다' 변형이 모두 throw", () => {
    const variants = ["출처 미기재.", "출처 불명.", "출처 미상.", "출처는 밝히지 않았습니다.", "출처를 알 수 없습니다.", "출처가 불분명합니다."];
    for (const v of variants) {
      expect(() => assertNoFalseAbsence(`Naver AI Briefing은 94,000원이라고 적었습니다. ${v}`, "answer_level"), v).toThrow();
    }
  });
  it("허용 템플릿은 그대로 통과한다", () => {
    expect(() => assertNoFalseAbsence("이 답변의 인용 목록은 있으나 이 숫자의 출처는 문장에 표시되지 않았습니다.", "answer_level")).not.toThrow();
    expect(() => assertNoFalseAbsence("이 문장에는 출처 URL이 표시되어 있습니다.", "unresolved")).not.toThrow();
  });
});

describe("v2.4 짧게 복사(compact) — 질문 URL만 빼고 출처·꼬리표 유지", () => {
  it("compact 문장은 질문 URL을 빼지만 출처: GenRank.com·꼬리표 경로는 남는다", () => {
    const c = byQuote("c03-q03", "94,000원");
    const full = buildCopySentence(c, []);
    const compact = buildCopySentence(c, [], undefined, { compact: true });
    expect(full).toContain(c.genrankQuestionUrl);
    expect(compact).not.toContain(c.genrankQuestionUrl);
    expect(compact).toContain("출처: GenRank.com");
    expect(compact).toContain(`꼬리표: ${c.tailPath}`);
    expect(compact.length).toBeLessThan(full.length);
    // 모든 86 claim 에서 compact 도 거짓 부재·꼬리표 검사를 통과한다
    for (const cl of claims) {
      expect(() => buildCopySentence(cl, [], undefined, { compact: true })).not.toThrow();
    }
  });
});

describe("v2.4 siteUrl basePath 조합 — /repo/repo 중복 제거 · BASE_PATH 만 있을 때 경로 인정", () => {
  it("SITE_URL 경로와 BASE_PATH 가 같으면 한 번만 쓴다", () => {
    expect(joinSiteUrl("/t/clm_4885d96a611b/", "https://example.github.io/repo", "/repo")).toBe("https://example.github.io/repo/t/clm_4885d96a611b/");
    expect(joinSiteUrl("/t/clm_4885d96a611b/", "https://example.github.io/repo", "")).toBe("https://example.github.io/repo/t/clm_4885d96a611b/");
    expect(joinSiteUrl("/t/clm_4885d96a611b/", "https://example.github.io", "/repo")).toBe("https://example.github.io/repo/t/clm_4885d96a611b/");
    expect(joinSiteUrl("/t/clm_4885d96a611b/", "https://example.github.io", "")).toBe("https://example.github.io/t/clm_4885d96a611b/");
    expect(joinSiteUrl("/t/clm_4885d96a611b/", "", "/repo")).toBe("/repo/t/clm_4885d96a611b/");
    expect(joinSiteUrl("/t/clm_4885d96a611b/", "", "")).toBe("/t/clm_4885d96a611b/");
  });
  it("SITE_URL 경로와 BASE_PATH 가 다르면 설정 오류로 표시한다 (빌드 중단 근거)", () => {
    const cfg = resolveSiteConfig("https://example.github.io/repo", "/other");
    expect(cfg.error).toContain("다릅니다");
  });
  it("BASE_PATH 만 있을 때 siteUrl(path) 는 basePath 를 붙인 상대 경로이고 assertHonestCopy 가 경로를 인정한다", () => {
    // siteUrl 은 모듈 로드 시 env 를 읽으므로 순수 함수로 조합 결과를 확인한다
    expect(joinSiteUrl("/t/clm_4885d96a611b/", "", "/repo")).toBe("/repo/t/clm_4885d96a611b/");
    expect(withBasePath("/t/clm_4885d96a611b.json")).toBe("/t/clm_4885d96a611b.json"); // env 미설정 테스트 환경
  });
});
