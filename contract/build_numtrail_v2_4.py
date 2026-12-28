#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
숫자꼬리(NumTrail) v2.4 데이터 빌더 (v2.3 → v2.4 · 추가 GenRank API 호출 0회)

입력 : numtrail_cases_v2_3.json · public_index_v2_3.json · schema_v2_3.json · public_cases_v2_3.json (v2.3 보존 — 읽기만 함)
출력 : numtrail_cases_v2_4.json · public_index_v2_4.json · schema_v2_4.json
       numtrail_app/src/data/public_index_v2_4.json · public_cases_v2_4.json
       numtrail_app/src/data/tail_registry.json · tail_status_v2_4.json
       numtrail_app/public/t/{claimId}.json (86개 — 기준 주 2026-12-27 기록으로 초기화. 주간 갱신은 scripts/update_weekly_tracking.mjs)

v2.4 변경 (5차 실구현 QA 치명 3건 + 높음)
  [치명 1] 매칭 의미 귀속은 앱 코드(matcher.ts·clause.ts·normalize.ts)에서 해결. 데이터는 판정 순서 19단계·이유 목록만 갱신.
  [치명 2] 주간 추적
    - trackingKeyCanonical = questionId|modelId|target|metric|unitDenominator (5필드) — 모집단·시점·규격·지표명이 바뀌어도 같은 주장을 잇는다.
      같은 응답에 같은 키가 둘 이상이면 |#2 순번. 기존 claimId 86개는 그대로 보존한다(tail_registry.json).
    - 꼬리표 weeks 기록에는 evidence(값·≤120자 발췌·span·앵커·응답 해시) 필드를 둘 수 있고, source(수집 여부)를 구분한다.
    - 기준 주 기록은 source=collected 로 시작한다. 새 주는 scripts/update_weekly_tracking.mjs 가 data/snapshots/*/observed_claims.json 으로 누적 반영한다.
  [치명 3] contract/api_scan/results(응답 원문)는 공개 저장소에 넣지 않는다 — 저장소 안 계약 폴더에는 발췌·해시 fixture 만 둔다.
  [높음] site_origin 정책 갱신(경로 중복 제거·BASE_PATH 승격), condition_conflict 등 새 판정 이유.
"""
import copy
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
IN_CASES = os.path.join(HERE, "numtrail_cases_v2_3.json")
IN_INDEX = os.path.join(HERE, "public_index_v2_3.json")
IN_SCHEMA = os.path.join(HERE, "schema_v2_3.json")
OUT_CASES = os.path.join(HERE, "numtrail_cases_v2_4.json")
OUT_INDEX = os.path.join(HERE, "public_index_v2_4.json")
OUT_SCHEMA = os.path.join(HERE, "schema_v2_4.json")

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
FIELDS_5 = ["target", "metric", "unit_denominator", "as_of", "population"]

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
    """v2.4: 5필드 키 — 조건(모집단·시점·규격)과 지표명이 바뀌어도 같은 숫자 주장을 잇는다."""
    return "|".join([cl["questionId"], cl["modelId"], cl["target"], cl["metric"], cl["unitDenominator"]])


def tracking_key_canonical(cl, seen):
    base = tracking_key_base(cl)
    n = seen.get(base, 0) + 1
    seen[base] = n
    return base if n == 1 else f"{base}|#{n}"


def main():
    v23 = json.load(open(IN_CASES, encoding="utf-8"))
    idx23 = json.load(open(IN_INDEX, encoding="utf-8"))
    schema = json.load(open(IN_SCHEMA, encoding="utf-8"))

    v24 = copy.deepcopy(v23)
    v24["schema_version"] = "2.4"
    v24["meta"]["schema_ref"] = "schema_v2_4.json"
    v24["meta"]["contract_version"] = "2.4"
    v24["meta"]["title"] = "숫자꼬리(NumTrail) — GenRank.com 캐시 실데이터 검증 사례 v2.4 (5차 실구현 QA 치명 3건·높음 수정)"
    v24["meta"]["generated_at_kst"] = "2026-12-28 KST (v2.4)"
    v24["meta"]["public_index_file"] = "public_index_v2_4.json"

    claims = v24["claims"]
    assert len(claims) == 86, len(claims)
    claim_ids_before = [c["claimId"] for c in claims]

    # ── 1) trackingKeyCanonical 5필드로 재키잉 (claimId 는 그대로 보존) ──
    _tk_seen = {}
    for cl in claims:
        cl["trackingKeyCanonical"] = tracking_key_canonical(cl, _tk_seen)
    assert [c["claimId"] for c in claims] == claim_ids_before
    assert len({c["trackingKeyCanonical"] for c in claims}) == 86

    claims_by_id = {c["claimId"]: c for c in claims}

    # ── 2) tail tags: 기준 주 1개 기록으로 초기화(누적 주는 update_weekly_tracking.mjs 가 얹는다) ──
    old_tags = v23.get("tail_tags", {})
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
        tk_obj = old_tags.get(cid, {}).get("trackingKey") or {
            "questionId": cl["questionId"], "modelId": cl["modelId"], "target": cl["target"],
            "metric": cl["metric"],
            "value": cl["normalizedValue"] if cl["normalizedValue"] is not None else [cl["min"], cl["max"]],
            "unitDenominator": cl["unitDenominator"],
        }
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
    v24["tail_tags"] = tail_tags

    # ── 3) schema v2.4 ──
    schema["schema_version"] = "2.4"
    schema["generated_at_kst"] = "2026-12-28 KST"
    schema["data_week"] = WEEK
    schema["site_origin"]["policy"] = (
        "데이터에는 /t/{claimId}/ 경로만 저장하고 절대주소는 앱의 siteUrl() 한 곳에서만 조립한다. "
        "빌드 시 NEXT_PUBLIC_SITE_URL(권장: 순수 origin) + NEXT_PUBLIC_BASE_PATH(하위 경로). "
        "SITE_URL 에 경로가 있으면 basePath 로 승격해 중복(/repo/repo)을 막고, BASE_PATH 와 다르면 빌드를 멈춘다. "
        "BASE_PATH 만 있어도 siteUrl·assertHonestCopy·정적 JSON 링크가 /repo/t/{claimId}/ 를 정상 경로로 인정한다. "
        "값이 없으면 브라우저의 window.location.origin(+basePath)을 쓴다. out/ 에 자리표시 도메인(placeholder_forbidden)이 1건이라도 있으면 빌드가 실패한다(scripts/check_build_output.mjs)."
    )
    schema["site_origin"]["base_path_policy"] = {
        "env": "NEXT_PUBLIC_BASE_PATH",
        "normalization": "SITE_URL 경로 == BASE_PATH 이면 한 번만 쓴다(중복 제거). 다르면 설정 오류로 빌드 실패.",
        "base_path_only": "SITE_URL 이 비어 있고 BASE_PATH 만 있으면 /repo/t/{claimId}/ 형태의 경로를 허용한다.",
        "static_links": "정적 JSON 링크 등 순수 <a href> 는 withBasePath() 로 BASE_PATH 를 붙인다(next/link 는 자동).",
    }
    schema["claim_id"]["tracking_key_fields"] = ["questionId", "modelId", "target", "metric", "unitDenominator"]
    schema["claim_id"]["tracking_key_note"] = (
        "v2.4: 조건(모집단·시점·규격)·지표명이 바뀌어도 같은 질문·같은 모델·같은 대상·같은 지표·같은 단위의 숫자 주장은 같은 trackingKey 로 잇는다. "
        "조건 변경은 conditions_changed 로 계산한다. 한 응답에 같은 키가 둘 이상(예: 서울·경기 지역별 평균)이면 |#2 순번으로 구분한다."
    )
    schema["claim_id"]["persistence"] = (
        "기존 claimId 86개는 그대로 보존한다. 주간 갱신에서 같은 trackingKey(questionId|modelId|target|metric|unitDenominator)의 "
        "숫자는 값·인용 위치가 바뀌어도 같은 claimId 와 같은 /t/{claimId}/ 주소를 유지한다(tail_registry.json). "
        "새 trackingKey 만 새 claimId 를 발급하고 기존 꼬리표 페이지는 누적 보존한다."
    )
    schema["match_decision_order"] = [
        {"step": 1, "id": "extract_numeric_tokens", "rule": "문장에서 숫자+단위 토큰을 정규화 추출. 복합 배율(1억 2천만 원=120,000,000 · 9만4000원=94,000원), 음수 부호 유지(-94,000원 · 범위 -1~2㎡), m²/㎡ 인식, 혼합 단위 범위(1㎡~2평)는 두 토큰으로 분리, '평균'의 '평'을 면적 단위로 오인하지 않음, '원대'는 근사(approx) 표시, 소수 정밀도 유지(10.001㎡), 천 단위 쉼표는 3자리 묶음만 인정(1,2원→2원), 글자 뒤 하이픈을 범위로 오인하지 않음(TA21 - 94,000원). 숫자가 없으면 no_match(no_numeric_token)"},
        {"step": 2, "id": "clause_attribution", "rule": "숫자마다 문장부호·연결어미로 나눈 절(span) 안에서 판정한다. 숫자 절 앞뒤에 쉼표·연결어미로 이어진 '숫자 없는 절'은 문맥 절로 붙여 조건·부정을 버리지 않는다(205/55R16 기준, … / …이며 장착비 포함입니다 / …라는 말이 있지만, 사실이 아닙니다). 숫자 절에 대상이 없고 바로 앞 문장에 숫자가 없으며 대상 어휘가 있으면 앞 문장의 대상을 잇는다. 숫자가 있는 다른 절의 조건은 붙이지 않는다"},
        {"step": 3, "id": "lookup_value_unit", "rule": "공개 색인에서 (정규화 값, 단위) 키로 후보 claim 검색. 범위는 (min,max,단위) 키만 대조. 후보 0개 → no_match(no_value_in_public_index)"},
        {"step": 4, "id": "target_filter", "rule": "문맥 절(과 이어받은 앞 문장)에 대상 어휘가 하나도 없으면 no_match(target_missing) — 다른 품목의 숫자를 대신 권하지 않는다. 대상 어휘가 있으면 대상이 맞지 않는 후보를 제거(남은 0개 → no_match(target_mismatch))"},
        {"step": 5, "id": "merge_semantic_unit", "rule": "의미 단위 키(responseId+target+metricClass+metricKey+valueKey+asOfLabel+spec+populationLabel+unitDenominator)가 모두 같은 후보만 하나로 합친다. 같은 응답의 중복 조각은 같은 응답·대상·지표 분류·값·단위·시점·규격에 더해 지표명·모집단명이 서로 같은 뜻(같음·포함·공통 어휘 절반 이상)일 때만 합친다"},
        {"step": 6, "id": "multiple_candidates", "rule": "후보가 2개 이상이면 절의 통계 지표(평균·최저·중간값·면적 등)로 먼저 걸러 1개만 남으면 그 후보로 진행한다. 그래도 2개 이상이면 ambiguous_match — 사용자가 고르기 전에는 교열문을 만들지 않는다. 사용자가 고른 뒤에도 7~18단계 검사를 다시 실행한다(evaluatePicked)"},
        {"step": 7, "id": "target_specific", "rule": "후보 1개라도 절의 대상이 포괄 명칭뿐이면 partial_match(target_generic)"},
        {"step": 8, "id": "surface_check", "rule": "문맥 절에 다른 AI 표면 이름이 있으면 partial_match(surface_mismatch)"},
        {"step": 9, "id": "metric_synonym_check", "rule": "문맥 절의 지표 어휘를 모두 검사한다. 통계 종류(평균·최저·최고·중간값·평당·총공사비·비율·면적)가 원문과 다르거나 동의어 미확인(청정면적↔사용면적)이면 partial_match(metric_needs_confirmation). 가격·판매가 같은 포괄 어휘가 '최저'를 덮지 않는다"},
        {"step": 10, "id": "negation_check", "rule": "문맥 절(앞뒤 문맥 절 포함)에 부정 표현(아닙니다·아니라·아닌·않습니다·틀렸 등)이 있으면 exact_match 금지 → partial_match(negation_detected) 후 확인 질문"},
        {"step": 11, "id": "bound_comparison_check", "rule": "문맥 절에 범위·비교 표현(미만·이하·초과·이상·보다·넘게·넘는)이 있는데 원문 숫자 표현·지표에 같은 말이 없으면 partial_match(bound_needs_confirmation). 예: 94,000원 미만 / 94,000원보다 싸야 / 원문 '50만원 이상'은 통과"},
        {"step": 12, "id": "quantity_denominator_check", "rule": "문맥 절의 수량(2개 이상: 4개에·3세트…)이나 기간(1주·1개월·1일…)이 원문 unitDenominator 와 다르면 partial_match(unit_denominator_needs_confirmation). 예: 4개에 94,000원 / 산후조리원 1주 평균 vs 원문 원/2주"},
        {"step": 13, "id": "qualifier_check", "rule": "가격·상품 상태 한정어(정가·공식 정가·할인가·회원가·특별가·행사가·소비자가·출고가·도매가·중고·신품·리퍼·면세 등)가 문맥 절에 있고 원문 지표·숫자 표현에 같은 말이 없으면 partial_match(qualifier_needs_confirmation). 예: 공식 정가는 94,000원 / 원문 '공식몰 정가'·'공회원 할인가'는 통과"},
        {"step": 14, "id": "exclusion_check", "rule": "문맥 절에 제외 표현(제외한·제외하고·빼고·말고·이외·외에)이 있으면 partial_match(exclusion_detected). 예: TA21을 제외한 타이어는 94,000원"},
        {"step": 15, "id": "population_check", "rule": "문맥 절의 범위·모집단 어휘를 원문 populationLabel 과 대조. 원문에 없으면 input_condition_not_in_source, 어긋나면 partial_match(population_needs_confirmation)"},
        {"step": 16, "id": "input_condition_check", "rule": "문맥 절에만 있는 규격(205/55R16 등)·시점(2024년 등)·부가 조건(장착비 포함/별도·VAT·배송비 등)이 원문 근거에 없으면 partial_match(input_condition_not_in_source) + '이 조건은 원문에 없습니다: …'. 부가 조건은 포함/별도 접미사를 벗긴 핵심 어휘만으로 일치라 하지 않으며, 원문에 반대 옵션이 있으면 partial_match(condition_conflict). 원문 시점과 다르면 partial_match(time_needs_confirmation)"},
        {"step": 17, "id": "approx_check", "rule": "'94,000원대'·'…정도/가량/내외' 같은 어림 표현은 원문 숫자 표현이 같은 어림형일 때만 exact_match, 아니면 partial_match(approx_value_needs_confirmation)"},
        {"step": 18, "id": "exact_match", "rule": "1~17을 모두 통과(단일 후보 + 대상 specific + 지표 검증 + 부정·비교·분모·한정어·제외·입력 전용 조건·근사 불일치 없음)일 때만 exact_match"},
        {"step": 19, "id": "condition_checklist_always", "rule": "4상태와 무관하게 조건 체크리스트(기간·범위·기준·단위)와 직접 채우기·복사가 항상 동작한다"},
    ]
    schema["match_reasons"] = [
        "single_candidate_target_specific", "multiple_candidates", "target_generic", "target_missing",
        "surface_mismatch", "metric_needs_confirmation", "negation_detected", "bound_needs_confirmation",
        "unit_denominator_needs_confirmation", "qualifier_needs_confirmation", "exclusion_detected",
        "population_needs_confirmation", "input_condition_not_in_source", "condition_conflict",
        "time_needs_confirmation", "approx_value_needs_confirmation", "target_mismatch",
        "no_value_in_public_index", "no_numeric_token",
    ]
    schema["weekly_tracking"] = {
        "status": "single_week_measured",
        "measured_weeks": [WEEK],
        "week_count": 1,
        "comparison_available": False,
        "honest_label": "측정 시점 고정 기록",
        "latest_week": WEEK,
        "honest_note": (
            "측정 주가 1개(2026-12-27)뿐이므로 '주간 생존 기록'이라고 부르지 않고 '측정 시점 고정 기록'으로 표시한다. "
            "주간 생존 비교(상태 6종)는 같은 trackingKey 의 다음 주 관측이 들어올 때 scripts/lib/tracking.mjs(applyWeek·updateIndexFromTags)가 "
            "계산하며, 측정 주가 2개 이상일 때만 화면에 표시한다. 이 값은 scripts/update_weekly_tracking.mjs 가 주 수에 맞춰 다시 계산한다."
        ),
        "tracking_key_fields": ["questionId", "modelId", "target", "metric", "unitDenominator"],
        "claim_id_persistence": "src/data/tail_registry.json (trackingKey → claimId). 기존 86개 claimId 보존, 새 주소 404 없음",
        "observation_contract": {
            "extractor": "scripts/lib/observe.mjs (문장·표 행 단위)",
            "unit": "같은 문장 또는 같은 표 행 안에 대상 이름과 숫자+단위가 함께 있을 때만 그 숫자 주장의 관측. 대상이 나온 문장에 같은 단위 숫자가 없을 때만 앞뒤 2문장 문맥(same_paragraph)까지 본다",
            "evidence_fields": ["rawNumber", "valueKey", "excerpt(≤120자)", "sentenceSpan", "excerptSpan", "valueSpan", "anchors", "responseHash", "citationStatus"],
            "response_missing": "응답이 없거나 status 실패인 모델은 responseStatus=missing|failed → 상태 not_checked (숫자 소실 not_found 와 구분)",
            "empty_observation_list": "관측 목록이 null 이거나 빈 배열이면 전부 not_checked (not_found 아님)",
            "verified_at_collection": "앵커 span==원문·발췌⊂문장·발췌≤120자 를 수집 시점에 강제 확인(원문 전문은 저장하지 않음)",
        },
        "index_update_contract": {
            "rule": "각 꼬리표의 weeks 중 present·value_changed·conditions_changed 이면서 evidence 가 있는 가장 늦은 주로 공개 색인 claim 을 다시 만든다",
            "preserved": ["claimId", "tailPath", "trackingKeyCanonical", "targetGeneric", "sourceConditions", "missingConditions", "checklist", "conditionStatus"],
            "preserved_first": "최초 인용(1주차 claim 원문)은 꼬리표 claimSnapshot 에 불변 보존. 색인 claim 에는 firstMeasuredWeek·firstEvidenceId·firstQuoteId 로 남긴다",
            "not_found": "not_found·ambiguous·not_checked 는 꼬리표 기록에만 남기고 색인 값은 바꾸지 않는다",
            "rebuild": "value_unit_keys·generated_for_week·tail_weeks_measured·weekly_tracking 재계산",
        },
        "workflow": [
            "scripts/resolve_week.mjs — /runs 로 완료된 최신 주를 판별(하드코딩 주 없음)",
            "scripts/fetch_snapshot.mjs — 그 주만 수집(week_start·X-GenRank-Stale 검증), 문장·표 행 관측, 실패 시 부분 커밋 금지",
            "contract/build_numtrail_v2_4.py — 저장소 안에서 기준 주 색인 재빌드",
            "scripts/update_weekly_tracking.mjs — data/snapshots/*/observed_claims.json 을 주 순서로 재적용(멱등), 색인 claim 갱신",
            "contract/verify_v2_4.py · npm test · npm run build(placeholder 가드) — 통과 시에만 커밋",
        ],
    }
    schema["absence_rule"]["rule"] = (
        "citationStatus !== 'none' 이면 허용 템플릿(인용 번호 [n]이 있으나 … 확인하지 못했습니다 / "
        "이 답변의 인용 목록은 있으나 … 표시되지 않았습니다 / 이 답변에는 출처 표시가 있으나 … 확인하지 못했습니다 / "
        "공식 원자료는 아직 대조하지 않았습니다 / 이 문장에는 출처 URL이 표시되어 있습니다)을 뺀 문장에서 "
        "출처·인용·링크·URL 에 대한 부재 단정(없습니다·없음·적혀 있지 않습니다·표시되지 않았습니다·확인할 수 없습니다·제공되지 않았습니다·미기재·미상·불명·밝히지 않았습니다·알 수 없습니다 등)을 쓰면 "
        "빌드·테스트 실패. 사용자 입력 조건 문장('아래 조건은 작성자가 덧붙인 것이며 AI 답변에는 없습니다: …')은 이 검사 대상에서 제외한다(사용자 조건의 '링크·출처' 같은 낱말이 정상 조건 입력에서 예외를 일으키지 않게)."
    )
    schema["summary"]["tail_measured_weeks"] = [WEEK]
    schema["summary"]["tail_claim_ids_preserved"] = 86

    # ── 4) meta ──
    meta = v24["meta"]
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
    meta["v2_4_changes_from_v2_3"] = [
        {"what": "자유 입력 exact_match 의미 귀속 오류 — 비교·수량 분모·제외·정가·중고·쉼표 절 조건 소실·9만4000원", "v2.4": "문맥 절(숫자 없는 앞뒤 절) 붙이기·앞 문장 대상 이어받기·새 의미 검사 4종(범위·비교, 수량·기간 분모, 한정어, 제외)·groupSemantic 키에 metricKey·populationLabel·unitDenominator 추가·후보 선택 뒤 재검사·정규화 9만4000원/TA21 - 94,000원/-1~2㎡/10.001㎡/1,2원 수정·sourceHasExtra 반대 옵션(condition_conflict) 판정. 판정 순서 15→19단계"},
        {"what": "주간 추적 허위 생존 판정·첫 새 주에서 멈추는 갱신 사슬", "v2.4": "fetch_snapshot 의 응답 전체 text.includes 제거 → 문장·표 행 단위 observe.mjs. applyWeek 빈 관측·응답 누락 → not_checked. trackingKey 5필드(조건 변경은 conditions_changed). 새 주 evidence(발췌·span·앵커·해시)를 꼬리표 weeks 에 누적하고 updateIndexFromTags 가 색인 claim 을 다시 만든다(claimId·tailPath 유지, 최초 인용은 claimSnapshot 불변). verify 의 1주 고정 조건 해제. 2주 합성 E2E 테스트 + 푸시용 deploy.yml"},
        {"what": "contract/api_scan/results 응답 원문 공개 위험", "v2.4": "contract/api_scan/results 를 저장소에서 제거(.gitignore). contract/public_evidence_fixtures.json(해시·span·발췌만)으로 저장소 안 검증을 재구성. check_privacy 에 response_text·contract 검사 추가, check_public_repo.mjs 추가, README 문장 정합"},
        {"what": "배포 경로(basePath) 중복·BASE_PATH 만일 때 예외·푸시 배포 워크플로 없음·/my 복사 버튼 없음", "v2.4": "resolveSiteConfig 로 SITE_URL 경로 승격·중복 제거·불일치 빌드 실패, assertHonestCopy·정적 JSON 링크 basePath 인정, /my 복사 버튼(ClaimCopyBlock) 추가, deploy.yml(푸시 트리거) 추가"},
        {"what": "거짓 부재 검사가 사용자 조건까지 검사해 정상 조건에서 THROW · 출처 미기재/불명/미상 통과 · ClaimCopyBlock persistText 저장", "v2.4": "assertHonestCopy 를 사용자 조건 문장 붙이기 전 문장에만 적용, 변형(미기재·불명·미상·밝히지 않았습니다·알 수 없습니다) 차단, CopyButton persistText 경로 삭제(꼬리표 ID만 저장), 남은 numtrail_claim_* 키 정리"},
        {"what": "모바일 마감 — 배지 중복·확인 후 확인 필요 잔존·기준 시점 입력칸 중복·메모 칸 글자 분리·긴 교열문·상단 내부 ID·not_performed enum·질문 title 중복·og:image/canonical 없음", "v2.4": "단일 숫자일 때 요약 배지 생략, 확인 뒤 배지 '확인한 숫자'로 바꿈, 슬롯과 같은 이름의 선반 항목 숨김, CSS keep-all·열 폭, 짧게 복사(질문 URL 제외)·전체 문장 복사 분리, 꼬리표 상단 내부 ID 접기, 사례 페이지 enum 한국어化, 질문 title 중복 제거, 페이지별 canonical·og:image(og.png)"},
    ]
    corr = [c for c in meta.get("corrections", []) if c.get("id") not in ("corr-25", "corr-26", "corr-27", "corr-28")]
    corr += [
        {"id": "corr-25", "kind": "매칭 의미 귀속 수정(v2.4)",
         "issue": "94,000원 미만·보다 싸야·공식 정가·4개에·제외한·중고가가 exact_match. 쉼표·연결어미 절 너머 조건과 부정이 사라짐. 9만4000원→4,000원, TA21 - 94,000원→범위, -1~2㎡ 부호 소실, 10.001㎡→10, 1,2원→12원.",
         "verified": "5차 QA 재현(probe_recheck_v5.txt) · 실제 86 claim 색인에서 같은 결과 확인.",
         "public_handling": "문맥 절·앞 문장 대상 이어받기, 범위·비교/수량·기간 분모/한정어/제외 검사, 정규화 수정, 후보 선택 뒤 재검사, 회귀 테스트 20건+."},
        {"id": "corr-26", "kind": "주간 추적 허위 생존 판정·갱신 사슬(v2.4)",
         "issue": "fetch_snapshot 이 응답 전체 text.includes 로 present 판정. verify 가 weeks=[present]·weekCount=1 고정. applyWeek 빈 관측→not_found. resolveClaim 이 최신 값 우선라 최초 인용문이 바뀔 위험.",
         "verified": "5차 QA 지적 + 코드 확인(fetch_snapshot 172~177행, verify 501행).",
         "public_handling": "문장·표 행 단위 observe.mjs, not_checked 구분, trackingKey 5필드, weeks evidence 누적, updateIndexFromTags 색인 재구성, claimSnapshot 우선 표시, verify 동적 주 검사, 2주 합성 E2E."},
        {"id": "corr-27", "kind": "공개 저장소 원문 경계(v2.4)",
         "issue": "contract/api_scan/results 3.0MB·response_text 포함 — README '응답 원문 전문은 커밋하지 않음'과 모순.",
         "verified": "5차 QA 확인 · json 52개·response_text 필드 존재.",
         "public_handling": "contract/api_scan/results 삭제·.gitignore, 해시·span·발췌만 있는 public_evidence_fixtures.json 으로 저장소 안 검증 대체, check_privacy·check_public_repo 검사 추가."},
        {"id": "corr-28", "kind": "basePath·거짓 부재·persistText·모바일 마감(v2.4)",
         "issue": "/repo/repo 중복, BASE_PATH 만일 때 throw, 정적 링크 basePath 누락, /my 복사 버튼 없음, 사용자 조건 '링크·출처'에서 FALSE ABSENCE throw, 출처 미기재 통과, persistText 문장 저장, 배지·입력칸 중복, 영문 enum 노출, canonical/og:image 없음.",
         "verified": "5차 QA 재현(probe_recheck_v5.txt §7~8).",
         "public_handling": "resolveSiteConfig·withBasePath·deploy.yml, assertHonestCopy 사용자 조건 전용 검사·변형 차단, persistText 삭제, UI 정리·짧게 복사·canonical/og:image."},
    ]
    meta["corrections"] = corr
    meta["schema_summary"] = schema["summary"]

    # ── 5) 공개 인덱스 v2.4 ──
    pub = copy.deepcopy(idx23)
    pub["schema_version"] = "2.4"
    pub["contract_ref"] = "schema_v2_4.json"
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
        cl = claims_by_id[ic["claimId"]]
        nc = {k: copy.deepcopy(v) for k, v in ic.items() if k not in ("tailUrl",)}
        nc["trackingKeyCanonical"] = cl["trackingKeyCanonical"]
        nc["tailPath"] = cl["tailPath"]
        nc["copySentence"] = cl["copySentence"]
        new_claims.append(nc)
    pub["claims"] = new_claims
    pub["no_match"] = schema["no_match"]
    pub["synonym_policy"] = schema["metric_synonym_policy"]

    # ── 6) 앱 공개 cases v2.4 ──
    v24["editor_examples"] = v24["editor_examples"]
    app_cases = {
        "schema_version": "2.4",
        "service_name": "숫자꼬리 / NumTrail",
        "week": WEEK,
        "methodology_version": METHODOLOGY,
        "cases": [],
        "editor_examples": v24["editor_examples"],
        "toast_copy": v23["meta"]["toast_copy"],
        "site_origin_default": "",
        "tail_weeks_measured": [WEEK],
    }
    cand = [
        os.path.join(HERE, "public_cases_v2_3.json"),
        os.path.join(APP_DIR, "src", "data", "public_cases_v2_3.json"),
        os.path.join(HERE, "numtrail_app", "src", "data", "public_cases_v2_3.json"),
        os.path.join(HERE, "numtrail_app", "contract", "public_cases_v2_3.json"),
    ]
    old_app_cases_path = next(p for p in cand if os.path.isfile(p))
    old_app_cases = json.load(open(old_app_cases_path, encoding="utf-8"))
    app_cases["cases"] = old_app_cases["cases"]
    app_cases_text = json.dumps(app_cases, ensure_ascii=False)
    for tok in ["47.3", "travel-airlines", "health-mental", "wedding-venues", "case-01", "case-02", "case-04", "case-06", "case-11", "case-12"]:
        assert tok not in app_cases_text, f"hidden token in app cases: {tok}"
    assert SITE_ORIGIN_PLACEHOLDER_FORBIDDEN not in app_cases_text

    # ── 7) 쓰기 전 assert ──
    index_text = json.dumps(pub, ensure_ascii=False)
    cases_text = json.dumps(v24, ensure_ascii=False)
    schema_text = json.dumps(schema, ensure_ascii=False)
    for name, txt in [("index", index_text), ("cases", cases_text)]:
        assert SITE_ORIGIN_PLACEHOLDER_FORBIDDEN not in txt, f"placeholder remained in {name}"
    assert '"placeholder_forbidden": ["numtrail.example"]' in schema_text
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
        json.dump(v24, f, ensure_ascii=False, indent=2)
        f.write("\n")
    with open(OUT_INDEX, "w", encoding="utf-8") as f:
        json.dump(pub, f, ensure_ascii=False, indent=2)
        f.write("\n")
    with open(OUT_SCHEMA, "w", encoding="utf-8") as f:
        json.dump(schema, f, ensure_ascii=False, indent=2)
        f.write("\n")

    os.makedirs(APP_DATA_DIR, exist_ok=True)
    os.makedirs(APP_TAGS_DIR, exist_ok=True)
    with open(os.path.join(APP_DATA_DIR, "public_index_v2_4.json"), "w", encoding="utf-8") as f:
        json.dump(pub, f, ensure_ascii=False)
        f.write("\n")
    with open(os.path.join(APP_DATA_DIR, "public_cases_v2_4.json"), "w", encoding="utf-8") as f:
        json.dump(app_cases, f, ensure_ascii=False)
        f.write("\n")

    registry = {
        "schema_version": "2.4",
        "generated_for_week": WEEK,
        "base_week": WEEK,
        "policy": "trackingKeyCanonical(questionId|modelId|target|metric|unitDenominator) → claimId. 기존 claimId 86개 보존. 새 주차는 여기서 찾고 없으면 새로 발급한다.",
        "entries": registry_entries,
    }
    with open(os.path.join(APP_DATA_DIR, "tail_registry.json"), "w", encoding="utf-8") as f:
        json.dump(registry, f, ensure_ascii=False, indent=2)
        f.write("\n")
    with open(os.path.join(APP_DATA_DIR, "tail_status_v2_4.json"), "w", encoding="utf-8") as f:
        json.dump({"schema_version": "2.4", "generated_for_week": WEEK, "statuses": status_summary}, f, ensure_ascii=False, indent=2)
        f.write("\n")

    # 꼬리표 JSON 86개 — 기준 주 기록으로 초기화. 예전 claimId 잔존 파일은 지운다(새 파일만 유지)
    for f in os.listdir(APP_TAGS_DIR):
        if f.endswith(".json") and f[:-5] not in tail_tags:
            os.remove(os.path.join(APP_TAGS_DIR, f))
    for cid, tag in tail_tags.items():
        with open(os.path.join(APP_TAGS_DIR, f"{cid}.json"), "w", encoding="utf-8") as f:
            json.dump(tag, f, ensure_ascii=False, indent=2)
            f.write("\n")

    print("WROTE", OUT_CASES, OUT_INDEX, OUT_SCHEMA)
    print("claims", len(claims), "tail_tags", len(tail_tags), "registry", len(registry_entries))


if __name__ == "__main__":
    main()
