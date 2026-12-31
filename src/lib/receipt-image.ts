/**
 * v4 영수증 PNG 저장 — 브라우저 canvas 로 영수증 카드를 그대로 그려 PNG Blob 을 만든다.
 * (외부 라이브러리·외부 요청 0 · 서버 전송 0 · 화면과 같은 ReceiptModel 하나를 쓴다)
 */
import type { ReceiptModel } from "./receipt";

const W = 360;
const PAD = 20;
const SCALE = 2;
const FONT = '"Pretendard NumTrail", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

type Op =
  | { t: "text"; x: number; y: number; s: string; size: number; weight: number; color: string; align?: CanvasTextAlign }
  | { t: "line"; x1: number; y: number; x2: number; color: string; dashed?: boolean; width?: number }
  | { t: "pill"; x: number; y: number; w: number; h: number; color: string };

function fontOf(size: number, weight: number): string {
  return `${weight} ${size}px ${FONT}`;
}

function wrapText(mc: CanvasRenderingContext2D, text: string, size: number, weight: number, maxW: number): string[] {
  mc.font = fontOf(size, weight);
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w;
    if (mc.measureText(cand).width <= maxW || !cur) {
      if (mc.measureText(cand).width > maxW && !cur) {
        // 한 단어가 줄보다 길면 글자 단위로 쪼갠다
        let chunk = "";
        for (const ch of w) {
          if (mc.measureText(chunk + ch).width > maxW && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else chunk += ch;
        }
        cur = chunk;
      } else cur = cand;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function buildOps(mc: CanvasRenderingContext2D, model: ReceiptModel): { ops: Op[]; height: number } {
  const ops: Op[] = [];
  const right = W - PAD;
  let y = PAD;

  const section = (title: string) => {
    y += 14;
    ops.push({ t: "text", x: PAD, y, s: title, size: 10.5, weight: 800, color: "#666666" });
    y += 4;
  };
  const rows = (list: { label: string; value: string; strong?: boolean }[]) => {
    for (const r of list) {
      y += 20;
      ops.push({ t: "text", x: PAD, y, s: r.label, size: 12, weight: 500, color: "#333333" });
      ops.push({
        t: "text",
        x: right,
        y,
        s: r.value,
        size: 12.5,
        weight: r.strong ? 800 : 600,
        color: "#111111",
        align: "right",
      });
    }
  };
  const dashed = () => {
    y += 9;
    ops.push({ t: "line", x1: PAD, y, x2: right, color: "#8f96a1", dashed: true });
    y += 4;
  };

  // 머리글
  y += 6;
  ops.push({ t: "text", x: PAD, y, s: model.kicker, size: 10.5, weight: 800, color: "#9a4a00" });
  y += 27;
  ops.push({ t: "text", x: PAD, y, s: model.title, size: 23, weight: 800, color: "#0c0d0e" });
  y += 16;
  ops.push({ t: "text", x: PAD, y, s: model.serial, size: 11, weight: 600, color: "#555555" });
  dashed();

  section(model.itemsTitle);
  rows(model.items);
  dashed();

  section(model.marketTitle);
  rows(model.market);
  dashed();

  section(model.compareTitle);
  rows(model.compare);
  if (model.matches.length > 0) {
    y += 13;
    ops.push({ t: "text", x: PAD, y, s: model.matchTitle, size: 10.5, weight: 600, color: "#555555" });
    for (const m of model.matches) {
      for (const ln of wrapText(mc, `· ${m}`, 11, 600, W - PAD * 2 - 8)) {
        y += 14;
        ops.push({ t: "text", x: PAD + 6, y, s: ln, size: 11, weight: 600, color: "#111111" });
      }
    }
  }
  dashed();

  // 거품·호갱 지수
  y += 14;
  ops.push({ t: "text", x: PAD, y, s: model.indexLabel, size: 10.5, weight: 800, color: "#666666" });
  y += 36;
  ops.push({ t: "text", x: PAD, y, s: String(model.index), size: 38, weight: 800, color: "#0c0d0e" });
  mc.font = fontOf(38, 800);
  const numW = mc.measureText(String(model.index)).width;
  ops.push({
    t: "text",
    x: PAD + numW + 6,
    y,
    s: `/ 100 · ${model.indexUnit}`,
    size: 10.5,
    weight: 600,
    color: "#555555",
  });
  for (const ln of wrapText(mc, `= ${model.indexFormula}`, 10, 500, W - PAD * 2)) {
    y += 13;
    ops.push({ t: "text", x: PAD, y, s: ln, size: 10, weight: 500, color: "#555555" });
  }

  // 판정 배지
  y += 12;
  const badgeLines = wrapText(mc, model.verdict, 11.5, 800, W - PAD * 2 - 18);
  const bh = badgeLines.length * 15 + 9;
  ops.push({ t: "pill", x: PAD, y, w: W - PAD * 2, h: bh, color: "#0c0d0e" });
  badgeLines.forEach((ln, i) => {
    ops.push({ t: "text", x: PAD + 9, y: y + 15 + i * 15, s: ln, size: 11.5, weight: 800, color: "#111111" });
  });
  y = y + bh;
  dashed();

  // 출처·표본·면책
  for (const f of model.footer) {
    for (const ln of wrapText(mc, f, 9.5, 500, W - PAD * 2)) {
      y += 13;
      ops.push({ t: "text", x: PAD, y, s: ln, size: 9.5, weight: 500, color: "#555555" });
    }
  }
  y += PAD;
  return { ops, height: Math.ceil(y + 8) };
}

function roundRectTop(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

export function drawReceiptToCanvas(canvas: HTMLCanvasElement, model: ReceiptModel): { width: number; height: number } {
  const mc = document.createElement("canvas").getContext("2d");
  if (!mc) throw new Error("canvas 2d context 없음");
  const { ops, height } = buildOps(mc, model);

  canvas.width = W * SCALE;
  canvas.height = height * SCALE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas 2d context 없음");
  ctx.scale(SCALE, SCALE);

  // 영수증 종이(위 둥근 모서리 + 아래 톱니) — 바깥은 투명
  const zig = 8;
  const flatBottom = height - zig;
  ctx.beginPath();
  ctx.moveTo(6, 0.75);
  ctx.lineTo(W - 6, 0.75);
  ctx.arcTo(W - 0.75, 0.75, W - 0.75, 6, 5.25);
  ctx.lineTo(W - 0.75, flatBottom);
  for (let x = W - 0.75; x > 0.75; x -= zig) {
    const next = Math.max(0.75, x - zig);
    ctx.lineTo((x + next) / 2, height - 0.75);
    ctx.lineTo(next, flatBottom);
  }
  ctx.lineTo(0.75, 6);
  ctx.arcTo(0.75, 0.75, 6, 0.75, 5.25);
  ctx.closePath();
  ctx.fillStyle = "#fffdf9";
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = "#0c0d0e";
  ctx.stroke();

  for (const op of ops) {
    if (op.t === "text") {
      ctx.font = fontOf(op.size, op.weight);
      ctx.fillStyle = op.color;
      ctx.textAlign = op.align ?? "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(op.s, op.x, op.y);
    } else if (op.t === "line") {
      ctx.beginPath();
      if (op.dashed) ctx.setLineDash([3, 3]);
      else ctx.setLineDash([]);
      ctx.lineWidth = op.width ?? 1;
      ctx.strokeStyle = op.color;
      ctx.moveTo(op.x1, op.y);
      ctx.lineTo(op.x2, op.y);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (op.t === "pill") {
      ctx.beginPath();
      const r = 4;
      const { x, y, w, h } = op;
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.arcTo(x + w, y, x + w, y + r, r);
      ctx.lineTo(x + w, y + h - r);
      ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
      ctx.lineTo(x + r, y + h);
      ctx.arcTo(x, y + h, x, y + h - r, r);
      ctx.lineTo(x, y + r);
      ctx.arcTo(x, y, x + r, y, r);
      ctx.closePath();
      ctx.lineWidth = 1;
      ctx.strokeStyle = op.color;
      ctx.stroke();
    }
  }
  ctx.textAlign = "left";
  return { width: W * SCALE, height: height * SCALE };
}

export async function receiptPngBlob(model: ReceiptModel): Promise<Blob> {
  try {
    if (typeof document !== "undefined" && document.fonts && document.fonts.ready) await document.fonts.ready;
    if (typeof document !== "undefined" && document.fonts && document.fonts.load) {
      await document.fonts.load('800 23px "Pretendard NumTrail"');
    }
  } catch {
    /* 웹폰트를 못 기다리면 시스템 글꼴로 그린다 */
  }
  const canvas = document.createElement("canvas");
  drawReceiptToCanvas(canvas, model);
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG 변환 실패"))), "image/png");
  });
}
