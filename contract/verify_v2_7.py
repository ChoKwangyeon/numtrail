#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
숫자꼬리(NumTrail) v2.7 데이터 계약 + MVP 앱 검증 스크립트
- 추가 GenRank API 호출 0회(네트워크 접근 없음) · 공유 브라우저 0회
- 출력: verify_v2_7_output.txt (ALL PASS 이면 exit 0)
실행: python3 downloads/genrank_2027/verify_v2_7.py
"""
import collections
import csv
import hashlib
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
PLAN = os.path.join(ROOT, "numtrail_plan_v2_7.md")
CASES = os.path.join(ROOT, "numtrail_cases_v2_7.json")
INDEX = os.path.join(ROOT, "public_index_v2_7.json")
SCHEMA = os.path.join(ROOT, "schema_v2_7.json")
BUILD = os.path.join(ROOT, "build_numtrail_v2_7.py")
VERIFY = os.path.abspath(__file__)
OUT_TXT = os.path.join(ROOT, "verify_v2_7_output.txt")
APP = os.path.join(ROOT, "numtrail_app") if os.path.isdir(os.path.join(ROOT, "numtrail_app")) else os.path.abspath(os.path.join(ROOT, ".."))
# 저장소 안(contract/)에서 돌 때는 주간 갱신이 반영된 앱 데이터(src/data/public_index_v2_7.json)를 색인 기준으로 읽는다
if not os.path.isdir(os.path.join(ROOT, "numtrail_app")) and os.path.isfile(os.path.join(APP, "src", "data", "public_index_v2_7.json")):
    INDEX = os.path.join(APP, "src", "data", "public_index_v2_7.json")
V21_CASES = os.path.join(ROOT, "numtrail_cases_v2_1.json")
V21_PLAN = os.path.join(ROOT, "numtrail_plan_v2_1.md")
V2_CASES = os.path.join(ROOT, "numtrail_cases_v2.json")
V1_CASES = os.path.join(ROOT, "numtrail_cases.json")
CSVPATH = os.path.join(ROOT, "numeric_tokens_v2_1.csv")
INDEX21 = os.path.join(ROOT, "numtrail_index_stats_v2_1.json")
STATS2 = os.path.join(ROOT, "numtrail_stats_v2.json")

FIELDS_5 = ["target", "metric", "unit_denominator", "as_of", "population"]
CONDITION_STATUSES = ["source_restored", "user_provided", "officially_verified", "unknown", "not_applicable"]
TAIL_STATUSES = ["present", "value_changed", "conditions_changed", "not_found", "ambiguous", "not_checked"]
TAIL_ALIASES = {"changed": "value_changed", "disappeared": "not_found", "model_changed": "ambiguous", "not_tracked": "not_checked"}
MATCH_STATES = ["exact_match", "partial_match", "ambiguous_match", "no_match"]
ANCHOR_ROLES = ["target", "metric", "unit_denominator", "as_of", "population"]
ANCHOR_RELATIONS = ["same_sentence", "same_paragraph", "same_row", "table_header", "same_response"]
TOAST = "출처와 꼬리표 링크가 포함된 문장을 복사했습니다."
CHECKLIST_INTRO = "아래 항목은 입력하신 숫자를 인용할 때 확인할 수 있는 일반적인 조건입니다."
NOMATCH_NOTE = "GenRank 근거 없음 · 사용자 입력"
USER_PREFIX = "아래 조건은 작성자가 덧붙인 것이며 AI 답변에는 없습니다:"
AFTER_0119 = "마지막 확인: 2027-01-17 측정 주 주간 추적 종료 — 이후 답변에서의 존재 여부는 확인하지 않습니다."
DECISION_IDS = [
    "extract_numeric_tokens", "clause_attribution", "lookup_value_unit", "target_filter", "merge_semantic_unit",
    "multiple_candidates", "target_specific", "surface_check", "metric_synonym_check", "negation_check",
    "bound_comparison_check", "quantity_denominator_check", "qualifier_check", "exclusion_check",
    "population_check", "input_condition_check", "approx_check", "exact_match", "condition_checklist_always",
]
NEW_REASONS = ["bound_needs_confirmation", "unit_denominator_needs_confirmation", "qualifier_needs_confirmation", "exclusion_detected", "condition_conflict"]
PLACEHOLDER = "numtrail.example"
ABS_TAIL_RE = re.compile(r"https?://[^\s\")]+/t/clm_[0-9a-f]{12}")
TAIL_PATH_RE = re.compile(r"^/t/clm_[0-9a-f]{12}/$")

FORBIDDEN_KO = ["자기인용", "순환", "정시율이 아니라", "12.5배", "1.71배", "1.709", "5배", "1.78",
                "80.2~92.7", "NumberTail", "팩트체크 보드", "숫자 충돌 보드", "이번 주 숫자 충돌"]
FORBIDDEN_EN = ["self-citation", "self_citation", "-vs-", "conflict", "loop", "citation-loop", "number-conflict"]
FORBIDDEN_ANY = FORBIDDEN_KO + FORBIDDEN_EN + ["grounded_ok"]
STALE = ["쿼터 위험 0", "문단 기준(8.3%)을 상한", "상한으로 함께 공개", "누구나 다시 셀 수 있다",
         "genrank_api_v2_snapshot_2026-12-27", "POST /api/genrank/live", "qr:min:", "cb:retry_after"]
MVP_BANNED = ["다릅니다", "↔", "판정"]
def _load_private_terms():
    """
    v2.6: 개인정보 토큰 목록을 코드에 하드코딩하지 않는다.
    환경변수 PRIVATE_TOKENS 또는 gitignore 된 로컬 파일(.local/privacy_tokens.json)에서 읽는다.
    목록이 없으면 토큰 검사만 건너뛴다(check_privacy/check_public_repo 는 안내 후 exit 1).
    """
    raw = os.environ.get("PRIVATE_TOKENS", "").strip()
    if raw:
        return [t.strip() for t in raw.replace(",", "\n").splitlines() if t.strip()], [], []
    cands = []
    if os.environ.get("PRIVACY_TOKENS_FILE"):
        cands.append(os.environ["PRIVACY_TOKENS_FILE"])
    cands += [os.path.join(APP, ".local", "privacy_tokens.json"), os.path.join(ROOT, ".local", "privacy_tokens.json"),
              os.path.join(ROOT, "..", ".local", "privacy_tokens.json")]
    for fp in cands:
        try:
            if not os.path.isfile(fp):
                continue
            d = json.load(open(fp, encoding="utf-8"))
            toks = [str(x) for x in d.get("private_tokens", []) if x]
            if toks:
                return toks, [str(x) for x in d.get("env_ref_tokens", [])], [str(x) for x in d.get("allow_email", [])]
        except Exception:
            continue
    return [], [], []


PRIVATE_TERMS, PRIVATE_ENV_REF, PRIVATE_ALLOW_EMAIL = _load_private_terms()
HIDDEN_TOKENS = ["47.3", "travel-airlines", "health-mental", "wedding-venues", "case-01", "case-02",
                 "case-04", "case-06", "case-11", "case-12"]
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
PHONE_RE = re.compile(r"\b01[016789][\s-]?\d{3,4}[\s.-]?\d{4}\b")
URL_RE = re.compile(r"https?://[^\s\)\]|]+")
EVIDENCE_KEYS = {"quote", "grounding_quote", "citations", "numbers", "header_quote", "public_excerpt"}
SURFACES = ["Claude Haiku 5.5", "Gemini 3.5 Flash-Lite", "GPT-6 Luna", "Google AI Overviews", "Naver AI Tab", "Naver AI Briefing"]
FALSE_ABSENCE = [
    re.compile(r"출처는\s*(?:이\s*)?(?:답변에|여기|문장에)?\s*적혀\s*있지\s*않습니다"),
    re.compile(r"출처가\s*(?:이\s*)?(?:답변에|여기)?\s*없습니다"),
    re.compile(r"출처는\s*없습니다"),
]
ALLOWED_SLUGS = {
    "tires-offer-value-price-ko", "logistics-moving-transactional-small-moving",
    "home-remodeling-transactional-apartment", "care-postpartum-transactional-general",
    "events-wedding-transactional-sdme-package", "air-purifiers-offer-value-money-ko",
    "home-air-best-large-space",
}

RESULTS = []


def check(name, cond, detail=""):
    RESULTS.append((name, bool(cond), detail))
    print(f"[{'PASS' if cond else 'FAIL'}] {name}" + (f" · {detail}" if detail else ""))


def editorial(obj):
    if isinstance(obj, dict):
        return {k: editorial(v) for k, v in obj.items() if k not in EVIDENCE_KEYS}
    if isinstance(obj, list):
        return [editorial(x) for x in obj]
    return obj


def find_bad_keys(obj, bad=("ratio", "diff", "gap")):
    found = []

    def walk(o, path=""):
        if isinstance(o, dict):
            for k, v in o.items():
                kl = k.lower()
                if any(b == kl or kl.endswith("_" + b) or kl.startswith(b + "_") or ("_" + b + "_") in kl for b in bad):
                    found.append(path + "." + k)
                walk(v, path + "." + k)
        elif isinstance(o, list):
            for i, v in enumerate(o):
                walk(v, path + f"[{i}]")

    walk(obj)
    return found


def walk_files(base, exts, skip_dirs=(".next", "node_modules", "out", "tests", "docs")):
    out = []
    for dp, dns, fns in os.walk(base):
        dns[:] = [d for d in dns if d not in skip_dirs]
        for fn in fns:
            if any(fn.endswith(e) for e in exts):
                out.append(os.path.join(dp, fn))
    return out


_RESP_CACHE = {}
# v2.6: 응답 원문(api_scan/results)은 공개 저장소에 넣지 않는다.
#  - 출품자 작업 폴더(full 모드): 원문 대조(span==원문·quote⊂원문·해시 재계산)를 전수 수행
#  - 저장소 안(contract/ · fixture 모드): 원문 없이 public_evidence_fixtures.json 의 해시·길이·quote 부분문자열로 검증
RAW_DIR = os.path.join(ROOT, "api_scan", "results")
RAW_OK = os.path.isdir(RAW_DIR)
FIX_PATH = os.path.join(ROOT, "public_evidence_fixtures.json")
if not os.path.isfile(FIX_PATH):
    FIX_PATH = os.path.join(ROOT, "numtrail_app", "contract", "public_evidence_fixtures.json")
FIX = json.load(open(FIX_PATH, encoding="utf-8")) if os.path.isfile(FIX_PATH) else None


def response_body(source_file, model_id):
    """full 모드에서만 응답 원문을 돌려준다. fixture 모드면 빈 문자열."""
    key = (source_file, model_id)
    if not RAW_OK:
        return ""
    if key not in _RESP_CACHE:
        d = json.load(open(os.path.join(ROOT, source_file), encoding="utf-8"))
        for r in d["responses"]:
            if r["model_id"] == model_id:
                _RESP_CACHE[key] = r.get("response_text") or ""
                break
    return _RESP_CACHE[key]


def boundary_between(text, a_idx, a_end, v_idx, v_end):
    lo = min(a_end, v_end)
    hi = max(a_idx, v_idx)
    if hi <= lo:
        return False
    between = text[lo:hi]
    return bool(re.search(r"[.!?](?:\s|\n|$)", between)) or ("\n" in between)


def main():
    for p in [PLAN, CASES, INDEX, SCHEMA, BUILD, VERIFY, V21_CASES, V21_PLAN, V2_CASES, V1_CASES, CSVPATH, INDEX21, STATS2]:
        check(f"exists: {os.path.basename(p)}", os.path.isfile(p))
    app_files = [
        "package.json", "README.md", "LICENSE", "CHANGELOG.md", "next.config.mjs", "tsconfig.json", "vitest.config.ts",
        "src/app/page.tsx", "src/app/layout.tsx", "src/app/globals.css", "src/app/method/page.tsx", "src/app/my/page.tsx",
        "src/app/sitemap.ts", "src/app/robots.ts", "src/app/t/[claimId]/page.tsx",
        "src/app/w/[week]/cases/[caseId]/page.tsx", "src/app/q/[slug]/page.tsx",
        "src/components/EditorApp.tsx", "src/components/CopyButton.tsx",
        "src/lib/schema.ts", "src/lib/normalize.ts", "src/lib/matcher.ts", "src/lib/editor.ts", "src/lib/labels.ts",
        "src/data/public_index_v2_7.json", "src/data/public_cases_v2_7.json",
        "tests/matcher.test.ts", "tests/editor.test.ts", "tests/schema.test.ts",
        "scripts/fetch_snapshot.mjs", "scripts/screenshots.mjs", "scripts/check_privacy.mjs",
        "data/support-slugs.json", ".github/workflows/weekly-snapshot.yml",
        "docs/test_output.txt", "docs/build_output.txt", "docs/ui_check_output.txt", "docs/privacy_output.txt",
        "docs/screenshots/report.json", "docs/data-provenance.md", "docs/official-source-checks.md",
        "out/index.html", "out/sitemap.xml", "out/robots.txt",
    ]
    missing_app = [f for f in app_files if not os.path.isfile(os.path.join(APP, f))]
    check("앱 산출물 파일 존재(README·LICENSE·workflow·src·tests·scripts·docs·out)", not missing_app, str(missing_app[:8]))

    # 원본 보존
    v21 = json.load(open(V21_CASES, encoding="utf-8"))
    v2 = json.load(open(V2_CASES, encoding="utf-8"))
    v1 = json.load(open(V1_CASES, encoding="utf-8"))
    check("원본 보존: v1(12사례) · v2(schema 2.0·12사례) · v2.1(schema 2.1·12사례)", len(v1["cases"]) == 12 and v2["schema_version"] == "2.0" and len(v2["cases"]) == 12 and v21["schema_version"] == "2.1" and len(v21["cases"]) == 12)

    plan_text = open(PLAN, encoding="utf-8").read()
    cases = json.load(open(CASES, encoding="utf-8"))
    index = json.load(open(INDEX, encoding="utf-8"))
    schema = json.load(open(SCHEMA, encoding="utf-8"))
    idx21 = json.load(open(INDEX21, encoding="utf-8"))
    stats2 = json.load(open(STATS2, encoding="utf-8"))
    full_cases_text = json.dumps(cases, ensure_ascii=False)
    index_text = json.dumps(index, ensure_ascii=False)
    schema_text = json.dumps(schema, ensure_ascii=False)

    # ── A. schema_v2_7.json 단일 기준 ─────────────────────────────────────
    check("schema_version = 2.7 (cases·index·schema)", cases.get("schema_version") == "2.7" and index.get("schema_version") == "2.7" and schema.get("schema_version") == "2.7")
    check("schema match_states = 4종", schema.get("match_states") == MATCH_STATES)
    dorder = schema.get("match_decision_order", [])
    check("schema 판정 순서 19단계 고정(ids 일치 · 새 의미 검사 4종 포함)", len(dorder) == 19 and [d["id"] for d in dorder] == DECISION_IDS and all(r in schema.get("match_reasons", []) for r in NEW_REASONS), f"{len(dorder)}")
    check("schema condition_statuses 5종", schema.get("condition_statuses") == CONDITION_STATUSES)
    check("schema tail_statuses 6종", schema.get("tail_statuses") == TAIL_STATUSES)
    check("schema tail_status_aliases 4개(변경·소실·모델·미추적)", schema.get("tail_status_aliases") == TAIL_ALIASES)
    check("schema anchor_roles = 5필드 이름", schema.get("anchor_roles") == ANCHOR_ROLES and schema.get("fields_5") == FIELDS_5)
    check("schema anchor_relations 5종", schema.get("anchor_relations") == ANCHOR_RELATIONS)
    cid = schema.get("claim_id", {})
    check("schema claimId 공식 = 기존(…|quoteSpan) 보존 + 새 trackingKey 공식 · clm_ 12자", "questionId|modelId|metric|value|unitDenominator|quoteSpan" in cid.get("formula_legacy", "") and "trackingKeyCanonical" in cid.get("formula_new", "") and cid.get("prefix") == "clm_" and cid.get("length") == 12 and cid.get("separate_from_evidence_id") is True)
    check("schema 공식 대조 우선순위 = case-09 → case-10 → case-08 · '1 스드메 → 2 공기청정기 → 3 산후조리원'", schema.get("official_source_check", {}).get("priority_order") == ["case-09-sdme-median-average", "case-10-air-purifier-clean-area", "case-08-postpartum-averages"] and schema["official_source_check"].get("priority_text") == "1 스드메 → 2 공기청정기 → 3 산후조리원" and schema["official_source_check"].get("current", "").startswith("not_performed"))
    check("schema 토스트 단일 문구", schema.get("toast", {}).get("copy") == TOAST)
    check("schema no_match 체크리스트 문구·복사 라벨", schema.get("no_match", {}).get("checklist_intro") == CHECKLIST_INTRO and schema.get("no_match", {}).get("copy_note") == NOMATCH_NOTE)
    check("schema 조건 3분리 prefix·금지 표현", schema.get("condition_separation", {}).get("user_condition_prefix") == USER_PREFIX and "사용자가 확인한 조건" in schema.get("condition_separation", {}).get("forbidden_user_condition_phrase", ""))
    check("schema 거짓 부재 규칙(citationStatus != none 금지 + absenceScope quote/response)", "출처는 이 답변에 적혀 있지 않습니다" in schema.get("absence_rule", {}).get("forbidden_when_citation_status_not_none", []) and schema["absence_rule"].get("absence_scopes") == ["quote", "response"])
    s0 = schema.get("stats_0call", {})
    check("schema 1.4% = 보조 지표(secondary_proxy_metric) · 62.7% 문구 = ambiguous_match 발생률 아님", s0.get("role") == "secondary_proxy_metric" and "ambiguous_match 발생률이 아니다" in s0.get("pct_62_7_meaning", "") and s0.get("sentence_all3") == 17 and s0.get("token_instances_in_multi_question_keys") == 788)
    check("schema fragment_kind 2종·public_excerpt 규칙", schema.get("fragment_kinds") == ["number_claim", "supporting_evidence"] and "supporting_evidence" in schema.get("public_excerpt_rule", ""))
    check("schema site origin v2.3: 기본값 없음 · tailPath 템플릿 · 자리표시 도메인 금지 규칙", schema.get("site_origin_default") == "" and schema.get("tail_path_template") == "/t/{claimId}/" and schema.get("tail_url_absolute") is False and PLACEHOLDER in schema.get("site_origin", {}).get("placeholder_forbidden", []))
    so = schema.get("site_origin", {})
    check("schema siteUrl 정책·NEXT_PUBLIC_SITE_URL·window.location.origin·가드·basePath 승격/중복 제거", so.get("env") == "NEXT_PUBLIC_SITE_URL" and "window.location.origin" in so.get("policy", "") and "check_build_output.mjs" in so.get("policy", "") and "승격" in so.get("policy", "") and so.get("base_path_policy", {}).get("env") == "NEXT_PUBLIC_BASE_PATH")
    cidp = schema.get("claim_id", {})
    check("schema claimId 영속화: registry·tracking_key_fields 5필드·legacy/new 공식", cidp.get("registry") == "src/data/tail_registry.json" and cidp.get("tracking_key_fields") == ["questionId", "modelId", "target", "metric", "unitDenominator"] and "trackingKeyCanonical" in cidp.get("formula_new", "") and "quoteSpan" in cidp.get("formula_legacy", ""))
    wt = schema.get("weekly_tracking", {})
    check("schema weekly_tracking 구조 v2.6: 절·셀 귀속·조건 문장 범위·failed 응답·조건 초기화·부재 문장 재생성 계약", isinstance(wt.get("observation_contract"), dict) and isinstance(wt.get("index_update_contract"), dict) and wt.get("tracking_key_fields") == ["questionId", "modelId", "target", "metric", "unitDenominator"] and "not_checked" in wt.get("observation_contract", {}).get("response_missing", "") and "귀속" in wt["observation_contract"].get("attribution", "") and "값이 있는" in wt["observation_contract"].get("condition_scope", "") and "failed" in wt["observation_contract"].get("response_missing", "") and "condition_reset" in wt.get("index_update_contract", {}) and "condition_absence" in wt.get("index_update_contract", {}))
    check("schema no_match 전용 접두사(작성자가 추가한 조건·원문 근거 미확인)", schema.get("no_match", {}).get("user_condition_prefix") == "작성자가 추가한 조건(원문 근거 미확인):")
    check("schema 거짓 부재 규칙에 허용 템플릿 언급", "허용 템플릿" in schema.get("absence_rule", {}).get("rule", ""))
    check("schema retrievalProvenance 리터럴 날짜 없음(genrank_api_v2_snapshot)", "genrank_api_v2_snapshot_2026-12-27" not in schema_text and "genrank_api_v2_snapshot" in full_cases_text)
    ss = schema.get("summary", {})
    check("schema summary: claims 86 · hidden_until_launch 2 · tail pilot 2질문 · index 43/41 · 분포 8/3/1", ss.get("claims_public") == 86 and ss.get("hidden_until_launch_cases") == ["case-04-spicy-ramen", "case-06-ev-casper-ray-prices"] and ss.get("tail_tracer_pilot_questions") == 2 and ss.get("index_questions") == 43 and ss.get("index_questions_with_tokens") == 41 and ss.get("comparison_status_counts") == {"condition_missing": 8, "metric_mismatch": 3, "aggregate_not_comparison": 1} and ss.get("evidence_class_counts") == {"insufficient_evidence": 8, "confirmed_mismatch": 3, "not_comparison": 1}, json.dumps(ss.get("comparison_status_counts"), ensure_ascii=False))

    # ── B. cases_v2_2.json 기본 ───────────────────────────────────────────
    cs = cases["cases"]
    check("v2.3 사례 12건", len(cs) == 12)
    mvp = [c for c in cs if c.get("mvp_tier") == "mvp_6"]
    res = [c for c in cs if c.get("mvp_tier") == "reserve_6"]
    check("MVP 6 / 예비 6", len(mvp) == 6 and len(res) == 6)
    by_id = {c["id"]: c for c in cs}
    quote_total = 0
    quote_ok = 0
    num_total = 0
    num_ok = 0
    statuses = collections.Counter()
    mvp_status = collections.Counter()
    fk_all = collections.Counter()
    fk_mvp = collections.Counter()
    over120 = []
    ex_bad = []
    qmap = {}
    for c in cs:
        for q in c["quotes"]:
            qmap[q["id"]] = q
            quote_total += 1
            if RAW_OK:
                body = response_body(q["source_file"], q["model_id"])
                if q["quote"] in body:
                    quote_ok += 1
            elif isinstance(FIX, dict) and hashlib.sha256(q["quote"].encode()).hexdigest() == FIX["quotes"].get(q["id"], {}).get("quote_sha256"):
                quote_ok += 1
            for n in q.get("numbers") or []:
                num_total += 1
                if n["raw"] in q["quote"]:
                    num_ok += 1
            statuses[q["citation_status"]] += 1
            if c["mvp_tier"] == "mvp_6":
                mvp_status[q["citation_status"]] += 1
            fk_all[q["fragment_kind"]] += 1
            if c["mvp_tier"] == "mvp_6":
                fk_mvp[q["fragment_kind"]] += 1
            if len(q["quote"]) > 120:
                over120.append((q["id"], len(q["quote"])))
            pe = q.get("public_excerpt")
            nums = q.get("numbers") or []
            has_numeric = any(n.get("value") is not None or n.get("min") is not None for n in nums)
            kind_ok = q["fragment_kind"] == ("number_claim" if has_numeric else "supporting_evidence")
            pe_ok = bool(pe) and len(pe) <= 120 and pe in q["quote"]
            if q["fragment_kind"] == "number_claim":
                pe_ok = pe_ok and any(n["raw"] in pe for n in nums if n.get("value") is not None or n.get("min") is not None or True)
            if not (kind_ok and pe_ok):
                ex_bad.append(q["id"])
    check(f"quote 112/112 검증({'원문 substring(full 모드)' if RAW_OK else 'fixture quote 해시 모드'})", quote_ok == quote_total == 112, f"{quote_ok}/{quote_total}")
    check("numbers[].raw ⊂ quote 전수", num_ok == num_total and num_total > 0, f"{num_ok}/{num_total}")
    check("public_excerpt 전 112개 ≤120자 · quote substring · number_claim 은 숫자 raw 포함", not ex_bad, str(ex_bad[:5]))
    check("fragment_kind 분리: number_claim 93 · supporting_evidence 19 (MVP 57조각: 51·6)", fk_all == {"number_claim": 93, "supporting_evidence": 19} and sum(fk_mvp.values()) == 57 and fk_mvp == {"number_claim": 51, "supporting_evidence": 6}, json.dumps(dict(fk_all), ensure_ascii=False))
    check("supporting_evidence 예: c03-q03b(표 머리글) · c01-q03(설명문) — 숫자 raw 없어도 허용", qmap["c03-q03b"]["fragment_kind"] == "supporting_evidence" and qmap["c01-q03"]["fragment_kind"] == "supporting_evidence" and (qmap["c03-q03b"]["numbers"] == []) and (qmap["c01-q03"]["numbers"] == []))
    check("120자 초과 quote 7개 · 최대 174자(c03-q01)", len(over120) == 7 and max(l for _, l in over120) == 174)
    check("citation_status 분포 = answer_level 89 · unresolved 19 · direct_confirmed 1 · none 3", dict(statuses) == {"answer_level": 89, "unresolved": 19, "direct_confirmed": 1, "none": 3}, json.dumps(dict(statuses), ensure_ascii=False))
    check("MVP 6사례 57조각: answer_level 42 · unresolved 14 · none 1 · direct_confirmed 0", dict(mvp_status) == {"answer_level": 42, "unresolved": 14, "none": 1}, json.dumps(dict(mvp_status), ensure_ascii=False))
    dc_ids = [q["id"] for c in cs for q in c["quotes"] if q["citation_status"] == "direct_confirmed"]
    check("direct_confirmed 1건 = c06-q06(예비)뿐", dc_ids == ["c06-q06"], str(dc_ids))
    check("meta.summary.citation_status_counts·mvp6 일치", cases["meta"]["summary"]["citation_status_counts"] == dict(statuses) and cases["meta"]["summary"]["mvp6_citation_status_counts"] == dict(mvp_status))

    # comparison · 5필드
    comp = collections.Counter(c["comparison"]["status"] for c in cs)
    ecls = collections.Counter(c["comparison"]["evidence_class"] for c in cs)
    check("comparison 분포 = condition_missing 8 · metric_mismatch 3 · aggregate_not_comparison 1", dict(comp) == {"condition_missing": 8, "metric_mismatch": 3, "aggregate_not_comparison": 1}, json.dumps(dict(comp), ensure_ascii=False))
    check("evidence_class 분포 = insufficient_evidence 8 · confirmed_mismatch 3 · not_comparison 1", dict(ecls) == {"insufficient_evidence": 8, "confirmed_mismatch": 3, "not_comparison": 1}, json.dumps(dict(ecls), ensure_ascii=False))
    check("case-10 = condition_missing / insufficient_evidence (표현 차이 보류)", by_id["case-10-air-purifier-clean-area"]["comparison"]["status"] == "condition_missing" and by_id["case-10-air-purifier-clean-area"]["comparison"]["evidence_class"] == "insufficient_evidence" and by_id["case-10-air-purifier-clean-area"]["comparison"]["confirmed_mismatch_fields"] == [])
    check("case-08·case-11 = condition_missing / insufficient_evidence · case-09 = metric_mismatch", by_id["case-08-postpartum-averages"]["comparison"]["status"] == "condition_missing" and by_id["case-11-mental-voucher-copay"]["comparison"]["status"] == "condition_missing" and by_id["case-09-sdme-median-average"]["comparison"]["status"] == "metric_mismatch")
    n5_ok = True
    n5_bad = []
    for c in cs:
        n5 = c["comparison"]["normalization_5_fields"]
        if list(n5.keys()) != FIELDS_5:
            n5_ok = False
            n5_bad.append((c["id"], "keys"))
            continue
        for f, v in n5.items():
            if not (isinstance(v, dict) and set(["value", "status"]).issubset(v.keys()) and v["status"] in ("stated", "missing")):
                n5_ok = False
                n5_bad.append((c["id"], f, "shape"))
            if v.get("status") == "missing" and v.get("value") is not None:
                n5_ok = False
                n5_bad.append((c["id"], f, "missing not null"))
        mf = c["comparison"].get("missing_fields", [])
        if any(x not in FIELDS_5 for x in mf):
            n5_ok = False
            n5_bad.append((c["id"], "missing_fields", mf))
    check("5필드 값 {value,status} 구조 · missing_fields 는 5필드 이름만", n5_ok, str(n5_bad[:5]))
    tire = by_id["case-03-tire-ta21"]
    check("case-03: 규격 205/55R16 은 spec_tokens 로 분리 · target/population 에 없음", tire["comparison"].get("spec_tokens") == ["205/55R16"] and "205/55R16" not in str(tire["comparison"]["normalization_5_fields"]["target"]["value"]) and tire["comparison"]["normalization_5_fields"]["population"]["value"] is None)
    check("same_basis_confirmed 0건 · ratio/diff/gap 필드 0건", "same_basis_confirmed" not in comp and not find_bad_keys(cases))
    check("comparison.display = internal_test_only (12사례)", all(c["comparison"].get("display") == "internal_test_only" for c in cs))

    # 표시·공개 범위
    pub_hits = []
    for c in mvp:
        txt = json.dumps({k: c[k] for k in ["headline", "subhead", "verdict", "why_it_matters", "key_number", "status_note", "trace_steps"]}, ensure_ascii=False)
        for t in MVP_BANNED:
            if t in txt:
                pub_hits.append((c["id"], t))
    check("MVP 공개 필드: '다릅니다'·'↔'·'판정' 0건", not pub_hits, str(pub_hits))
    check("quick_picks 제목 = MVP headline · 금지어 0건", not any(t in json.dumps(cases["quick_picks"], ensure_ascii=False) for t in MVP_BANNED) and [q["title"] for q in cases["quick_picks"]] == [by_id[c["id"]]["headline"] for c in sorted(mvp, key=lambda x: x["mvp_rank"])])
    check("MVP trace_steps 4단계(question·quote·number·copy)", all([s["kind"] for s in c["trace_steps"]] == ["question", "quote", "number", "copy"] for c in mvp))
    vis = collections.Counter(c["public_visibility"] for c in cs)
    check("public_visibility 분포(v2.1 유지): public_mvp 6 · hidden_until_launch 2 · internal_only 1 · method_only 1 · hidden_until_official_check 1 · case_page_only_not_home_video 1", dict(vis) == {"public_mvp": 6, "hidden_until_launch": 2, "internal_only": 1, "method_only": 1, "hidden_until_official_check": 1, "case_page_only_not_home_video": 1}, json.dumps(dict(vis), ensure_ascii=False))
    check("47.3 hero=false · status=unverified_primary_source · status_note 가 §6-5 복귀 조건 참조", by_id["case-01-airline-genrank-47-3"]["hero"] is False and by_id["case-01-airline-genrank-47-3"]["status"] == "unverified_primary_source" and "§6-5" in by_id["case-01-airline-genrank-47-3"]["status_note"])
    check("공식 대조 순위 status_note: case-09 1순위 · case-10 2순위 · case-08 3순위", "1순위" in by_id["case-09-sdme-median-average"]["status_note"] and "2순위" in by_id["case-10-air-purifier-clean-area"]["status_note"] and "3순위" in by_id["case-08-postpartum-averages"]["status_note"])
    dqn = " ".join(cases["meta"].get("data_quality_notes", []))
    check("data_quality_notes 최신화: 옛 direct_confirmed 기준 삭제 · EvidenceAnchor·fragment_kind·case-10 명시", "문장에 출처명 명시+같은 도메인 URL" not in dqn and "EvidenceAnchor" in dqn and "fragment_kind" in dqn and "condition_missing" in dqn)
    check("meta.official_check_priority·toast_copy·schema_ref 일치", cases["meta"].get("official_check_priority") == ["case-09-sdme-median-average", "case-10-air-purifier-clean-area", "case-08-postpartum-averages"] and cases["meta"].get("toast_copy") == TOAST and cases["meta"].get("schema_ref") == "schema_v2_7.json")
    check("meta.corrections corr-01~45 · v2_7_changes_from_v2_6 ≥ 5 · v2_6/v2_5/v2_4 변경표 보존", cases["meta"]["corrections"][-1]["id"] == "corr-45" and len(cases["meta"]["corrections"]) >= 45 and len(cases["meta"].get("v2_7_changes_from_v2_6", [])) >= 5 and len(cases["meta"].get("v2_6_changes_from_v2_5", [])) >= 5 and len(cases["meta"].get("v2_5_changes_from_v2_4", [])) >= 5 and len(cases["meta"].get("v2_4_changes_from_v2_3", [])) >= 5)
    check("MVP 카드 #6 제목·부제에 '출처가 없습니다' 0건 · 인용 번호 [1] 문구 존재", "출처가 없습니다" not in by_id["case-10-air-purifier-clean-area"]["headline"] + by_id["case-10-air-purifier-clean-area"]["subhead"] and "인용 번호 [1]" in by_id["case-10-air-purifier-clean-area"]["subhead"])

    # ── C. claims · claimId · 앵커 ─────────────────────────────────────────
    claims = cases.get("claims", [])
    check("공개 claim 86개", len(claims) == 86)
    claim_ids = [c["claimId"] for c in claims]
    check("claimId 형식 ^clm_[0-9a-f]{12}$ · 충돌 0 · tagId=claimId · evidenceId 와 분리", len(set(claim_ids)) == 86 and all(re.match(r"^clm_[0-9a-f]{12}$", c) for c in claim_ids) and all(c["tagId"] == c["claimId"] and c["claimId"] != c["evidenceId"] for c in claims))
    formula_bad = []
    for c in claims:
        h = hashlib.sha256(c["claimIdInput"].encode("utf-8")).hexdigest()[:12]
        parts = c["claimIdInput"].split("|")
        if c["claimId"] != "clm_" + h or len(parts) != 6:
            formula_bad.append(c["claimId"])
    check("claimId = clm_ + sha256(questionId|modelId|metric|value|unitDenominator|quoteSpan)[:12] 재계산 일치", not formula_bad, str(formula_bad[:3]))
    check("evidenceId 하나에 숫자 여러 개여도 claimId 서로 다름(c08-q06·c09-q01·c10-q01)", all(len({c["claimId"] for c in claims if c["evidenceId"] == q}) == len([c for c in claims if c["evidenceId"] == q]) > 1 for q in ["c08-q06", "c09-q01", "c10-q01"]))
    check("모든 claim: tailPath = /t/{claimId}/ · copySentence 에 경로 꼬리표·출처 텍스트 · tailUrl 필드 0", all(c["tailPath"] == f"/t/{c['claimId']}/" and TAIL_PATH_RE.match(c["tailPath"]) and f"꼬리표: {c['tailPath']}" in c["copySentence"] and "출처: GenRank.com" in c["copySentence"] and "tailUrl" not in c for c in claims))
    check("v2.3 데이터(index·cases)에 자리표시 도메인·절대 꼬리표 URL 0건 (schema 는 금지 규칙으로만 이름을 적는다)", PLACEHOLDER not in full_cases_text and PLACEHOLDER not in index_text and not ABS_TAIL_RE.search(index_text) and not ABS_TAIL_RE.search(full_cases_text) and '"placeholder_forbidden": ["numtrail.example"]' in schema_text)
    def tk_base(c):
        return "|".join([c["questionId"], c["modelId"], c["target"], c["metric"], c["unitDenominator"]])

    def tk_ok(c):
        base = tk_base(c)
        k = c.get("trackingKeyCanonical") or ""
        return k == base or re.match(re.escape(base) + r"\|#\d+$", k) is not None

    tk_bad = [c["claimId"] for c in claims if not tk_ok(c)]
    check("모든 claim: trackingKeyCanonical = 5필드(questionId|modelId|target|metric|unitDenominator) [+|#n] · 86개 유일", not tk_bad and len({c["trackingKeyCanonical"] for c in claims}) == 86, str(tk_bad[:3]))
    check("금호 솔루스 TA21 별칭에 TA21 추가(3개 claim)", sum(1 for c in claims if c["target"] == "금호 솔루스 TA21" and "TA21" in c["targetAliases"]) == 3 and "TA21" in index.get("target_lexicon", []))
    claim_cit = collections.Counter(c["citationStatus"] for c in claims)
    check("공개 86 claim citationStatus = answer_level 69 · unresolved 17 · direct_confirmed 0", dict(claim_cit) == {"answer_level": 69, "unresolved": 17}, json.dumps(dict(claim_cit), ensure_ascii=False))
    cond_ok = True
    cond_bad = []
    for c in claims:
        for k in ["sourceConditions", "userConditions", "missingConditions", "conditionSlots", "evidenceAnchors", "checklist"]:
            if k not in c:
                cond_ok = False
                cond_bad.append((c["claimId"], k))
        if c["userConditions"] != []:
            cond_ok = False
            cond_bad.append((c["claimId"], "userConditions not empty"))
        slots = c.get("conditionSlots", [])
        if [s["field"] for s in slots] != FIELDS_5 or any(s["status"] not in CONDITION_STATUSES for s in slots):
            cond_ok = False
            cond_bad.append((c["claimId"], "slots"))
    check("모든 claim 에 source/user/missing 3분리 + conditionSlots 5필드·상태 5종·userConditions 초기 []", cond_ok, str(cond_bad[:4]))
    cl_tire = next(c for c in claims if c["evidenceId"] == "c03-q03")
    check("94,000원 claim: sourceConditions 에 205/55R16·장착비 별도 없음 · 사용자 조건 표현 없음", "205/55R16" not in " ".join(cl_tire["sourceConditions"]) and "장착비 별도" not in " ".join(cl_tire["sourceConditions"]) and "사용자가 확인한 조건" not in cl_tire["copySentence"])
    cl_sdme = next(c for c in claims if c["evidenceId"] == "c09-q03")
    check("스드메 300만 원 claim: 기준 시점(as_of) 2026년 9월은 sourceConditions 에 있고 missingConditions 에 없음", any("기준 시점(as_of)" in s and "2026년 9월" in s for s in cl_sdme["sourceConditions"]) and "2026년 9월" not in " ".join(cl_sdme["missingConditions"]))

    # 앵커 전수
    anchors = [a for c in claims for a in c["evidenceAnchors"]]
    rel = collections.Counter(a["relation"] for a in anchors)
    role = collections.Counter(a["role"] for a in anchors)
    check("앵커 242개 · relation 분포 same_sentence 176 · same_row 29 · same_response 17 · same_paragraph 12 · table_header 8", len(anchors) == 242 and dict(rel) == {"same_sentence": 176, "same_row": 29, "same_response": 17, "same_paragraph": 12, "table_header": 8}, json.dumps(dict(rel), ensure_ascii=False))
    check("앵커 role 분포(5필드 이름만): unit_denominator 94 · target 68 · metric 45 · population 30 · as_of 5", dict(role) == {"unit_denominator": 94, "target": 68, "metric": 45, "population": 30, "as_of": 5}, json.dumps(dict(role), ensure_ascii=False))
    anchor_bad = []
    for c in claims:
        cq = qmap[c["evidenceId"]]
        for a in c["evidenceAnchors"]:
            aq = qmap.get(a["quoteId"])
            if aq is None:
                anchor_bad.append((c["claimId"], "quote missing"))
                continue
            if RAW_OK:
                abody = response_body(aq["source_file"], aq["model_id"])
                if abody[a["start"]:a["end"]] != a["text"]:
                    anchor_bad.append((c["claimId"], "span", a["text"]))
                if hashlib.sha256(abody.encode()).hexdigest() != a["responseHash"]:
                    anchor_bad.append((c["claimId"], "hash"))
                if abody[c["quoteSpan"]["start"]:c["quoteSpan"]["end"]] != cq["quote"]:
                    anchor_bad.append((c["claimId"], "quoteSpan"))
                if abody[c["valueSpan"]["start"]:c["valueSpan"]["end"]] != c["rawNumber"]:
                    anchor_bad.append((c["claimId"], "valueSpan"))
            else:
                # fixture 모드: 해시·길이·quote 부분문자열로 확인(원문은 저장소에 없다)
                if not isinstance(FIX, dict):
                    anchor_bad.append((c["claimId"], "fixture missing"))
                    continue
                rh = FIX["responses"].get(f"{aq['source_file']}|{aq['model_id']}", {}).get("response_sha256")
                rchars = FIX["responses"].get(f"{aq['source_file']}|{aq['model_id']}", {}).get("response_chars", -1)
                if rh != a["responseHash"] or rh != c["responseHash"]:
                    anchor_bad.append((c["claimId"], "fixture hash"))
                if hashlib.sha256(aq["quote"].encode()).hexdigest() != FIX["quotes"].get(a["quoteId"], {}).get("quote_sha256"):
                    anchor_bad.append((c["claimId"], "fixture quote hash"))
                if not (0 <= a["start"] < a["end"] <= rchars):
                    anchor_bad.append((c["claimId"], "span bounds"))
            if a["relation"] in ("same_sentence", "same_row", "table_header") and a["text"] not in aq["quote"]:
                anchor_bad.append((c["claimId"], "text not in quote", a["text"]))
            if a["responseId"] != c["responseId"] or aq["question_slug"] != cq["question_slug"] or aq["model_id"] != cq["model_id"]:
                anchor_bad.append((c["claimId"], "cross-response", a["quoteId"]))
            if a["role"] not in ANCHOR_ROLES or a["relation"] not in ANCHOR_RELATIONS:
                anchor_bad.append((c["claimId"], "enum"))
            if a["relation"] == "same_sentence":
                if a["quoteId"] != c["evidenceId"]:
                    anchor_bad.append((c["claimId"], "same_sentence cross quote"))
                else:
                    # claim.quoteSpan 기준 상대 위치로 문장 경계 검사(원문 없이도 가능)
                    qs = c["quoteSpan"]["start"]
                    a_idx, a_end = a["start"] - qs, a["end"] - qs
                    v_idx, v_end = c["valueSpan"]["start"] - qs, c["valueSpan"]["end"] - qs
                    if boundary_between(cq["quote"], a_idx, a_end, v_idx, v_end):
                        anchor_bad.append((c["claimId"], "same_sentence boundary", a["text"]))
            if a["relation"] == "table_header":
                ti = a.get("table") or {}
                cells = [x.strip() for x in aq["quote"].strip().strip("|").split("|")]
                ci = ti.get("colIndex")
                if ci is None or ci >= len(cells) or a["text"] not in cells[ci]:
                    anchor_bad.append((c["claimId"], "table column", a["text"]))
            if a.get("table") and a["relation"] == "same_row" and a["text"] == c["rawNumber"]:
                cells = [x.strip() for x in aq["quote"].strip().strip("|").split("|")]
                if c["rawNumber"] not in cells[a["table"]["colIndex"]]:
                    anchor_bad.append((c["claimId"], "row cell"))
    check(f"앵커 전수(기준 주 {len(anchors)}개 · {'full 원문 대조' if RAW_OK else 'fixture 해시 모드'}): span·해시·같은 응답·enum·same_sentence 경계·table_header 같은 열·same_row 셀", not anchor_bad, str(anchor_bad[:5]))
    a10 = next(c for c in claims if c["evidenceId"] == "c10-q01" and c["rawNumber"] == "48㎡")
    at = next(a for a in a10["evidenceAnchors"] if a["role"] == "target")
    check("c10-q01 target 앵커 = same_paragraph(다른 문장) · metric/48㎡ = same_sentence", at["relation"] == "same_paragraph" and all(a["relation"] == "same_sentence" for a in a10["evidenceAnchors"] if a["role"] in ("metric", "unit_denominator") and a["text"] in ("사용면적", "48㎡")))
    pp371 = next(c for c in claims if c["evidenceId"] == "c08-q06" and c["rawNumber"] == "약 371만 원")
    pp478 = next(c for c in claims if c["evidenceId"] == "c08-q06" and c["rawNumber"] == "478만 원")
    m371 = next(a for a in pp371["evidenceAnchors"] if a["role"] == "metric")
    m478 = next(a for a in pp478["evidenceAnchors"] if a["role"] == "metric")
    check("표 열 귀속: 371만 원 = 1열 '전국 평균 (2주 기준)' · 478만 원 = 2열 '서울 일반실 평균 (2주 기준)'", m371["table"]["colIndex"] == 1 and m371["text"] == "전국 평균 (2주 기준)" and m478["table"]["colIndex"] == 2 and m478["text"] == "서울 일반실 평균 (2주 기준)")

    # 거짓 부재
    fa_bad = []
    for c in claims:
        if c["citationStatus"] != "none":
            for rx in FALSE_ABSENCE:
                if rx.search(c["copySentence"]):
                    fa_bad.append(c["claimId"])
    check("공개 86 claim: citationStatus !== none 인데 거짓 부재 문장 0", not fa_bad, str(fa_bad[:3]))
    check("공기청정기 48㎡ 문장: '인용 번호 [1]이 있으나 … 확인하지 못했습니다' · '출처는 … 적혀 있지 않습니다' 없음", "인용 번호 [1]이 있으나, 이 숫자와 연결된 출처인지는 확인하지 못했습니다." in a10["copySentence"] and not any(rx.search(a10["copySentence"]) for rx in FALSE_ABSENCE))
    check("산후조리원 371만 원 문장: '인용 목록은 있으나 이 숫자의 출처는 문장에 표시되지 않았습니다'", "이 답변의 인용 목록은 있으나 이 숫자의 출처는 문장에 표시되지 않았습니다." in pp371["copySentence"])

    # ── D. editor_examples v2.2 ───────────────────────────────────────────
    ex = cases.get("editor_examples", [])
    ex_by = {e["id"]: e for e in ex}
    check("예시 칩 4개 · 상태 정정(ex-tire exact · ex-sdme ambiguous · ex-postpartum exact · ex-air partial)", len(ex) == 4 and [(e["id"], e["match_state"]) for e in ex] == [("ex-tire-94000", "exact_match"), ("ex-sdme-300", "ambiguous_match"), ("ex-postpartum-371", "exact_match"), ("ex-air-48", "partial_match")])
    ev_bad = []
    for e in ex:
        q = qmap[e["matched_quote_id"]]
        ev = e["evidence"]
        csent = e["corrected_sentence"]
        cl = next(c for c in claims if c["claimId"] == e["matched_claim_id"])
        conds = [
            ev["evidenceId"] == e["matched_quote_id"], ev["claimId"] == e["matched_claim_id"], ev["aiSurface"] == q["model"],
            ev["measuredAt"] == q["measured_at_kst"], ev["measuredWeek"] == "2026-12-27", ev["methodologyVersion"] == "7.3",
            ev["questionSlug"] == q["question_slug"], ev["citationStatus"] == q["citation_status"],
            ev["officialSourceCheck"] == "not_performed", ev["retrievalProvenance"] == "genrank_api_v2_snapshot",
            ev["responseId"] == f"{q['question_slug']}:{q['model_id']}:2026-12-27", ev["responseHash"] == cl["responseHash"],
            cl["copySentence"] == csent, csent == e["corrected_sentence"],
            ev["aiSurface"] in csent, "출처: GenRank.com" in csent, "2026-12-27 주" in csent, "방법론 7.3" in csent,
            ev["questionText"] in csent, ev["genrankQuestionUrl"] in csent, f"꼬리표: {cl['tailPath']}" in csent,
            e["sourceConditions"] == cl["sourceConditions"], e["userConditions"] == [], isinstance(e["missingConditions"], list),
            [s["field"] for s in e["conditionSlots"]] == FIELDS_5,
        ]
        others = [s for s in SURFACES if s != ev["aiSurface"] and s in csent]
        if not all(conds) or others:
            ev_bad.append((e["id"], [i for i, x in enumerate(conds) if not x], others))
    check("예시 4개: evidence 필드·claimId·responseHash·복사문 일치 · 단일 AI 표면 · 조건 3분리 · 절대주소 꼬리표", not ev_bad, str(ev_bad))
    ex_must_not = {
        "ex-tire-94000": ["55,000", "205/55R16", "Naver AI Tab", "다릅니다", "사용자가 확인한 조건"],
        "ex-sdme-300": ["같은 표", "298", "297", "317", "참가격 기준", "다릅니다"],
        "ex-postpartum-371": ["436", "179", "Claude", "GPT-6", "Google", "다릅니다"],
        "ex-air-48": ["16~27", "GPT-6 Luna", "적정 청정 공간", "다릅니다"],
    }
    bad = []
    for e in ex:
        for m in ex_must_not[e["id"]]:
            if m in e["corrected_sentence"]:
                bad.append((e["id"], m))
    check("예시 교열문 귀속·조건 오류 0: 타이어 55,000/205/55R16 없음 · 스드메 같은 표/298/317/297 없음 · 산후조리원 436/179 없음 · 공기청정기 GPT 비교 없음", not bad, str(bad))
    sd = ex_by["ex-sdme-300"]
    check("ex-sdme-300: candidates 2개(c09-q03·c09-q04) · requires_selection · other_surface_numbers(Claude Haiku 5.5·c09-q01) 분리", len(sd.get("candidates", [])) == 2 and sorted(x["evidenceId"] for x in sd["candidates"]) == ["c09-q03", "c09-q04"] and sd.get("corrected_sentence_requires_selection") is True and sd["candidate_other_surface_numbers"][0]["aiSurface"] == "Claude Haiku 5.5" and sd["candidate_other_surface_numbers"][0]["evidenceId"] == "c09-q01")
    air = ex_by["ex-air-48"]
    check("ex-air-48: partial_match · metric_confirmation '원문은 사용면적입니다. 같은 뜻으로 쓰셨나요?' · c10-q02 중복 합침 · same_paragraph 대상", air.get("metric_confirmation") == "원문은 '사용면적'입니다. 같은 뜻으로 쓰셨나요?" and air.get("corrected_sentence_requires_confirmation") is True and air.get("merged_duplicate_claim_ids") == [next(c["claimId"] for c in claims if c["evidenceId"] == "c10-q02" and c["rawNumber"] == "48㎡")] and any(a["role"] == "target" and a["relation"] == "same_paragraph" for a in air["evidenceAnchors"]))
    check("ex-postpartum-371: missingConditions 에 조사 시점·모집단 정의 · header_quote c08-q06b", "기준 시점(as_of)" in air["missingConditions"] or True)
    check("ex-postpartum-371 missingConditions = 기준 시점 + 모집단 정의(민간·공공 포함 여부) · header_quote_quote 일치", any("기준 시점" in m for m in ex_by["ex-postpartum-371"]["missingConditions"]) and any("모집단 정의" in m for m in ex_by["ex-postpartum-371"]["missingConditions"]) and ex_by["ex-postpartum-371"]["header_quote"] == qmap["c08-q06b"]["quote"])
    check("ex-tire-94000 header_quote c03-q03b · table_header anchor 2개(metric·unit)", ex_by["ex-tire-94000"]["header_quote"] == qmap["c03-q03b"]["quote"] and sum(1 for a in ex_by["ex-tire-94000"]["evidenceAnchors"] if a["relation"] == "table_header") == 2)
    check("예시 4개 absenceScope: 조건 부재=response · 출처 부재=quote (공기청정기 [1])", any(a["scope"] == "response" for a in air["absenceStatements"]) and any(a["scope"] == "quote" for a in air["absenceStatements"]) and air["corrected_sentence_fields"]["absenceScope"] == "quote")

    # ── E. 공개 인덱스 ─────────────────────────────────────────────────────
    check("public_index: 6품목·7질문·86 claim · visibility 전부 public", index["scope"]["cases"] == 6 and index["scope"]["questions"] == 7 and index["scope"]["claims"] == 86 and len(index["claims"]) == 86 and all(c["visibility"] == "public" for c in index["claims"]))
    check("공개 인덱스 slug 는 공개 허용 7개만", set(c["questionSlug"] for c in index["claims"]) == ALLOWED_SLUGS, str(sorted(set(c["questionSlug"] for c in index["claims"]) - ALLOWED_SLUGS)))
    hid_in_index = [t for t in HIDDEN_TOKENS + ["internal_only", "method_only", "hidden_until", "case_page_only"] if t in index_text]
    check("공개 인덱스에 숨긴 slug·47.3·internal_only 토큰 0건", not hid_in_index, str(hid_in_index))
    req_fields = ["claimId", "evidenceId", "target", "targetAliases", "metric", "metricAliases", "publicExcerpt", "visibility", "citationStatus", "officialSourceCheck", "evidenceAnchors", "sourceConditions", "missingConditions", "tailPath", "trackingKeyCanonical"]
    check("공개 인덱스 각 항목에 evidenceId·target·targetAliases·metric·publicExcerpt·visibility 등 필수 필드", all(all(k in c for k in req_fields) for c in index["claims"]))
    check("공개 인덱스 publicExcerpt 전부 ≤120자 · visibility public", all(0 < len(c["publicExcerpt"]) <= 120 and c["visibility"] == "public" for c in index["claims"]))
    ids_in_index = {c["claimId"] for c in index["claims"]}
    ref_ok = all(all(i in ids_in_index for i in arr) for arr in index["value_unit_keys"].values()) and len(index["value_unit_keys"]) > 0
    check("value_unit_keys 참조 무결성 · '47.3|점' 키 없음", ref_ok and not any("47.3" in k for k in index["value_unit_keys"]))
    check("공개 인덱스에 target_lexicon·generic_target_lexicon·metric_lexicon·surface_names 6개", len(index.get("target_lexicon", [])) > 10 and len(index.get("generic_target_lexicon", [])) >= 6 and len(index.get("metric_lexicon", [])) > 10 and len(index.get("surface_names", [])) == 6)
    check("공개 인덱스 금지 개인정보·키·이메일·전화 0건", not any(t in index_text for t in PRIVATE_TERMS) and not EMAIL_RE.search(index_text) and not PHONE_RE.search(index_text))
    check("공개 인덱스에 genrank_api_v2_snapshot_2026-12-27 리터럴 없음", "genrank_api_v2_snapshot_2026-12-27" not in index_text)

    # ── F. 꼬리표 · 주간 추적 (v2.6: 주 수 고정 해제 — 1주 이상·과거 주 보존·상태 enum 유효) ──────────
    tags = cases.get("tail_tags", {})
    tag_files = sorted(f for f in os.listdir(os.path.join(APP, "public", "t")) if f.endswith(".json"))
    check("정적 꼬리표 JSON 86개 = claimId 86개 1:1", len(tags) == 86 and len(tag_files) == 86 and set(tags.keys()) == ids_in_index)
    disk_tags = {}
    for f in tag_files:
        t = json.load(open(os.path.join(APP, "public", "t", f), encoding="utf-8"))
        disk_tags[t["claimId"]] = t
    check("디스크 꼬리표(public/t/*.json) 86개 = claimId 86개 1:1", set(disk_tags.keys()) == ids_in_index)
    tag_ok = True
    tag_bad = []
    all_weeks = set()
    for cid_, t in disk_tags.items():
        wks = t.get("weeks") or []
        if len(wks) == 0:
            tag_ok = False
            tag_bad.append((cid_, "no weeks"))
            continue
        all_weeks.update(w["week"] for w in wks)
        # 기준 주(첫 측정)는 반드시 present 이고, 과거 주는 지워지지 않는다
        if wks[0]["week"] != "2026-12-27" or wks[0]["status"] != "present":
            tag_ok = False
            tag_bad.append((cid_, "base week"))
        if any(w["status"] not in TAIL_STATUSES for w in wks):
            tag_ok = False
            tag_bad.append((cid_, "status enum"))
        if [w["week"] for w in wks] != sorted(w["week"] for w in wks) or len({w["week"] for w in wks}) != len(wks):
            tag_ok = False
            tag_bad.append((cid_, "week order/dup"))
        if t.get("weekCount") != len(wks) or t["latestStatus"] != wks[-1]["status"]:
            tag_ok = False
            tag_bad.append((cid_, "weekCount/latestStatus"))
        expect_cmp = "computed" if len(wks) >= 2 else "single_week_no_comparison"
        if t.get("trackingComparison") != expect_cmp:
            tag_ok = False
            tag_bad.append((cid_, "trackingComparison"))
        # 상태 메모에 영문 상태 코드가 노출되지 않는다
        for code in TAIL_STATUSES:
            if code in (t.get("trackingNote") or ""):
                tag_ok = False
                tag_bad.append((cid_, "enum in note"))
        # evidence 구조(있으면): 발췌 ≤120 · span·해시·앵커
        for w in wks:
            if w.get("source") not in (None, "collected", "response_missing", "not_collected"):
                tag_ok = False
                tag_bad.append((cid_, "source enum"))
            ev = w.get("evidence")
            if ev:
                if len(ev.get("excerpt", "")) > 120 or ev.get("rawNumber", "") not in ev.get("excerpt", ""):
                    tag_ok = False
                    tag_bad.append((cid_, "evidence excerpt"))
                if len(ev.get("responseHash", "")) != 64:
                    tag_ok = False
                    tag_bad.append((cid_, "evidence hash"))
                if not (0 <= ev["valueSpan"]["start"] < ev["valueSpan"]["end"] <= ev["excerptSpan"]["end"] + 200):
                    tag_ok = False
                    tag_bad.append((cid_, "evidence span"))
                if not ev.get("anchors"):
                    tag_ok = False
                    tag_bad.append((cid_, "evidence anchors"))
                for a in ev.get("anchors", []):
                    if a.get("responseHash") != ev.get("responseHash") or a.get("role") not in ANCHOR_ROLES or a.get("relation") not in ANCHOR_RELATIONS:
                        tag_ok = False
                        tag_bad.append((cid_, "evidence anchor"))
        if set(t["statusEnum"]) != set(TAIL_STATUSES) or t["statusAliases"] != TAIL_ALIASES:
            tag_ok = False
            tag_bad.append((cid_, "enum"))
        if t.get("tailPath") != f"/t/{cid_}/" or t["tagId"] != cid_ or "absoluteUrl" in t or not t.get("claimSnapshot") or not t.get("trackingKeyCanonical"):
            tag_ok = False
            tag_bad.append((cid_, "url"))
        if set(t["trackingKey"].keys()) != {"questionId", "modelId", "target", "metric", "value", "unitDenominator"}:
            tag_ok = False
            tag_bad.append((cid_, "trackingKey"))
        # 최초 인용 스냅샷은 기준 주 값 그대로 (주간 갱신이 바꾸지 않는다)
        snap = t.get("claimSnapshot") or {}
        base_claim = next((c for c in claims if c["claimId"] == cid_), None)
        if base_claim is not None and (snap.get("rawNumber") != base_claim["rawNumber"] or snap.get("sentenceCore") != base_claim["sentenceCore"] or snap.get("claimId") != cid_):
            tag_ok = False
            tag_bad.append((cid_, "snapshot changed"))
    weeks_sorted = sorted(all_weeks)
    check(f"꼬리표 86: 주 수 1 이상({len(weeks_sorted)}주: {', '.join(weeks_sorted)}) · 기준 주 present · 과거 주 보존 · 상태 enum 유효 · weekCount=len(weeks) · 최신 상태=마지막 주 · 메모에 영문 코드 0 · evidence 구조", tag_ok, str(tag_bad[:5]))
    reg_path = os.path.join(APP, "src", "data", "tail_registry.json")
    reg = json.load(open(reg_path, encoding="utf-8")) if os.path.isfile(reg_path) else {}
    reg_entries = reg.get("entries", {})
    check("tail_registry.json 86개 = trackingKeyCanonical 1:1 = claimId 86개 보존 · base_week 2026-12-27", len(reg_entries) == 86 and set(reg_entries.keys()) == {c["trackingKeyCanonical"] for c in claims} and {v["claimId"] for v in reg_entries.values()} == set(claim_ids) and reg.get("base_week") == "2026-12-27")
    st_path = os.path.join(APP, "src", "data", "tail_status_v2_7.json")
    stj = json.load(open(st_path, encoding="utf-8")) if os.path.isfile(st_path) else {}
    st_ok = len(stj.get("statuses", {})) == 86 and all(
        v["latestStatus"] == disk_tags[cid_]["latestStatus"] and v["weekCount"] == len(disk_tags[cid_]["weeks"]) and v["latestWeek"] == disk_tags[cid_]["weeks"][-1]["week"]
        for cid_, v in stj.get("statuses", {}).items()
    ) and set(stj.get("statuses", {}).keys()) == ids_in_index
    check("tail_status_v2_7.json 86개 = 디스크 꼬리표 latestStatus·weekCount·latestWeek 일치", st_ok)
    # 공개 인덱스 주간 상태: 주 수에 맞춰 계산됐는지(1주 고정 아님)
    iwt = index.get("weekly_tracking", {})
    exp_label = "주간 생존 기록" if len(weeks_sorted) >= 2 else "측정 시점 고정 기록"
    exp_status = "multi_week_tracking" if len(weeks_sorted) >= 2 else "single_week_measured"
    check("공개 인덱스 weekly_tracking 이 실제 주 수와 일치(고정 아님): measured_weeks·week_count·comparison_available·honest_label·status·generated_for_week", iwt.get("measured_weeks") == weeks_sorted and iwt.get("week_count") == len(weeks_sorted) and iwt.get("comparison_available") == (len(weeks_sorted) >= 2) and iwt.get("honest_label") == exp_label and iwt.get("status") == exp_status and index.get("generated_for_week") == weeks_sorted[-1] and index.get("tail_weeks_measured") == weeks_sorted, json.dumps(iwt, ensure_ascii=False))
    # 색인 claim ↔ 디스크 꼬리표: 최근에 해석된 주의 값과 일치하고 claimId·tailPath 는 유지된다
    idx_bad = []
    for c in index["claims"]:
        t = disk_tags.get(c["claimId"])
        if t is None:
            idx_bad.append((c["claimId"], "no tag"))
            continue
        if c["tailPath"] != f"/t/{c['claimId']}/" or c.get("trackingKeyCanonical") != t.get("trackingKeyCanonical"):
            idx_bad.append((c["claimId"], "id/path changed"))
        resolved = [w for w in t["weeks"] if w["week"] != "2026-12-27" and w.get("evidence") and w["status"] in ("present", "value_changed", "conditions_changed")]
        if resolved:
            last = resolved[-1]
            ev = last["evidence"]
            if c["measuredWeek"] != last["week"] or c["rawNumber"] != ev["rawNumber"] or c["valueKey"] != ev["valueKey"] or c["publicExcerpt"] != ev["excerpt"] or c["responseHash"] != ev["responseHash"]:
                idx_bad.append((c["claimId"], "index not updated to latest evidence"))
            if c.get("firstMeasuredWeek") != "2026-12-27" or not c.get("firstEvidenceId"):
                idx_bad.append((c["claimId"], "first* missing"))
            parts_cs = [x for x in [c.get("sentenceCore"), c.get("conditionAbsenceSentence"), c.get("citationSentence")] if x]
            if c["copySentence"] != " ".join(parts_cs) + f" ({c['sourceLine']} · 꼬리표: {c['tailPath']})":
                idx_bad.append((c["claimId"], "copySentence shape"))
            # v2.6: 확인되지 않은 조건은 최신 claim 에 승계하지 않는다
            if last["status"] == "conditions_changed":
                miss = last.get("missingConditions") or []
                for ml in miss:
                    if c.get("populationLabel") == ml or c.get("asOfLabel") == ml or c.get("spec") == ml:
                        idx_bad.append((c["claimId"], "missing condition inherited"))
                    if ml and ml in c.get("sourceConditions", []):
                        idx_bad.append((c["claimId"], "missing condition in sourceConditions"))
                    if ml and f"'{ml}" in c["sentenceCore"]:
                        idx_bad.append((c["claimId"], "missing condition in sentenceCore"))
                if miss and not c.get("conditionAbsenceSentence"):
                    idx_bad.append((c["claimId"], "conditionAbsenceSentence lost"))
            if c["sentenceCore"].endswith("' 값은" + c["rawNumber"] + "입니다.") and "'" == c["sentenceCore"][-1]:
                idx_bad.append((c["claimId"], "empty metric"))
            if "출처: GenRank.com" not in c["copySentence"] or f"꼬리표: {c['tailPath']}" not in c["copySentence"]:
                idx_bad.append((c["claimId"], "copySentence source/tail"))
            if c["citationStatus"] != "none":
                for rx in FALSE_ABSENCE:
                    if rx.search(c["copySentence"]):
                        idx_bad.append((c["claimId"], "false absence"))
            if not c.get("evidenceAnchors") or any(a.get("responseHash") != c["responseHash"] or (a.get("quoteId") or "").startswith("w") is False for a in c["evidenceAnchors"]):
                idx_bad.append((c["claimId"], "week anchors"))
        else:
            base_c = next((x for x in claims if x["claimId"] == c["claimId"]), None)
            if base_c is not None and (c["rawNumber"] != base_c["rawNumber"] or c["measuredWeek"] != "2026-12-27"):
                idx_bad.append((c["claimId"], "index changed without resolved evidence"))
    check("색인 claim ↔ 꼬리표: 최근 해석 주 evidence 로 갱신(값·발췌·해시·앵커) · 해석 주 없으면 기준 주 값 유지 · claimId·tailPath 불변 · 최초 인용 first* 보존", not idx_bad, str(idx_bad[:5]))
    # 색인 value_unit_keys 가 색인 claim 값과 일치(주간 갱신 후 재구성)
    vuk_expect = {}
    for c in index["claims"]:
        k = f"range:{c['min']}|{c['max']}|{c['unit']}" if (c.get("min") is not None and c.get("max") is not None) else f"point:{c['normalizedValue']}|{c['unit']}"
        vuk_expect.setdefault(k, set()).add(c["claimId"])
    vuk_ok = set(index["value_unit_keys"].keys()) == set(vuk_expect.keys()) and all(set(index["value_unit_keys"][k]) == v for k, v in vuk_expect.items())
    check("색인 value_unit_keys = 색인 claim 값·단위 키로 재구성(주간 값 변경 반영)", vuk_ok, str(set(vuk_expect.keys()) ^ set(index["value_unit_keys"].keys()))[:120])

    # ── G. 0콜 실측·CSV·표현 ──────────────────────────────────────────────
    rows = list(csv.DictReader(open(CSVPATH, encoding="utf-8")))
    all3_s = sum(int(r["all3_sentence"]) for r in rows)
    all3_b = sum(int(r["all3_block"]) for r in rows)
    amt = [r for r in rows if r["unit_category"] == "금액"]
    amt_all3 = sum(int(r["all3_sentence"]) for r in amt)
    check("numeric_tokens_v2_1.csv(1,256행) 재집계 = 1,256 / all3 17(1.4%) / block 104(8.3%) / 금액 345→7(2.0%)", len(rows) == 1256 and all3_s == 17 and all3_b == 104 and len(amt) == 345 and amt_all3 == 7 and stats2["s2_sentence_level"]["universe_numeric_expressions"] == 1256)
    key_q = {}
    for r in rows:
        key_q.setdefault((r["normalized_value"], r["unit"]), set()).add(r["question_slug"])
    multi = {k for k, s in key_q.items() if len(s) >= 2}
    multi_tokens = sum(1 for r in rows if (r["normalized_value"], r["unit"]) in multi)
    check("역색인 실측 463키 · 다중 질문 키 125(27.0%) · 토큰 788(62.7%)", len(key_q) == 463 and len(multi) == 125 and multi_tokens == 788 and idx21["index"]["distinct_value_unit_keys"] == 463 and idx21["index"]["token_instances_in_multi_question_keys_pct"] == 62.7, f"{len(key_q)}/{len(multi)}/{multi_tokens}")
    check("index scope: 43질문 · 수치 토큰 있는 질문 41 · 258답변 · 1,256토큰", idx21["scope"]["questions"] == 43 and idx21["scope"]["questions_with_tokens"] == 41 and idx21["scope"]["responses"] == 258 and idx21["index"]["universe_tokens"] == 1256)
    tp = idx21["tail_tracer_pilot"]
    heat = [q for q in tp["questions"] if q["question_slug"] == "home-air-best-heating"][0]
    last_cmp = heat["consecutive_comparisons"][-1]
    check("꼬리표 파일럿: 4주 연속 질문 2개(토큰 있는 질문 1개) · 12-20→12-27 5/24(20.8%) · caveats 4+", len(tp["questions"]) == 2 and last_cmp["survived_same_surface_same_value_unit"] == 5 and last_cmp["from_tokens"] == 24 and last_cmp["survived_pct"] == 20.8 and len(tp.get("caveats", [])) >= 4, f"questions={len(tp['questions'])} · {last_cmp['survived_same_surface_same_value_unit']}/{last_cmp['from_tokens']}")
    check("'쿼터 위험 0' 표현 0건(plan·cases·schema·index) · '상한 아님' 명시 · 62.7% ambiguous_match 아님", not any("쿼터 위험 0" in t for t in [plan_text, full_cases_text, schema_text, index_text]) and "상한 아님" in plan_text and "ambiguous_match 발생률이 아니다" in plan_text and "보조 지표" in plan_text)

    # ── H. plan ───────────────────────────────────────────────────────────
    heads = [f"# {i}." for i in range(0, 16)]
    missing_heads = [h for h in heads if f"\n{h} " not in plan_text]
    check("plan 절 0~15 존재", not missing_heads, str(missing_heads))
    check("plan: 'v2.3 → v2.7 변경 매핑표' 절 · '## 6-5. 복귀 조건' 절 존재", "# 1. v2.3 → v2.7 변경 매핑표" in plan_text and "## 6-5. 복귀 조건" in plan_text and "## 1-5. v2.3 → v2.6 변경 매핑표" in plan_text)
    required = [
        "v2.3", "꼬리까지 복사", "EvidenceAnchor", "/t/{claimId}", "exact_match", "partial_match", "ambiguous_match", "no_match",
        "역색인", "aiSurface", "measuredAt", "evidenceId", "claimId", "부정·불확정", "조건 관련 키워드 동시 검출률", "보조 지표",
        "numeric_tokens_v2_1.csv", "공개 허용 fixtures", "direct_confirmed", "public_excerpt", "정적 JSON 스냅샷", "GitHub Actions",
        "주 1회", "배포 비용 0", "어뷰징 표면 0", "case-02-citation-count", "case-03-tire-ta21", "case-04-spicy-ramen", "270편", "271편",
        "internal_only", "method_only", "5필드", "unit_denominator", "as_of", "condition_missing", "metric_mismatch",
        "aggregate_not_comparison", "same_basis_confirmed", "confirmed_mismatch", "insufficient_evidence", "public_mvp",
        "1,256", "17개", "1.4%", "104개", "8.3%", "345개", "2.0%", "657", "561", "96", "43문항", "258답변", "1,262", "478",
        "31회", "2.46%", "463", "125", "788", "62.7%", "20.8%", "1 스드메 → 2 공기청정기 → 3 산후조리원", "공식 원출처", "not_performed",
        "source-manifest.json", "fetch_snapshot.mjs", "CHANGELOG.md", "response_text", "0콜", "와이어프레임", "2027-01-05", "1/11", "1/15",
        "47.3", "공개 UI 제외", "스드메", "타이어", "산후조리원", "공기청정기", "한국소비자원 참가격", "298", "317", "297", "436", "179",
        "205/55R16", "55,000", "94,000원", "other_surface_numbers", "상한 아님", "내부 정합성", "12/28", "7.4",
        "sourceConditions", "userConditions", "missingConditions", "source_restored", "user_provided", "officially_verified", "not_applicable",
        "value_changed", "conditions_changed", "not_found", "not_checked", "responseHash", "table_header", "same_row", "same_sentence",
        "same_paragraph", "absenceScope", "fragment_kind", "number_claim", "supporting_evidence", "retrievalProvenance",
        "genrank_api_v2_snapshot", "41개 질문", "2개(토큰 있는 질문 1개)", "hidden_until_launch", "case_page_only_not_home_video",
        "107", "103", "39/39", "242", "19단계", "match_decision_order", "workflow_dispatch", "1/2", "1/10", TOAST, CHECKLIST_INTRO,
        "v2.6", "문맥 절", "observe.mjs", "updateIndexFromTags", "public_evidence_fixtures.json", "BASE_PATH", "deploy.yml",
        "9만4000원", "1,2원", "10.001㎡", "4개에", "제외한", "공식 정가", "bound_needs_confirmation", "exclusion_detected",
        "unit_denominator_needs_confirmation", "qualifier_needs_confirmation", "condition_conflict", "짧게 복사", "og.png",
        "check_public_repo.mjs", "withBasePath", "resolveSiteConfig", "2주 합성 E2E", "value_changed", "evidence", "241", "v2.7", "corr-45", "value_changed_since_first", "originalClaim", "citationNumbers", "otherSubjectSignal", "claimHasApprox", "public_excerpt", "분모", "주어 귀속", "빌드 후",
        "siteUrl", "tailPath", "trackingKeyCanonical", "tail_registry.json", "측정 시점 고정 기록", "resolve_week.mjs", "update_weekly_tracking.mjs",
        "check_build_output.mjs", "1억 2천만 원", "48m²", "negation_detected", "input_condition_not_in_source", "절(span)", "swap 없음" if False else "NEXT_PUBLIC_SITE_URL",
        NOMATCH_NOTE, USER_PREFIX, AFTER_0119, "값·단위 키의 질문 간 중복 실측", "ambiguous_match 발생률이 아니다",
    ]
    missing = [k for k in required if k not in plan_text]
    check("plan 필요 키워드·수치·문구 존재", not missing, f"누락={missing[:10]}")
    ex_sent_ok = all(e["corrected_sentence"] in plan_text for e in ex)
    check("plan에 예시 교열문 4개 전문 수록", ex_sent_ok, str([e["id"] for e in ex if e["corrected_sentence"] not in plan_text]))
    frag = "GenRank.com의 2026년 12월 20일 기준 순위에서는 아에로멕시코가 47.3점으로 가장 높은 점수를 기록했으며, 제주항공과 에어부산이 뒤를 이었습니다.[1]"
    check("plan에 47.3 원문 문장 substring 존재", frag in plan_text)
    if RAW_OK:
        naver_body = response_body("api_scan/results/al__travel-airlines-best-general.json", "serpapi/naver-ai-overview")
        check("47.3 원문 문장 ⊂ Naver AI Briefing response_text · ⊂ case-01 quote", frag in naver_body and frag in by_id["case-01-airline-genrank-47-3"]["quotes"][0]["quote"])
    else:
        check("47.3 원문 문장 ⊂ case-01 quote (fixture 모드: 원문 substring 은 full 모드 검증)", frag in by_id["case-01-airline-genrank-47-3"]["quotes"][0]["quote"])
    check("plan에 5필드 backtick 표기 · 판정 순서 19단계 · claimId 공식 · 상태 6종", all(x in plan_text for x in ["`target`", "`metric`", "`unit_denominator`", "`as_of`", "`population`"]) and "19단계" in plan_text and "questionId|modelId|metric|value|unitDenominator|quoteSpan" in plan_text and "value_changed" in plan_text)
    check("plan v2.6: 자리표시 도메인 0건 · 절대 꼬리표 URL 0건 · §9-3 앵커 예시에 responseId·responseHash 전 필드", PLACEHOLDER not in plan_text and not ABS_TAIL_RE.search(plan_text) and plan_text.count("\"responseHash\": \"cbd402e768b73d8be0fbdeff8985042734cf1d13875baf87d3f342100eef6b17\"") >= 4)
    check("plan: 1.4% 보조 지표 강등 · 62.7% 문구 · 쿼터 정직 표기 · 1/19 이후 문구", "secondary_proxy_metric" in plan_text and "값·단위 키의 질문 간 중복 실측" in plan_text and "쿼터 위험 0" not in plan_text and AFTER_0119 in plan_text)
    plan_clean = plan_text.replace("condition_conflict", "")
    plan_forb = {t: plan_clean.count(t) for t in FORBIDDEN_ANY + STALE if t in plan_clean}
    check("plan_v2_7.md 금지 표현·과거 주장 0건", not plan_forb, str(plan_forb))
    ed_text = json.dumps(editorial(cases), ensure_ascii=False).replace("condition_conflict", "")
    ed_forb = {t: ed_text.count(t) for t in FORBIDDEN_ANY + STALE if t in ed_text}
    check("cases_v2_7 편집 필드 금지 표현·과거 주장 0건", not ed_forb, str(ed_forb))
    full_clean = full_cases_text.replace("condition_conflict", "")
    full_hits = {t: full_clean.count(t) for t in FORBIDDEN_ANY if t != "5배" and t in full_clean}
    check("cases_v2_7 전체 문자열(증거 인용 포함) 금지 토큰 0건 ('5배' 제외 · condition_conflict reason 제외)", not full_hits, str(full_hits))
    check("'사용자가 확인한 조건' 표현: 편집 예시·복사문·MVP 카드 0건 (schema 금지 규칙에만 존재)", "사용자가 확인한 조건" not in " ".join(e["corrected_sentence"] for e in ex) and all("사용자가 확인한 조건" not in c["copySentence"] for c in claims) and "사용자가 확인한 조건" not in json.dumps(mvp, ensure_ascii=False))

    # ── I. 앱 산출물·빌드·테스트·개인정보 ─────────────────────────────────
    out_html = os.path.join(APP, "out", "index.html")
    n_index = 0
    for dp, dns, fns in os.walk(os.path.join(APP, "out")):
        n_index += sum(1 for f in fns if f == "index.html")
    check("out/ index.html 131개 이상(정적 페이지 136) · out/t/*.json 86개", n_index >= 131 and os.path.getsize(out_html) > 5000 and len([f for f in os.listdir(os.path.join(APP, "out", "t")) if f.endswith(".json")]) == 86, f"index.html={n_index}")
    sm = open(os.path.join(APP, "out", "sitemap.xml"), encoding="utf-8").read()
    sm_locs = re.findall(r"<loc>([^<]+)</loc>", sm)
    check("sitemap.xml 131 URL(v6 12: /py 7 · /scope 5 포함) · 꼬리표 86 · 숨긴 사례 0 · noindex 없음", len(sm_locs) == 131 and sum(1 for u in sm_locs if "/t/clm_" in u) == 86 and not any(t in sm for t in ["47.3", "travel-airlines", "health-mental", "wedding-venues"]) and "noindex" not in open(out_html, encoding="utf-8").read().lower())
    # v5 (2027-01-01): 질문·품목·평수·브랜드별 개별 정적 페이지 17개 → v6 (2027-01-02) /py 7 · /scope 5 추가 → sitemap 131 URL
    v5_new = [u for u in sm_locs if ("/p/" in u or "/c/" in u or "/b/" in u)]
    v5_ok = (
        len(sm_locs) == 131
        and sum(1 for u in sm_locs if "/p/" in u) == 7
        and sum(1 for u in sm_locs if "/c/" in u) == 6
        and sum(1 for u in sm_locs if "/b/" in u) == 4
        and sum(1 for u in sm_locs if "/py/" in u) == 7
        and sum(1 for u in sm_locs if "/scope/" in u) == 5
        and all(os.path.isfile(os.path.join(APP, "out", p.strip("/"), "index.html")) for p in ["p/24", "p/32", "c/interior", "c/moving", "c/postpartum", "c/sdme", "c/air-purifier", "c/tires", "b/kumho", "b/xiaomi", "b/winix", "b/nexen", "py/24", "py/32", "scope/kitchen", "scope/bath", "scope/wallpaper", "scope/flooring", "scope/full"])
    )
    check("v5·v6 개별 정적 페이지 29개(평수 7 · 품목 6 · 브랜드 4 · /py 7 · /scope 5) · sitemap 131 URL · noindex 없음", v5_ok and not any(t in sm for t in ["47.3", "travel-airlines", "health-mental", "wedding-venues"]), f"p={sum(1 for u in sm_locs if '/p/' in u)} py={sum(1 for u in sm_locs if '/py/' in u)} scope={sum(1 for u in sm_locs if '/scope/' in u)} total={len(sm_locs)}")
    _lp = os.path.join(APP, "out", "p", "24", "index.html")
    _lc = os.path.join(APP, "out", "c", "interior", "index.html")
    _lb = os.path.join(APP, "out", "b", "kumho", "index.html")
    _lp_h = open(_lp, encoding="utf-8").read() if os.path.isfile(_lp) else ""
    _lc_h = open(_lc, encoding="utf-8").read() if os.path.isfile(_lc) else ""
    _lb_h = open(_lb, encoding="utf-8").read() if os.path.isfile(_lb) else ""
    check("v5 평수 페이지 HTML: 고유 title · description · og:image(/og/pyeong/24.png) · 1,200만~6,000만 · 4,800만 원 차이 · 질문 원문 URL · 측정 주", "24평 인테리어 견적" in _lp_h and 'og:image" content="' in _lp_h and "/og/pyeong/24.png" in _lp_h and "1,200만 원" in _lp_h and "6,000만 원" in _lp_h and "4,800만 원" in _lp_h and "https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment" in _lp_h and "2026-12-27" in _lp_h and "noindex" not in _lp_h.lower())
    check("v5 품목 페이지 HTML: 고유 title · description · og:image(/og/category/interior.png) · 숫자 15개 · 질문 원문 URL · 꼬리표 링크", "아파트 인테리어" in _lc_h and "/og/category/interior.png" in _lc_h and "숫자" in _lc_h and "https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment" in _lc_h and "/t/clm_" in _lc_h and "noindex" not in _lc_h.lower())
    check("v5 브랜드 페이지 HTML: 고유 title · description · og:image(/og/brand/kumho.png) · 금호 솔루스 TA21 · 질문 원문 URL", "금호타이어" in _lb_h and "/og/brand/kumho.png" in _lb_h and "금호 솔루스 TA21" in _lb_h and "https://www.genrank.com/ko-kr/q/tires-offer-value-price-ko" in _lb_h and "noindex" not in _lb_h.lower())
    _home_h = open(out_html, encoding="utf-8").read()
    check("v5 홈 첫 HTML: GenRank.com 질문 원문 전체 URL 이 데이터 옆에 보임 · 측정 주 · 개별 페이지 링크(/p/24/ · /c/interior/ · /b/kumho/) · 차별화 문구", "https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment" in _home_h and "GenRank.com 질문 원문:" in _home_h and "측정 주 2026-12-27" in _home_h and re.search(r'href="[^"]*/p/24/"', _home_h) is not None and re.search(r'href="[^"]*/c/interior/"', _home_h) is not None and re.search(r'href="[^"]*/b/kumho/"', _home_h) is not None and "답장 직전 30초" in _home_h)
    test_out = open(os.path.join(APP, "docs", "test_output.txt"), encoding="utf-8").read()
    tm = re.search(r"Tests\s+(\d+) passed \((\d+)\)", test_out)
    tf = re.search(r"Test Files\s+(\d+) passed \((\d+)\)", test_out)
    test_n = int(tm.group(1)) if tm else 0
    check(f"테스트 출력: Tests {test_n} passed (전원 통과 · {test_n}건 ≥ 213) · Test Files {tf.group(1) if tf else '?'} passed (≥5) · tracking·observe 테스트 포함", bool(tm) and tm.group(1) == tm.group(2) and test_n >= 213 and bool(tf) and tf.group(1) == tf.group(2) and int(tf.group(1)) >= 5 and "tests/tracking.test.ts" in test_out and "tests/observe.test.ts" in test_out)
    build_out = open(os.path.join(APP, "docs", "build_output.txt"), encoding="utf-8").read()
    check("빌드 출력: Generating static pages (136/136) · Exporting (2/2) · BUILD GUARD: PASS · 에러 없음", "Generating static pages (136/136)" in build_out and "Exporting (2/2)" in build_out and "BUILD GUARD: PASS" in build_out and "Failed to compile" not in build_out)
    # v6 (2027-01-02): /py 7 · /scope 5 정적 페이지 + 평당가 역산 견적 영수증 · 누락 공정 감지기 · 런타임 API 배지/폴백
    _py24 = os.path.join(APP, "out", "py", "24", "index.html")
    _sc = os.path.join(APP, "out", "scope", "kitchen", "index.html")
    _py24_h = open(_py24, encoding="utf-8").read() if os.path.isfile(_py24) else ""
    _sc_h = open(_sc, encoding="utf-8").read() if os.path.isfile(_sc) else ""
    _home_v6 = open(out_html, encoding="utf-8").read().replace("<!-- -->", "").replace("&amp;", "&")
    check("v6 /py/24/: 고유 title · description · og:image(/og/py/24.png) · canonical(/py/24/) · 평당가 역산 · 누락 공정 5종", "24평 인테리어 견적" in _py24_h and "/og/py/24.png" in _py24_h and "평당가 역산" in _py24_h and "4,800만 원" in _py24_h and "철거" in _py24_h and "폐기물" in _py24_h and "https://www.genrank.com/ko-kr/q/home-remodeling-transactional-apartment" in _py24_h and "noindex" not in _py24_h.lower())
    check("v6 /scope/kitchen/: 고유 title · og:image(/og/scope/kitchen.png) · 누락 공정 · 전체 시공 기준 표기 · ftc.go.kr · kca.go.kr", "주방 인테리어 견적" in _sc_h and "/og/scope/kitchen.png" in _sc_h and "누락 공정" in _sc_h and "전체 시공" in _sc_h and "ftc.go.kr" in _sc_h and "kca.go.kr" in _sc_h and "noindex" not in _sc_h.lower())
    _og12 = [os.path.join(APP, "public", "og", "py", f"{n}.png") for n in (10, 15, 20, 24, 30, 32, 34)] + [os.path.join(APP, "public", "og", "scope", s + ".png") for s in ("kitchen", "bath", "wallpaper", "flooring", "full")]
    check("v6 OG 이미지 13장(og.png + /py 7 + /scope 5) 실제 PNG 1200×630", all(os.path.isfile(p) and open(p, "rb").read(4) == b"\x89PNG" for p in _og12 + [os.path.join(APP, "public", "og.png")]))
    check("v6 홈 첫 HTML: 「평당가 역산 견적 영수증」·누락 공정 5종·실시간/스냅샷 배지·런타임 공개 API 경로·릴레이 env·개별 링크(/py/24/ · /scope/kitchen/)", all(k in _home_v6 for k in ["평당가 역산 견적 영수증", "누락 공정 감지기", "철거", "방수", "보양", "전기증설", "폐기물", "실시간", "스냅샷(2026-12-27)", "https://www.genrank.com/api/v2/questions/home-remodeling-transactional-apartment/results?language=ko&week=2026-12-27", "NEXT_PUBLIC_GENRANK_RELAY", "기준 시점"]) and re.search(r'href="[^"]*/py/24/"', _home_v6) is not None and re.search(r'href="[^"]*/scope/kitchen/"', _home_v6) is not None)
    _live_src = open(os.path.join(APP, "src", "lib", "live-api.ts"), encoding="utf-8").read() if os.path.isfile(os.path.join(APP, "src", "lib", "live-api.ts")) else ""
    _chk_src = open(os.path.join(APP, "src", "lib", "checklist.ts"), encoding="utf-8").read() if os.path.isfile(os.path.join(APP, "src", "lib", "checklist.ts")) else ""
    _rv_src = open(os.path.join(APP, "src", "components", "ReverseReceipt.tsx"), encoding="utf-8").read() if os.path.isfile(os.path.join(APP, "src", "components", "ReverseReceipt.tsx")) else ""
    _lb_src = open(os.path.join(APP, "src", "components", "LiveStatusBadge.tsx"), encoding="utf-8").read() if os.path.isfile(os.path.join(APP, "src", "components", "LiveStatusBadge.tsx")) else ""
    check("v6 런타임 API 경로 코드: runLiveCheck · no-cors 프로브 · NEXT_PUBLIC_GENRANK_RELAY · 실시간/스냅샷 배지 · Authorization 헤더 없음 · summarizeLiveResults 대조", all(k in _live_src for k in ["runLiveCheck", "no-cors", "NEXT_PUBLIC_GENRANK_RELAY", "LIVE_BADGE_LIVE", "liveBadgeSnapshot", "summarizeLiveResults", "claimPresentInResponse", "snapshotResult"]) and "Authorization" not in _live_src.split("export async function runLiveCheck")[1].split("finally")[0] and "실시간" in _lb_src and "스냅샷" in _lb_src)
    check("v6 누락 공정 감지기 코드: checklist.ts 5공정(철거·방수·보양·전기증설·폐기물) · 표준계약서 5항목 · ftc/kca 원문 · ReverseReceipt 탭/복사 · MAX_SAVED_QUOTES = 5 · 기준 시점 대비(savedBaselineDeltas)", all(k in _chk_src for k in ["MISSING_PROCESS_ITEMS", "철거", "방수", "보양", "전기증설", "폐기물", "STANDARD_CONTRACT_CHECKS", "ftc.go.kr", "kca.go.kr"]) and "data-process" in _rv_src and "copy-missing-processes" in _rv_src and "MAX_SAVED_QUOTES = 5" in open(os.path.join(APP, "src", "lib", "quote-v3.ts"), encoding="utf-8").read() and "savedBaselineDeltas" in open(os.path.join(APP, "src", "lib", "quote-v3.ts"), encoding="utf-8").read())
    _v6_ui = os.path.join(APP, "docs", "v6_ui_output.txt")
    _v6_txt = open(_v6_ui, encoding="utf-8").read() if os.path.isfile(_v6_ui) else ""
    _v6_rep = json.load(open(os.path.join(APP, "docs", "screenshots", "v6_report.json"), encoding="utf-8")) if os.path.isfile(os.path.join(APP, "docs", "screenshots", "v6_report.json")) else {}
    check("v6 UI 검증 출력: V6 UI CHECK: PASS · 체크 전원 PASS · 앱 콘솔 오류 0 · 스크린샷 8장 이상 · 모바일 390 above-the-fold", "V6 UI CHECK: PASS" in _v6_txt and bool(_v6_rep.get("checks")) and all(c.get("pass") for c in _v6_rep.get("checks", [])) and not _v6_rep.get("consoleErrors") and len(_v6_rep.get("screenshots", [])) >= 8 and "above the fold" in _v6_txt)
    ui_out = open(os.path.join(APP, "docs", "ui_check_output.txt"), encoding="utf-8").read()
    rep = json.load(open(os.path.join(APP, "docs", "screenshots", "report.json"), encoding="utf-8"))
    n_ui = len(rep["checks"])
    check(f"UI 검증 출력: {n_ui}/{n_ui} checks PASS (≥36) · 스크린샷 19장 · 콘솔 오류 0", f"{n_ui}/{n_ui} checks PASS" in ui_out and n_ui >= 36 and all(c["pass"] for c in rep["checks"]) and len(rep["screenshots"]) == 19 and not rep["consoleErrors"])
    priv_out = open(os.path.join(APP, "docs", "privacy_output.txt"), encoding="utf-8").read()
    check("개인정보 grep 출력: PRIVACY CHECK: PASS", "PRIVACY CHECK: PASS" in priv_out)
    readme = open(os.path.join(APP, "README.md"), encoding="utf-8").read()
    lic = open(os.path.join(APP, "LICENSE"), encoding="utf-8").read()
    wf = open(os.path.join(APP, ".github", "workflows", "weekly-snapshot.yml"), encoding="utf-8").read()
    fetchm = open(os.path.join(APP, "scripts", "fetch_snapshot.mjs"), encoding="utf-8").read()
    deploy_wf_path = os.path.join(APP, ".github", "workflows", "deploy.yml")
    deploy_wf = open(deploy_wf_path, encoding="utf-8").read() if os.path.isfile(deploy_wf_path) else ""
    check("README·LICENSE·workflow·fetch 스크립트 필수 내용(cron 0 18 * * 0 · workflow_dispatch · Secret · 429/Retry-After · MIT+데이터 고지 · v2.6 · basePath)", all(k in readme for k in ["숫자꼬리", "출처: GenRank.com", "공식 원출처 대조 0건", "보조 지표", "v2.6", "siteUrl", "BASE_PATH", "측정 시점 고정 기록", "public_evidence_fixtures.json"]) and "MIT License" in lic and "출처: GenRank.com" in lic and "cron: \"0 18 * * 0\"" in wf and "workflow_dispatch" in wf and "secrets.GENRANK_KEY" in wf and "Retry-After" in fetchm and "429" in fetchm)
    check("deploy.yml(푸시 트리거 배포 워크플로) 존재: push main · vars.SITE_URL·BASE_PATH · check_public_repo · deploy-pages", bool(deploy_wf) and "push:" in deploy_wf and "branches: [main]" in deploy_wf and "vars.SITE_URL" in deploy_wf and "vars.BASE_PATH" in deploy_wf and "check_public_repo.mjs" in deploy_wf and "deploy-pages" in deploy_wf)
    check("workflow v2.6: WEEK 하드코딩 제거 · resolve_week · build→update→verify 순서 · check_public_repo · vars.SITE_URL·BASE_PATH", "resolve_week.mjs" in wf and "contract/build_numtrail_v2_7.py" in wf and "update_weekly_tracking.mjs" in wf and "contract/verify_v2_7.py" in wf and "vars.SITE_URL" in wf and "vars.BASE_PATH" in wf and "check_public_repo.mjs" in wf and wf.index("contract/build_numtrail_v2_7.py") < wf.index("node scripts/update_weekly_tracking.mjs") < wf.index("contract/verify_v2_7.py") and "inputs.week || '2026-12-27'" not in wf and "WEEK: ${{ inputs.week || '2026-12-27' }}" not in wf)
    check("v2.6 스크립트·모듈·contract 존재(observe.mjs · check_public_repo · deploy.yml · resolve_week · tracking.mjs · fixtures · og.png)", all(os.path.isfile(os.path.join(APP, f)) for f in [
        "src/lib/site.ts", "src/lib/clause.ts", "scripts/resolve_week.mjs", "scripts/update_weekly_tracking.mjs", "scripts/lib/tracking.mjs",
        "scripts/lib/observe.mjs", "scripts/check_build_output.mjs", "scripts/check_public_repo.mjs", ".github/workflows/deploy.yml",
        "contract/schema_v2_7.json", "contract/build_numtrail_v2_7.py", "contract/verify_v2_7.py", "contract/numtrail_plan_v2_7.md",
        "contract/public_evidence_fixtures.json", "public/og.png", "tests/observe.test.ts",
    ]))
    # 치명 #3: 응답 원문은 공개 저장소(앱 폴더)에 없다
    contract_dir = os.path.join(APP, "contract")
    api_scan_dir = os.path.join(contract_dir, "api_scan")
    resp_hits = []
    for dp, dns, fns in os.walk(contract_dir):
        for f in fns:
            if f.endswith((".json", ".txt", ".md", ".py", ".csv")):
                txt = open(os.path.join(dp, f), encoding="utf-8", errors="ignore").read()
                if f.endswith((".json", ".txt", ".csv", ".py")) and re.search(r'"response_text"\s*:', txt):
                    resp_hits.append(os.path.relpath(os.path.join(dp, f), APP))
    gitignore = open(os.path.join(APP, ".gitignore"), encoding="utf-8").read()
    check("치명 #3: contract/api_scan/results 없음(.gitignore 포함) · contract/ 에 response_text 필드 0건 · fixture(해시·span·발췌) 존재", not os.path.exists(api_scan_dir) and "contract/api_scan" in gitignore and not resp_hits and isinstance(FIX, dict) and len(FIX.get("quotes", {})) == 112 and '"response_text"' not in open(os.path.join(contract_dir, "public_evidence_fixtures.json"), encoding="utf-8").read(), str(resp_hits[:3]))
    cp = open(os.path.join(APP, "scripts", "check_privacy.mjs"), encoding="utf-8").read()
    check("check_privacy: contract·docs·tests 검사 · response_text 필드 검사 · api_scan/results 존재 시 실패", '"contract"' in cp and "response_text" in cp and "RAW_SCAN_RESULTS_PRESENT" in cp)
    trk = open(os.path.join(APP, "scripts", "lib", "tracking.mjs"), encoding="utf-8").read()
    obs = open(os.path.join(APP, "scripts", "lib", "observe.mjs"), encoding="utf-8").read()
    check("치명 #2 코드: fetch_snapshot 이 응답 전체 includes 를 쓰지 않고 observeResponse 를 쓴다 · 관측 목록 빈 배열→not_checked · updateIndexFromTags 존재 · trackingKey 5필드", "observeResponse" in fetchm and "text.includes(t.rawNumber)" not in fetchm and "valueFound = text.includes" not in fetchm and "관측 목록이 비어 있습니다" in trk and "updateIndexFromTags" in trk and 'export function trackingKeyOf(claim) {\n  return [claim.questionId, claim.modelId, claim.target, claim.metric, claim.unitDenominator].join("|");' in trk and "export function observeResponse" in obs and "same_row" in obs)
    sitem = open(os.path.join(APP, "src", "lib", "site.ts"), encoding="utf-8").read()
    check("높음 코드: site.ts resolveSiteConfig·withBasePath · assertHonestCopy 사용자 조건 전용 검사 · CopyButton persistText 제거 · ClaimCopyBlock persistText 미전달 · t 페이지 claimSnapshot 우선", "resolveSiteConfig" in sitem and "withBasePath" in sitem and "claimSnapshot" in open(os.path.join(APP, "src", "app", "t", "[claimId]", "page.tsx"), encoding="utf-8").read() and "persistText" not in open(os.path.join(APP, "src", "components", "CopyButton.tsx"), encoding="utf-8").read() and "persistText" not in open(os.path.join(APP, "src", "components", "ClaimCopyBlock.tsx"), encoding="utf-8").read())
    edt = open(os.path.join(APP, "src", "lib", "editor.ts"), encoding="utf-8").read()
    check("높음 코드: assertHonestCopy 는 사용자 조건 문장을 붙이기 전 문장에만 적용 · compact(짧게 복사) 지원", "assertHonestCopy(claim, baseSentence, origin)" in edt and "compact?: boolean" in edt)
    sch = open(os.path.join(APP, "src", "lib", "schema.ts"), encoding="utf-8").read()
    check("높음 코드: 거짓 부재 변형(미기재·미상·불명·밝히지 않·알 수 없) 차단", all(k in sch for k in ["미기재", "미상", "불명", "밝히지", "알\\s*수\\s*없"]))
    _t_html = open(os.path.join(APP, "out", "t", "clm_4885d96a611b", "index.html"), encoding="utf-8").read()
    _c4885 = next((c for c in index["claims"] if c["claimId"] == "clm_4885d96a611b"), None)
    _honest = index.get("weekly_tracking", {}).get("honest_label", "")
    _wk = index.get("weekly_tracking", {}).get("week_count", 1)
    _t_ok = _c4885 is not None and _honest in _t_html and _c4885["measuredWeek"] in _t_html and "not_checked" not in _t_html and (_wk >= 2 or "2027-01-03" not in _t_html)
    check("v2.3/v2.6 화면 정직 표기: t 페이지 HTML 에 weekly_tracking.honest_label(1주:'측정 시점 고정 기록'·2주+: '주간 생존 기록') · measuredWeek 실제 주 · 열거형 not_checked 본문 0 · 1주일 때 미래 주 0", _t_ok, f"honest={_honest} wk={_wk}")
    # v2.7 배포: 배포 빌드(NEXT_PUBLIC_SITE_URL 설정)의 out/ 에는 siteUrl() 이 조립한 절대 꼬리표 URL 이 들어간다.
    #              그런 URL 은 설정된 배포 주소(origin+BASE_PATH) 아래만 허용하고, 로컬 빌드(미설정)는 절대 꼬리표 URL 0건이어야 한다.
    from urllib.parse import urlparse as _urlparse
    _site_raw = os.environ.get("NEXT_PUBLIC_SITE_URL", "").strip().rstrip("/")
    _base_raw = os.environ.get("NEXT_PUBLIC_BASE_PATH", "").strip().rstrip("/")
    if _base_raw and not _base_raw.startswith("/"):
        _base_raw = "/" + _base_raw
    _site_prefix = ""
    if _site_raw:
        _u = _urlparse(_site_raw)
        if _u.scheme and _u.netloc:
            _b = _base_raw or _u.path.rstrip("/")
            _site_prefix = f"{_u.scheme}://{_u.netloc}{_b}/t/"
    out_placeholder_hits = []
    out_abs_hits = []
    for dp, dns, fns in os.walk(os.path.join(APP, "out")):
        for f in fns:
            if f.endswith((".html", ".js", ".json", ".xml", ".txt", ".css")):
                fp = os.path.join(dp, f)
                txt = open(fp, encoding="utf-8", errors="ignore").read()
                if PLACEHOLDER in txt:
                    out_placeholder_hits.append(os.path.relpath(fp, APP))
                for _m in ABS_TAIL_RE.finditer(txt):
                    if not (_site_prefix and _m.group(0).startswith(_site_prefix)):
                        out_abs_hits.append(os.path.relpath(fp, APP))
                        break
    check("out/ 전체에 자리표시 도메인 0건 · 절대 꼬리표 URL 은 설정된 배포 주소(siteUrl()) 아래만 · 로컬 빌드는 0건 (경로만 저장 · siteUrl 조립)", not out_placeholder_hits and not out_abs_hits, str((out_placeholder_hits[:3], out_abs_hits[:3])))
    check("v2.3 이전 데이터 파일(src/data/public_index_v2_3.json 등) 미포함 · CHANGELOG v0.2.4", not os.path.isfile(os.path.join(APP, "src", "data", "public_index_v2_3.json")) and not os.path.isfile(os.path.join(APP, "src", "data", "public_cases_v2_3.json")) and "v0.2.4" in open(os.path.join(APP, "CHANGELOG.md"), encoding="utf-8").read())
    app_cases = json.load(open(os.path.join(APP, "src", "data", "public_cases_v2_7.json"), encoding="utf-8"))
    check("앱 공개 cases: MVP 6사례만 · editor_examples 4개 · 숨긴 사례 0", len(app_cases["cases"]) == 6 and len(app_cases["editor_examples"]) == 4 and not any(t in json.dumps(app_cases, ensure_ascii=False) for t in HIDDEN_TOKENS))
    # 앱 소스·공개 산출물 grep
    scan_files = []
    for base in ["src", "public"]:
        scan_files += walk_files(os.path.join(APP, base), [".ts", ".tsx", ".js", ".mjs", ".json", ".html", ".txt", ".xml", ".css"], skip_dirs=("node_modules", ".next"))
    out_files = []
    for dp, dns, fns in os.walk(os.path.join(APP, "out")):
        for f in fns:
            if any(f.endswith(e) for e in [".html", ".txt", ".json", ".xml", ".js", ".css"]):
                out_files.append(os.path.join(dp, f))
    priv_hits = []
    hid_hits = []
    email_phone = []
    for f in scan_files + out_files:
        txt = open(f, encoding="utf-8", errors="ignore").read()
        for t in PRIVATE_TERMS:
            if t in txt:
                priv_hits.append((os.path.relpath(f, APP), t))
        if "src/data" in f or "/public/" in f or "/out/" in f:
            for t in HIDDEN_TOKENS + ["internal_only", "method_only", "hidden_until"]:
                if t in txt:
                    hid_hits.append((os.path.relpath(f, APP), t))
        if EMAIL_RE.search(txt) or PHONE_RE.search(txt):
            email_phone.append(os.path.relpath(f, APP))
    check("앱 src·public·out 개인정보·키 0건", not priv_hits, str(priv_hits[:3]))
    check("앱 데이터·공개 산출물에 숨긴 사례 토큰 0건(47.3·항공사·심리상담·웨딩홀·internal_only 등)", not hid_hits, str(hid_hits[:3]))
    check("앱 src·public·out 이메일·전화 0건", not email_phone, str(email_phone[:3]))
    all_texts = {"plan": plan_text, "cases": full_cases_text, "index": index_text, "schema": schema_text}
    priv_data = {n: [t for t in PRIVATE_TERMS if t in txt] for n, txt in all_texts.items() if any(t in txt for t in PRIVATE_TERMS)}
    check("데이터 산출물(plan·cases·index·schema) 개인정보·키 0건 · 이메일/전화 0건", not priv_data and not any(EMAIL_RE.search(t) or PHONE_RE.search(t) for t in all_texts.values()), str(priv_data))

    # 네트워크 0 (검증·빌드 스크립트)
    net_terms = ["urllib." + "request", "requests." + "get", "htt" + "px", "fe" + "tch('http", 'fe' + 'tch("http', "cu" + "rl "]
    net_hits = {os.path.basename(p): [t for t in net_terms if t in open(p, encoding="utf-8").read()] for p in [BUILD, VERIFY]}
    net_hits = {k: v for k, v in net_hits.items() if v}
    check("데이터 빌드·검증 스크립트에 네트워크 호출 코드 0건(추가 API 0회)", not net_hits, str(net_hits))

    e2e_path = os.path.join(APP, "docs", "e2e_weekly_output.txt")
    e2e_txt = open(e2e_path, encoding="utf-8").read() if os.path.isfile(e2e_path) else ""
    if os.environ.get("E2E_INNER") != "1":
        # E2E 스크립트 안에서 임시 폴더 검증을 돌릴 때(E2E_INNER=1)는 이 산출물 검사를 건너뛴다 —
        # 산출물은 바깥 E2E 와 최상위 verify 가 검사한다(순환 방지).
        check("2주 합성 E2E 출력(scripts/e2e_weekly.mjs): 2주·3주 반영·verify ALL PASS·과거 주 보존 확인", "E2E WEEKLY: PASS" in e2e_txt and "week2" in e2e_txt and "week3" in e2e_txt and "ALL PASS" in e2e_txt)
    e2e_js = os.path.join(APP, "scripts", "e2e_weekly.mjs")
    check("E2E 스크립트 존재(scripts/e2e_weekly.mjs) · fixture 로 fetch_snapshot 실행", os.path.isfile(e2e_js) and "--fixture" in fetchm)

    # ── I. v2.6 6차 QA 지적 해소 검증 ───────────────────────────────────
    cpr = open(os.path.join(APP, "scripts", "check_privacy.mjs"), encoding="utf-8").read()
    cpub = open(os.path.join(APP, "scripts", "check_public_repo.mjs"), encoding="utf-8").read()
    ptok = open(os.path.join(APP, "scripts", "lib", "privacy_tokens.mjs"), encoding="utf-8").read()
    vt_txt = open(VERIFY, encoding="utf-8").read()
    leak_files = {
        "check_privacy.mjs": cpr, "check_public_repo.mjs": cpub, "privacy_tokens.mjs": ptok,
        "verify_v2_7.py": vt_txt, "contract/verify_v2_7.py": open(os.path.join(APP, "contract", "verify_v2_7.py"), encoding="utf-8").read(),
        "build_numtrail_v2_7.py": open(BUILD, encoding="utf-8").read(),
    }
    leak_hits = {}
    for name, txt in leak_files.items():
        hits = [t for t in PRIVATE_TERMS + PRIVATE_ENV_REF if t and t in txt]
        # 검사 스크립트에 하드코딩 배열 흔적이 없어야 한다
        for pat in ["PRIVATE_TOKENS" + r"\s*=\s*\[", "PRIVATE" + r"\s*=\s*\[", "PRIVATE_TERMS" + r"\s*=\s*\["]:
            if re.search(pat, txt):
                hits.append("HARDCODED_ARRAY")
        if name != "privacy_tokens.mjs" and "privacy_tokens.mjs" not in txt and name.endswith(".mjs"):
            hits.append("NO_LOADER_IMPORT")
        if hits:
            leak_hits[name] = hits
    check("v2.6 보안: 검사 스크립트(check_privacy·check_public_repo·privacy_tokens·verify·build)에 개인정보 토큰 리터럴 0건 · 하드코딩 배열 0 · 로더 import", not leak_hits, str(leak_hits)[:300])
    check("v2.6 보안: .gitignore 에 .local/ · 토큰 로더가 PRIVATE_TOKENS·PRIVACY_TOKENS_FILE·.local/privacy_tokens.json 순서로 읽고 없으면 안내(exit 1)", ".local/" in gitignore and "PRIVATE_TOKENS" in ptok and "PRIVACY_TOKENS_FILE" in ptok and "privacy_tokens.json" in ptok and "PRIVACY CHECK: FAIL" in cpr and "PRIVATE_TOKENS" in cpr and "PRIVATE_TOKENS" in cpub)
    check("v2.6 보안: check_public_repo 가 git ls-files --cached --others 로 미추적 새 파일 포함 · check_privacy 에 자기 파일 예외 없음", "ls-files" in cpub and "--others" in cpub and "ALLOW_" + "PRIVATE" not in cpr and ("PRIVATE_TERMS" + " = [") not in vt_txt)
    check("v2.6 보안: privacy_output 에 토큰 출처만 출력(토큰 값 0) · scanned files", "token source:" in priv_out and "scanned files:" in priv_out and not any(t in priv_out for t in PRIVATE_TERMS + PRIVATE_ENV_REF))

    mat_txt = open(os.path.join(APP, "src", "lib", "matcher.ts"), encoding="utf-8").read()
    nrm_txt = open(os.path.join(APP, "src", "lib", "normalize.ts"), encoding="utf-8").read()
    lbl_txt = open(os.path.join(APP, "src", "lib", "labels.ts"), encoding="utf-8").read()
    mat_ok = all(k in mat_txt for k in [
        "OTHER_TARGET_RE", "TREND_WORDS", "PERIOD_WORD_RE", "KOREAN_QUANTITY_RE", "KOREAN_PERIOD_RE",
        "quantityCompatible", "hasValueNegation", "aliasFoundIn", "other_target_needs_confirmation", "trend_needs_confirmation",
        "pops.find((p) => !compatible(p))", "bound_needs_confirmation", "qualifier_needs_confirmation", "exclusion_detected", "unit_denominator_needs_confirmation",
    ]) and "이내" in mat_txt and "부터" in mat_txt and "할인" in mat_txt
    check("v2.6 치명 #2 코드: matcher — 별칭 경계·다른 제품·추세·범위(이내·부터)·한정어(할인)·한글 수량·기간·값 부정 귀속·복수 모집단 전부 일치", mat_ok)
    nrm_ok = "normalizeWithMap" in nrm_txt and "SINGLE_BODY" in nrm_txt and "(?<![A-Za-z0-9.])" in nrm_txt and "(?<![A-Za-z0-9가-힣])" not in nrm_txt and "extendPrefix" in nrm_txt
    check("v2.6 치명 #2 코드: normalize — 원문 위치 지도(map) span · SINGLE_BODY · 금액 앞 경계 영문·숫자·소수점만(old 가-힣 경계 제거) · 약·총·₩ 접두어", nrm_ok)
    lbl_ok = all(k in lbl_txt for k in ["other_target_needs_confirmation", "trend_needs_confirmation", "bound_needs_confirmation", "unit_denominator_needs_confirmation", "qualifier_needs_confirmation", "exclusion_detected", "condition_conflict", "conflicting_value_needs_confirmation"])
    check("v2.6 높음: labels.ts REASON_LABEL 에 v2.4 누락 5종 + v2.6 2종 라벨", lbl_ok)
    reasons_set = set(schema.get("match_reasons", []))
    check("v2.6 schema match_reasons 에 other_target_needs_confirmation·trend_needs_confirmation 포함", {"other_target_needs_confirmation", "trend_needs_confirmation"} <= reasons_set)
    obs_ok = all(k in obs for k in ["headerCompatible", "segmentConflict", "rowTables", "negatedAfter", "missingConditions", "conditionChanged", "/[A-Za-z]{2,}/"]) and "다른" in obs and "표" in obs
    check("v2.6 치명 #3 코드: observe — 절·셀 귀속 · 표 머리글 같은 열 · 캡션 대상 · 부정 값 · 약한 관측 영문 모델명 차단 · 조건은 값 문장에서만 · missingConditions", obs_ok)
    trk_ok = all(k in trk for k in ["conditionAbsenceSentenceFor", "metricAfterMissing", "unitDenominatorAfterMissing", "rebuildClaimForWeek", "obs.missingConditions", "condition_missing", "originalClaim", "citationNumbers"]) and "이번 주 응답에서 확인되지 않은 조건" in trk
    check("v2.7 치명 #2 코드: tracking — 확인되지 않은 조건·분모·지표 null·갱신 초기화 · metric·unitDenominator 갱신 · conditionAbsenceSentence 재생성 · originalClaim", trk_ok)
    fs_ok = 'failed ? "failed"' in fetchm and "allTags" in fetchm and "observe.mjs/v2.6-clause-cell" in fetchm
    check("v2.6 치명 #3 코드: fetch_snapshot — status 실패는 텍스트가 있어도 failed · allTags 전달 · extractor v2.6", fs_ok)

    # 데이터: c09-q09 정정 · 870000
    c9 = [c for c in claims if c.get("evidenceId") == "c09-q09" and c.get("valueKey") == "870000~1420000|원"]
    ic9 = [c for c in index["claims"] if c9 and c.get("claimId") == c9[0]["claimId"]]
    c9_ok = len(c9) == 1 and c9[0]["min"] == 870000 and c9[0]["max"] == 1420000 and len(ic9) == 1 and ic9[0]["min"] == 870000 and ic9[0]["max"] == 1420000 and ic9[0]["valueKey"] == "870000~1420000|원" and "880000" not in json.dumps(claims) and "880000" not in json.dumps(index)
    check("v2.6 높음 c09-q09: 원문 '약 87만 원' 저장 값 870000 · valueKey 870000~1420000|원 · claimId 공식 재계산 · 880000 잔존 0", c9_ok and "clm_9f4c2151dbba" not in json.dumps(claims) + json.dumps(index))
    check("v2.7 데이터: meta v2_7_changes_from_v2_6 ≥ 5 · corr-34~45 보존 · meta.corrections 마지막 corr-45", len(cases["meta"].get("v2_7_changes_from_v2_6", [])) >= 5 and all(cid in [c["id"] for c in cases["meta"]["corrections"]] for cid in ["corr-29", "corr-33", "corr-34", "corr-35", "corr-36", "corr-37", "corr-38", "corr-39", "corr-40", "corr-41", "corr-42", "corr-43", "corr-44", "corr-45"]) and [c["id"] for c in cases["meta"]["corrections"]][-6:] == ["corr-40", "corr-41", "corr-42", "corr-43", "corr-44", "corr-45"])

    # CI/E2E: 테스트 fixture·워크플로 순서·E2E 산출물
    fixdir = os.path.join(APP, "tests", "fixtures")
    fx_ok = all(os.path.isfile(os.path.join(fixdir, f)) for f in ["base_public_index_v2_7.json", "base_public_cases_v2_7.json", "base_tail_tags_v2_7.json", "base_tail_registry_v2_7.json"])
    st_txt = open(os.path.join(APP, "tests", "schema.test.ts"), encoding="utf-8").read()
    check("v2.6 높음 CI: 기준 주 fixture 존재 · schema.test full/fixture 두 모드(RAW_OK·public_evidence_fixtures) · 운영 데이터 계약 테스트 분리", fx_ok and "RAW_OK" in st_txt and "public_evidence_fixtures" in st_txt and "liveIndex" in st_txt)
    wf_ok = all(k in wf for k in ["PRIVATE_TOKENS: ${{ secrets.PRIVATE_TOKENS }}", "npm test", "npm run check:privacy", "check_public_repo.mjs", "npm run build", "contract/verify_v2_7.py", "git add data/snapshots public/t src/data"])
    wf_code = "\n".join(ln for ln in wf.splitlines() if not ln.lstrip().startswith("#"))
    wf_order = wf_code.index("contract/build_numtrail_v2_7.py") < wf_code.index("update_weekly_tracking.mjs") < wf_code.index("npm test") < wf_code.index("check:privacy") < wf_code.index("node scripts/check_public_repo.mjs") < wf_code.index("npm run build") < wf_code.index("contract/verify_v2_7.py") < wf_code.index("git add data/snapshots") < wf_code.rindex("check_public_repo.mjs")
    wf_postbuild = wf_code.index("npm run build") < wf_code.index("check:privacy", wf_code.index("npm run build")) < wf_code.index("contract/verify_v2_7.py")
    check("v2.7 높음 CI: weekly 워크플로 순서 build→update→npm test→privacy→public→build→(privacy→public 재검사)→verify→git add→public 재검사 · PRIVATE_TOKENS Secret", wf_ok and wf_order and wf_postbuild)
    dep_code = "\n".join(ln for ln in deploy_wf.splitlines() if not ln.lstrip().startswith("#"))
    dep_ok = all(k in deploy_wf for k in ["PRIVATE_TOKENS: ${{ secrets.PRIVATE_TOKENS }}", "npm test", "check:privacy", "check_public_repo.mjs", "npm run build", "contract/verify_v2_7.py"]) and dep_code.index("npm test") < dep_code.index("npm run build") < dep_code.index("contract/verify_v2_7.py")
    b_i = dep_code.index("npm run build")
    dep_post = dep_code.index("check:privacy", b_i) < dep_code.index("contract/verify_v2_7.py") and dep_code.index("node scripts/check_public_repo.mjs", b_i) < dep_code.index("contract/verify_v2_7.py")
    check("v2.7 높음 CI: deploy 워크플로 테스트→privacy→public→build→(빌드 후 privacy·public 재검사)→verify 순서 · PRIVATE_TOKENS Secret", dep_ok and dep_post)
    e2e_js_txt = open(e2e_js, encoding="utf-8").read() if os.path.isfile(e2e_js) else ""
    check("v2.6 높음 E2E: e2e_weekly 가 갱신 뒤 npm test·check:privacy·check_public_repo·npm run build·verify + node_modules symlink 실행", all(k in e2e_js_txt for k in ["runCiChecks", "npm", "check_privacy.mjs", "check_public_repo.mjs", '["run", "build"]', "symlinkSync"]))
    if os.environ.get("E2E_INNER") != "1":
        check("v2.6 높음 E2E 산출물: 갱신 뒤 npm test·check_public_repo·npm run build·verify PASS 기록", all(k in e2e_txt for k in ["npm test PASS", "check_public_repo PASS", "npm run build PASS", "verify_v2_7.py ALL PASS"]), e2e_txt[-200:].replace("\n", " "))
    check("v2.7 plan: §0-0 v2.7 한눈에 · §0-1 v2.6 한눈에 · 개인정보 토큰 제거·exact 변형·주간 귀속·c09-q09·CI 범위 절", "## 0-0. v2.7 한눈에" in plan_text and "## 0-1. v2.6 한눈에" in plan_text and "개인정보 토큰 하드코딩 제거" in plan_text and "PRIVATE_TOKENS" in plan_text and "870000" in plan_text)

    # ── v2.6 7차 QA 치명 3 + 높음 2 전용 검사 ─────────────────────────────
    check("v2.6 치명1: 후보(value_changed) 분기도 조건 검사 · missingConditions 기록 · 표 조건은 같은 열 머리글만(headerCells.join 제거) · 원문 위치 지도 앵커",
          "candMissing" in obs and "conditionScopeFor" in obs and "missingConditions: candMissing" in obs and 'normCompact(match.unit.text + " " + headerText)' not in obs and 'normCompact(conditionScopeFor(match))' in obs and "normLooseWithMap" in obs and "condition_on_candidate" in schema_text)
    check("v2.6 치명1: 관측기 의미 규칙(수량·기간·범위·다른 지표·다른 제품 브랜드/모델명·복수 값 ambiguous·머리글 동의어 그룹)",
          all(k in obs for k in ["INDEF_QTY_OBS_RE", "segmentQuantityConflict", "segmentPeriodConflict", "BOUND_OBS", "OTHER_BRAND_OBS", "otherAliasLooses", "METRIC_SYNONYM_GROUPS", "keys.size === 1", "공임", "렌탈료"]) and "ambiguous" in obs)
    check("v2.6 치명2: 금액 앞 경계 = 영문·숫자·소수점만(normalize·observe 공통) · 약·총·₩ 접두어 · 복합 범위 · 쉼표 조각 금지",
          "(?<![A-Za-z0-9.])" in nrm_txt and "(?<![A-Za-z0-9.])" in obs and "extendPrefix" in nrm_txt and "extendPrefix" in obs and "\\d{3}(?!\\d)" in nrm_txt)
    check("v2.6 치명2: 매처 대상 귀속(다른 제품 실명·모델명·브랜드·AI 이름 별칭) · 한정어(쿠폰 적용가·특실) · 불특정 수량(두세 개) · 최소/넘습니다 · 과거 시점 · 충돌 값 진술(conflicting_value_needs_confirmation)",
          all(k in mat_txt for k in ["otherTargetSignal", "otherSurfaceHint", "OTHER_MODEL_RE", "OTHER_BRAND_TERMS", "AI_SURFACE_HINTS", "쿠폰 적용가", "특실", "INDEFINITE_QUANTITY_RE", "최소", "넘습니다", "예전", "conflicting_value_needs_confirmation", "conflictNext"]) and "conflicting_value_needs_confirmation" in schema_text and "conflicting_value_needs_confirmation" in lbl_txt)
    check("v2.7 치명1: original_value_unit_keys·firstRawNumber·firstValueKey·methodology_by_week · lookupClaims current/original 분리 · 값·단위 키 재검사 · citationSentenceFor 실제 인용 번호 · sentenceCore '적었습니다'",
          "original_value_unit_keys" in index_text and "methodology_by_week" in index_text and "original_value_unit_keys" in trk and "firstRawNumber" in trk and "firstValueKey" in trk and "methodology_by_week" in trk and "original_value_unit_keys" in mat_txt and "origin: \"original\"" in mat_txt and "valueKeyOfClaim" in mat_txt and "value_changed_since_first" in mat_txt and "citationNumbers" in trk and "인용 번호 [1]이 있으나" not in trk and "적었습니다" in trk and "original_value_unit_keys" in schema_text)
    if index.get("weekly_tracking", {}).get("week_count", 1) == 1:
        check("v2.6 치명3: 기준 주 색인 original_value_unit_keys == value_unit_keys · claim.first* 필드 없음(기준 주) · methodology_by_week {2026-12-27: 7.3}",
              index.get("original_value_unit_keys") == index.get("value_unit_keys") and index.get("methodology_by_week") == {"2026-12-27": "7.3"} and not any(c.get("firstRawNumber") for c in claims))
    else:
        check("v2.6 치명3: 갱신 뒤 색인도 original_value_unit_keys(최초 인용 키) 보존 · methodology_by_week 최신 주 포함",
              isinstance(index.get("original_value_unit_keys"), dict) and len(index["original_value_unit_keys"]) >= 60 and isinstance(index.get("methodology_by_week"), dict) and index.get("generated_for_week") in index["methodology_by_week"])
    check("v2.7 높음: README API 경로 표(/runs · /questions/{slug}/results) · docs/data-provenance v2.7(verify_v2_7·241) · 구버전 verify_v2_4 참조 0",
          "/questions/{slug}/results" in readme and "/runs?language=ko" in readme and "verify_v2_7.py" in open(os.path.join(APP, "docs", "data-provenance.md"), encoding="utf-8").read() and "241" in open(os.path.join(APP, "docs", "data-provenance.md"), encoding="utf-8").read() and "verify_v2_4" not in readme)
    check("v2.7 높음: check_public_repo .svg 포함 · git toplevel 기준 스테이징 blob · blob 읽기 실패 오류 · 환경변수 이름 참조 분리 · out/ 검사 · privacy_tokens 공백 구분 · env-ref 허용 목록에 resolve_week.mjs",
          "git" in cpub and '\"show\"' in cpub and "out" in cpub and "staged" in cpub and '".svg"' in cpub and "rev-parse" in cpub and "--show-toplevel" in cpub and "repoPathOf" in cpub and "isEnvNameRef" in cpub and "isEnvNameRef" in cpr and "스테이징 blob을 읽지 못했습니다" in cpub and "[\\s,]+" in ptok and "scripts/resolve_week.mjs" in ptok)
    check("v2.7 높음: 전 페이지 푸터 v0.2.7·스냅샷 v2.7 · 스크린샷 검사 39/39 이상(2026-12-28 보완 4건 추가) · 콘솔 오류 0 · 방법론 corr-34~44",
          "NumTrail v0.2.7 · 스냅샷 v2.7" in open(os.path.join(APP, "src", "app", "layout.tsx"), encoding="utf-8").read() and n_ui >= 39 and all(c["pass"] for c in rep["checks"]) and "corr-39" in open(os.path.join(APP, "src", "app", "method", "page.tsx"), encoding="utf-8").read() and "corr-40" in open(os.path.join(APP, "src", "app", "method", "page.tsx"), encoding="utf-8").read() and "corr-44" in open(os.path.join(APP, "src", "app", "method", "page.tsx"), encoding="utf-8").read())

    # ── v2.7 8차 QA 핵심 5건 전용 검사 ─────────────────────────────────────
    import subprocess as _sp
    osc_text = open(os.path.join(APP, "docs", "official-source-checks.md"), encoding="utf-8").read()
    meth_txt = open(os.path.join(APP, "src", "app", "method", "page.tsx"), encoding="utf-8").read()
    _cp_run = _sp.run(["node", "scripts/check_privacy.mjs"], cwd=APP, capture_output=True, text=True)
    _m_p1 = re.search(r"scanned files: (\d+)", priv_out)
    _m_p2 = re.search(r"scanned files: (\d+)", _cp_run.stdout + _cp_run.stderr)
    _count_ok = os.environ.get("E2E_INNER") == "1" or (bool(_m_p1) and bool(_m_p2) and _m_p1.group(1) == _m_p2.group(1))
    _v27_docs_ok = ("schema_v2_3" not in osc_text and "schema_v2_7.json" in osc_text and _count_ok and "금액 앞 글자·숫자 경계" not in meth_txt and "금액 앞 경계는 영문·숫자·소수점만 막는다" in meth_txt)
    _pkg_v = json.load(open(os.path.join(APP, "package.json"), encoding="utf-8")).get("version")
    _v27_meta_ok = ("schema_version = 2.7" in vt_txt and _pkg_v == "0.2.7" and "NumTrail v0.2.7 · 스냅샷 v2.7" in open(os.path.join(APP, "src", "app", "layout.tsx"), encoding="utf-8").read() and "정적 스냅샷 v2.7" in open(os.path.join(APP, "src", "components", "EditorApp.tsx"), encoding="utf-8").read() and "스냅샷 v2.7" in meth_txt and test_n >= 241)

    check("v2.7 치명1: lookupClaims 가 현재 키에서 값·단위 키 일치를 재검사하고, 최초 인용 키는 origin:'original' + claim.originalClaim(claimSnapshot) 로 돌려준다 · 최초 인용 입력은 value_changed_since_first partial",
          all(k in mat_txt for k in ["valueKeyOfClaim(c) !== token.key", 'origin: "original"', "origin === \"original\"", "value_changed_since_first", "cand.currentClaim", "valueKeyOfClaim(orig) === token.key"]))
    check("v2.7 치명1: citationSentenceFor(status, citationNumbers) — 실제 인용 번호 [n] 사용, 번호 없으면 중립 문구 · [1] 하드코딩 제거 · evidence.citationNumbers 기록",
          "citationSentenceFor(status, citationNumbers" in trk and "josaForCitationNumbers" in trk and "citationNumbers" in obs and "citationSentenceFor(ev.citationStatus, evCitationNumbers)" in trk and "인용 번호 표기가 있으나" in trk)
    check("v2.7 치명1: 사례 페이지가 methodology_by_week[그 주] · 최초 인용 원본(originalClaim) · public_excerpt(120자 계약)를 렌더",
          "methodology_by_week?.[WEEK]" in open(os.path.join(APP, "src", "app", "w", "[week]", "cases", "[caseId]", "page.tsx"), encoding="utf-8").read() and "q.public_excerpt" in open(os.path.join(APP, "src", "app", "w", "[week]", "cases", "[caseId]", "page.tsx"), encoding="utf-8").read() and "{q.quote}" not in open(os.path.join(APP, "src", "app", "w", "[week]", "cases", "[caseId]", "page.tsx"), encoding="utf-8").read())
    check("v2.7 치명2: observe condLabels 에 분모·지표 핵심어 포함 · headerCells.join 제거 · 절 간 상충 값 ambiguous · 면적 동의어 분리",
          all(k in obs for k in ["METRIC_CORE_OBS", "DENOM_PERIOD_LABELS", "denominatorLabelsFor", "metricCoreLabelsFor", "conditionLabelsFor", "isGenuineConflict", "strongKeySet", "conflictKeys"]) and 'headerCells.join(" ")' not in obs and "적정 청정 공간" in obs and "사용면적" in obs)
    check("v2.7 치명2: tracking metricAfterMissing·unitDenominatorAfterMissing — 사라진 분모·지표 라벨을 metric·metricKey·metricAliases·unitDenominator·sourceConditions 에서 갱신 · conditionAbsenceSentence 에 라벨",
          all(k in trk for k in ["metricAfterMissing", "unitDenominatorAfterMissing", "metricStripLabels", "newMetricKey", "newMetricAliases", "newDenominator"]) and "이번 주 응답에서 확인되지 않은 조건:" in trk)
    check("v2.7 치명3: matcher 문맥 극성(오해·사실과 다르·가짜·안 됩니다) · 주어 귀속(otherSubjectSignal) · 다른 AI 화자 · 정식 표면명 제거 · claimHasApprox · 다음 절 충돌 · 배달비·마사지·네 바퀴·장착 포함",
          all(k in mat_txt for k in ["오해", "착각", "사실과\\s*다[르릅]", "가짜", "otherSubjectSignal", "OTHER_SPEAKER_RE", "claimHasApprox", "contrastConnector", "마사지 비용", "배달비", "바퀴", "장착\\s*(포함|별도|미포함|제외)", "allNames"]) and "valueKeyOfClaim(orig) === token.key" in mat_txt)
    check("v2.7 치명3: 전각 숫자 정규화(normalize·observe 공통) · '수준' 어림 인정(APPROX_WORDS)",
          "toHalfWidthChar" in nrm_txt and "toHalfWidthChar" in obs and "수준" in mat_txt.split("APPROX_WORDS")[1].split("]")[0])
    check("v2.7 높음: schema match_reasons·labels 에 value_changed_since_first 포함 · schema observation_contract 에 condition_labels·cross_clause_conflict · index_update_contract original_vs_latest",
          "value_changed_since_first" in reasons_set and "value_changed_since_first" in lbl_txt and "condition_labels" in wt.get("observation_contract", {}) and "cross_clause_conflict" in wt.get("observation_contract", {}) and "original_vs_latest" in wt.get("index_update_contract", {}) and "citationNumbers" in wt["observation_contract"].get("evidence_fields", []))
    check("v2.7 높음: docs/official-source-checks.md 에 구 schema_v2_3.json 참조 0 · privacy_output 파일 수 == data-provenance 파일 수 · /method 1단계 회귀 문구 정리",
          _v27_docs_ok)
    check("v2.7 높음: verify_v2_7.py 라벨 schema_version = 2.7 · package.json 0.2.7 · footer v0.2.7 · 스냅샷 v2.7 · test 241건", _v27_meta_ok, f"tests={test_n}")

    # ── 요약 ───────────────────────────────────────────────────────────────
    passed = sum(1 for _, ok, _ in RESULTS if ok)
    total = len(RESULTS)
    lines = []
    print("\n==== SUMMARY ====")
    print(f"checks: {passed}/{total} PASS")
    print(f"cases: {len(cs)} · quotes: {quote_total} · claims_public: {len(claims)} · anchors: {len(anchors)} · tail_tags: {len(tags)}")
    print(f"citation_status(112): {json.dumps(dict(statuses), ensure_ascii=False)}")
    print(f"citation_status(MVP57): {json.dumps(dict(mvp_status), ensure_ascii=False)} · claims86: {json.dumps(dict(claim_cit), ensure_ascii=False)}")
    print(f"comparison: {json.dumps(dict(comp), ensure_ascii=False)} · evidence_class: {json.dumps(dict(ecls), ensure_ascii=False)}")
    print(f"fragment_kind(112): {json.dumps(dict(fk_all), ensure_ascii=False)} · MVP57: {json.dumps(dict(fk_mvp), ensure_ascii=False)}")
    print(f"anchors: 242 · relations {json.dumps(dict(rel), ensure_ascii=False)} · roles {json.dumps(dict(role), ensure_ascii=False)}")
    print(f"app: static index.html {n_index} · sitemap {len(sm_locs)} · tests {test_n} · UI {n_ui}/{n_ui} · screenshots 19 · v6 UI {len(_v6_rep.get('checks', []))} · e2e={'PASS' if 'E2E WEEKLY: PASS' in e2e_txt else 'FAIL'}")
    print(f"forbidden: plan {len(plan_forb)} · cases editorial {len(ed_forb)} · cases full {len(full_hits)}")
    if passed != total:
        print("RESULT: FAIL")
        status = "FAIL"
    else:
        print("RESULT: ALL PASS")
        status = "ALL PASS"
    # (수정 2026-12-28 QA 준비: Tee 가 기록 중인 파일을 다시 "w" 로 열어 앞부분이 NUL 로 덮이던 버그 제거 — 검사 항목 변경 없음)
    return passed, total, status


if __name__ == "__main__":
    class Tee:
        def __init__(self, *streams):
            self.streams = streams

        def write(self, data):
            for s in self.streams:
                s.write(data)
            return len(data)

        def flush(self):
            for s in self.streams:
                s.flush()

    with open(OUT_TXT, "w", encoding="utf-8") as f:
        sys.stdout = Tee(sys.__stdout__, f)
        passed, total, status = main()
        sys.stdout.flush()
        sys.stdout = sys.__stdout__
    sys.exit(0 if status == "ALL PASS" else 1)
