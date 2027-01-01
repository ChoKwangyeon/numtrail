"use client";

/**
 * v6 첫 화면 「평당가 역산 견적 영수증」 + 「누락 공정 감지기」 (2027-01-02 · v3 견적 줄자 위에 재배치)
 *
 * 첫 화면(above the fold, PC 1280×800 · 모바일 390×844)에 놓이는 것:
 *   1) 한 줄 제목 — 「평당가 역산 견적 영수증」 + 한 줄 설명(철거·방수·보양·전기증설·폐기물 5공정)
 *   2) 실행 중 API 상태 배지 — 「실시간」 / 「스냅샷(2026-12-27)」 (LiveStatusBadge · src/lib/live-api.ts)
 *   3) 바로 작동하는 입력 — 평수 · 총 견적 · 비교 숫자(AI 표) · 업체 이름(선택)
 *   4) 결과 — 평당가 → **평당가 역산 견적 영수증**(하한 최저·하한 중앙값·상한 최고 × 평수 → 내 견적과의 차이 · 지수)
 *        → **누락 공정 감지기**(철거·방수·보양·전기증설·폐기물 5공정 탭 → 미확인 공정 수 · 한 줄 질문 복사)
 *        → 행동 — [카톡 한 줄 복사] · [내 견적 저장]
 *   5) 그 아래(스크롤 뒤) — AI별 평당가 구간 목록 · 평당 단가 줄자 · 발견 3줄 · 상세 진단 영수증(QuoteReceipt) ·
 *        정중한 네고 1줄 · AI 6곳 견적 편차 X-ray · 확인 질문 체크리스트 · 내 견적 비교 보관함(localStorage · 최대 5곳 ·
 *        기준 시점 = 첫 저장 견적, 이후 저장 견적의 가격 변화 표시)
 * 상태(빈 결과/오류): 평수·총액이 0 이하거나 비면 role="alert"(data-notice="ruler-invalid"),
 *   어느 AI 구간에도 없으면 role="status"(data-notice="ruler-no-tier"), 비교함이 비면 data-notice="saved-empty".
 *   (GenRank.com API 오류·지연·스냅샷 폴백 알림은 아래 SnapshotStatus.tsx)
 *
 * 모든 수치는 src/data/public_index_v2_7.json claim 필드에서만 계산한다(지어낸 수 없음 · 공식 원자료 미대조 86/86).
 */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import publicIndex from "@/data/public_index_v2_7.json";
import type { PublicClaim, PublicIndex } from "@/lib/schema";
import { pyeongTiers } from "@/lib/compare";
import { copyTextWithFallback } from "@/lib/clipboard";
import QuoteReceipt from "@/components/QuoteReceipt";
import LiveStatusBadge from "@/components/LiveStatusBadge";
import ReverseReceipt from "@/components/ReverseReceipt";
import {
  addSavedQuote,
  aiSurfaces,
  auditInterior,
  baselineDeltaText,
  CONFIRM_QUESTIONS,
  evaluateQuote,
  formatManwon,
  formatNumber,
  kakaoOneLine,
  labelFlip,
  parseSavedQuotes,
  questionsText,
  QUOTES_STORAGE_KEY,
  rangeAtPyeong,
  RULER_MAX_MANWON,
  removeSavedQuote,
  rulerLayout,
  sameWordGap,
  savedBaselineDeltas,
  savedGap,
  savedQuoteRows,
  serializeSavedQuotes,
  shortTierName,
  MAX_SAVED_QUOTES,
  type SavedQuote,
} from "@/lib/quote-v3";

const index = publicIndex as unknown as PublicIndex;
const CLAIMS: PublicClaim[] = index.claims;
const TIERS = pyeongTiers(CLAIMS);
const AUDIT = auditInterior(CLAIMS);
const SAME_WORD = sameWordGap(CLAIMS);
const LAYOUT = rulerLayout(TIERS);
const SURFACES = aiSurfaces(TIERS);

const shortAi = (ai: string) => ai.split(" ")[0];

function PyeongRuler({
  perPyeongManwon,
  hitIds,
}: {
  perPyeongManwon: number;
  hitIds: Set<string>;
}) {
  const max = RULER_MAX_MANWON;
  const pct = (v: number) => Math.max(0, Math.min(100, (v / max) * 100));
  const outOfScale = perPyeongManwon > max;
  const marker = pct(perPyeongManwon);
  const ticks = [0, 50, 100, 150, 200, 250];
  return (
    <figure className="qr-ruler" aria-label={`평당 단가 줄자 — AI 4곳의 평당 단가 13개 구간 위에 내 평당가 ${formatNumber(Math.round(perPyeongManwon))}만 원 표시`}>
      <div className="qr-ruler-top">
        <span>평당 단가 (만 원/평)</span>
        <span className="qr-ruler-me">
          내 견적 {formatNumber(Math.round(perPyeongManwon))}만{outOfScale ? " · 눈금 밖" : ""}
        </span>
      </div>
      <div className="qr-ruler-plot">
        <div className="qr-ruler-axis" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} style={{ left: `${pct(t)}%` }}>
              {t === max ? `${t}+` : t}
            </span>
          ))}
        </div>
        {LAYOUT.map((row) => (
          <div className="qr-ruler-row" key={row.ai}>
            <span className="qr-ruler-ai">{shortAi(row.ai)}</span>
            <div className="qr-ruler-track" style={{ height: `${row.lanes * 17}px` }}>
              {row.items.map((it) => {
                const left = pct(it.minManwon);
                const right = it.maxManwon === null ? 100 : pct(it.maxManwon);
                const width = Math.max(right - left, 1.4);
                const hit = hitIds.has(it.claimId);
                return (
                  <span
                    key={it.claimId}
                    className={`qr-seg ${hit ? "is-hit" : ""} ${it.openEnded ? "is-open" : ""}`}
                    style={{ left: `${left}%`, width: `${width}%`, top: `${it.lane * 17}px` }}
                    title={`${shortAi(row.ai)} · ${it.name} · ${it.rawNumber}`}
                  >
                    {hit ? <i className="qr-seg-label">{it.name}</i> : null}
                  </span>
                );
              })}
              <span className={`qr-marker ${outOfScale ? "is-out" : ""}`} style={{ left: `${marker}%` }} aria-hidden="true" />
            </div>
          </div>
        ))}
      </div>
      <figcaption className="qr-ruler-cap">
        검은 칸이 내 평당가가 드는 구간 · 점선이 내 견적 위치 · AI {SURFACES.length}곳 평당 단가 {TIERS.length}개 전부 기준 시점·지역·범위가 원문에 없음(
        {AUDIT.bothMissing}/{AUDIT.total})
      </figcaption>
    </figure>
  );
}

export default function QuoteRuler({
  week = AUDIT.week || index.generated_for_week,
  methodologyVersion = AUDIT.methodologyVersion || index.methodology_version,
}: {
  week?: string;
  methodologyVersion?: string;
} = {}) {
  const [pyeong, setPyeong] = useState("24");
  const [total, setTotal] = useState("3000");
  const [ai, setAi] = useState("ALL");
  const [bizName, setBizName] = useState("");
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [copyState, setCopyState] = useState("");
  const [saved, setSaved] = useState<SavedQuote[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [saveNote, setSaveNote] = useState("");
  const [toast, setToast] = useState<{ msg: string; kind: "ok" | "warn" } | null>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    try {
      setSaved(parseSavedQuotes(window.localStorage.getItem(QUOTES_STORAGE_KEY)));
    } catch {
      setSaved([]);
    }
    setHydrated(true);
  }, []);

  /* 평수별 페이지(/p/24/ · /py/24/ 등)에서 넘어올 때 ?pyeong=24&total=3600 으로 입력을 미리 채운다 */
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      const p = Number(q.get("pyeong"));
      const t = Number(q.get("total"));
      if (Number.isFinite(p) && p > 0 && p <= 999) setPyeong(String(Math.round(p)));
      if (Number.isFinite(t) && t > 0 && t <= 1000000) setTotal(String(Math.round(t)));
    } catch {
      /* 주소를 읽을 수 없으면 기본값 유지 */
    }
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    };
  }, []);

  /** 복사·저장 결과를 화면 아래 고정 토스트(role=status)로 알린다 */
  const notify = useCallback((msg: string, kind: "ok" | "warn" = "ok") => {
    setToast({ msg, kind });
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
      toastTimer.current = null;
    }, 2800);
  }, []);

  const pyeongNum = Number(pyeong);
  const totalNum = Number(total);
  const reading = useMemo(() => evaluateQuote(pyeongNum, totalNum, TIERS, ai), [pyeongNum, totalNum, ai]);
  const hitIds = useMemo(() => new Set(reading.matches.map((t) => t.claimId)), [reading]);
  const flip = useMemo(() => labelFlip(reading.matches), [reading]);
  const range = useMemo(() => rangeAtPyeong(pyeongNum, AUDIT), [pyeongNum]);
  const rows = useMemo(() => savedQuoteRows(saved, TIERS), [saved]);
  const gap = useMemo(() => savedGap(rows), [rows]);
  const deltas = useMemo(() => savedBaselineDeltas(rows), [rows]);
  const checkedCount = Object.values(checked).filter(Boolean).length;

  const persist = (next: SavedQuote[]) => {
    setSaved(next);
    try {
      window.localStorage.setItem(QUOTES_STORAGE_KEY, serializeSavedQuotes(next));
    } catch {
      /* 저장 공간을 쓸 수 없으면 화면 상태만 유지 */
    }
  };

  const copy = async (text: string, msg: string) => {
    const res = await copyTextWithFallback(text);
    if (res === "failed") {
      setCopyState("클립보드에 접근하지 못했습니다 — 길게 눌러 복사해 주세요.");
      notify("클립보드에 접근하지 못했습니다 — 길게 눌러 복사해 주세요.", "warn");
      return;
    }
    setCopyState(msg);
    notify(msg);
  };

  const onCopyKakao = () => {
    if (!reading.valid || reading.perPyeongManwon === null) return;
    const line = kakaoOneLine({
      name: bizName,
      pyeong: pyeongNum,
      totalManwon: totalNum,
      perPyeongManwon: reading.perPyeongManwon,
    });
    void copy(line, "카톡 한 줄을 복사했습니다 — 업체 채팅에 붙여 넣으세요");
  };

  const onCopyQuestions = () => {
    const picked = questionsText(checked);
    const n = picked.split("\n").length;
    void copy(picked, `확인 질문 ${n}개를 복사했습니다`);
  };

  const onSave = () => {
    const res = addSavedQuote(saved, { name: bizName, pyeong: pyeongNum, totalManwon: totalNum });
    if (res.error) {
      setSaveNote(res.error);
      return;
    }
    persist(res.list);
    setSaveNote(
      res.list.length >= 2
        ? `「${res.saved!.name}」 저장 — 비교함에서 ${res.list.length}곳을 나란히 비교합니다 (기준 시점 = 첫 저장 견적)`
        : `「${res.saved!.name}」 저장 — 기준 시점으로 기록했습니다. 한 곳 더 저장하면 가격 변화를 비교합니다`,
    );
  };

  const onLoad = (q: SavedQuote) => {
    setPyeong(String(q.pyeong));
    setTotal(String(q.totalManwon));
    setBizName(q.name);
    setSaveNote(`「${q.name}」 견적을 불러왔습니다`);
  };

  const onRemove = (id: string) => {
    persist(removeSavedQuote(saved, id));
    setSaveNote("비교함에서 지웠습니다");
  };

  const onClear = () => {
    persist([]);
    setSaveNote("비교함을 비웠습니다");
  };

  return (
    <section className="qr" id="quote-ruler" aria-label="인테리어 견적 — 평당가 역산 견적 영수증과 누락 공정 감지기">
      <header className="qr-head">
        <p className="qr-kicker">견적 답장 직전 30초 — 평당가 역산 + 누락 공정 감지</p>
        <h1 className="qr-title">평당가 역산 견적 영수증</h1>
        <p className="qr-lead">
          총액 ÷ 평수로 AI {SURFACES.length}곳 시세를 역산하고, 견적서에서 빠지기 쉬운{" "}
          <strong>철거·방수·보양·전기증설·폐기물</strong> 5공정을 30초에 확인합니다.
        </p>
      </header>

      <LiveStatusBadge week={week} />

      <div className="qr-panel">
        <div className="qr-inputs" role="group" aria-label="견적 입력">
          <label className="qr-field">
            <span className="qr-field-label">평수</span>
            <span className="qr-input-wrap">
              <input
                type="number"
                inputMode="decimal"
                min={1}
                step={1}
                value={pyeong}
                aria-label="평수"
                onChange={(e) => setPyeong(e.target.value)}
              />
              <em>평</em>
            </span>
          </label>
          <label className="qr-field">
            <span className="qr-field-label">총 견적</span>
            <span className="qr-input-wrap">
              <input
                type="number"
                inputMode="numeric"
                min={1}
                step={100}
                value={total}
                aria-label="총 견적 (만 원)"
                onChange={(e) => setTotal(e.target.value)}
              />
              <em>만 원</em>
            </span>
          </label>
        </div>

        <details className="qr-adv" data-qr-adv>
          <summary>
            업체 이름 · 비교 AI 고르기 <small>(선택)</small>{" "}
            <span className="qr-adv-now">
              {bizName.trim() ? bizName.trim() : "업체 이름 없음"} · {ai === "ALL" ? `AI ${SURFACES.length}곳 전체` : shortAi(ai)}
            </span>
          </summary>
          <div className="qr-adv-grid">
            <label className="qr-field qr-field-ai">
              <span className="qr-field-label">비교 숫자</span>
              <select aria-label="비교할 AI 표" value={ai} onChange={(e) => setAi(e.target.value)}>
                <option value="ALL">AI {SURFACES.length}곳 전체</option>
                {SURFACES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="qr-field qr-field-name">
              <span className="qr-field-label">
                업체 이름 <small>선택</small>
              </span>
              <input
                type="text"
                value={bizName}
                maxLength={24}
                placeholder="예: A업체"
                aria-label="업체 이름 (선택)"
                onChange={(e) => setBizName(e.target.value)}
              />
            </label>
          </div>
        </details>

        {!reading.valid ? (
          <p className="status-notice tone-warn qr-alert" role="alert" data-notice="ruler-invalid">
            <span className="status-dot" aria-hidden="true" />
            <span className="status-copy">
              <strong className="status-title">{reading.message}</strong>
            </span>
          </p>
        ) : (
          <div className="qr-body">
            <div className="qr-read">
              <p className="qr-read-number" aria-live="polite" data-reading={reading.perPyeongWon ?? ""}>
                <span className="qr-read-label">평당</span>
                <strong>{formatNumber(reading.perPyeongManwon ?? 0)}</strong>
                <span>만 원</span>
              </p>
              <p className="qr-read-sub">
                {formatNumber(reading.perPyeongWon ?? 0)}원/평 · {formatNumber(pyeongNum)}평 · {formatNumber(totalNum)}만 원
                {flip ? (
                  <>
                    {" "}
                    · {shortAi(flip.a.aiSurface)} &lsquo;{shortTierName(flip.a.target)}&rsquo; ·{" "}
                    {shortAi(flip.b.aiSurface)} &lsquo;{shortTierName(flip.b.target)}&rsquo;
                  </>
                ) : null}
              </p>
            </div>

            <ReverseReceipt
              pyeong={pyeongNum}
              totalManwon={totalNum}
              perPyeongWon={reading.valid ? reading.perPyeongWon : null}
              valid={reading.valid}
              name={bizName}
              notify={notify}
            />

            <div className="qr-actions">
              <button type="button" className="btn btn-primary qr-btn" onClick={onCopyKakao} data-action="copy-kakao">
                카톡 한 줄 복사
              </button>
              <button type="button" className="btn qr-btn" onClick={onSave} data-action="save-quote">
                내 견적 저장{saved.length > 0 ? ` (${saved.length})` : ""}
              </button>
              <span className="qr-copy-status small" role="status" data-copy-status>
                {copyState}
              </span>
            </div>

            <div className="qr-detail">
              <ul className="qr-hits" aria-label="AI별 내 평당가 구간">
                {reading.valid
                  ? reading.perAi.map((p) =>
                      p.hits.length > 0 ? (
                        p.hits.map((h) => (
                          <li key={h.claimId} className="qr-hit is-hit" data-hit={h.claimId}>
                            <span className="qr-hit-ai">{shortAi(h.aiSurface)}</span>
                            <span className="qr-hit-name">
                              {shortTierName(h.target)} <small>{h.rawNumber}</small>
                            </span>
                            <span className="qr-hit-links">
                              <Link href={h.tailPath} className="nowrap">
                                꼬리표
                              </Link>
                              <a className="genrank-link nowrap" href={h.genrankQuestionUrl} target="_blank" rel="noreferrer">
                                GenRank.com ↗
                              </a>
                            </span>
                          </li>
                        ))
                      ) : (
                        <li key={p.ai} className="qr-hit is-near" data-near={p.ai}>
                          <span className="qr-hit-ai">{shortAi(p.ai)}</span>
                          <span className="qr-hit-name">{p.note || "해당 구간 없음"}</span>
                        </li>
                      ),
                    )
                  : null}
                <li className="qr-hits-src">
                  이 구간들의 GenRank.com 질문 원문:{" "}
                  <a className="genrank-link is-url" href={AUDIT.questionUrl} target="_blank" rel="noreferrer">
                    {AUDIT.questionUrl} ↗
                  </a>{" "}
                  · 측정 주 {week}
                </li>
              </ul>

              <div className="qr-ruler-wrap">
                <PyeongRuler perPyeongManwon={reading.perPyeongManwon ?? 0} hitIds={hitIds} />
              </div>

              <div className="qr-findings" aria-label="AI 표 대조 결과와 데이터에서 드러난 사실">
                {reading.allMatches.length === 0 ? (
                  <p className="status-notice tone-info qr-no-tier" role="status" data-notice="ruler-no-tier">
                    <span className="status-dot" aria-hidden="true" />
                    <span className="status-copy">
                      <strong className="status-title">어느 AI 표의 구간에도 없는 평당가입니다</strong>
                      <span className="status-body">가장 가까운 구간을 아래 AI별 줄에 표시합니다. 평수·총액을 확인해 보세요.</span>
                    </span>
                  </p>
                ) : null}
                {flip ? (
                  <p className="qr-finding-main" data-finding="label-flip">
                    같은 <strong>{formatNumber(reading.perPyeongManwon ?? 0)}만 원</strong>인데 — {shortAi(flip.a.aiSurface)}는{" "}
                    <b>&lsquo;{shortTierName(flip.a.target)}&rsquo;</b>, {shortAi(flip.b.aiSurface)}는{" "}
                    <b>&lsquo;{shortTierName(flip.b.target)}&rsquo;</b>
                  </p>
                ) : reading.matches.length > 0 ? (
                  <p className="qr-finding-main" data-finding="single-tier">
                    {shortAi(reading.matches[0].aiSurface)} 표에서는 <b>&lsquo;{shortTierName(reading.matches[0].target)}&rsquo;</b>{" "}
                    구간({reading.matches[0].rawNumber})
                  </p>
                ) : null}
                {SAME_WORD ? (
                  <p className="qr-finding-line" data-finding="same-word-gap">
                    같은 &lsquo;{SAME_WORD.word}&rsquo;도 {shortAi(SAME_WORD.low.aiSurface)} {formatManwon(SAME_WORD.low.min)} vs{" "}
                    {shortAi(SAME_WORD.high.aiSurface)} {formatManwon(SAME_WORD.high.min)} →{" "}
                    <strong>
                      {formatNumber(pyeongNum)}평이면 {formatManwon(SAME_WORD.gapPerPyeongWon * pyeongNum)} 차이
                    </strong>
                  </p>
                ) : null}
                <p className="qr-finding-line" data-finding="range-gap">
                  AI {SURFACES.length}곳 평당 단가 {formatManwon(AUDIT.minPerPyeongWon)}~
                  {formatManwon(AUDIT.maxPerPyeongWon)}
                  {AUDIT.maxOpenEnded ? " 이상" : ""} →{" "}
                  <strong>
                    {formatNumber(pyeongNum)}평이면 {formatManwon(range.lowWon)} ~ {formatManwon(range.highWon)} (
                    {formatManwon(range.gapWon)} 차이)
                  </strong>
                </p>
                <p className="qr-finding-source">
                  평당 단가 {AUDIT.total}개 전부 기준 시점·지역·범위가 원문에 없음({AUDIT.bothMissing}/{AUDIT.total}) · 출처{" "}
                  <a className="genrank-link nowrap" href={AUDIT.questionUrl} target="_blank" rel="noreferrer">
                    GenRank.com 원문 ↗
                  </a>{" "}
                  · 측정 주 {week} · 방법론 {methodologyVersion}
                </p>
              </div>
            </div>
          </div>
        )}

        <QuoteReceipt
          pyeong={pyeongNum}
          totalManwon={totalNum}
          valid={reading.valid}
          perPyeongWon={reading.valid ? reading.perPyeongWon : null}
          name={bizName}
          notify={notify}
        />

        <details className="qr-questions" open>
          <summary>
            업체에 보낼 확인 질문 {CONFIRM_QUESTIONS.length}개 — 체크해서 복사
            <span className="qr-q-count">{checkedCount > 0 ? `${checkedCount}개 선택` : "전체"}</span>
          </summary>
          <ul className="qr-q-list">
            {CONFIRM_QUESTIONS.map((q) => (
              <li key={q.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={Boolean(checked[q.id])}
                    onChange={(e) => setChecked((prev) => ({ ...prev, [q.id]: e.target.checked }))}
                    data-question={q.id}
                  />
                  <span>
                    {q.text}
                    <small className="qr-q-why">{q.why}</small>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="qr-q-actions">
            <button type="button" className="btn btn-sm" onClick={onCopyQuestions} data-action="copy-questions">
              체크한 질문 복사 ({checkedCount > 0 ? checkedCount : CONFIRM_QUESTIONS.length})
            </button>
            <span className="small">질문마다 옆의 이유는 GenRank.com 스냅샷의 실제 누락 조건에서 가져왔습니다.</span>
          </div>
        </details>

        <div className="qr-saved" id="quote-vault" aria-label="내 견적 비교 보관함" data-saved-count={saved.length}>
          <div className="qr-saved-head">
            <h2>내 견적 비교 보관함</h2>
            <span className="qr-saved-count" data-saved-count-label>
              {saved.length}/{MAX_SAVED_QUOTES}곳 저장
            </span>
            <span className="qr-saved-note small">이 브라우저에만 저장(localStorage) · 서버 전송 0 · 최대 {MAX_SAVED_QUOTES}곳</span>
            {saved.length > 0 ? (
              <button type="button" className="btn btn-sm btn-ghost" onClick={onClear} data-action="clear-quotes">
                전체 지우기
              </button>
            ) : null}
          </div>
          <p className="qr-saved-status small" role="status" data-save-status>
            {saveNote}
          </p>

          {rows.length === 0 ? (
            <p className="qr-saved-empty" data-notice="saved-empty">
              아직 저장한 견적이 없습니다. 업체 <strong>2곳 이상</strong>을 위 <strong>[내 견적 저장]</strong>으로 담으면 평당가·AI
              등급·차액·기준 시점 대비 가격 변화를 나란히 비교해 드립니다. 저장한 견적은 다음에 다시 열어도 이 브라우저에 최대{" "}
              {MAX_SAVED_QUOTES}곳까지 남아 있습니다.
            </p>
          ) : (
            <>
              <div className="qr-cmp" style={{ "--n": String(rows.length) } as CSSProperties}>
                <div className="qr-cmp-row qr-cmp-head">
                  <span className="qr-cmp-label">구분</span>
                  {rows.map((r) => (
                    <span
                      key={r.id}
                      className={r.id === gap?.cheapestId ? "is-cheap" : r.id === gap?.priciestId ? "is-pricey" : ""}
                    >
                      {r.name}
                      {r.id === gap?.cheapestId ? <small> 최저</small> : r.id === gap?.priciestId ? <small> 최고</small> : null}
                    </span>
                  ))}
                </div>
                <div className="qr-cmp-row">
                  <span className="qr-cmp-label">평수</span>
                  {rows.map((r) => (
                    <span key={r.id}>{formatNumber(r.pyeong)}평</span>
                  ))}
                </div>
                <div className="qr-cmp-row">
                  <span className="qr-cmp-label">총액</span>
                  {rows.map((r) => (
                    <span key={r.id}>{formatNumber(r.totalManwon)}만</span>
                  ))}
                </div>
                <div className="qr-cmp-row qr-cmp-strong">
                  <span className="qr-cmp-label">평당</span>
                  {rows.map((r) => (
                    <span key={r.id}>{formatNumber(Math.round(r.perPyeongManwon))}만</span>
                  ))}
                </div>
                <div className="qr-cmp-row" data-cmp-row="baseline-delta">
                  <span className="qr-cmp-label">기준 대비</span>
                  {deltas.map((d) => (
                    <span key={d.id} className={d.isBaseline ? "is-base" : d.deltaPerPyeongWon > 0 ? "is-up" : d.deltaPerPyeongWon < 0 ? "is-down" : ""}>
                      {baselineDeltaText(d)}
                    </span>
                  ))}
                </div>
                {SURFACES.map((s) => (
                  <div className="qr-cmp-row" key={s}>
                    <span className="qr-cmp-label">{shortAi(s)}</span>
                    {rows.map((r) => (
                      <span key={r.id} className="qr-grade">
                        {r.grades[s]}
                      </span>
                    ))}
                  </div>
                ))}
                <div className="qr-cmp-row qr-cmp-manage">
                  <span className="qr-cmp-label">관리</span>
                  {rows.map((r) => (
                    <span key={r.id}>
                      <button type="button" className="qr-mini" onClick={() => onLoad(r)} data-action="load-quote">
                        불러오기
                      </button>
                      <button type="button" className="qr-mini" onClick={() => onRemove(r.id)} data-action="remove-quote">
                        삭제
                      </button>
                    </span>
                  ))}
                </div>
              </div>
              <p className="qr-baseline-note small" role="status" data-baseline-note>
                기준 시점 = 첫 저장 견적 <strong>{rows[0].name}</strong> ({formatNumber(rows[0].pyeong)}평 · 평당{" "}
                {formatNumber(Math.round(rows[0].perPyeongManwon))}만 원{rows[0].savedAt ? ` · ${rows[0].savedAt.slice(0, 10)} 저장` : ""}) — 이후
                저장한 견적의 평당가가 기준보다 얼마나 올랐는지 표시합니다.
              </p>
              {gap ? (
                <p className="qr-gap" role="status" data-gap={gap.gapPerPyeongWon}>
                  가장 비싼 곳과 가장 싼 곳 차이: <strong>평당 {formatManwon(gap.gapPerPyeongWon)}</strong>
                  {gap.gapAtPyeongWon !== null ? (
                    <>
                      {" "}
                      · {formatNumber(gap.pyeong ?? 0)}평 기준 <strong>{formatManwon(gap.gapAtPyeongWon)}</strong>
                    </>
                  ) : (
                    " (평수가 달라 평당가만 비교)"
                  )}
                </p>
              ) : (
                <p className="qr-gap small" role="status">
                  한 곳 더 저장하면 차액을 계산해 드립니다.
                </p>
              )}
              {hydrated ? null : <p className="small">저장한 견적을 불러오는 중…</p>}
            </>
          )}
          <p className="qr-caveat small">
            ※ 이 줄자는 AI {SURFACES.length}곳이 말한 <strong>평당 단가 구간과의 위치</strong>만 보여 줍니다. 숫자의 사실 여부(공식 원자료 일치)를
            판정하지 않으며 공식 원자료 대조는 86/86 미대조입니다. AI 답변의 측정 주({week})가 같다는 말은 답변을 수집한 시점이 같다는 뜻이지,
            인용된 단가의 기준 시점이 같다는 뜻이 아닙니다.
          </p>
        </div>
      </div>
      <div className="qr-toast" role="status" aria-live="polite" data-toast={toast ? toast.kind : ""} data-toast-show={toast ? "1" : "0"}>
        {toast ? toast.msg : ""}
      </div>
    </section>
  );
}
