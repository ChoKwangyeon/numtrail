"use client";

/**
 * v4 「거품·호갱 지수」 영수증 진단 카드 + 「정중한 네고 1줄」 (2026-12-31)
 *
 *  - 견적 줄자(QuoteRuler)의 평수·총액·평당가를 받아, AI 4곳의 평당 단가 13개(원/평)와
 *    영수증 줄 단위로 대조한다. 기준 수치는 모두 src/data/public_index_v2_7.json 의 실제 claim 필드에서만 계산한다.
 *      · 하한 중앙값 150만 원/평 · 하한 최저 50만 원/평 · 상한 중앙값 190만 원/평 · 상한 최고 250만 원/평 이상
 *      · 거품·호갱 지수 = 내 평당가 ÷ 하한 중앙값 × 100 (100 = 하한 중앙값과 같음 · 지어낸 「호갱 %」 없음)
 *  - 카드 하단에 출처(GenRank.com) · 측정일(2026-12-27) · 표본(AI 4곳 평당 단가 13개) · 공식 원자료 대조 0/13 을 그대로 적는다.
 *  - [영수증 복사] → 텍스트, [영수증 PNG 저장] → canvas 로 그린 PNG 파일 다운로드(외부 요청 0)
 *  - [네고 1줄 복사] → 견적 위치(상한 초과 / 상위 / 중간 / 하한 중앙값 아래 / 하한 최저 아래)에 맞는
 *    정중한 확인·조율 메시지 1줄을 클립보드로 복사(실패 시 execCommand → 그래도 실패하면 직접 복사 상자).
 */
import { useMemo, useState } from "react";
import publicIndex from "@/data/public_index_v2_7.json";
import type { PublicClaim, PublicIndex } from "@/lib/schema";
import { pyeongTiers } from "@/lib/compare";
import { copyTextWithFallback } from "@/lib/clipboard";
import { receiptPngBlob } from "@/lib/receipt-image";
import QuoteXray from "@/components/QuoteXray";
import {
  buildReceiptModel,
  buildReceiptStats,
  diagnoseQuote,
  formatNumber,
  manwonText,
  negotiationLine,
  receiptText,
  type ReceiptRow,
} from "@/lib/receipt";

const INDEX = publicIndex as unknown as PublicIndex;
const CLAIMS: PublicClaim[] = INDEX.claims;
const TIERS = pyeongTiers(CLAIMS);
const STATS = buildReceiptStats(CLAIMS);

function Rows({ rows }: { rows: ReceiptRow[] }) {
  return (
    <dl className="rcpt-rows">
      {rows.map((r) => (
        <div className="rcpt-row" key={r.label}>
          <dt>{r.label}</dt>
          <dd className={r.strong ? "is-strong" : undefined}>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function QuoteReceipt({
  pyeong,
  totalManwon,
  valid,
  perPyeongWon,
  name,
  notify,
}: {
  pyeong: number;
  totalManwon: number;
  valid: boolean;
  perPyeongWon: number | null;
  name: string;
  notify: (msg: string, kind?: "ok" | "warn") => void;
}) {
  const [fallback, setFallback] = useState<{ label: string; text: string } | null>(null);
  const [pngBusy, setPngBusy] = useState(false);

  const diag = useMemo(() => {
    if (!STATS || !valid || perPyeongWon === null) return null;
    return diagnoseQuote(pyeong, totalManwon, perPyeongWon, STATS, TIERS);
  }, [pyeong, totalManwon, valid, perPyeongWon]);

  const model = useMemo(() => (diag && STATS ? buildReceiptModel(diag, STATS) : null), [diag]);
  const nego = useMemo(
    () =>
      diag && STATS
        ? negotiationLine({ name, pyeong, totalManwon, perPyeongWon: diag.perPyeongWon, diag, stats: STATS })
        : null,
    [diag, name, pyeong, totalManwon],
  );

  if (!STATS || !diag || !model || !nego) {
    return (
      <section className="rcpt-wrap rcpt-wrap-invalid" id="receipt" aria-label="거품·호갱 지수 영수증 진단 카드">
        <p className="status-notice tone-warn rcpt-invalid" role="status" data-notice="receipt-invalid">
          <span className="status-dot" aria-hidden="true" />
          <span className="status-copy">
            <strong className="status-title">평수와 총 견적을 0보다 큰 숫자로 넣으면 영수증이 발급됩니다</strong>
            <span className="status-body">AI 4곳 평당 단가 13개 시세와 대조한 영수증과 네고 1줄이 여기에 나옵니다.</span>
          </span>
        </p>
        <QuoteXray />
      </section>
    );
  }

  const copyReceipt = async () => {
    const text = receiptText(model);
    const res = await copyTextWithFallback(text);
    if (res === "failed") {
      setFallback({ label: "영수증", text });
      notify("클립보드에 접근하지 못했습니다 — 아래 상자에서 길게 눌러 복사해 주세요.", "warn");
      return;
    }
    setFallback(null);
    notify("영수증을 복사했습니다 — 메모·카톡에 붙여 넣으세요");
  };

  const copyNego = async () => {
    const res = await copyTextWithFallback(nego.text);
    if (res === "failed") {
      setFallback({ label: "네고 1줄", text: nego.text });
      notify("클립보드에 접근하지 못했습니다 — 아래 상자에서 길게 눌러 복사해 주세요.", "warn");
      return;
    }
    setFallback(null);
    notify("네고 1줄을 복사했습니다 — 사장님께 붙여 넣으세요");
  };

  const savePng = async () => {
    if (pngBusy) return;
    setPngBusy(true);
    try {
      const blob = await receiptPngBlob(model);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `numtrail-receipt-${diag.serial}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      notify("영수증 PNG 이미지를 저장했습니다");
    } catch {
      notify("PNG 저장에 실패했습니다 — 영수증 복사로 대신해 주세요.", "warn");
    } finally {
      setPngBusy(false);
    }
  };

  return (
    <section className="rcpt-wrap" id="receipt" aria-label="거품·호갱 지수 영수증 진단 카드">
      <article className="rcpt" data-receipt-serial={diag.serial}>
        <header className="rcpt-head">
          <p className="rcpt-kicker">{model.kicker}</p>
          <h2 className="rcpt-title">{model.title}</h2>
          <p className="rcpt-serial">{model.serial}</p>
        </header>

        <div className="rcpt-rule" aria-hidden="true" />

        <section className="rcpt-sec">
          <h3>{model.itemsTitle}</h3>
          <Rows rows={model.items} />
        </section>

        <div className="rcpt-rule" aria-hidden="true" />

        <section className="rcpt-sec">
          <h3>{model.marketTitle}</h3>
          <Rows rows={model.market} />
        </section>

        <div className="rcpt-rule" aria-hidden="true" />

        <section className="rcpt-sec">
          <h3>{model.compareTitle}</h3>
          <Rows rows={model.compare} />
          {model.matches.length > 0 ? (
            <>
              <p className="rcpt-match-title">{model.matchTitle}</p>
              <ul className="rcpt-matches">
                {model.matches.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </>
          ) : null}
        </section>

        <div className="rcpt-rule" aria-hidden="true" />

        <section className="rcpt-index" data-receipt-verdict={diag.verdict}>
          <p className="rcpt-index-label">{model.indexLabel}</p>
          <p className="rcpt-index-num">
            <strong data-receipt-index>{model.index}</strong>
            <span>/ 100 · {model.indexUnit}</span>
          </p>
          <p className="rcpt-index-formula">= {model.indexFormula}</p>
          <p className="rcpt-verdict" data-nego-tone={nego.tone}>
            <b>판정</b> {model.verdict}
          </p>
        </section>

        <div className="rcpt-rule" aria-hidden="true" />

        <footer className="rcpt-foot">
          {model.footer.map((f) => (
            <p key={f}>{f}</p>
          ))}
          <p>
            GenRank.com 질문 원문:{" "}
            <a className="genrank-link is-url" href={STATS.questionUrl} target="_blank" rel="noreferrer">
              {STATS.questionUrl} ↗
            </a>
          </p>
        </footer>

        <div className="rcpt-actions">
          <button type="button" className="btn btn-sm" onClick={copyReceipt} data-action="copy-receipt">
            영수증 복사
          </button>
          <button type="button" className="btn btn-sm" onClick={savePng} data-action="save-receipt-png" disabled={pngBusy}>
            {pngBusy ? "PNG 그리는 중…" : "영수증 PNG 저장"}
          </button>
        </div>
      </article>

      <div className="nego" aria-label="사장님께 보낼 정중한 네고 1줄">
        <p className="nego-kicker">사장님께 보낼 정중한 네고 1줄</p>
        <p className="nego-tone" data-nego-tone-label={nego.tone}>
          {nego.toneLabel}
        </p>
        <p className="nego-text" data-nego-text>
          {nego.text}
        </p>
        <p className="nego-basis">
          근거: AI {STATS.aiCount}곳 평당 단가 {STATS.n}개 · 하한 중앙값 {manwonText(STATS.lowerMedian)}/평 · 상한 최고{" "}
          {manwonText(STATS.upperMax)}/평{STATS.upperMaxOpenEnded ? " 이상" : ""} ·{" "}
          {formatNumber(pyeong)}평 {formatNumber(totalManwon)}만 원 → 평당 {manwonText(diag.perPyeongWon)} · GenRank.com ·
          측정일 {STATS.measuredDate}
        </p>
        <div className="nego-actions">
          <button type="button" className="btn btn-primary nego-btn" onClick={copyNego} data-action="copy-nego">
            네고 1줄 복사
          </button>
          <span className="small nego-hint">견적을 바꾸면 문구도 바로 바뀝니다 · 한 줄 · 줄바꿈 없음</span>
        </div>
      </div>

      <QuoteXray />

      {fallback ? (
        <div className="rcpt-fallback" data-fallback="copy">
          <p className="small">
            클립보드에 접근하지 못했습니다. 아래 {fallback.label}을 길게 눌러 전체 선택한 뒤 복사해 주세요.
          </p>
          <textarea
            readOnly
            rows={fallback.text.length > 160 ? 5 : 3}
            value={fallback.text}
            aria-label={`${fallback.label} 직접 복사용 텍스트`}
            onFocus={(e) => e.currentTarget.select()}
            onClick={(e) => e.currentTarget.select()}
          />
        </div>
      ) : null}
    </section>
  );
}
