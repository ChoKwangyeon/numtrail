#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
v5 (2027-01-01) — 질문/품목/평수/브랜드별 「따로 열리는 정적 페이지」의 고유 OG 이미지 (1200×630 PNG)

- 품목 6개   → public/og/category/{slug}.png  (/c/{slug}/)
- 평수 7개   → public/og/pyeong/{n}.png       (/p/{n}/)
- 브랜드 4개 → public/og/brand/{slug}.png     (/b/{slug}/)
- 값은 src/data/public_index_v2_7.json 의 claim 필드에서만 계산한다(지어낸 수 없음).
- 외부 API 0 · 외부 폰트 다운로드 0 — 시스템의 Noto Sans CJK KR 글꼴을 쓴다.
- 한 번 실행해 PNG 를 커밋하는 도구다(CI 빌드 단계에서는 돌지 않는다).
  실행: python3 scripts/og_v5.py [--font /path/to/NotoSansCJKkr-Regular.ttf]
"""
import argparse
import json
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
INDEX = os.path.join(ROOT, "src", "data", "public_index_v2_7.json")
OUT = os.path.join(ROOT, "public", "og")
DEFAULT_FONT = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf"

W, H = 1200, 630
INK = (12, 13, 14)
MUTED = (91, 96, 104)
LINE = (217, 220, 225)
ACCENT = (20, 71, 199)
WARN = (154, 74, 0)
WASH = (244, 245, 247)

CATEGORIES = [
    {"slug": "interior", "ko": "아파트 인테리어", "slugs": ["home-remodeling-transactional-apartment"]},
    {"slug": "moving", "ko": "원룸·소형 이사", "slugs": ["logistics-moving-transactional-small-moving"]},
    {"slug": "postpartum", "ko": "산후조리원", "slugs": ["care-postpartum-transactional-general"]},
    {"slug": "sdme", "ko": "스드메 패키지", "slugs": ["events-wedding-transactional-sdme-package"]},
    {"slug": "air-purifier", "ko": "공기청정기", "slugs": ["air-purifiers-offer-value-money-ko", "home-air-best-large-space"]},
    {"slug": "tires", "ko": "타이어", "slugs": ["tires-offer-value-price-ko"]},
]
PYEONGS = [10, 15, 20, 24, 30, 32, 34]
BRANDS = [
    {"slug": "kumho", "ko": "금호타이어", "keyword": "금호"},
    {"slug": "nexen", "ko": "넥센타이어", "keyword": "넥센"},
    {"slug": "xiaomi", "ko": "샤오미 공기청정기", "keyword": "샤오미"},
    {"slug": "winix", "ko": "위닉스 공기청정기", "keyword": "위닉스"},
]

F = {}


def wrap(draw, text, font, max_width, max_lines):
    """띄어쓰기 단위로 줄을 나눈다 — 단어·숫자가 중간에서 잘리지 않게. 한 단어가 너무 길 때만 글자 단위로 자른다."""
    lines = []
    cur = ""
    for word in text.split(" "):
        if not word:
            continue
        cand = word if not cur else cur + " " + word
        if draw.textlength(cand, font=font) <= max_width:
            cur = cand
            continue
        if cur:
            lines.append(cur)
            cur = ""
            if len(lines) == max_lines:
                break
        # 한 단어가 한 줄을 넘으면 글자 단위로 쪼갠다
        piece = ""
        for ch in word:
            if draw.textlength(piece + ch, font=font) > max_width and piece:
                lines.append(piece)
                piece = ""
                if len(lines) == max_lines:
                    break
            piece += ch
        if len(lines) == max_lines:
            break
        cur = piece
    if cur and len(lines) < max_lines:
        lines.append(cur)
    return lines


def make_fonts(font_path):
    return {
        "kicker": ImageFont.truetype(font_path, 26),
        "title": ImageFont.truetype(font_path, 54),
        "big": ImageFont.truetype(font_path, 76),
        "sub": ImageFont.truetype(font_path, 26),
        "foot": ImageFont.truetype(font_path, 22),
        "badge": ImageFont.truetype(font_path, 22),
    }


def bold(d, xy, text, font, fill=INK, stroke=2):
    d.text(xy, text, font=font, fill=fill, stroke_width=stroke, stroke_fill=fill)


def base_card():
    img = Image.new("RGB", (W, H), (255, 255, 255))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 12], fill=INK)
    return img, d


def footer(d, left_text, right_badge="숫자꼬리 NumTrail"):
    d.line([(56, H - 86), (W - 56, H - 86)], fill=LINE, width=2)
    d.text((56, H - 66), left_text, font=F["foot"], fill=MUTED)
    tw = d.textlength(right_badge, font=F["badge"])
    x0 = W - 56 - tw - 30
    d.rounded_rectangle([x0, H - 76, W - 56, H - 40], radius=18, fill=ACCENT)
    d.text((x0 + 15, H - 70), right_badge, font=F["badge"], fill=(255, 255, 255))


def render(kicker, title, big, sub, out_path, big_color=INK):
    img, d = base_card()
    d.text((56, 40), kicker, font=F["kicker"], fill=ACCENT)
    ty = 84
    lines = wrap(d, title, F["title"], W - 112, 2)
    for ln in lines:
        bold(d, (56, ty), ln, F["title"], stroke=2)
        ty += 66
    by = max(ty + 22, 250)
    bold(d, (56, by), big, F["big"], fill=big_color, stroke=2)
    sy = by + 100
    for ln in wrap(d, sub, F["sub"], W - 112, 2):
        d.text((56, sy), ln, font=F["sub"], fill=(40, 44, 50))
        sy += 34
    footer(d, "출처: GenRank.com · 측정 주 %s · 방법론 %s · 정적 HTML 페이지 고유 OG" % (WEEK, METHOD))
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    img.save(out_path, "PNG", optimize=True)
    return out_path


def median(sorted_vals):
    n = len(sorted_vals)
    mid = n // 2
    return sorted_vals[mid] if n % 2 == 1 else round((sorted_vals[mid - 1] + sorted_vals[mid]) / 2)


def main():
    global F, WEEK, METHOD
    ap = argparse.ArgumentParser()
    ap.add_argument("--font", default=DEFAULT_FONT)
    ap.add_argument("--out", default=OUT)
    args = ap.parse_args()
    F = make_fonts(args.font)

    idx = json.load(open(INDEX, encoding="utf-8"))
    WEEK = idx["generated_for_week"]
    METHOD = idx["methodology_version"]
    claims = idx["claims"]
    per = [c for c in claims if c.get("unitDenominator") == "원/평"]
    mins = sorted((c["min"] if c.get("min") is not None else c["normalizedValue"]) for c in per)
    maxs = []
    for c in per:
        v = c["max"] if c.get("max") is not None else c["normalizedValue"]
        if v is not None:
            maxs.append(v)
    low_won = mins[0]
    high_won = max(maxs)
    low_med = median(mins)

    written = {"category": 0, "pyeong": 0, "brand": 0}
    for cat in CATEGORIES:
        cs = [c for c in claims if c["questionSlug"] in cat["slugs"]]
        ais = len({c["aiSurface"] for c in cs})
        qn = len({c["questionSlug"] for c in cs})
        render(
            "숫자꼬리 · 품목별 페이지",
            "%s — AI %d곳이 말한 가격 숫자 %d개" % (cat["ko"], ais, len(cs)),
            "숫자 %d개 · 질문 %d개" % (len(cs), qn),
            "기준 시점 미복원 %d/%d · 범위·모집단 미복원 %d/%d · 숫자마다 GenRank.com 질문 원문 링크와 꼬리표"
            % (
                sum(1 for c in cs if any(m.startswith("기준 시점") for m in c["missingConditions"])),
                len(cs),
                sum(1 for c in cs if any(m.startswith("범위·모집단") for m in c["missingConditions"])),
                len(cs),
            ),
            os.path.join(args.out, "category", "%s.png" % cat["slug"]),
        )
        written["category"] += 1

    for n in PYEONGS:
        lo = round(low_won * n / 10000)
        hi = round(high_won * n / 10000)
        gap = hi - lo
        render(
            "숫자꼬리 · 평수별 페이지 — 아파트 인테리어",
            "%d평 아파트 인테리어 견적" % n,
            "%s만 ~ %s만 원 이상" % (format(lo, ","), format(hi, ",")),
            "AI 4곳 평당 단가 %d개(%s만~%s만 원/평) × %d평 — %s만 원 차이"
            % (len(per), format(round(low_won / 10000), ","), format(round(high_won / 10000), ","), n, format(gap, ",")),
            os.path.join(args.out, "pyeong", "%d.png" % n),
        )
        written["pyeong"] += 1

    for b in BRANDS:
        cs = [c for c in claims if b["keyword"] in c["target"]]
        targets = []
        for c in cs:
            if c["target"] not in targets:
                targets.append(c["target"])
        render(
            "숫자꼬리 · 브랜드별 페이지",
            "%s — AI %d곳이 말한 숫자 %d개" % (b["ko"], len({c["aiSurface"] for c in cs}), len(cs)),
            "%s" % " · ".join(targets)[:60],
            "GenRank.com 질문 원문 링크 · 빠진 조건 · 꼬리표 — 측정 주 %s · 방법론 %s" % (WEEK, METHOD),
            os.path.join(args.out, "brand", "%s.png" % b["slug"]),
        )
        written["brand"] += 1

    print("OG v5 written:", written)


if __name__ == "__main__":
    main()
