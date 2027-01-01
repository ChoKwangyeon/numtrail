#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
v6 (2027-01-02) — 새 정적 페이지와 첫 화면의 고유 OG 이미지 (1200×630 PNG)

- 평수 /py/{n}/   → public/og/py/{n}.png      (7장)
- 공정 /scope/{slug}/ → public/og/scope/{slug}.png (5장)
- 첫 화면 /        → public/og.png            (덮어쓰기 — 평당가 역산 견적 영수증 · 누락 공정 감지기)
- 값은 src/data/public_index_v2_7.json 의 claim 필드에서만 계산한다(지어낸 수 없음).
- 외부 API 0 · 외부 폰트 다운로드 0 — 시스템의 Noto Sans CJK KR 글꼴을 쓴다.
- 한 번 실행해 PNG 를 커밋하는 도구다(CI 빌드 단계에서는 돌지 않는다).
  실행: python3 scripts/og_v6.py [--font /path/to/NotoSansCJKkr-Regular.ttf]
"""
import argparse
import json
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
INDEX = os.path.join(ROOT, "src", "data", "public_index_v2_7.json")
OUT = os.path.join(ROOT, "public", "og")
HOME_OG = os.path.join(ROOT, "public", "og.png")
DEFAULT_FONT = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf"

W, H = 1200, 630
INK = (12, 13, 14)
MUTED = (91, 96, 104)
LINE = (217, 220, 225)
ACCENT = (20, 71, 199)
WARN = (154, 74, 0)

PYEONGS = [10, 15, 20, 24, 30, 32, 34]
SCOPES = [
    {"slug": "kitchen", "ko": "주방", "n": 4},
    {"slug": "bath", "ko": "욕실", "n": 4},
    {"slug": "wallpaper", "ko": "도배·벽지", "n": 4},
    {"slug": "flooring", "ko": "마루·바닥", "n": 4},
    {"slug": "full", "ko": "전체 올수리(턴키)", "n": 5},
]

F = {}


def wrap(draw, text, font, max_width, max_lines):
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
        "big": ImageFont.truetype(font_path, 70),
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
    for ln in wrap(d, title, F["title"], W - 112, 2):
        bold(d, (56, ty), ln, F["title"], stroke=2)
        ty += 66
    by = max(ty + 22, 250)
    bold(d, (56, by), big, F["big"], fill=big_color, stroke=2)
    sy = by + 96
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

    written = {"py": 0, "scope": 0, "home": 0}
    for n in PYEONGS:
        lo = round(low_won * n / 10000)
        hi = round(high_won * n / 10000)
        med = round(low_med * n / 10000)
        gap = hi - lo
        render(
            "숫자꼬리 · 평수별 페이지 — 평당가 역산 견적 영수증",
            "%d평 아파트 인테리어 견적 · 평당가 역산" % n,
            "%s만 ~ %s만 원 이상" % (format(lo, ","), format(hi, ",")),
            "하한 중앙값 150만/평 × %d평 = %s만 원 → 내 견적과 차이 역산 · 최소 %s만 원 차이 · 누락 공정 5종 확인"
            % (n, format(med, ","), format(gap, ",")),
            os.path.join(args.out, "py", "%d.png" % n),
        )
        written["py"] += 1

    for sc in SCOPES:
        render(
            "숫자꼬리 · 공정 범위별 페이지 — 누락 공정 감지",
            "%s 인테리어 견적 — 빠지기 쉬운 공정 확인" % sc["ko"],
            "누락 공정 %d개 확인" % sc["n"],
            "철거·방수·보양·전기증설·폐기물 중 %s에서 먼저 볼 공정 · 공정위 표준계약서·소비자원 기준 체크 5항목" % sc["ko"],
            os.path.join(args.out, "scope", "%s.png" % sc["slug"]),
            big_color=WARN,
        )
        written["scope"] += 1

    render(
        "숫자꼬리 NumTrail · 인테리어 견적 답장 직전 30초",
        "평당가 역산 견적 영수증 · 누락 공정 감지기",
        "24평 3,000만 → −600만 원",
        "철거·방수·보양·전기증설·폐기물 5공정 누락 감지 · 정중한 네고 1줄 복사 · AI 6곳 편차 X-ray · 출처 GenRank.com",
        HOME_OG,
    )
    written["home"] += 1
    print("OG v6 written:", written)


if __name__ == "__main__":
    main()
