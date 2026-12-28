import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import publicIndex from "./fixtures/base_public_index_v2_7.json";
import publicCases from "./fixtures/base_public_cases_v2_7.json";
import liveIndex from "@/data/public_index_v2_7.json";
import {
  validateAnchor,
  validateClaim,
  validatePublicIndex,
  PUBLIC_SLUG_ALLOWLIST,
  type PublicClaim,
  type PublicIndex,
} from "@/lib/schema";

const index = publicIndex as unknown as PublicIndex;
// v2.5: 출품자 작업 폴더(full 모드)와 공개 저장소(fixture 모드) 모두에서 같은 테스트가 돈다.
const ROOT_CANDIDATES = [path.resolve(process.cwd(), ".."), process.cwd(), path.join(process.cwd(), "contract")];
const ROOT = ROOT_CANDIDATES.find((p) => fs.existsSync(path.join(p, "numtrail_cases_v2_7.json"))) ?? path.resolve(process.cwd(), "..");
const RAW_OK = fs.existsSync(path.join(ROOT, "api_scan", "results"));
const FIX_PATH = [path.join(ROOT, "public_evidence_fixtures.json"), path.join(process.cwd(), "contract", "public_evidence_fixtures.json")].find((p) => fs.existsSync(p));
const FIX = FIX_PATH ? (JSON.parse(fs.readFileSync(FIX_PATH, "utf-8")) as { responses: Record<string, { response_sha256: string; response_chars: number }>; quotes: Record<string, { response_sha256: string; quote_sha256: string; quote_chars: number }> }) : null;
const sha256hex = (s: string) => crypto.createHash("sha256").update(s, "utf-8").digest("hex");

interface InternalQuote {
  id: string; quote: string; source_file: string; model_id: string; question_slug: string;
  citation_status: string; public_excerpt: string; fragment_kind: string; numbers: { raw: string }[];
}
interface InternalCase { id: string; quotes: InternalQuote[]; public_visibility: string; comparison: { status: string; normalization_5_fields: Record<string, { value: string | null; status: string }> } }
interface InternalClaimsFile {
  schema_version: string;
  cases: InternalCase[];
  claims: (PublicClaim & { claimIdInput: string; valueSpan: { start: number; end: number }; visibility: string; tagId: string; userConditions: unknown[] })[];
  editor_examples: { id: string; match_state: string; matched_quote_id: string; matched_claim_id: string; corrected_sentence: string; evidenceAnchors: unknown[]; sourceConditions: string[]; userConditions: string[]; missingConditions: string[] }[];
  meta: Record<string, unknown>;
  tail_tags: Record<string, unknown>;
}

const internal = JSON.parse(fs.readFileSync(path.join(ROOT, "numtrail_cases_v2_7.json"), "utf-8")) as InternalClaimsFile;
const schema = JSON.parse(fs.readFileSync(path.join(ROOT, "schema_v2_7.json"), "utf-8")) as Record<string, unknown>;

const quoteById = new Map<string, InternalQuote>();
for (const c of internal.cases) for (const q of c.quotes) quoteById.set(q.id, q);
const responseCache = new Map<string, string>();
function responseText(quote: InternalQuote): string {
  if (!RAW_OK) return ""; // fixture 모드 — 원문 없이 해시·길이로만 확인한다
  if (!responseCache.has(quote.source_file)) {
    const raw = JSON.parse(fs.readFileSync(path.join(ROOT, quote.source_file), "utf-8")) as { responses: { model_id: string; response_text: string }[] };
    for (const r of raw.responses) responseCache.set(`${quote.source_file}::${r.model_id}`, r.response_text);
    responseCache.set(quote.source_file, "");
  }
  return responseCache.get(`${quote.source_file}::${quote.model_id}`) ?? "";
}

describe("공개 인덱스 계약 (schema_v2_5)", () => {
  it("validatePublicIndex 통과 · claim 86개(60~100) · slug 는 공개 허용만", () => {
    expect(() => validatePublicIndex(index)).not.toThrow();
    expect(index.claims.length).toBe(86);
    for (const c of index.claims) expect(PUBLIC_SLUG_ALLOWLIST.has(c.questionSlug)).toBe(true);
    expect(index.schema_version).toBe("2.7");
    expect(index.contract_ref).toBe("schema_v2_7.json");
  });
  it("v2.3 데이터에는 꼬리표 절대주소가 없다 — tailPath 만 저장 · 자리표시 도메인 0건", () => {
    const raw = JSON.stringify(index);
    expect(raw).not.toContain("numtrail.example");
    expect(raw).not.toMatch(/https?:\/\/[^\s"]+\/t\/clm_[0-9a-f]{12}/);
    for (const c of index.claims) {
      expect(c.tailPath).toBe(`/t/${c.claimId}/`);
      expect(c.copySentence).toContain(`꼬리표: ${c.tailPath}`);
      expect(c.copySentence).not.toMatch(/꼬리표:\s*https?:\/\//);
      expect((c as unknown as { tailUrl?: string }).tailUrl).toBeUndefined();
    }
    expect(index.site_origin_default).toBe("");
  });
  it("v2.4 trackingKeyCanonical 이 86개 claim 에서 유일하고 registry 와 1:1", () => {
    const keys = index.claims.map((c) => c.trackingKeyCanonical!);
    expect(keys.every(Boolean)).toBe(true);
    expect(new Set(keys).size).toBe(86);
    const reg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), "src/data/tail_registry.json"), "utf-8")) as {
      entries: Record<string, { claimId: string }>;
    };
    expect(Object.keys(reg.entries).sort()).toEqual([...keys].sort());
    for (const c of index.claims) expect(reg.entries[c.trackingKeyCanonical!].claimId).toBe(c.claimId);
  });
  it("internal_only·hidden 사례(47.3·항공사·심리상담·웨딩홀)가 공개 인덱스에 0건", () => {
    const raw = JSON.stringify(index);
    expect(raw).not.toContain("47.3");
    expect(raw).not.toContain("travel-airlines");
    expect(raw).not.toContain("health-mental");
    expect(raw).not.toContain("wedding-venues");
    expect(raw).not.toContain("case-01");
    expect(raw).not.toContain("case-04");
    expect(raw).not.toContain("case-06");
    expect(raw).not.toContain("case-11");
    expect(raw).not.toContain("case-12");
    expect(index.visibility_policy).toContain("public_mvp");
    expect(index.visibility_policy).toContain("제외");
  });
  it("모든 색인 항목에 evidenceId·target·targetAliases·metric·publicExcerpt·visibility 가 있다", () => {
    for (const c of index.claims) {
      expect(c.evidenceId).toBeTruthy();
      expect(c.target.length).toBeGreaterThan(1);
      expect(Array.isArray(c.targetAliases)).toBe(true);
      expect(c.metric.length).toBeGreaterThan(0);
      expect(c.publicExcerpt.length).toBeGreaterThan(0);
      expect(c.publicExcerpt.length).toBeLessThanOrEqual(120);
      expect(c.visibility).toBe("public");
      expect(c.officialSourceCheck).toBe("not_performed");
    }
  });
  it("value_unit_keys 참조 무결성 · 모든 claim 이 최소 1개 키에 속한다", () => {
    const ids = new Set(index.claims.map((c) => c.claimId));
    const referenced = new Set<string>();
    for (const arr of Object.values(index.value_unit_keys)) for (const id of arr) {
      expect(ids.has(id)).toBe(true);
      referenced.add(id);
    }
    expect(referenced.size).toBe(index.claims.length);
  });
  it("공개 스키마 예시(editor_examples 4개)도 같은 계약 검증을 통과한다", () => {
    expect(publicCases.editor_examples).toHaveLength(4);
    for (const ex of publicCases.editor_examples) {
      const cl = index.claims.find((c) => c.claimId === (ex as { matched_claim_id: string }).matched_claim_id);
      expect(cl).toBeTruthy();
      expect(ex.corrected_sentence).toBe(cl!.copySentence);
      for (const a of ex.evidenceAnchors as unknown as Parameters<typeof validateAnchor>[0][]) validateAnchor(a);
    }
    expect(publicCases.editor_examples.map((e: { match_state: string }) => e.match_state)).toEqual([
      "exact_match",
      "ambiguous_match",
      "exact_match",
      "partial_match",
    ]);
  });
  it("schema_v2_7.json 단일 기준 값이 공개 인덱스와 일치한다", () => {
    expect(schema.match_states).toEqual(["exact_match", "partial_match", "ambiguous_match", "no_match"]);
    expect(schema.schema_version).toBe("2.7");
    expect((schema.match_decision_order as unknown[]).length).toBe(19);
    expect(schema.tail_statuses).toEqual(["present", "value_changed", "conditions_changed", "not_found", "ambiguous", "not_checked"]);
    expect(schema.condition_statuses).toEqual(["source_restored", "user_provided", "officially_verified", "unknown", "not_applicable"]);
    expect(index.tail_statuses).toEqual(schema.tail_statuses);
    expect(index.toast_copy).toBe((schema.toast as { copy: string }).copy);
    expect(index.no_match).toEqual(schema.no_match);
    expect((schema.fields_5 as string[]).join(",")).toBe("target,metric,unit_denominator,as_of,population");
    expect((schema.anchor_roles as string[]).join(",")).toBe("target,metric,unit_denominator,as_of,population");
  });
});

describe("EvidenceAnchor 원문 위치·표 열 귀속 (전수 assert)", () => {
  it("242개 앵커: response_text[start:end] === text · responseHash 일치 · 같은 응답만 (fixture 모드에서는 해시·길이)", () => {
    let n = 0;
    for (const cl of internal.claims) {
      const q = quoteById.get(cl.evidenceId)!;
      if (RAW_OK) {
        const body = responseText(q);
        expect(body.slice(cl.valueSpan.start, cl.valueSpan.end)).toBe(cl.rawNumber);
        for (const a of cl.evidenceAnchors) {
          n++;
          const aq = quoteById.get(a.quoteId)!;
          const abody = responseText(aq);
          expect(abody.slice(a.start, a.end)).toBe(a.text);
          expect(a.responseId).toBe(cl.responseId);
          expect(aq.question_slug).toBe(q.question_slug);
          expect(aq.model_id).toBe(q.model_id);
          expect(a.responseHash).toBe(sha256hex(abody));
          validateAnchor(a, abody);
        }
      } else {
        // 공개 저장소(fixture 모드): 원문 응답은 없고 해시·길이만 있다
        expect(FIX).toBeTruthy();
        for (const a of cl.evidenceAnchors) {
          n++;
          const aq = quoteById.get(a.quoteId)!;
          expect(aq.question_slug).toBe(q.question_slug);
          expect(aq.model_id).toBe(q.model_id);
          expect(a.responseId).toBe(cl.responseId);
          const rfix = FIX!.responses[`${aq.source_file}|${aq.model_id}`];
          expect(rfix).toBeTruthy();
          expect(a.responseHash).toBe(rfix.response_sha256);
          const qfix = FIX!.quotes[aq.id];
          expect(qfix.quote_sha256).toBe(sha256hex(aq.quote));
          expect(qfix.quote_chars).toBe(aq.quote.length);
          expect(a.end - a.start).toBe(a.text.length);
          expect(a.text.length).toBeGreaterThan(0);
        }
      }
    }
    expect(n).toBe(242);
  });
  it("same_sentence 앵커는 앵커와 숫자 사이에 문장 경계가 없다 · c10-q01 target 은 same_paragraph", () => {
    for (const cl of internal.claims) {
      for (const a of cl.evidenceAnchors) {
        if (a.relation !== "same_sentence") continue;
        expect(a.quoteId).toBe(cl.evidenceId);
        const q = quoteById.get(cl.evidenceId)!;
        if (RAW_OK) {
          const body = responseText(q);
          const qs = body.indexOf(q.quote);
          const lo = Math.min(a.end - qs, cl.valueSpan.end - qs);
          const hi = Math.max(a.start - qs, cl.valueSpan.start - qs);
          const between = hi > lo ? q.quote.slice(lo, hi) : "";
          expect(/[.!?](\s|\n|$)/.test(between) || between.includes("\n")).toBe(false);
        }
      }
    }
    const air = internal.claims.find((c) => c.evidenceId === "c10-q01" && c.rawNumber === "48㎡")!;
    const target = air.evidenceAnchors.find((a) => a.role === "target")!;
    expect(target.relation).toBe("same_paragraph");
  });
  it("table_header 앵커는 value 셀의 colIndex 와 같은 열 머리글이다 (371만=1열, 478만=2열)", () => {
    for (const cl of internal.claims) {
      for (const a of cl.evidenceAnchors) {
        if (a.relation !== "table_header") continue;
        const aq = quoteById.get(a.quoteId)!;
        const cells = aq.quote.replace(/^\|/, "").replace(/\|$/, "").split("|").map((s) => s.trim());
        expect(a.table).toBeTruthy();
        expect(cells[a.table!.colIndex]).toContain(a.text);
      }
    }
    const pp371 = internal.claims.find((c) => c.evidenceId === "c08-q06" && c.rawNumber === "약 371만 원")!;
    const pp478 = internal.claims.find((c) => c.evidenceId === "c08-q06" && c.rawNumber === "478만 원")!;
    expect(pp371.evidenceAnchors.find((a) => a.role === "metric")!.table!.colIndex).toBe(1);
    expect(pp371.evidenceAnchors.find((a) => a.role === "metric")!.text).toBe("전국 평균 (2주 기준)");
    expect(pp478.evidenceAnchors.find((a) => a.role === "metric")!.table!.colIndex).toBe(2);
    expect(pp478.evidenceAnchors.find((a) => a.role === "metric")!.text).toBe("서울 일반실 평균 (2주 기준)");
  });
});

describe("claimId 분리·충돌 0건", () => {
  it("claimId = clm_ + sha256(questionId|modelId|metric|value|unitDenominator|quoteSpan)[:12]", () => {
    const ids = new Set<string>();
    for (const cl of internal.claims) {
      const h = crypto.createHash("sha256").update(cl.claimIdInput).digest("hex").slice(0, 12);
      expect(cl.claimId).toBe(`clm_${h}`);
      expect(cl.claimId).toBe(cl.tagId);
      expect(cl.claimId).not.toBe(cl.evidenceId);
      expect(ids.has(cl.claimId)).toBe(false);
      ids.add(cl.claimId);
    }
    expect(ids.size).toBe(86);
  });
  it("evidenceId 하나에 숫자가 여러 개여도 claimId 는 숫자마다 다르다 (c08-q06 · c09-q01 · c10-q01)", () => {
    for (const qid of ["c08-q06", "c09-q01", "c10-q01"]) {
      const ids = internal.claims.filter((c) => c.evidenceId === qid).map((c) => c.claimId);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBeGreaterThan(1);
    }
  });
});

describe("조건 3분리 · 5필드 · 정합성 데이터", () => {
  it("모든 내부 claim 에 sourceConditions·userConditions·missingConditions 가 있고 사용자 조건은 빈 배열로 시작", () => {
    for (const cl of internal.claims) {
      expect(Array.isArray(cl.sourceConditions)).toBe(true);
      expect(Array.isArray((cl as unknown as { userConditions: unknown[] }).userConditions)).toBe(true);
      expect(Array.isArray(cl.missingConditions)).toBe(true);
      expect(cl.sourceConditions.length).toBeGreaterThan(0);
    }
  });
  it("5필드는 {value,status} 구조이고 값이 없는 missing 필드는 value=null · case-03 규격은 spec_tokens 로 분리", () => {
    const all = internal.cases.flatMap((c) => Object.values(c.comparison.normalization_5_fields));
    for (const f of all) {
      expect(f).toHaveProperty("value");
      expect(["stated", "missing"]).toContain(f.status);
      if (f.status === "missing") expect(f.value).toBeNull();
    }
    const tire = internal.cases.find((c) => c.id === "case-03-tire-ta21")!;
    expect(tire.comparison.normalization_5_fields.target.value).not.toContain("205/55R16");
    expect(tire.comparison.normalization_5_fields.population.value).toBeNull();
    expect((tire.comparison as unknown as { spec_tokens: string[] }).spec_tokens).toEqual(["205/55R16"]);
  });
  it("case-10 은 condition_missing / insufficient_evidence · 분포 8/3/1", () => {
    const c10 = internal.cases.find((c) => c.id === "case-10-air-purifier-clean-area")!;
    expect(c10.comparison.status).toBe("condition_missing");
    expect((c10.comparison as unknown as { evidence_class: string }).evidence_class).toBe("insufficient_evidence");
    const counts: Record<string, number> = {};
    for (const c of internal.cases) counts[c.comparison.status] = (counts[c.comparison.status] ?? 0) + 1;
    expect(counts).toEqual({ condition_missing: 8, metric_mismatch: 3, aggregate_not_comparison: 1 });
  });
  it("공개 cases 데이터에는 MVP 6사례만 · 숨긴 사례 0건", () => {
    expect(publicCases.cases).toHaveLength(6);
    expect(publicCases.cases.map((c: { id: string }) => c.id)).not.toContain("case-01-airline-genrank-47-3");
    const raw = JSON.stringify(publicCases);
    expect(raw).not.toContain("47.3");
    expect(raw).not.toContain("travel-airlines");
    expect(raw).not.toContain("health-mental");
    expect(raw).not.toContain("wedding-venues");
  });
  it("meta 정합성: hidden_until_launch 2건 · 공식 대조 우선순위 · 토스트 단일 · retrievalProvenance 리터럴 제거", () => {
    const meta = internal.meta as {
      official_check_priority: string[];
      toast_copy: string;
      schema_summary: { hidden_until_launch_cases: string[]; tail_tracer_pilot_questions: number; index_questions: number; index_questions_with_tokens: number };
    };
    expect(meta.official_check_priority).toEqual([
      "case-09-sdme-median-average", "case-10-air-purifier-clean-area", "case-08-postpartum-averages",
    ]);
    expect(meta.toast_copy).toBe("출처와 꼬리표 링크가 포함된 문장을 복사했습니다.");
    expect(meta.schema_summary.hidden_until_launch_cases).toEqual(["case-04-spicy-ramen", "case-06-ev-casper-ray-prices"]);
    expect(meta.schema_summary.tail_tracer_pilot_questions).toBe(2);
    expect(meta.schema_summary.index_questions).toBe(43);
    expect(meta.schema_summary.index_questions_with_tokens).toBe(41);
    expect(JSON.stringify(internal)).not.toContain("genrank_api_v2_snapshot_2026-12-27");
    expect(JSON.stringify(internal)).toContain("genrank_api_v2_snapshot");
  });
});

describe("v2.5 데이터 정직성 — c09-q09 정정·86개 rawNumber↔valueKey 일치", () => {
  it("c09-q09 '약 87만 원에서 142만 원' 저장 값 = 870000~1420000|원 · claimId 공식 재계산 일치", () => {
    const c = internal.claims.find((x) => x.evidenceId === "c09-q09" && x.rawNumber === "약 87만 원에서 142만 원")!;
    expect(c.min).toBe(870000);
    expect(c.max).toBe(1420000);
    expect(c.valueKey).toBe("870000~1420000|원");
    const h = crypto.createHash("sha256").update(c.claimIdInput).digest("hex").slice(0, 12);
    expect(c.claimId).toBe(`clm_${h}`);
    // 정정 기록(corr-32) 문구에는 옛 값이 남지만, claim·quote numbers 데이터에는 880000 이 없어야 한다
    expect(JSON.stringify(internal.claims)).not.toContain("880000");
    expect(JSON.stringify(internal.cases.flatMap((x) => x.quotes.flatMap((q) => q.numbers)))).not.toContain("880000");
    const pub = index.claims.find((x) => x.evidenceId === "c09-q09" && x.rawNumber === "약 87만 원에서 142만 원")!;
    expect(pub.min).toBe(870000);
    expect(pub.valueKey).toBe("870000~1420000|원");
    expect(index.value_unit_keys["range:870000|1420000|원"]).toContain(pub.claimId);
  });
  it("공개 claim 86개 전부: tokenize(rawNumber) 값·단위 키 == valueKey", async () => {
    const { extractNumericTokens } = await import("@/lib/normalize");
    for (const c of index.claims) {
      const toks = extractNumericTokens(c.rawNumber);
      expect(toks.length, c.rawNumber).toBeGreaterThan(0);
      const keys = toks.map((t) => (t.kind === "range" ? `${t.min}~${t.max}|${t.unit}` : `${t.value}|${t.unit}`));
      expect(keys, `${c.evidenceId} ${c.rawNumber}`).toContain(c.valueKey);
    }
  });
});

describe("v2.5 운영 데이터(주간 갱신 후) 계약 — 기준 주 fixture 와 분리", () => {
  it("src/data/public_index_v2_7.json 은 주간 갱신 뒤에도 계약을 통과한다 (86 claim · value_unit_keys 무결성)", () => {
    const live = liveIndex as unknown as PublicIndex;
    expect(() => validatePublicIndex(live)).not.toThrow();
    expect(live.claims.length).toBe(86);
    const ids = new Set(live.claims.map((c) => c.claimId));
    for (const arr of Object.values(live.value_unit_keys)) for (const id of arr) expect(ids.has(id)).toBe(true);
    for (const c of live.claims) {
      expect(c.tailPath).toBe(`/t/${c.claimId}/`);
      expect(c.copySentence).toContain(`꼬리표: ${c.tailPath}`);
    }
  });
});
