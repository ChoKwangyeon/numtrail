#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
페이지별 고유 OG 이미지 생성 (1200×630 PNG) — v2.8

- 질문 페이지 7개   → public/og/question/{slug}.png
- 꼬리표 페이지 86개 → public/og/claim/{claimId}.png
- 사례 페이지 6개   → public/og/case/{caseId}.png
(디렉터리 이름을 q/t/w 로 두면 경로에 "/t/clm_" 부분문자열이 생겨 절대 꼬리표 URL 검사에 걸리므로 question/claim/case 를 쓴다)
- 값은 src/data/public_index_v2_7.json · public_cases_v2_7.json 에서만 읽는다(지어낸 수 없음).
- 외부 API 0 · 외부 폰트 다운로드 0 — 시스템에 있는 Noto Sans CJK KR 글꼴을 쓴다.
- 이 스크립트는 저장소에 PNG 를 커밋하기 위해 한 번 실행하는 도구다(CI 빌드 단계에서는 돌지 않는다).
  실행: python3 scripts/og_pages.py [--font /path/to/NotoSansCJKkr-Regular.ttf]
"""
import argparse
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
INDEX = os.path.join(ROOT, "src", "data", "public_index_v2_7.json")
CASES = os.path.join(ROOT, "src", "data", "public_cases_v2_7.json")
OUT = os.path.join(ROOT, "public", "og")
DEFAULT_FONT = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf"

W, H = 1200, 630
INK = (12, 13, 14)
MUTED = (91, 96, 104)
LINE = (217, 220, 225)
ACCENT = (20, 71, 199)
WASH = (244, 245, 247)


def wrap(draw, text, font, max_width, max_lines):
    lines = []
    cur = ""
    for ch in text:
        if ch == "\n":
            lines.append(cur)
            cur = ""
            continue
        nxt = cur + ch
        if draw.textlength(nxt, font=font) > max_width and cur:
            lines.append(cur)
            cur = ch
            if len(lines) == max_lines:
                break
        else:
            cur = nxt
    if len(lines) < max_lines and cur:
        lines.append(cur)
    if len(lines) == max_lines and len("".join(lines)) < len(text):
        last = lines[-1]
        while last and draw.textlength(last + "…", font=font) > max_width:
            last = last[:-1]
        lines[-1] = last + "…"
    return lines


def base_card():
    img = Image.new("RGB", (W, H), (255, 255, 255))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 12], fill=INK)
    return img, d


def footer(d, left_text, right_badge=None):
    d.line([(56, H - 96), (W - 56, H - 96)], fill=LINE, width=2)
    d.text((56, H - 72), left_text, font=F[3], fill=MUTED)
    if right_badge:
        tw = d.textlength(right_badge, font=F[3])
        x0 = W - 56 - tw - 32
        d.rounded_rectangle([x0, H - 80, W - 56, H - 44], radius=18, fill=ACCENT)
        d.text((x0 + 16, H - 74), right_badge, font=F[3], fill=(255, 255, 255))


def kicker(d, text):
    d.text((56, 48), text, font=F[3], fill=ACCENT)


def make_fonts(font_path):
    return {
        0: ImageFont.truetype(font_path, 30),
        1: ImageFont.truetype(font_path, 58),
        2: ImageFont.truetype(font_path, 120),
        3: ImageFont.truetype(font_path, 22),
        4: ImageFont.truetype(font_path, 26),
        5: ImageFont.truetype(font_path, 44),
    }


def bold_text(d, xy, text, font, fill=INK):
    # Noto Sans CJK KR Regular 한 종류만 있어 stroke 로 굵기를 준다
    d.text(xy, text, font=font, fill=fill, stroke_width=2, stroke_fill=fill)


def pct(part, whole):
    return int(round(100 * part / max(1, whole)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--font", default=DEFAULT_FONT)
    ap.add_argument("--out", default=OUT)
    args = ap.parse_args()
    global F
    F = make_fonts(args.font)

    idx = json.load(open(INDEX, encoding="utf-8"))
    cases_file = json.load(open(CASES, encoding="utf-8"))
    week = idx["generated_for_week"]
    method = idx["methodology_version"]
    claims = idx["claims"]

    os.makedirs(os.path.join(args.out, "question"), exist_ok=True)
    os.makedirs(os.path.join(args.out, "claim"), exist_ok=True)
    os.makedirs(os.path.join(args.out, "case"), exist_ok=True)
    written = {"q": 0, "t": 0, "w": 0}

    # ── 꼬리표 86 ──────────────────────────────────────────────────────────
    for c in claims:
        img, d = base_card()
        kicker(d, f"숫자꼬리 NumTrail · 꼬리표 · {c['aiSurface']}")
        num_lines = wrap(d, c["rawNumber"], F[2], W - 112, 1)
        bold_text(d, (56, 96), num_lines[0], F[2])
        y = 250
        for line in wrap(d, f"{c['target']} · {c['metric']}", F[5], W - 112, 2):
            d.text((56, y), line, font=F[5], fill=INK)
            y += 60
        d.text((56, y + 6), f"{c['measuredAt']} 답변 · 단위·분모 {c['unitDenominator']}", font=F[4], fill=MUTED)
        d.text((56, y + 48), f"응답 해시 {c['responseHash'][:16]}… · claimId {c['claimId']}", font=F[3], fill=MUTED)
        missing = [m.split("(")[0].strip() for m in c.get("missingConditions", [])]
        miss_txt = "빠진 꼬리 " + (", ".join(missing) if missing else "없음 · 5필드 원문 복원")
        footer(d, f"출처: GenRank.com · 측정 주 {week} · 방법론 {method}", miss_txt[:24])
        img.save(os.path.join(args.out, "claim", f"{c['claimId']}.png"), optimize=True)
        written["t"] += 1

    # ── 질문 7 ─────────────────────────────────────────────────────────────
    by_q = {}
    for c in claims:
        by_q.setdefault(c["questionSlug"], []).append(c)
    for slug, cs in by_q.items():
        img, d = base_card()
        kicker(d, "숫자꼬리 NumTrail · 질문별 숫자 꼬리표")
        qtext = cs[0]["questionText"]
        y = 104
        qfont = F[1] if len(qtext) <= 24 else F[5]
        for line in wrap(d, qtext, qfont, W - 112, 3):
            bold_text(d, (56, y), line, qfont)
            y += 74 if qfont is F[1] else 58
        d.text((56, y + 12), f"공개 숫자 {len(cs)}개 · AI 답변 표면 {len(set(c['aiSurface'] for c in cs))}개", font=F[4], fill=INK)
        surfaces = " · ".join(sorted(set(c["aiSurface"] for c in cs)))
        d.text((56, y + 50), surfaces, font=F[3], fill=MUTED)
        footer(d, f"출처: GenRank.com · 측정 주 {week} · 방법론 {method}", f"질문 /q/{slug}/")
        img.save(os.path.join(args.out, "question", f"{slug}.png"), optimize=True)
        written["q"] += 1

    # ── 사례 6 ─────────────────────────────────────────────────────────────
    for c in cases_file["cases"]:
        img, d = base_card()
        kicker(d, "숫자꼬리 NumTrail · 사례")
        y = 96
        for line in wrap(d, c["headline"], F[5], W - 112, 3):
            bold_text(d, (56, y), line, F[5])
            y += 56
        for line in wrap(d, c["subhead"], F[4], W - 112, 3):
            d.text((56, y + 12), line, font=F[4], fill=INK)
            y += 38
        footer(d, f"출처: GenRank.com · 측정 주 {week} · 방법론 {method}", c["id"][:32])
        img.save(os.path.join(args.out, "case", f"{c['id']}.png"), optimize=True)
        written["w"] += 1

    total_bytes = 0
    for sub in ("question", "claim", "case"):
        for f in os.listdir(os.path.join(args.out, sub)):
            total_bytes += os.path.getsize(os.path.join(args.out, sub, f))
    print(f"og images: q {written['q']} · t {written['t']} · w {written['w']} · {total_bytes / 1024:.0f} KB → {os.path.relpath(args.out, ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
