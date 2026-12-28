"use client";

/**
 * 「공유용 진단 카드」 — 교열 결과를 한 장짜리 요약 카드로 뽑는다.
 *
 * - 문장 + 채워진 꼬리 5종(기준 시점 · 모집단 · 분모/단위 · 조건/제외 · 방법론) + 출처: GenRank.com
 *   + 측정 주 + 응답 해시 배지 + 꼬리표 주소.
 * - 외부 API 없이 브라우저 안 Canvas 로 그려 PNG 로 저장한다(1200×675).
 * - 같은 내용을 텍스트로도 복사할 수 있어 블로그·슬랙·보고서에 바로 붙일 수 있다.
 */
import { useCallback, useMemo, useRef, useState } from "react";
import { buildCopySentence, conditionStatusLabel, mergeConditionSlots, type UserCondition } from "@/lib/editor";
import type { PublicClaim } from "@/lib/schema";

interface CardRow {
  label: string;
  value: string;
}

const CARD_W = 1200;
const CARD_H = 675;
const FONT_STACK = '"Pretendard NumTrail", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

function cardRows(claim: PublicClaim, userConditions: UserCondition[]): CardRow[] {
  const slotConds = userConditions.filter((u) => u.field !== "other");
  const otherConds = userConditions.filter((u) => u.field === "other");
  const slots = mergeConditionSlots(claim, slotConds);
  const slotText = (field: string, fallback: string) => {
    const s = slots.find((x) => x.field === field);
    if (!s) return fallback;
    if (s.status === "source_restored") return `${s.value ?? "—"} (원문에서 복원)`;
    if (s.status === "user_provided") return `${s.value ?? "—"} (${conditionStatusLabel(s.status)})`;
    return fallback;
  };
  const condBase = claim.conditionAbsenceSentence
    ? `원문에 없음 — ${claim.conditionAbsenceSentence}`
    : "원문에 적힌 조건 그대로";
  const condValue = otherConds.length
    ? `${condBase} · 작성자가 덧붙임: ${otherConds.map((c) => `${c.label} ${c.value}`).join(", ")}`
    : condBase;
  return [
    { label: "기준 시점", value: slotText("as_of", "원문에 없음 — 확인 필요") },
    { label: "모집단", value: slotText("population", "원문에 없음 — 확인 필요") },
    {
      label: "분모/단위",
      value: `${slotText("unit_denominator", "원문에 없음 — 확인 필요")}${claim.metric ? ` · ${claim.metric}` : ""}`,
    },
    { label: "조건/제외", value: condValue },
    {
      label: "방법론",
      value: `방법론 ${claim.methodologyVersion} · 측정 주 ${claim.measuredWeek} · 출처: GenRank.com`,
    },
  ];
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const ch of Array.from(text)) {
    if (ch === "\n") {
      lines.push(line);
      line = "";
      continue;
    }
    const next = line + ch;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = ch;
      if (lines.length === maxLines) break;
    } else {
      line = next;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines) {
    const consumed = lines.join("").length;
    if (consumed < text.length) {
      let last = lines[maxLines - 1];
      while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
      lines[maxLines - 1] = `${last}…`;
    }
  }
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export default function ShareCard({
  claim,
  sentence,
  origin,
  userConditions,
  stateLabel,
}: {
  claim: PublicClaim;
  sentence: string;
  origin: string;
  userConditions: UserCondition[];
  stateLabel: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [preview, setPreview] = useState("");
  const [status, setStatus] = useState("");
  const rows = useMemo(() => cardRows(claim, userConditions), [claim, userConditions]);
  const hashBadge = `${claim.responseHash.slice(0, 16)}…`;
  const tailUrl = buildCopySentence(claim, [], origin, { compact: true }).match(/꼬리표: (\S+?)\)/)?.[1] ?? claim.tailPath;

  const textVersion = useMemo(() => {
    const lines = [
      "[숫자꼬리 인용 진단 카드]",
      `${stateLabel} — ${claim.rawNumber} · ${claim.target} (${claim.aiSurface} · ${claim.measuredAt})`,
      `문장: ${sentence}`,
      "꼬리 5종",
      ...rows.map((r) => `· ${r.label}: ${r.value}`),
      `출처: GenRank.com · 측정 주 ${claim.measuredWeek} · 방법론 ${claim.methodologyVersion} · 응답 해시 ${hashBadge}`,
      `꼬리표: ${tailUrl.startsWith("http") ? tailUrl : claim.tailPath}`,
    ];
    return lines.join("\n");
  }, [claim, hashBadge, rows, sentence, stateLabel, tailUrl]);

  const draw = useCallback(async () => {
    if (typeof document !== "undefined" && document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
        // 폰트 로드를 기다리지 못해도 기본 글꼴로 그린다
      }
    }
    const canvas = canvasRef.current ?? document.createElement("canvas");
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const ink = "#0c0d0e";
    const muted = "#5b6068";
    const line = "#d9dce1";
    const accent = "#1447c7";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, CARD_W, CARD_H);
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, CARD_W, 10);

    const M = 56;
    // 헤더
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = ink;
    ctx.font = `800 24px ${FONT_STACK}`;
    ctx.fillText("숫자꼬리 NumTrail — 인용 진단 카드", M, 70);
    ctx.font = `600 18px ${FONT_STACK}`;
    ctx.fillStyle = muted;
    ctx.fillText(`${claim.aiSurface} · ${claim.measuredAt} · ${claim.target}`, M, 100);

    // 상태 배지(오른쪽 위)
    ctx.font = `800 18px ${FONT_STACK}`;
    const badgeText = stateLabel;
    const bw = Math.min(ctx.measureText(badgeText).width + 32, 360);
    roundRect(ctx, CARD_W - M - bw, 48, bw, 36, 18);
    ctx.fillStyle = "#f4f5f7";
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.fillText(badgeText, CARD_W - M - bw / 2, 73, bw - 16);
    ctx.textAlign = "left";

    // 문장
    ctx.fillStyle = ink;
    ctx.font = `700 30px ${FONT_STACK}`;
    const sentLines = wrapLines(ctx, sentence, CARD_W - M * 2, 4);
    let y = 158;
    for (const l of sentLines) {
      ctx.fillText(l, M, y);
      y += 42;
    }

    // 구분선
    y += 6;
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(M, y);
    ctx.lineTo(CARD_W - M, y);
    ctx.stroke();
    y += 34;

    // 꼬리 5종
    for (const r of rows) {
      ctx.fillStyle = muted;
      ctx.font = `700 18px ${FONT_STACK}`;
      ctx.fillText(r.label, M, y);
      ctx.fillStyle = ink;
      ctx.font = `500 19px ${FONT_STACK}`;
      const valueLines = wrapLines(ctx, r.value, CARD_W - M * 2 - 130, 2);
      let vy = y;
      for (const vl of valueLines) {
        ctx.fillText(vl, M + 130, vy);
        vy += 26;
      }
      y = Math.max(y, vy) + 14;
    }

    // 푸터
    const fy = CARD_H - 62;
    ctx.strokeStyle = line;
    ctx.beginPath();
    ctx.moveTo(M, fy - 22);
    ctx.lineTo(CARD_W - M, fy - 22);
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.font = `700 18px ${FONT_STACK}`;
    ctx.fillText(`출처: GenRank.com · 측정 주 ${claim.measuredWeek} · 방법론 ${claim.methodologyVersion}`, M, fy + 2);

    // 해시 배지
    const hashText = `응답 해시 ${hashBadge}`;
    ctx.font = `700 16px ${FONT_STACK}`;
    const hw = ctx.measureText(hashText).width + 28;
    roundRect(ctx, CARD_W - M - hw, fy - 20, hw, 32, 16);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(hashText, CARD_W - M - hw / 2, fy + 2);
    ctx.textAlign = "left";

    ctx.fillStyle = muted;
    ctx.font = `500 14px ${FONT_STACK}`;
    ctx.fillText(`꼬리표 ${claim.tailPath} · claimId ${claim.claimId}`, M, CARD_H - 22);
    return canvas;
  }, [claim, hashBadge, rows, sentence, stateLabel]);

  const previewCard = async () => {
    const canvas = await draw();
    if (!canvas) {
      setStatus("이 브라우저에서는 카드 미리보기를 만들지 못했습니다.");
      return;
    }
    setPreview(canvas.toDataURL("image/png"));
    setStatus("진단 카드 미리보기를 만들었습니다 (1200×675 PNG).");
  };

  const savePng = async () => {
    const canvas = await draw();
    if (!canvas) {
      setStatus("이 브라우저에서는 PNG 를 만들지 못했습니다.");
      return;
    }
    const name = `numtrail-card-${claim.claimId}.png`;
    await new Promise<void>((resolve) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          setStatus("PNG 변환에 실패했습니다.");
          resolve();
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        setPreview(canvas.toDataURL("image/png"));
        setStatus(`진단 카드 PNG 를 저장했습니다 — ${name} (1200×675 · 외부 API 0 · 브라우저 Canvas)`);
        resolve();
      }, "image/png");
    });
  };

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(textVersion);
      setStatus("진단 카드 텍스트를 복사했습니다 — 블로그·슬랙·보고서에 바로 붙여 넣기.");
    } catch {
      setStatus("클립보드에 접근하지 못했습니다. 텍스트를 길게 눌러 직접 복사해 주세요.");
    }
  };

  return (
    <div className="share-card" aria-label="공유용 진단 카드">
      <div className="share-card-head">
        <span className="kicker">공유용 진단 카드</span>
        <span className="small">문장 + 꼬리 5종 + 출처: GenRank.com + 측정 주 + 응답 해시 배지 — 한 장으로 뽑습니다</span>
      </div>
      <div className="share-card-actions">
        <button type="button" className="btn btn-sm btn-accent" onClick={savePng}>
          진단 카드 PNG 저장
        </button>
        <button type="button" className="btn btn-sm" onClick={previewCard}>
          카드 미리보기
        </button>
        <button type="button" className="btn btn-sm" onClick={copyText}>
          진단 카드 텍스트 복사
        </button>
        {status ? (
          <span className="share-card-status" role="status">
            {status}
          </span>
        ) : null}
      </div>
      {preview ? (
        <details className="share-card-preview" open>
          <summary>진단 카드 미리보기 (1200×675)</summary>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt={`${claim.rawNumber} 인용 진단 카드 미리보기`} width={CARD_W} height={CARD_H} />
        </details>
      ) : null}
    </div>
  );
}
