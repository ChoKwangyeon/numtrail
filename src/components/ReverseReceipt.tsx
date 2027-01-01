"use client";

/**
 * v6 (2027-01-02) 첫 화면 대표 카드 — 「평당가 역산 견적 영수증」 + 「누락 공정 감지기」
 *
 *  - 역산: AI 4곳이 말한 평당 단가 13개의 기준 3선(하한 최저 50만 · 하한 중앙값 150만 · 상한 최고 250만 원/평 이상)을
 *    내 평수에 곱해 「그 기준이면 내 견적이 얼마여야 하는지」를 거꾸로 계산하고, 내 총 견적과의 차이를 영수증 줄로 보여 준다.
 *      예) 24평 3,000만 원(평당 125만) → 하한 중앙값 150만 × 24평 = 3,600만 원 → −600만 원 낮음 · 거품·호갱 지수 83
 *    수치는 전부 src/data/public_index_v2_7.json claim 필드에서만 계산한다(지어낸 수 없음).
 *  - 누락 공정 감지기: 철거·방수·보양·전기증설·폐기물 5공정이 견적서에 포함인지 사용자가 탭해서 표시한다.
 *    표시하지 않은 공정은 「누락 의심」으로 세고, 한 줄 확인 질문으로 복사한다.
 *    근거는 공정거래위원회 실내건축·창호 공사 표준계약서 · 한국소비자원 피해예방주의보 (src/lib/checklist.ts).
 */

import { useMemo, useState } from "react";
import publicIndex from "@/data/public_index_v2_7.json";
import type { PublicClaim, PublicIndex } from "@/lib/schema";
import { pyeongTiers } from "@/lib/compare";
import { copyTextWithFallback } from "@/lib/clipboard";
import { buildReceiptStats, diagnoseQuote, formatNumber, manwonText, signedManwon } from "@/lib/receipt";
import {
  confirmedProcessCount,
  MISSING_PROCESS_ITEMS,
  missingProcesses,
  missingProcessesLine,
  missingProcessStatus,
  OFFICIAL_SOURCES,
} from "@/lib/checklist";

const INDEX = publicIndex as unknown as PublicIndex;
const CLAIMS: PublicClaim[] = INDEX.claims;
const TIERS = pyeongTiers(CLAIMS);
const STATS = buildReceiptStats(CLAIMS);

export default function ReverseReceipt({
  pyeong,
  totalManwon,
  perPyeongWon,
  valid,
  name,
  notify,
}: {
  pyeong: number;
  totalManwon: number;
  perPyeongWon: number | null;
  valid: boolean;
  name: string;
  notify: (msg: string, kind?: "ok" | "warn") => void;
}) {
  const [included, setIncluded] = useState<Record<string, boolean>>({});
  const [copyNote, setCopyNote] = useState("");

  const diag = useMemo(() => {
    if (!STATS || !valid || perPyeongWon === null) return null;
    return diagnoseQuote(pyeong, totalManwon, perPyeongWon, STATS, TIERS);
  }, [pyeong, totalManwon, valid, perPyeongWon]);

  const missing = useMemo(() => missingProcesses(included), [included]);
  const confirmed = confirmedProcessCount(included);
  const status = missingProcessStatus(included);

  if (!STATS || !diag) {
    return (
      <section className="rv" id="reverse-receipt" aria-label="평당가 역산 견적 영수증">
        <p className="status-notice tone-warn rv-invalid" role="status" data-notice="reverse-receipt-invalid">
          <span className="status-dot" aria-hidden="true" />
          <span className="status-copy">
            <strong className="status-title">평수와 총 견적을 0보다 큰 숫자로 넣으면 역산 영수증이 나옵니다</strong>
            <span className="status-body">AI 4곳 평당 단가 13개 기준으로 내 견적을 거꾸로 계산합니다.</span>
          </span>
        </p>
      </section>
    );
  }

  const p = diag.pyeong;
  const pLabel = `${formatNumber(p)}평`;
  const rows: { key: string; label: string; after: string; total: string; strong?: boolean }[] = [
    {
      key: "lower-min",
      label: `AI 하한 최저 ${manwonText(STATS.lowerMin)}/평`,
      after: `× ${pLabel}`,
      total: manwonText(Math.round(STATS.lowerMin * p)),
    },
    {
      key: "lower-median",
      label: `AI 하한 중앙값 ${manwonText(STATS.lowerMedian)}/평`,
      after: `× ${pLabel}`,
      total: manwonText(Math.round(STATS.lowerMedian * p)),
      strong: true,
    },
    {
      key: "upper-max",
      label: `AI 상한 최고 ${manwonText(STATS.upperMax)}/평${STATS.upperMaxOpenEnded ? " 이상" : ""}`,
      after: `× ${pLabel}`,
      total: `${manwonText(Math.round(STATS.upperMax * p))}${STATS.upperMaxOpenEnded ? " 이상" : ""}`,
    },
  ];
  const deltaWord = diag.deltaAtPyeongWon < 0 ? "낮음" : diag.deltaAtPyeongWon > 0 ? "높음" : "같음";

  const toggle = (id: string) => setIncluded((prev) => ({ ...prev, [id]: !prev[id] }));

  const copyMissing = async () => {
    const line = missingProcessesLine(included, name);
    if (!line) {
      setCopyNote("5공정 모두 포함 확인 — 복사할 누락 질문이 없습니다");
      notify("5공정 모두 포함 확인 — 누락 질문이 없습니다");
      return;
    }
    const res = await copyTextWithFallback(line);
    if (res === "failed") {
      setCopyNote("클립보드에 접근하지 못했습니다 — 아래 문장을 길게 눌러 복사해 주세요");
      notify("클립보드에 접근하지 못했습니다 — 길게 눌러 복사해 주세요", "warn");
      return;
    }
    setCopyNote("누락 공정 확인 한 줄을 복사했습니다");
    notify("누락 공정 확인 한 줄을 복사했습니다 — 사장님께 붙여 넣으세요");
  };

  return (
    <section className="rv" id="reverse-receipt" aria-label="평당가 역산 견적 영수증" data-reverse-receipt>
      <header className="rv-head">
        <p className="rv-kicker">AI 시세 3선으로 역산</p>
        <p className="rv-serial">No. {diag.serial} · 평당 단가 {STATS.n}개</p>
      </header>

      <div className="rv-grid">
        <div className="rv-calc">
          <dl className="rv-rows">
            {rows.map((r) => (
              <div className={`rv-row${r.strong ? " is-strong" : ""}`} key={r.key} data-rv-row={r.key}>
                <dt>
                  {r.label} <span>{r.after}</span>
                </dt>
                <dd>
                  <strong>{r.total}</strong>
                </dd>
              </div>
            ))}
          </dl>
          <p className="rv-delta" data-rv-delta={diag.deltaAtPyeongWon}>
            내 견적 <strong>{formatNumber(totalManwon)}만 원</strong> = 하한 중앙값 환산보다{" "}
            <strong>
              {signedManwon(diag.deltaAtPyeongWon)} {deltaWord}
            </strong>{" "}
            · 거품·호갱 지수 <strong>{diag.index}</strong> · 판정 {diag.verdictShort}
          </p>
        </div>

        <div className="rv-missing" aria-label="누락 공정 감지기">
          <p className="rv-missing-head">
            누락 공정 감지기{" "}
            <span className="rv-missing-count" data-missing-count={missing.length}>
              {confirmed}/{MISSING_PROCESS_ITEMS.length} 포함 확인
            </span>
          </p>
          <ul className="rv-chips">
            {MISSING_PROCESS_ITEMS.map((m) => {
              const on = Boolean(included[m.id]);
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    className={`rv-chip${on ? " is-on" : ""}`}
                    aria-pressed={on}
                    onClick={() => toggle(m.id)}
                    data-process={m.id}
                    title={m.question}
                  >
                    <span className="rv-chip-mark" aria-hidden="true">
                      {on ? "✓" : "!"}
                    </span>
                    {m.ko}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="rv-missing-status" role="status" data-missing-status>
            {status}
          </p>
          <div className="rv-missing-actions">
            <button type="button" className="btn btn-sm" onClick={copyMissing} data-action="copy-missing-processes">
              누락 공정 확인 한 줄 복사
            </button>
            <span className="rv-copy-note" role="status" data-missing-copy-note>
              {copyNote}
            </span>
          </div>
        </div>
      </div>

      <p className="rv-basis">
        근거:{" "}
        <a href={OFFICIAL_SOURCES[0].url} target="_blank" rel="noreferrer">
          공정위 실내건축·창호 공사 표준계약서
        </a>{" "}
        ·{" "}
        <a href={OFFICIAL_SOURCES[1].url} target="_blank" rel="noreferrer">
          소비자원 인테리어 피해예방주의보
        </a>{" "}
        (공사 범위·내역서·하자담보기간) · 출처 GenRank.com · 측정 주 {STATS.week} · 방법론 {STATS.methodologyVersion} · 공식 원자료 대조 0/{STATS.n}
      </p>
    </section>
  );
}
