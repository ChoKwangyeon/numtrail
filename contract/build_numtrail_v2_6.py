#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
숫자꼬리(NumTrail) v2.6 빌더 (v2.5 → v2.6 · 추가 GenRank API 호출 0회)

입력 : numtrail_cases_v2_5.json · public_index_v2_5.json · schema_v2_5.json · public_cases_v2_5.json (v2.5 보존 — 읽기만 함)
출력 : numtrail_cases_v2_6.json · public_index_v2_6.json · schema_v2_6.json · public_cases_v2_6.json
       numtrail_app/src/data/public_index_v2_6.json · public_cases_v2_6.json
       numtrail_app/src/data/tail_registry.json · tail_status_v2_6.json
       numtrail_app/public/t/{claimId}.json (86개 — 기준 주 2026-12-27 기록으로 초기화)

v2.5 변경 (6차 QA 치명·높음)
  [치명 1 — 보안] check_privacy.mjs · check_public_repo.mjs · verify 스크립트의 개인정보 토큰 하드코딩 제거(별도 코드·로컬 .local / Secret)
  [치명 2 — exact_match 변형·정규화] 앱 코드(matcher.ts·normalize.ts)에서 해결. 데이터는 판정 순서 19단계의 규칙 문구와 이유 목록만 갱신.
  [치명 3 — 주간 관측·조건 승계] observe.mjs·tracking.mjs 에서 해결. 계약(weekly_tracking.observation_contract/index_update_contract) 갱신.
  [높음 — c09-q09] 원문 '약 87만 원' ↔ 저장 값 880000 불일치 → 870000·valueKey 870000~1420000|원 으로 정정.
                    claimId 가 값으로 계산되므로(첫 배포 전) claimId·claimIdInput·tailPath 를 정정된 값으로 다시 계산한다.
  [높음 — CI/E2E] 테스트 fixture 모드·워크플로 순서·E2E 검증 범위 정리(스크립트).
"""
import copy
import hashlib
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
IN_CASES = os.path.join(HERE, "numtrail_cases_v2_5.json")
IN_INDEX = os.path.join(HERE, "public_index_v2_5.json")
IN_SCHEMA = os.path.join(HERE, "schema_v2_5.json")
IN_APP_CASES = os.path.join(HERE, "public_cases_v2_5.json")
OUT_CASES = os.path.join(HERE, "numtrail_cases_v2_6.json")
OUT_INDEX = os.path.join(HERE, "public_index_v2_6.json")
OUT_SCHEMA = os.path.join(HERE, "schema_v2_6.json")
OUT_APP_CASES = os.path.join(HERE, "public_cases_v2_6.json")

_beside = os.path.join(HERE, "numtrail_app")
APP_DIR = os.environ.get("NUMTRAIL_APP_DIR") or (_beside if os.path.isdir(_beside) else os.path.dirname(HERE))
APP_DATA_DIR = os.path.join(APP_DIR, "src", "data")
APP_TAGS_DIR = os.path.join(APP_DIR, "public", "t")

WEEK = "2026-12-27"
METHODOLOGY = "7.3"
SITE_ORIGIN_PLACEHOLDER_FORBIDDEN = "numtrail.example"
TAIL_PATH_RE = re.compile(r"^/t/clm_[0-9a-f]{12}/$")

TAIL_STATUSES = ["present", "value_changed", "conditions_changed", "not_found", "ambiguous", "not_checked"]
TAIL_STATUS_ALIASES = {"changed": "value_changed", "disappeared": "not_found", "model_changed": "ambiguous", "not_tracked": "not_checked"}

FALSE_ABSENCE_PATTERNS = [
    r"출처는\s*(?:이\s*)?(?:답변에|여기|문장에)?\s*적혀\s*있지\s*않습니다",
    r"출처가\s*(?:이\s*)?(?:답변에|여기)?\s*없습니다",
    r"출처는\s*없습니다",
    r"출처\s*미기재",
    r"출처\s*불명",
    r"출처\s*미상",
]

CLAIM_SNAPSHOT_KEYS = [
    "claimId", "evidenceId", "quoteId", "caseId", "questionSlug", "questionText", "questionId",
    "genrankQuestionUrl", "aiSurface", "modelId", "measuredAt", "measuredWeek", "methodologyVersion",
    "responseId", "responseHash", "rawNumber", "normalizedValue", "min", "max", "unit", "unitDenominator",
    "valueKey", "target", "targetAliases", "targetGeneric", "metric", "metricClass", "metricKey",
    "metricAliases", "populationLabel", "asOfLabel", "spec", "publicExcerpt", "visibility",
    "citationStatus", "officialSourceCheck", "valueSpan", "quoteSpan", "sourceConditions",
    "missingConditions", "checklist", "conditionStatus", "evidenceAnchors", "sentenceCore",
    "conditionAbsenceSentence", "officialNote", "citationSentence", "citationAbsenceScope", "sourceLine",
    "tailPath", "copySentence", "absenceStatements", "targetEvidence", "trackingKeyCanonical",
    "firstMeasuredWeek", "firstEvidenceId", "firstQuoteId",
]


def tracking_key_base(cl):
    return "|".join([cl["questionId"], cl["modelId"], cl["target"], cl["metric"], cl["unitDenominator"]])


def tracking_key_canonical(cl, seen):
    base = tracking_key_base(cl)
    n = seen.get(base, 0) + 1
    seen[base] = n
    return base if n == 1 else f"{base}|#{n}"


def sha12(s):
    return hashlib.sha256(s.encode("utf-8")).hexdigest()[:12]


def build_value_unit_keys(claims):
    vuk = {}
    for c in claims:
        if c.get("min") is not None and c.get("max") is not None:
            k = f"range:{c['min']}|{c['max']}|{c['unit']}"
        elif c.get("normalizedValue") is not None:
            k = f"point:{c['normalizedValue']}|{c['unit']}"
        else:
            head = str(c.get("valueKey", "")).split("|")[0]
            k = f"range:{head.replace('~', '|')}|{c['unit']}" if "~" in head else f"point:{head}|{c['unit']}"
        vuk.setdefault(k, [])
        if c["claimId"] not in vuk[k]:
            vuk[k].append(c["claimId"])
    return vuk


def main():
    v24 = json.load(open(IN_CASES, encoding="utf-8"))
    idx24 = json.load(open(IN_INDEX, encoding="utf-8"))
    schema = json.load(open(IN_SCHEMA, encoding="utf-8"))
    app_cases = json.load(open(IN_APP_CASES, encoding="utf-8")) if os.path.isfile(IN_APP_CASES) else None
    if app_cases is None:
        app_cases = json.load(open(os.path.join(APP_DATA_DIR, "public_cases_v2_4.json"), encoding="utf-8"))

    v25 = copy.deepcopy(v24)
    v25["schema_version"] = "2.6"
    v25["meta"]["schema_ref"] = "schema_v2_6.json"
    v25["meta"]["contract_version"] = "2.6"
    v25["meta"]["title"] = "숫자꼬리(NumTrail) — GenRank.com 캐시 실데이터 검증 사례 v2.6 (7차 실구현 QA 치명·높음 수정)"
    v25["meta"]["generated_at_kst"] = "2026-12-28 KST (v2.6)"
    v25["meta"]["public_index_file"] = "public_index_v2_6.json"

    claims = v25["claims"]
    assert len(claims) == 86, len(claims)
    claim_ids_before = [c["claimId"] for c in claims]

    fixed_id_map = {}

    claims_by_id = {c["claimId"]: c for c in claims}

    # ── 1) trackingKeyCanonical 5필드 ──
    _tk_seen = {}
    for cl in claims:
        cl["trackingKeyCanonical"] = tracking_key_canonical(cl, _tk_seen)
    assert len({c["trackingKeyCanonical"] for c in claims}) == 86

    # ── 2) tail tags: 기준 주 1개 기록으로 초기화 ──
    old_tags = v24.get("tail_tags", {})
    old_tag_by_evidence = {}
    for cid, t in old_tags.items():
        old_tag_by_evidence.setdefault((t.get("evidenceId"), t.get("rawNumber")), t)
    tail_tags = {}
    registry_entries = {}
    status_summary = {}
    for cl in claims:
        cid = cl["claimId"]
        tk = cl["trackingKeyCanonical"]
        registry_entries[tk] = {
            "claimId": cid,
            "firstSeenWeek": WEEK,
            "lastSeenWeek": WEEK,
            "target": cl["target"],
            "metric": cl["metric"],
            "modelId": cl["modelId"],
            "questionId": cl["questionId"],
        }
        snap = {k: copy.deepcopy(cl[k]) for k in CLAIM_SNAPSHOT_KEYS if k in cl}
        old_t = old_tag_by_evidence.get((cl["evidenceId"], cl["rawNumber"]), {})
        tk_obj = old_t.get("trackingKey") or {
            "questionId": cl["questionId"], "modelId": cl["modelId"], "target": cl["target"],
            "metric": cl["metric"],
            "value": cl["normalizedValue"] if cl["normalizedValue"] is not None else [cl["min"], cl["max"]],
            "unitDenominator": cl["unitDenominator"],
        }
        if cl["evidenceId"] == "c09-q09" and cl["min"] == 870000:
            # c09-q09 정정 값이 trackingKey.value 요약에도 반영되게 한다
            tk_obj = {**tk_obj, "value": [cl["min"], cl["max"]]}
        tail_tags[cid] = {
            "tagId": cid,
            "claimId": cid,
            "evidenceId": cl["evidenceId"],
            "caseId": cl["caseId"],
            "questionSlug": cl["questionSlug"],
            "questionText": cl["questionText"],
            "genrankQuestionUrl": cl["genrankQuestionUrl"],
            "aiSurface": cl["aiSurface"],
            "modelId": cl["modelId"],
            "measuredAt": cl["measuredAt"],
            "measuredWeek": cl["measuredWeek"],
            "methodologyVersion": cl["methodologyVersion"],
            "responseId": cl["responseId"],
            "responseHash": cl["responseHash"],
            "target": cl["target"],
            "metric": cl["metric"],
            "rawNumber": cl["rawNumber"],
            "normalizedValue": cl["normalizedValue"],
            "min": cl["min"],
            "max": cl["max"],
            "unit": cl["unit"],
            "unitDenominator": cl["unitDenominator"],
            "valueKey": cl["valueKey"],
            "trackingKey": tk_obj,
            "trackingKeyCanonical": tk,
            "firstSeenWeek": WEEK,
            "lastSeenWeek": WEEK,
            "weeks": [
                {
                    "week": WEEK,
                    "status": "present",
                    "measuredAt": cl["measuredAt"],
                    "methodologyVersion": METHODOLOGY,
                    "evidenceId": cl["evidenceId"],
                    "quoteId": cl["quoteId"],
                    "valueSpan": cl["valueSpan"],
                    "note": "측정 시점 저장본에서 같은 응답·같은 값·같은 단위를 확인",
                    "evidence": None,
                    "source": "collected",
                    "missingConditions": [],
                }
            ],
            "weekCount": 1,
            "latestStatus": "present",
            "trackingComparison": "single_week_no_comparison",
            "trackingNote": f"측정 주 {WEEK} 1개만 기록되어 있습니다. 측정 시점 고정 기록입니다. 주간 비교는 다음 주 관측이 쌓이면 표시합니다.",
            "statusEnum": TAIL_STATUSES,
            "statusAliases": TAIL_STATUS_ALIASES,
            "tailPath": cl["tailPath"],
            "note": "숫자가 사라졌다고 틀린 것은 아닙니다 — '이번 주 답변에는 없음'까지만 표시합니다. 상태 6종: present·value_changed·conditions_changed·not_found·ambiguous·not_checked.",
            "officialSourceCheck": "not_performed",
            "citationStatus": cl["citationStatus"],
            "visibility": cl["visibility"],
            "claimSnapshot": snap,
        }
        status_summary[cid] = {
            "latestStatus": "present",
            "weekCount": 1,
            "latestWeek": WEEK,
            "trackingComparison": "single_week_no_comparison",
        }
    v25["tail_tags"] = tail_tags

    # ── 3) schema v2.6 ──
    schema["schema_version"] = "2.6"
    schema["generated_at_kst"] = "2026-12-28 KST (v2.6)"
    schema["data_week"] = WEEK
    schema["title"] = "숫자꼬리(NumTrail) 단일 기준 계약 v2.6"

    dorder = schema["match_decision_order"]
    step = {d["id"]: d for d in dorder}
    step["extract_numeric_tokens"]["rule"] = (
        "문장에서 숫자+단위 토큰을 정규화 추출. 복합 배율(1억 2천만 원=120,000,000 · 9만4000원=94,000원 · 9만 4,000원=94,000원 · 9만 4천원=94,000원 · 9.4만 원=94,000원), "
        "음수 부호 유지(-94,000원 · 범위 -1~2㎡), m²/㎡ 인식, 혼합 단위 범위(1㎡~2평)는 두 토큰으로 분리, '평균'의 '평'을 면적 단위로 오인하지 않음, "
        "'원대'는 근사(approx) 표시, 소수 정밀도 유지(10.001㎡), 천 단위 쉼표는 3자리 묶음만 인정(1,2원→2원), 글자 뒤 하이픈을 범위로 오인하지 않음(TA21 - 94,000원), "
        "금액 본문 앞 글자·숫자 경계 금지(TA21 9만4000원 → 94,021원 아님, 9만4000원=94,000원), 백슬래시 이스케이프(11\\\\~13만원)는 원문 위치 지도(map)로 start/end/raw 를 원문 기준 보존. 숫자가 없으면 no_match(no_numeric_token)"
    )
    step["clause_attribution"]["rule"] = (
        "숫자마다 문장부호·연결어미로 나눈 절(span) 안에서 판정한다. 숫자 절 앞뒤에 쉼표·연결어미로 이어진 '숫자 없는 절'과 **앞뒤 숫자 없는 문장**을 문맥으로 붙여 조건·부정을 버리지 않는다"
        "(205/55R16 기준, … / …이며 장착비 포함입니다 / …입니다. 사실이 아닙니다 / …입니다. 장착비 포함입니다 / GPT-6 Luna가 추천합니다. 가격은 94,000원입니다). "
        "숫자 절에 대상이 없고 바로 앞 문장에 숫자가 없으며 대상 어휘가 있으면 앞 문장의 대상을 잇는다. 숫자가 있는 다른 절·문장의 조건은 붙이지 않는다"
    )
    step["target_filter"]["rule"] = (
        "문맥 절(과 이어받은 앞 문장)에 대상 어휘가 하나도 없으면 no_match(target_missing). 대상 어휘는 **별칭 경계**로 판정한다 — TA21 은 TA210 에 걸리지 않는다(부분 문자열 금지). "
        "대상이 맞지 않는 후보를 제거(남은 0개 → no_match(target_mismatch))"
    )
    step["multiple_candidates"]["rule"] = (
        "후보가 2개 이상이면 절의 통계 지표(평균·최저·중간값·면적 등)로 먼저 걸러 1개만 남으면 그 후보로 진행한다. 그래도 2개 이상이면 ambiguous_match — 사용자가 고르기 전에는 교열문을 만들지 않는다. "
        "사용자가 고른 뒤에도 7~18단계 검사를 다시 실행한다(evaluatePicked)"
    )
    step["target_specific"]["rule"] = (
        "후보 1개라도 절의 대상이 포괄 명칭뿐이면 partial_match(target_generic). 다른 제품·비교 표현(다른 제품·타 제품·~과 달리·타사)이 있으면 partial_match(other_target_needs_confirmation)"
    )
    step["surface_check"]["rule"] = "문맥 절(앞뒤 숫자 없는 문장 포함)에 다른 AI 표면 이름이 있으면 partial_match(surface_mismatch)"
    step["metric_synonym_check"]["rule"] = (
        "문맥 절(앞뒤 숫자 없는 문장 포함)의 지표 어휘를 모두 검사한다. 통계 종류(평균·최저·최고·중간값·평당·총공사비·비율·면적)가 원문과 다르거나 동의어 미확인(청정면적↔사용면적)이면 partial_match(metric_needs_confirmation). "
        "가격·판매가 같은 포괄 어휘가 '최저'를 덮지 않는다"
    )
    step["negation_check"]["rule"] = (
        "자기 절에 부정 표현(아닙니다·아니라·아닌·않습니다·틀렸·어렵 등)이 있으면 exact_match 금지 → partial_match(negation_detected). "
        "옆 절·앞뒤 문장의 부정은 **값·주장을 가리킬 때만**(사실·말·것·값·가격·숫자·정도·보기 어렵·그렇지 않습니다 등) 값을 부정하는 말로 본다 — '재고가 많지 않습니다' 같은 별개 진술은 통과"
    )
    step["bound_comparison_check"]["rule"] = (
        "문맥 절에 범위·비교 표현(미만·이하·초과·이상·보다·넘게·넘는·이내·부터)이 있는데 원문 숫자 표현·지표에 같은 말이 없으면 partial_match(bound_needs_confirmation). "
        "예: 94,000원 미만 / 94,000원보다 싸야 / 94,000원부터 시작 / 94,000원 이내. 원문 '50만원 이상'은 통과. "
        "값 변화·추세(올랐습니다·오른·인상·상승·하락·내렸·떨어·변동)가 원문에 없으면 partial_match(trend_needs_confirmation)"
    )
    step["quantity_denominator_check"]["rule"] = (
        "문맥 절의 수량(2 이상: 4개·4개당·네 개·4짝·한 세트 / 한글 수사·짝 포함)이나 기간(1주·일주일·한 달·1개월·1일·하루…)이 원문 unitDenominator 와 **수량값·단위까지** 다르면 partial_match(unit_denominator_needs_confirmation). "
        "숫자를 떼고 남은 단위 글자('개')가 원문 '개당'에 포함된다는 이유로 통과시키지 않는다. 예: 4개에 94,000원 vs 원/개 / 산후조리원 일주일·1주·한 달 평균 vs 원/2주. "
        "날짜의 '27일'(12월 27일)·연도(2024년)는 수량·기간 분모로 보지 않는다. 숫자 앞뒤 경계 검사로 'TA21 장점'의 '21 장'을 수량으로 오인하지 않는다"
    )
    step["qualifier_check"]["rule"] = (
        "가격·상품 상태 한정어(정가·공식 정가·할인가·회원가·특별가·행사가·소비자가·출고가·도매가·중고·신품·리퍼·면세·할인·세일·특가·쿠폰가 등)가 문맥 절에 있고 원문 지표·숫자 표현에 같은 말이 없으면 partial_match(qualifier_needs_confirmation). "
        "예: 공식 정가는 94,000원 / 94,000원 할인 중. 원문 '공식몰 정가'·'공회원 할인가'는 통과"
    )
    step["exclusion_check"]["rule"] = "문맥 절에 제외 표현(제외한·제외하고·빼고·말고·이외·외에)이 있으면 partial_match(exclusion_detected). 예: TA21을 제외한 타이어는 94,000원"
    step["population_check"]["rule"] = (
        "문맥 절의 범위·모집단 어휘(주요 지역 포함: 전국·서울·경기·인천·부산·대구·대전·광주…·수도권·비수도권·서울 일반실·민간·공공 등)를 원문 populationLabel 과 대조. "
        "검출된 모집단이 여러 개면 **모두** 원문 표 열과 맞아야 통과한다(예: '전국 및 서울 평균' → 전국 표 열 하나만 맞으면 partial_match(population_needs_confirmation)). "
        "원문에 없으면 input_condition_not_in_source"
    )
    step["input_condition_check"]["rule"] = (
        "문맥 절에만 있는 규격(205/55R16 등)·시점(2024년 등)·부가 조건(장착비 포함/별도·VAT·배송비 등)이 원문 근거에 없으면 partial_match(input_condition_not_in_source) + '이 조건은 원문에 없습니다: …'. "
        "부가 조건은 포함/별도 접미사를 벗긴 핵심 어휘만으로 일치라 하지 않으며, 원문에 반대 옵션이 있으면 partial_match(condition_conflict). "
        "원문 기준 시점과 **정규화 값이 다르면** partial_match(time_needs_confirmation) — 연도만 같은 경우를 통과시키지 않는다"
    )
    step["approx_check"]["rule"] = "'94,000원대'·'…정도/가량/내외' 같은 어림 표현은 원문 숫자 표현이 같은 어림형일 때만 exact_match, 아니면 partial_match(approx_value_needs_confirmation)"
    step["exact_match"]["rule"] = "1~17을 모두 통과(단일 후보 + 대상 구체 일치·경계 통과 + 다른 제품·추세·부정·비교·분모·한정어·제외·모집단 전체 일치·입력 전용 조건·근사 불일치 없음)일 때만 exact_match"

    reasons = schema.get("match_reasons", [])
    for r in ["other_target_needs_confirmation", "trend_needs_confirmation"]:
        if r not in reasons:
            reasons.append(r)
    schema["match_reasons"] = reasons

    wt = schema["weekly_tracking"]
    wt["observation_contract"] = {
        "extractor": "scripts/lib/observe.mjs (v2.5 절·셀 단위 귀속)",
        "unit": "같은 문장(절) 또는 같은 표 행(셀) 안에 대상 이름과 숫자+단위가 함께 있을 때만 그 숫자 주장의 관측. 대상이 나온 문장에 같은 단위 숫자가 없을 때만 앞뒤 2문장 문맥(same_paragraph)까지 본다",
        "attribution": (
            "절(쉼표·세미콜론·연결어미) 단위로 귀속한다: 'TA21은 110,000원이고 다른 제품은 94,000원입니다' 의 94,000원은 '다른 제품' 절이라 TA21 값이 아니다. "
            "'다른 제품·타 제품·~과 달리' 표현, 같은 질문 다른 제품 이름, 다른 지표 어휘(장착비·배송비·사용면적 등), 원문 표 열과 다른 모집단 어휘가 있는 절의 숫자는 버린다. "
            "표는 머리글의 같은 열만 보고, 캡션(제목 줄)에 대상이 있으면 행에 대상명이 없어도 그 표 값을 본다. "
            "부정된 값('94,000원이 아니라 110,000원')·다음 문장의 부정('사실이 아닙니다')은 기대 값으로 보지 않는다"
        ),
        "condition_scope": "조건(모집단·기준 시점·규격)은 응답 전체가 아니라 값이 있는 그 문장·표 행(같은 열 머리글 포함)에서 확인한다 — 다른 문장의 '전국 기준'을 끌어와 present 로 오판하지 않는다",
        "evidence_fields": ["rawNumber", "valueKey", "excerpt(≤120자)", "sentenceSpan", "excerptSpan", "valueSpan", "anchors", "responseHash", "citationStatus"],
        "response_missing": "응답이 없거나 status 실패인 모델은 responseStatus=missing|failed → 상태 not_checked. status 가 failed·error·unavailable·timeout 이면 응답 텍스트가 남아 있어도 ok 로 기록하지 않는다",
        "empty_observation_list": "관측 목록이 null 이거나 빈 배열이면 전부 not_checked (not_found 아님)",
        "verified_at_collection": "앵커 span==원문·발췌⊂문장·발췌≤120자 를 수집 시점에 강제 확인(원문 전문은 저장하지 않는다)",
    }
    wt["index_update_contract"] = {
        "rule": "각 꼬리표의 weeks 중 present·value_changed·conditions_changed 이면서 evidence 가 있는 가장 늦은 주로 공개 색인 claim 을 다시 만든다",
        "preserved": ["claimId", "tailPath", "trackingKeyCanonical", "targetGeneric", "checklist", "metric", "unitDenominator"],
        "condition_reset": (
            "새 주에서 확인되지 않은 조건(week.missingConditions — 모집단·기준 시점·규격 라벨)은 이전 주에서 승계하지 않는다. "
            "해당 populationLabel/asOfLabel/spec 을 null 로 하고 sourceConditions 에서 제거하며 missingConditions 에 '(이번 주 응답에서 확인되지 않음)'을 넣고 conditionStatus 를 condition_missing 으로 둔다. "
            "생성 문장(sentenceCore)은 확인되지 않은 모집단·시점·규격 라벨을 지표 문구에서 빼고 쓴다. 생성 문장·복사문에 확인되지 않은 조건을 단정하지 않는다"
        ),
        "condition_absence": "conditionAbsenceSentence 는 새 주 응답 기준으로 다시 만든다(빈 문자열로 지우지 않는다). 원문에 없는 조건 안내(체크리스트)와 이번 주에 확인되지 않은 조건 문장을 유지한다",
        "preserved_first": "최초 인용(1주차 claim 원문)은 꼬리표 claimSnapshot 에 불변 보존. 색인 claim 에는 firstMeasuredWeek·firstEvidenceId·firstQuoteId 로 남긴다",
        "not_found": "not_found·ambiguous·not_checked 는 꼬리표 기록에만 남기고 색인 값은 바꾸지 않는다",
        "rebuild": "value_unit_keys·generated_for_week·tail_weeks_measured·weekly_tracking 재계산",
    }
    wt["workflow"] = [
        "scripts/resolve_week.mjs — /runs 로 완료된 최신 주를 판별(하드코딩 주 없음)",
        "scripts/fetch_snapshot.mjs — 그 주만 수집(week_start·X-GenRank-Stale 검증), 절·셀 단위 관측, status 실패는 텍스트가 있어도 failed, 실패 시 부분 커밋 금지",
        "contract/build_numtrail_v2_5.py — 저장소 안에서 기준 주 색인 재빌드",
        "scripts/update_weekly_tracking.mjs — data/snapshots/*/observed_claims.json 을 주 순서로 재적용(멱등), 색인 claim 갱신(확인되지 않은 조건 초기화)",
        "npm test → npm run check:privacy → node scripts/check_public_repo.mjs → npm run build → contract/verify_v2_5.py — 통과 시에만 커밋(CI 순서: 테스트 → 빌드 → verify)",
    ]

    # ── v2.6 계약 갱신 (7차 QA 치명 3 + 높음 2) ──
    step["extract_numeric_tokens"]["rule"] = (
        "문장에서 숫자+단위 토큰을 정규화 추출. 복합 배율(1억 2천만 원=120,000,000 · 9만4000원=94,000원 · 9만 4,000원=94,000원 · 9만 4천원=94,000원 · 9.4만 원=94,000원), "
        "복합 금액 범위(9만 4천 원에서 11만 원=94,000~110,000원), 음수 부호 유지(-94,000원 · 범위 -1~2㎡), m²/㎡ 인식, 혼합 단위 범위(1㎡~2평)는 두 토큰으로 분리, '평균'의 '평'을 면적 단위로 오인하지 않음, "
        "'약·대략·약간·총·₩' 접두어와 '원대' 근사(approx) 표시(약 371만 원 → raw '약 371만 원'), 소수 정밀도 유지(10.001㎡), 천 단위 쉼표는 3자리 묶음만 인정(1,2원→2원), 글자 뒤 하이픈을 범위로 오인하지 않음(TA21 - 94,000원), "
        "금액 본문 앞 경계는 영문·숫자·소수점만 막는다(TA21 9만4000원 → 94,021원 아님 · 가격은94,000원·약94,000원 → 94,000원), 천 단위 쉼표 뒤에서 시작한 조각 금지(TA2194,000원 → 0원 없음), "
        "백슬래시 이스케이프(11\\\\~13만원)는 원문 위치 지도(map)로 start/end/raw 를 원문 기준 보존. 숫자가 없으면 no_match(no_numeric_token)"
    )
    step["target_filter"]["rule"] = (
        "문맥 절(과 이어받은 앞 문장)에 대상 어휘가 하나도 없으면 no_match(target_missing). 대상 어휘는 **별칭 경계**로 판정한다 — TA21 은 TA210 에 걸리지 않는다(부분 문자열 금지). "
        "대상이 맞지 않는 후보를 제거(남은 0개 → no_match(target_mismatch))"
    )
    step["target_specific"]["rule"] = (
        "후보 1개라도 절의 대상이 포괄 명칭뿐이면 partial_match(target_generic). 다른 제품·비교 표현(다른 제품·타 제품·~과 달리·타사·대신)이 있거나, "
        "문장에 다른 제품 실명(넥센 AU5·금호 KU50·한국 키너지 같은 브랜드·영문+숫자 모델명 토큰·색인 모델명)이 있으면 partial_match(other_target_needs_confirmation)"
    )
    step["surface_check"]["rule"] = (
        "앞뒤 숫자 없는 문장을 포함한 문맥에 다른 AI 답변 이름(표면 이름 6개 + ChatGPT·GPT·제미나이·Gemini·클로드·Claude·그록·Grok·코파일럿·퍼플렉시티 등 사람들이 쓰는 이름)이 있으면 partial_match(surface_mismatch)"
    )
    step["metric_synonym_check"]["rule"] = (
        "문맥 절(앞뒤 숫자 없는 문장 포함)의 지표 어휘를 모두 검사한다. 통계 종류(평균·최저·최고·중간값·평당·총공사비·비율·면적)가 원문과 다르거나 동의어 미확인(청정면적↔사용면적) 이거나 "
        "다른 지표 어휘(공임·렌탈료·교체비)이면 partial_match(metric_needs_confirmation). 가격·판매가 같은 포괄 어휘가 '최저'를 덮지 않는다"
    )
    step["bound_comparison_check"]["rule"] = (
        "문맥 절에 범위·비교 표현(미만·이하·초과·이상·보다·넘게·넘는·넘습니다·넘어·이내·부터·최소·최대·적어도)이 있는데 원문 숫자 표현·지표에 같은 말이 없으면 partial_match(bound_needs_confirmation). "
        "값 변화·추세(올랐습니다·오른·인상·상승·하락·내렸·떨어·변동)나 지난 시점 표현(예전·이전에·과거·작년·지난해·한때)이 원문에 없으면 partial_match(trend_needs_confirmation). "
        "바로 다음 문장이 같은 단위의 다른 값을 '실제 가격은 …' 등으로 말하면 partial_match(conflicting_value_needs_confirmation)"
    )
    step["quantity_denominator_check"]["rule"] = (
        "문맥 절의 수량(2 이상: 4개·4개당·네 개·4짝·한 세트, 불특정 복수 수량: 두세 개·몇 개·여러 개·수 개 / 한글 수사·짝 포함)이나 기간(1주·일주일·한 달·1개월·1일·하루…)이 원문 unitDenominator 와 **수량값·단위까지** 다르면 partial_match(unit_denominator_needs_confirmation). "
        "날짜의 '27일'(12월 27일)·연도(2024년)는 수량·기간 분모로 보지 않는다. 숫자 앞뒤 경계 검사로 'TA21 장점'의 '21 장'을 수량으로 오인하지 않는다"
    )
    step["qualifier_check"]["rule"] = (
        "가격·상품 상태 한정어(정가·공식 정가·할인가·회원가·특별가·행사가·소비자가·출고가·도매가·중고·신품·리퍼·면세·할인·세일·특가·쿠폰가·쿠폰 적용가·특실·일반실·1인실 등)가 문맥 절에 있고 원문 지표·숫자 표현에 같은 말이 없으면 partial_match(qualifier_needs_confirmation). "
        "예: 공식 정가는 94,000원 / 94,000원 할인 중 / TA21 94,000원 쿠폰 적용가 / 산후조리원 특실 평균. 원문 '공식몰 정가'·'공회원 할인가'는 통과"
    )
    step["exclusion_check"]["rule"] = "문맥 절에 제외 표현(제외한·제외하고·빼고·말고·대신·이외·외에)이 있으면 partial_match(exclusion_detected). 예: TA21을 제외한 타이어는 94,000원"
    step["approx_check"]["rule"] = "금액 앞 약·대략·약간 접두어(approx)와 '94,000원대'·'…정도/가량/내외' 같은 어림 표현은 원문 숫자 표현이 같은 어림형(약·대·정도)일 때만 exact_match, 아니면 partial_match(approx_value_needs_confirmation)"
    step["exact_match"]["rule"] = "1~17을 모두 통과(단일 후보 + 대상 구체 일치·경계 통과 + 다른 제품·다른 AI 이름·추세·부정·비교·분모·한정어·제외·모집단 전체 일치·입력 전용 조건·충돌 값 진술·근사 불일치 없음)일 때만 exact_match"
    for r in ["conflicting_value_needs_confirmation"]:
        if r not in reasons:
            reasons.append(r)
    schema["match_reasons"] = reasons
    wt["observation_contract"]["extractor"] = "scripts/lib/observe.mjs (v2.6 절·셀 단위 귀속 · 값/조건 동시 변화 · 열별 머리글)"
    wt["observation_contract"]["attribution"] = (
        "절(쉼표·세미콜론·연결어미) 단위로 귀속한다: 'TA21은 110,000원이고 다른 제품은 94,000원입니다' 의 94,000원은 '다른 제품' 절이라 TA21 값이 아니다. "
        "'다른 제품·타 제품·~과 달리' 표현, 같은 질문 다른 제품 이름, 다른 제품 실명(넥센 AU5·금호 KU50·한국 키너지)과 영문+숫자 모델명 토큰, 다른 지표 어휘(장착비·배송비·사용면적·공임·렌탈료 등), 원문 표 열과 다른 모집단 어휘가 있는 절의 숫자는 버린다. "
        "수량·기간 분모('4개에'·'일주일' vs unitDenominator)가 다르거나, 범위·비교 표현('이상'·'최소'·'넘습니다')이 이 주장의 숫자 표현에 없으면 거른다. 같은 절·셀에 서로 다른 값이 함께 있으면 present 가 아니라 ambiguous 로 둔다. "
        "표는 머리글의 같은 열만 보고(표현 차이 '가격대'↔'가격'은 동의어 그룹으로 맞춤), 캡션(제목 줄)에 대상이 있으면 행에 대상명이 없어도 그 표 값을 본다. "
        "부정된 값('94,000원이 아니라 110,000원')·다음 문장의 부정('사실이 아닙니다')은 기대 값으로 보지 않는다"
    )
    wt["observation_contract"]["condition_scope"] = (
        "조건(모집단·기준 시점·규격)은 응답 전체나 머리글 전 열이 아니라 **값이 있는 절(문장)·값 셀 + 같은 열 머리글**에서만 확인한다. "
        "다른 절의 모집단('다른 통계는 전국 기준입니다')·다른 열 머리글을 끌어와 present 로 오판하지 않는다"
    )
    wt["observation_contract"]["condition_on_candidate"] = (
        "값이 달라진 후보(value_changed) 분기에서도 같은 범위로 조건 검사를 수행해 missingConditions·conditionChanged 를 기록한다 — "
        "값과 조건이 동시에 바뀌어도 사라진 조건이 최신 claim 에 승계되지 않는다"
    )
    wt["index_update_contract"]["condition_reset"] = (
        "새 주에서 확인되지 않은 조건(week.missingConditions — 모집단·기준 시점·규격 라벨)은 이전 주에서 승계하지 않는다(값 일치·값 변경 주 모두). "
        "해당 populationLabel/asOfLabel/spec 을 null 로 하고 sourceConditions 에서 제거하며 missingConditions 에 '(이번 주 응답에서 확인되지 않음)'을 넣고 conditionStatus 를 condition_missing 으로 둔다. "
        "생성 문장(sentenceCore)은 확인되지 않은 모집단·시점·규격 라벨을 지표 문구에서 빼고, 단정('값은 …입니다') 대신 원문 인용 ('…값을 X라고 적었습니다')으로 쓰며 확인된 숫자 표현(약·대 포함)을 그대로 쓴다. 생성 문장·복사문에 확인되지 않은 조건을 단정하지 않는다"
    )
    wt["index_update_contract"]["citation_sentence"] = "citationSentenceFor() 는 none·unresolved·answer_level·direct_confirmed 를 구분한다 — unresolved 는 '인용 번호 [n]이 있으나 이 숫자와 연결된 출처인지는 확인하지 못했습니다' 로 문장을 유지한다"
    wt["index_update_contract"]["original_value_lookup"] = (
        "original_value_unit_keys — 기준 주(최초 인용)의 값·단위 키를 따로 저장해 교열기 검색이 최초 인용 값과 최신 관측 값을 함께 찾는다. "
        "색인 claim 에 firstRawNumber·firstValueKey 를 보존해 결과에 '최초(2026-12-27): 약 371만 원 → 이번 주(2027-01-03): 410만 원' 을 함께 표시한다"
    )
    wt["index_update_contract"]["methodology_sync"] = "methodology_by_week 를 기록하고 최신 측정 주의 methodologyVersion 을 색인 methodology_version 에 반영한다(방법론 버전 혼합 방지)"
    wt["index_update_contract"]["rebuild"] = "value_unit_keys·original_value_unit_keys·generated_for_week·tail_weeks_measured·methodology_version·methodology_by_week·weekly_tracking 재계산"
    wt["workflow"] = [
        "scripts/resolve_week.mjs — /runs 로 완료된 최신 주를 판별(하드코딩 주 없음)",
        "scripts/fetch_snapshot.mjs — 그 주만 수집(week_start·X-GenRank-Stale 검증), 절·셀 단위 관측(v2.6 의미 규칙), status 실패는 텍스트가 있어도 failed, 실패 시 부분 커밋 금지",
        "contract/build_numtrail_v2_6.py — 저장소 안에서 기준 주 색인 재빌드",
        "scripts/update_weekly_tracking.mjs — data/snapshots/*/observed_claims.json 을 주 순서로 재적용(멱등), 색인 claim 갱신(확인되지 않은 조건 초기화·최초 인용 키 보존·방법론 동기화)",
        "npm test → npm run check:privacy → node scripts/check_public_repo.mjs(스테이징 blob + out/ 포함) → npm run build → contract/verify_v2_6.py — 통과 시에만 커밋(CI 순서: 테스트 → 빌드 → verify)",
    ]
    schema["summary"]["tail_measured_weeks"] = [WEEK]
    schema["summary"]["tail_claim_ids_preserved"] = 86
    schema["site_origin"]["policy"] = schema["site_origin"]["policy"]

    # ── 4) meta ──
    meta = v25["meta"]
    meta["claim_id_policy"]["tracking_key_fields"] = ["questionId", "modelId", "target", "metric", "unitDenominator"]
    meta["claim_id_policy"]["tail_statuses"] = TAIL_STATUSES
    meta["tail_tracking"] = {
        "measured_weeks": [WEEK],
        "week_count": 1,
        "comparison_available": False,
        "honest_label": "측정 시점 고정 기록",
        "registry_file": "src/data/tail_registry.json",
        "compare_script": "scripts/update_weekly_tracking.mjs",
        "observe_script": "scripts/lib/observe.mjs",
    }
    meta["v2_5_changes_from_v2_4"] = [
        {"what": "공개될 점검 스크립트(check_privacy.mjs·check_public_repo.mjs·verify)에 실제 개인정보 토큰 목록 하드코딩(6차 QA Claude TOP1)", "v2.5": "토큰 목록을 코드에서 전부 제거. 환경변수 PRIVATE_TOKENS 또는 gitignore 된 .local/privacy_tokens.json 에서 읽고, 없으면 안내 후 exit 1(안전 중단). 자기 파일·verify·build 예외 제거. 이메일·전화 패턴 검사를 문서·스크립트 전체로 확장"},
        {"what": "자유 입력 exact_match 변형·정규화 오류 — 4개·할인 중·올랐습니다·부터 시작·이내·과 달리·TA210·다른 제품·사실이 아닙니다(다음 문장)·보기 어렵습니다·부산 기준·일주일/한 달·전국 및 서울·9만4000원→94,021원·9만 4,000원→4,000원·12월 27일/21 장 과잉 확인·재고 부정 과잉 partial·11\\~13만원 span", "v2.5": "별칭 경계 검사·다른 제품 표현·추세·범위(이내·부터)·한정어(할인)·한글 수량/기간·값 부정 귀속(재고 부정문 통과)·복수 모집단 전체 일치·기준 시점 정규화 일치·금액 앞 경계+SINGLE_BODY 확장(9만 4,000원/9만 4천원/9.4만 원=94,000원)·원문 위치 지도(map) span·앞뒤 숫자 없는 문장 문맥·날짜/낱말 경계"},
        {"what": "주간 관측 오판(같은 문장 다른 제품·같은 표 행 다른 열·장착비·TA210·서울/전국 조건 혼입·부정 값·표 행 대상 누락) + conditions_changed 뒤 이전 조건 승계·conditionAbsenceSentence 소실·실패 응답 허위 정상 관측", "v2.5": "observe.mjs 절·셀 단위 귀속(다른 제품 별칭·다른 지표·다른 모집단·다른 표 열·부정 값 거름), 표 머리글 같은 열+캡션 대상, 조건은 값이 있는 문장·표 열(머리글 포함)에서만 확인, status 실패는 텍스트가 있어도 failed→not_checked. tracking.mjs rebuildClaimForWeek 가 확인되지 않은 조건을 null·unknown 으로 초기화하고 sentenceCore 에서 라벨을 빼며 conditionAbsenceSentence 를 새 주 기준으로 재생성"},
        {"what": "c09-q09 저장 값 불일치 — 원문 '약 87만 원에서 142만 원' ↔ 저장 880000~1420000", "v2.5": "870000~1420000|원 으로 정정하고 claimId·claimIdInput·tailPath 를 공식(sha256)으로 재계산(첫 배포 전). 86개 전부 tokenize(rawNumber)와 valueKey 일치 검사"},
        {"what": "주간 E2E·CI 검증 범위 불일치 — 워크플로가 빌드 전 verify(out/ 검사) 실행, E2E 가 npm test·빌드·공개 검사 미실행, 테스트가 원문 없는 저장소에서 실패", "v2.5": "워크플로 순서를 npm test → check:privacy → check_public_repo → npm run build → contract/verify 로 바꿈, 테스트(schema.test.ts)가 fixture 모드(원문 없음)에서도 동작, E2E 가 temp 복사본에서 npm test·check_privacy·check_public_repo·build·verify 까지 실행"},
    ]
    corr = [c for c in meta.get("corrections", []) if c.get("id") not in ("corr-29", "corr-30", "corr-31", "corr-32", "corr-33")]
    corr += [
        {"id": "corr-29", "kind": "개인정보 토큰 하드코딩 제거(v2.5)",
         "issue": "check_public_repo.mjs 19행·check_privacy.mjs 18~22행·verify 에 실제 개인정보 문자열(성명·회사명·메일 일부·전화 일부·키 접두사)이 검사 목록으로 하드코딩. 공개 커밋에 남으면 이력에서 되돌리기 어렵다.",
         "verified": "6차 QA Claude TOP1 + 우리 파일 직접 확인. PRIVATE/PRIVATE_TOKENS/PRIVATE_TERMS 목록 실재.",
         "public_handling": "목록을 코드에서 전부 제거. 환경변수 PRIVATE_TOKENS 또는 gitignore 된 .local/privacy_tokens.json 에서 읽고, 없으면 안내 후 exit 1. 자기 파일·verify·build·schema.test 예외 제거."},
        {"id": "corr-30", "kind": "exact_match 변형·정규화 오류 전수 수정(v2.5)",
         "issue": "TA21 4개 94,000원·네 개에·4짝에·한 세트·94,000원 할인 중·올랐습니다·부터 시작·이내·넓센 AU5는 TA21과 달리·다른 제품 비교·TA210·사실이 아닙니다(다음 문장)·장착비 포함(다음 문장)·일주일/한 달 평균·보기 어렵습니다·부산 기준·전국 및 서울 평균·9만4000원→94,021원·9만 4,000원→4,000원·12월 27일/21 장 과잉 확인·재고 부정 과잉 partial·11\\~13만원 span 불일치.",
         "verified": "6차 QA ChatGPT·Claude 코드 실행 재현 + 우리 실행 확인.",
         "public_handling": "matcher.ts·normalize.ts 수정과 vitest 회귀 15건(변형 12 + 금액·span 3)."},
        {"id": "corr-31", "kind": "주간 관측 귀속·조건 승계·실패 응답(v2.5)",
         "issue": "같은 문장 다른 제품/같은 행 다른 열/장착비/TA210 숫자를 present 오판. conditions_changed 뒤 이전 주 '전국' 등을 최신 인용문에 승계. conditionAbsenceSentence 빈 값. 응답 전체에서 '전국' 조건명 검색. status 실패인데 텍스트가 있으면 ok.",
         "verified": "6차 QA ChatGPT·Claude 재현 + 우리 실행 확인.",
         "public_handling": "observe.mjs 절·셀 귀속·표 머리글 같은 열·캡션·조건 문장 범위·부정 값·failed 처리. tracking.mjs rebuildClaimForWeek 조건 초기화·sentenceCore 라벨 제거·부재 문장 재생성. vitest 16건."},
        {"id": "corr-32", "kind": "c09-q09 저장 값 정정(v2.5)",
         "issue": "원문 '약 87만 원에서 142만 원' 인데 저장 값 min 880000·valueKey 880000~1420000 — '저장 답변과 일치'가 틀린다.",
         "verified": "6차 QA Claude 지적 + observe.mjs 주석·public_index_v2_4.json 값 확인.",
         "public_handling": "870000~1420000|원 으로 정정, claimId·claimIdInput·tailPath 재계산(clm_ + sha256). 86개 전부 tokenize(rawNumber)==valueKey 검증."},
        {"id": "corr-33", "kind": "주간 E2E·CI 검증 범위 정리(v2.5)",
         "issue": "워크플로가 빌드 전 verify(out/ 검사)를 실행해 깨끗한 체크아웃에서 실패 가능. E2E 가 npm test·빌드·공개 검사 미실행. 테스트가 원문 없는 저장소(fixture)에서 실패. 공개 검사가 add 전 새 파일·미추적 파일을 못 봄.",
         "verified": "6차 QA ChatGPT TOP3·Claude 지적 + 코드 확인.",
         "public_handling": "워크플로 순서 test→privacy→public→build→verify. check_public_repo 가 git ls-files --cached --others 로 미추적 새 파일 포함. schema.test.ts fixture 모드. e2e_weekly.mjs 가 임시 복사본에서 npm test·check_privacy·check_public_repo·build·verify 실행."},
    ]
    corr += [
        {"id": "corr-34", "kind": "주간 관측 값·조건 동시 변화·열별 머리글·의미 규칙(v2.6)",
         "issue": "observe.mjs 후보(value_changed) 분기가 missingConditions:[] 로 초기화되어 값과 조건이 함께 바뀌면 옛 조건(전국)이 최신 claim 에 승계됐다. 표 조건 검사가 머리글 행 전체(headerCells.join)를 합쳐 다른 열 조건을 끌어왔고, '4개에'·'이상'·'공임'·다른 제품 실명(한국 키너지·KU50)·복수 값(94,000원 및 110,000원)·다른 절 '전국 기준'·'가격대→가격' 머리글 차이·대상 앵커 span('  TA') 오판이 남았다.",
         "verified": "7차 QA ChatGPT TOP1·Claude 지적 + 우리 실행 재현(값·조건 동시 변화에서 missingConditions [])",
         "public_handling": "observe.mjs 후보 분기에도 조건 검사를 수행(값 셀+같은 열 머리글, 문장은 값이 있는 절만), 수량·기간·범위·다른 지표·다른 제품 브랜드/모델명·복수 값 ambiguous·머리글 동의어·원문 위치 지도(앵커 span) 수정. vitest 회귀 추가."},
        {"id": "corr-35", "kind": "자유 입력 exact 귀속·금액 경계 회귀(v2.6)",
         "issue": "다른 제품 실명(넥센 AU5·금호 KU50·한국 키너지)·다른 AI 이름(ChatGPT)·'쿠폰 적용가'·'두세 개'·'최소/넘습니다'·'공임/렌탈료'·'예전에/작년'·'특실'·다음 문장 '실제 가격은 110,000원입니다' 가 exact_match 로 남았다. v2.5 앞 글자 경계가 '가격은94,000원'·'약94,000원'→0원으로 잘랐고, '요즘 물가가 많이 올랐습니다.' 같은 앞 문장이 과잉 partial 을 만들었다.",
         "verified": "7차 QA ChatGPT TOP2·Claude TOP2 재현 + 우리 실행 확인",
         "public_handling": "금액 앞 경계를 영문·숫자·소수점만 막도록 수정(normalize.ts·observe.mjs 공통), 약·총·₩ 접두어와 복합 금액 범위 인식. matcher.ts 대상 귀속(다른 제품·모델명·브랜드·AI 이름 별칭)·한정어·불특정 수량·범위·과거 시점·다른 지표·객실 유형·충돌 값 진술 검사 추가, 앞뒤 문장은 값을 가리키거나 조건을 말할 때만 조건 검사에 포함. vitest 회귀 30건+ 고정."},
        {"id": "corr-36", "kind": "새 주 진입 시 예시 칩·인용 문장 보존(v2.6)",
         "issue": "값이 바뀐 숫자가 value_unit_keys 에서 빠져 첫 화면 예시 칩이 근거 없음이 되고, citationSentenceFor() 가 unresolved 를 구분하지 않아 [1] 답이 '출처 표시 안 됨'으로 바뀌었으며 '약'이 사라지고 methodology_version 이 전역 갱신되지 않았다.",
         "verified": "7차 QA Claude TOP1 재현",
         "public_handling": "updateIndexFromTags 가 original_value_unit_keys(최초 인용 키)와 firstRawNumber/firstValueKey·methodology_by_week 를 유지, 교열기 lookupClaims 가 최신+최초 키를 함께 검색하고 화면에 최초↔이번 주 값을 함께 표시. citationSentenceFor unresolved·direct_confirmed 분기, tokenize 접두어 '약' 보존, 생성 문장 '적었습니다' 전환. E2E·vitest 로 4개 예시 칩 갱신 후 검색 고정."},
        {"id": "corr-37", "kind": "공개 검사·토큰 로더 보강(v2.6)",
         "issue": "check_public_repo.mjs 가 작업 트리 파일만 읽어 스테이징 blob 에만 남은 토큰을 놓쳤고 out/ 을 검사하지 않았다. privacy_tokens.mjs splitEnvList 가 공백 구분을 나누지 않았으며, 환경변수 이름 참조 허용 목록에 resolve_week.mjs 가 없었다. /method corr-29·README 가 개인정보 하드코딩 이력을 자세히 노출했다.",
         "verified": "7차 QA ChatGPT TOP3·Claude 지적 + 코드 확인",
         "public_handling": "check_public_repo 가 git show :path 스테이징 blob 과 out/ 을 추가 검사. splitEnvList = [\\s,]+. 허용 목록에 scripts/resolve_week.mjs 포함. corr-29·README 표현을 현재 설계 중심으로 축약."},
        {"id": "corr-38", "kind": "버전·문서·스크린샷 동기화(v2.6)",
         "issue": "첨부 스크린샷 4장의 푸터가 v0.2.4 · 스냅샷 v2.4, layout.tsx·EditorApp 은 v2.5·'스냅샷 v2.4' 혼재. README 에 /questions/{slug}/results API 경로와 /runs 만 있고, docs/data-provenance.md 가 verify_v2_4.py·151 테스트를 참조했다.",
         "verified": "7차 QA ChatGPT·Claude TOP3 + 첨부 이미지 직접 확인",
         "public_handling": "앱 v0.2.6·스냅샷 v2.6 로 전 페이지 푸터·방법론·데이터 동기화 후 스크린샷 19장·GIF 전수 재생성(콘솔 오류 0). README 를 무엇인지→화면→실행→API 경로 표 순서로 정리(/runs·/questions/{slug}/results), data-provenance 를 v2.6 검증·테스트 수치로 갱신."},
        {"id": "corr-39", "kind": "주간 관측기·교열기 단위 테스트 영구 편입(v2.6)",
         "issue": "7차 QA 반례 대부분이 테스트에 없어 변형에서 다시 뚫렸다.",
         "verified": "7차 QA 반려 사례 전수",
         "public_handling": "tests/matcher.test.ts 변형 30건+ · tests/observe.test.ts v2.6 관측 10건+ · tests/tracking.test.ts 값+조건 동시 변화·최초 인용 키·방법론 동기화·citationSentence 4단계 회귀 추가."},
    ]
    meta["corrections"] = corr
    meta["v2_6_changes_from_v2_5"] = [
        {"what": "주간 관측기 값·조건 동시 변화 시 옛 조건 승계 + 의미 귀속 오판", "v2.6": "observe.mjs 후보(value_changed) 분기에도 조건 검사를 수행하고, 조건은 값 셀+같은 열 머리글·값이 있는 절에서만 확인. 수량·기간·범위·다른 지표(공임)·다른 제품 실명(브랜드·모델명)·복수 값 ambiguous·머리글 동의어·앵커 span 원문 위치 지도 수정"},
        {"what": "자유 입력 exact_match 대상 오귀속 + 약94,000원→0원 회귀", "v2.6": "다른 제품 실명·다른 AI 이름·쿠폰 적용가·두세 개·최소·넘습니다·공임/렌탈료·예전·특실·충돌 값 진술을 partial 로. 금액 앞 경계를 영문·숫자·소수점만 막도록 수정(매처·관측기 공통)하고 약·총·₩·복합 범위를 인식, 과잉 partial 완화"},
        {"what": "새 주 진입 시 첫 화면 예시 칩·인용 문장 붕괴", "v2.6": "original_value_unit_keys(최초 인용 키)로 최신+최초 값을 함께 검색, firstRawNumber/firstValueKey 로 화면에 최초↔이번 주 값 표시, citationSentenceFor unresolved 분기, '약' 보존·생성 문장 '적었습니다', methodology_by_week·전역 methodology_version 동기화"},
        {"what": "공개 검사·토큰 로더 세부", "v2.6": "check_public_repo 가 스테이징 blob(git show :path)과 out/ 검사, privacy_tokens 공백 구분([\\s,]+), env-ref 허용 목록에 resolve_week.mjs, /method corr-29·README 개인정보 이력 표현 최소화"},
        {"what": "버전·문서·스크린샷 불일치", "v2.6": "v0.2.6·스냅샷 v2.6 동기화, 스크린샷 19장·GIF 전수 재생성, README API 경로 표(/runs·/questions/{slug}/results), docs/data-provenance.md v2.6 갱신"},
    ]
    meta["schema_summary"] = schema["summary"]

    # ── 5) 공개 인덱스 v2.5 ──
    pub = copy.deepcopy(idx24)
    pub["schema_version"] = "2.6"
    pub["contract_ref"] = "schema_v2_6.json"
    pub["site_origin"]["policy"] = schema["site_origin"]["policy"]
    pub["generated_for_week"] = WEEK
    pub["tail_weeks_measured"] = [WEEK]
    pub["weekly_tracking"] = {
        "status": "single_week_measured",
        "measured_weeks": [WEEK],
        "week_count": 1,
        "comparison_available": False,
        "honest_label": "측정 시점 고정 기록",
        "latest_week": WEEK,
    }
    new_claims = []
    for ic in pub["claims"]:
        old_id = ic["claimId"]
        mapped_id = fixed_id_map.get(old_id, old_id)
        cl = claims_by_id[mapped_id]
        assert cl is not None, (old_id, mapped_id)
        nc = {k: copy.deepcopy(v) for k, v in ic.items() if k not in ("tailUrl",)}
        nc["claimId"] = mapped_id
        nc["claimIdInput"] = None
        nc.pop("claimIdInput", None)
        # c09-q09 정정 값 반영
        for k in ("rawNumber", "normalizedValue", "min", "max", "unit", "valueKey", "target", "targetAliases", "targetGeneric",
                  "metric", "metricClass", "metricKey", "metricAliases", "populationLabel", "asOfLabel", "spec",
                  "publicExcerpt", "citationStatus", "officialSourceCheck", "sourceConditions",
                  "checklist", "conditionStatus", "sentenceCore", "conditionAbsenceSentence", "citationSentence",
                  "sourceLine", "copySentence", "valueSpan", "quoteSpan", "evidenceAnchors", "absenceStatements"):
            # missingConditions 는 공개 인덱스 형식(문자열 라벨 목록)을 유지한다(내부 claim 은 객체 구조)
            if k in cl:
                nc[k] = copy.deepcopy(cl[k])
        nc["trackingKeyCanonical"] = cl["trackingKeyCanonical"]
        nc["tailPath"] = cl["tailPath"]
        new_claims.append(nc)
    pub["claims"] = new_claims
    pub["value_unit_keys"] = build_value_unit_keys(pub["claims"])
    pub["original_value_unit_keys"] = copy.deepcopy(pub["value_unit_keys"])
    pub["methodology_by_week"] = {WEEK: METHODOLOGY}
    pub["no_match"] = schema["no_match"]
    pub["synonym_policy"] = schema["metric_synonym_policy"]

    # ── 6) 앱 공개 cases v2.6 ──
    app_out = copy.deepcopy(app_cases)
    app_out["schema_version"] = "2.6"
    app_out["week"] = WEEK
    app_out["methodology_version"] = METHODOLOGY
    app_out["tail_weeks_measured"] = [WEEK]
    app_out["editor_examples"] = v25["editor_examples"]
    app_cases_text = json.dumps(app_out, ensure_ascii=False)
    for tok in ["47.3", "travel-airlines", "health-mental", "wedding-venues", "case-01", "case-02", "case-04", "case-06", "case-11", "case-12"]:
        assert tok not in app_cases_text, f"hidden token in app cases: {tok}"
    assert SITE_ORIGIN_PLACEHOLDER_FORBIDDEN not in app_cases_text

    # ── 7) 쓰기 전 assert ──
    index_text = json.dumps(pub, ensure_ascii=False)
    cases_text = json.dumps(v25, ensure_ascii=False)
    schema_text = json.dumps(schema, ensure_ascii=False)
    for name, txt in [("index", index_text), ("cases", cases_text)]:
        assert SITE_ORIGIN_PLACEHOLDER_FORBIDDEN not in txt, f"placeholder remained in {name}"
    assert "880000" not in index_text and "880000" not in json.dumps([c for c in claims if c["evidenceId"] == "c09-q09"], ensure_ascii=False)
    for cl in claims:
        assert TAIL_PATH_RE.match(cl["tailPath"]), cl["tailPath"]
        assert "tailUrl" not in cl
    for cid, t in tail_tags.items():
        assert [w["status"] for w in t["weeks"]] == ["present"], cid
        assert t["tailPath"] == f"/t/{cid}/"
    for cl in claims:
        if cl["citationStatus"] != "none":
            for pat in FALSE_ABSENCE_PATTERNS:
                assert not re.search(pat, cl["copySentence"]), f"FALSE ABSENCE {cl['claimId']}"
    for tok in ["47.3", "travel-airlines", "health-mental", "wedding-venues", "case-01", "case-02", "case-04", "case-06", "case-11", "case-12"]:
        assert tok not in index_text, f"hidden token in index: {tok}"

    # ── 8) 쓰기 ──
    with open(OUT_CASES, "w", encoding="utf-8") as f:
        json.dump(v25, f, ensure_ascii=False, indent=2)
        f.write("\n")
    with open(OUT_INDEX, "w", encoding="utf-8") as f:
        json.dump(pub, f, ensure_ascii=False, indent=2)
        f.write("\n")
    with open(OUT_SCHEMA, "w", encoding="utf-8") as f:
        json.dump(schema, f, ensure_ascii=False, indent=2)
        f.write("\n")
    with open(OUT_APP_CASES, "w", encoding="utf-8") as f:
        json.dump(app_out, f, ensure_ascii=False)
        f.write("\n")

    os.makedirs(APP_DATA_DIR, exist_ok=True)
    os.makedirs(APP_TAGS_DIR, exist_ok=True)
    with open(os.path.join(APP_DATA_DIR, "public_index_v2_6.json"), "w", encoding="utf-8") as f:
        json.dump(pub, f, ensure_ascii=False)
        f.write("\n")
    with open(os.path.join(APP_DATA_DIR, "public_cases_v2_6.json"), "w", encoding="utf-8") as f:
        json.dump(app_out, f, ensure_ascii=False)
        f.write("\n")

    registry = {
        "schema_version": "2.6",
        "generated_for_week": WEEK,
        "base_week": WEEK,
        "policy": "trackingKeyCanonical(questionId|modelId|target|metric|unitDenominator) → claimId. 기존 claimId 86개 보존. 새 주차는 여기서 찾고 없으면 새로 발급한다.",
        "entries": registry_entries,
    }
    with open(os.path.join(APP_DATA_DIR, "tail_registry.json"), "w", encoding="utf-8") as f:
        json.dump(registry, f, ensure_ascii=False, indent=2)
        f.write("\n")
    with open(os.path.join(APP_DATA_DIR, "tail_status_v2_6.json"), "w", encoding="utf-8") as f:
        json.dump({"schema_version": "2.6", "generated_for_week": WEEK, "statuses": status_summary}, f, ensure_ascii=False, indent=2)
        f.write("\n")

    # 꼬리표 JSON 86개 — 기준 주 기록으로 초기화. 예전 claimId 잔존 파일은 지운다.
    for f in os.listdir(APP_TAGS_DIR):
        if f.endswith(".json") and f[:-5] not in tail_tags:
            os.remove(os.path.join(APP_TAGS_DIR, f))
    for cid, tag in tail_tags.items():
        with open(os.path.join(APP_TAGS_DIR, f"{cid}.json"), "w", encoding="utf-8") as f:
            json.dump(tag, f, ensure_ascii=False, indent=2)
            f.write("\n")

    print("WROTE", OUT_CASES, OUT_INDEX, OUT_SCHEMA, OUT_APP_CASES)
    print("claims", len(claims), "tail_tags", len(tail_tags), "registry", len(registry_entries), "fixed c09-q09", fixed_id_map)


if __name__ == "__main__":
    main()
