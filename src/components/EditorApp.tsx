"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import publicIndex from "@/data/public_index_v2_7.json";
import publicCases from "@/data/public_cases_v2_7.json";
import { evaluatePicked, matchSentence, type Candidate, type MatcherResult, type TokenResult } from "@/lib/matcher";
import {
  buildCopySentence,
  buildNoMatchCopy,
  conditionStatusLabel,
  mergeConditionSlots,
  type UserCondition,
} from "@/lib/editor";
import { CONFIGURED_SITE_URL, runtimeOrigin } from "@/lib/site";
import {
  CITATION_STATUS_LABEL,
  OFFICIAL_CHECK_LABEL,
  type PublicClaim,
  type PublicIndex,
  type TailStatus,
} from "@/lib/schema";
import { FIELD_KEY, FIELD_SHORT, REASON_LABEL, RELATION_LABEL, ROLE_LABEL, STATE_CODE, STATE_LABEL } from "@/lib/labels";
import TailCompare from "@/components/TailCompare";
import ShareCard from "@/components/ShareCard";
import {
  emptyInputNotice,
  matchLoadingNotice,
  noMatchSummaryNotice,
  noNumbersNotice,
  SLOW_MATCH_MS,
  slowMatchDoneNotice,
  slowMatchNotice,
  type UiNotice,
} from "@/lib/stability";

const index = publicIndex as unknown as PublicIndex;
const SUPPORTED_ITEMS = ["타이어", "원룸 이사", "아파트 인테리어", "산후조리원", "스드메", "공기청정기"];

interface Example {
  id: string;
  chip_label: string;
  input_sentence: string;
  match_state: string;
  matched_case_id: string;
  matched_quote_id: string;
  matched_claim_id: string;
  matched_raw_number: string;
  evidence: { aiSurface: string; measuredAt: string; citationStatus: string; officialSourceCheck: string };
  sourceConditions: string[];
  userConditions: string[];
  missingConditions: string[];
  checklist: string[];
  corrected_sentence: string;
  metric_confirmation?: string;
  candidates?: { claimId: string; evidenceId: string; aiSurface: string; measuredAt: string; metric: string; publicExcerpt: string; citationStatus: string }[];
}

interface PublicCaseQuote {
  id: string;
  model: string;
  measured_at_kst: string;
  quote: string;
  public_excerpt: string;
  citation_status: string;
  fragment_kind: string;
}

interface PublicCasesFile {
  cases: { id: string; quotes: PublicCaseQuote[] }[];
  editor_examples: Example[];
}

const casesFile = publicCases as unknown as PublicCasesFile;

const quotesById = new Map<string, PublicCaseQuote>();
for (const c of casesFile.cases) for (const q of c.quotes) quotesById.set(q.id, q);

const claimsById = new Map(index.claims.map((c) => [c.claimId, c]));

const TAIL_STATUS_TEXT: Record<TailStatus, string> = {
  present: "이번 주 답변에 남아 있음",
  value_changed: "같은 대상·지표에서 값이 바뀜",
  conditions_changed: "같은 값이지만 조건이 바뀜",
  not_found: "이번 주 답변에는 없음",
  ambiguous: "여러 후보 중 어느 것인지 확정하지 못함",
  not_checked: "아직 확인하지 않음",
};

function shortField(field: string): string {
  return FIELD_SHORT[field] ?? field;
}

export default function EditorApp({
  initialSentence = "",
  demoChipLabel = "",
  asideTop = null,
}: {
  initialSentence?: string;
  demoChipLabel?: string;
  /** 서버(page.tsx)에서 렌더해 넘기는 사이드바 상단 카드 — 분석 · 보관함 · 주간 갱신 */
  asideTop?: React.ReactNode;
} = {}) {
  // 첫 화면: 서버(빌드)에서 넘긴 예시 문장으로 데모 결과를 미리 보여 준다 — 첫 HTML 에 결과·GenRank 질문 링크가 들어간다.
  const [input, setInput] = useState(initialSentence);
  const [result, setResult] = useState<MatcherResult | null>(() => (initialSentence ? matchSentence(index, initialSentence) : null));
  const [isDemo, setIsDemo] = useState(Boolean(initialSentence));
  // 첫 렌더(SSR·하이드레이션)는 빌드에 박힌 CONFIGURED_SITE_URL 로 같게 두고, 브라우저에서 마운트 뒤 runtimeOrigin() 으로 맞춘다
  // (env 미설정 로컬 빌드에서 서버 렌더 문장과 브라우저 문장이 달라져 생기던 React 하이드레이션 오류 #418 방지).
  const [siteOrigin, setSiteOrigin] = useState(CONFIGURED_SITE_URL);
  const [pickedRes, setPickedRes] = useState<Record<number, TokenResult>>({});
  const [confirmed, setConfirmed] = useState<Record<string, boolean>>({});
  const [slotEdits, setSlotEdits] = useState<Record<string, Record<string, string>>>({});
  const [checkEdits, setCheckEdits] = useState<Record<string, Record<string, string>>>({});
  const [toast, setToast] = useState("");
  // 2026-12-29 보완 3 (안정성): 교열 실행 단계(loading/done)와 화면 알림 배너(role=status/alert)
  const [phase, setPhase] = useState<"idle" | "loading" | "done">("idle");
  const [editorNotice, setEditorNotice] = useState<UiNotice | null>(null);
  const [matchElapsedMs, setMatchElapsedMs] = useState<number | null>(null);
  const lastSentenceRef = useRef("");
  const matchSeqRef = useRef(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    setSiteOrigin(runtimeOrigin());
  }, []);

  const clearToast = () => {
    if (toastTimer.current !== null) {
      window.clearTimeout(toastTimer.current);
      toastTimer.current = null;
    }
    setToast("");
  };

  const flash = (msg: string) => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = window.setTimeout(() => {
      setToast("");
      toastTimer.current = null;
    }, 2600);
  };

  const scrollToResult = () => {
    window.setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 40);
  };

  /**
   * 문장 하나를 교열한다(2026-12-29 보완 3).
   * - 빈 입력 → role="alert" 「교열할 문장이 비어 있습니다」
   * - 처리 중 → role="status" 「교열 중 — 숫자와 단위를 대조하고 있습니다…」
   * - 결과 숫자 0개 → role="alert" 「숫자를 찾지 못했습니다 — 숫자 0개 (빈 결과)」
   * - 숫자는 있으나 근거 없음(no_match) → role="status" 요약 배너
   * - 처리 시간 > SLOW_MATCH_MS → role="alert" 「응답이 평소보다 느렸습니다」 + [다시 시도]
   */
  const executeMatch = (raw: string) => {
    const sentence = raw.trim();
    const seq = ++matchSeqRef.current;
    clearToast();
    setIsDemo(false);
    setPickedRes({});
    setConfirmed({});
    if (!sentence) {
      setPhase("idle");
      setResult(null);
      setMatchElapsedMs(null);
      setEditorNotice(emptyInputNotice());
      return;
    }
    lastSentenceRef.current = sentence;
    setPhase("loading");
    setEditorNotice(matchLoadingNotice());
    setResult(null);
    setMatchElapsedMs(null);
    const started = typeof performance !== "undefined" ? performance.now() : Date.now();
    // 한 프레임(다음 틱)까지 양보해 「교열 중」 상태 배너가 실제로 그려지게 한다.
    window.setTimeout(() => {
      if (seq !== matchSeqRef.current) return;
      const res = matchSentence(index, sentence);
      const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
      const numberCount = res.tokens.filter((t) => t.reason !== "no_numeric_token").length;
      setResult(res);
      setMatchElapsedMs(Math.max(0, Math.round(elapsed)));
      setPhase("done");
      if (numberCount === 0) setEditorNotice(noNumbersNotice());
      else if (elapsed > SLOW_MATCH_MS) setEditorNotice(slowMatchDoneNotice(elapsed));
      else if (res.state === "no_match") setEditorNotice(noMatchSummaryNotice(numberCount, index.generated_for_week, index.claims.length));
      else setEditorNotice(null);
      scrollToResult();
    }, 0);
  };

  const run = (text?: string) => {
    executeMatch(text ?? input);
  };

  const useExample = (ex: Example) => {
    setInput(ex.input_sentence);
    executeMatch(ex.input_sentence);
  };

  const pasteFromClipboard = async () => {
    clearToast();
    try {
      const t = await navigator.clipboard.readText();
      setInput(t);
      executeMatch(t);
    } catch {
      flash("클립보드 읽기 권한이 없습니다. 입력칸에 직접 붙여 넣어 주세요.");
      textareaRef.current?.focus();
    }
  };

  const copySentence = async (claim: PublicClaim, text: string, plain: string) => {
    clearToast();
    try {
      await navigator.clipboard.writeText(text);
      flash(index.toast_copy);
      try {
        // v2.3: 복사문 전문(사용자 입력 조건 포함)은 저장하지 않는다 — 꼬리표 ID만 저장.
        const key = "numtrail_my_claims";
        const prev = JSON.parse(localStorage.getItem(key) || "[]") as string[];
        const next = Array.from(new Set([claim.claimId, ...prev])).slice(0, 100);
        localStorage.setItem(key, JSON.stringify(next));
        localStorage.removeItem(`numtrail_claim_${claim.claimId}`);
        window.dispatchEvent(new Event("numtrail-vault-changed"));
        void plain;
      } catch {
        // localStorage 사용 불가 시 무시
      }
    } catch {
      flash("클립보드에 접근하지 못했습니다. 문장을 길게 눌러 직접 복사해 주세요.");
    }
  };

  const userConditionsFor = (claim: PublicClaim): UserCondition[] => {
    const slots = slotEdits[claim.claimId] ?? {};
    const checks = checkEdits[claim.claimId] ?? {};
    const out: UserCondition[] = [];
    // v2.3: 원문에서 복원된 슬롯은 사용자 입력으로 덮어쓰지 않는다 — unknown 슬롯만 user_provided
    for (const s of mergeConditionSlots(claim, [])) {
      if (s.status !== "unknown") continue;
      const v = (slots[s.field] ?? "").trim();
      if (v) out.push({ field: s.field, label: shortField(s.field), value: v });
    }
    for (const [label, value] of Object.entries(checks)) {
      if (value.trim()) out.push({ field: "other", label, value: value.trim() });
    }
    return out;
  };

  const previewClaimForXray = useMemo(() => {
    if (!initialSentence) return null;
    const r = matchSentence(index, initialSentence);
    for (const t of r.tokens) if (t.selected) return t.selected.claim;
    return null;
  }, [initialSentence]);

  const selectedClaim = useMemo(() => {
    if (!result) return null;
    for (let i = 0; i < result.tokens.length; i++) {
      const t = pickedRes[i] ?? result.tokens[i];
      if (t.selected) return t.selected.claim;
    }
    return null;
  }, [result, pickedRes]);

  return (
    <>
      <section className="hero editor-lead">
        <h2 className="editor-lead-title">숫자를 옮길 때, 의미도 함께 옮기세요.</h2>
        <p className="lead">
          붙여 넣은 문장에서 조건이 빠진 숫자를 찾아, <strong>원문에서 복원되는 꼬리</strong>와{" "}
          <strong>원문에서도 확인되지 않는 꼬리</strong>를 나눠 보여 드리고, 빠진 조건 칸을 채우면 완성된 인용 문장을
          원클릭으로 복사해 드립니다. 《꼬리까지 복사》 인용 교열기.
        </p>
        <p className="small supported-line">
          지원 품목: {SUPPORTED_ITEMS.join(" · ")} — {index.scope.sample_text}
        </p>
        <div className="rule" />
      </section>

      {previewClaimForXray ? <TailCompare claim={previewClaimForXray} plainSentence={initialSentence} /> : null}

      <div className="editor-layout">
        <div>
          <div className="draft-box">
            <label htmlFor="draft">작성 문장 (붙여넣기)</label>
            <textarea
              id="draft"
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="내 문장을 붙여 넣으세요 — 예: 가성비 타이어로 금호 솔루스 TA21은 94,000원입니다."
              spellCheck={false}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) run();
              }}
            />
            <div className="draft-actions">
              <button type="button" className="btn btn-primary" onClick={() => run()}>
                교열하기 →
              </button>
              <button type="button" className="btn" onClick={pasteFromClipboard}>
                붙여넣기
              </button>
              <span className="small">브라우저 안에서만 처리합니다 · 서버 저장 0 · 외부 분석 0</span>
            </div>
          </div>

          <div className="chips" aria-label="예시로 해 보기">
            <span className="chips-label">예시로 해 보기:</span>
            {casesFile.editor_examples.map((ex) => (
              <button key={ex.id} type="button" className="chip" onClick={() => useExample(ex)}>
                {ex.chip_label}
              </button>
            ))}
          </div>

          <div className="result-area" ref={resultRef} aria-live="polite" data-phase={phase} data-notice={editorNotice?.kind ?? "none"}>
            {isDemo ? (
              <div className="demo-banner" role="note">
                <strong>예시 결과 미리보기</strong> — 「{demoChipLabel || "예시"}」 문장으로 교열한 결과를 먼저 채워 두었습니다. 입력칸을 고치고{" "}
                <strong>교열하기 →</strong>를 누르면 내 문장으로 다시 판정합니다.
              </div>
            ) : null}
            {editorNotice ? (
              <div
                className={`status-notice editor-notice tone-${editorNotice.tone}`}
                role={editorNotice.role}
                aria-live={editorNotice.role === "alert" ? "assertive" : "polite"}
                data-notice={editorNotice.kind}
              >
                <span className="status-dot" aria-hidden="true" />
                <div className="status-copy">
                  <strong className="status-title">{editorNotice.title}</strong>
                  {editorNotice.body ? <span className="status-body">{editorNotice.body}</span> : null}
                </div>
                {editorNotice.action?.kind === "retry-match" ? (
                  <div className="status-actions">
                    <button type="button" className="btn btn-sm" onClick={() => executeMatch(lastSentenceRef.current || input)}>
                      {editorNotice.action.label}
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
            {toast ? (
              <div className="toast toast-inline" role="status">
                {toast}
              </div>
            ) : null}
            {result ? <ResultView result={result} pickedRes={pickedRes} confirmed={confirmed} setPickedRes={setPickedRes} setConfirmed={setConfirmed} slotEdits={slotEdits} setSlotEdits={setSlotEdits} checkEdits={checkEdits} setCheckEdits={setCheckEdits} copySentence={copySentence} flash={flash} userConditionsFor={userConditionsFor} clearToast={clearToast} origin={siteOrigin} elapsedMs={matchElapsedMs} /> : null}
          </div>
        </div>

        <aside className="side-panel" aria-label="근거 정보와 한계">
          {asideTop}
          <div className="side-card">
            <h2>이 숫자는 어디서 왔나</h2>
            {selectedClaim ? (
              <dl className="facts">
                <dt>숫자</dt>
                <dd>
                  <strong>{selectedClaim.rawNumber}</strong>
                </dd>
                <dt>AI 답변</dt>
                <dd>{selectedClaim.aiSurface}</dd>
                <dt>측정 시각</dt>
                <dd>{selectedClaim.measuredAt}</dd>
                <dt>대상</dt>
                <dd>{selectedClaim.target}</dd>
                <dt>지표</dt>
                <dd>{selectedClaim.metric}</dd>
                <dt>단위·분모</dt>
                <dd>{selectedClaim.unitDenominator}</dd>
                <dt>질문</dt>
                <dd>
                  <a href={selectedClaim.genrankQuestionUrl} target="_blank" rel="noreferrer">
                    {selectedClaim.questionText} ↗
                  </a>{" "}
                  <a className="genrank-link" href={selectedClaim.genrankQuestionUrl} target="_blank" rel="noreferrer">
                    GenRank.com ↗
                  </a>
                </dd>
                <dt>인용 상태</dt>
                <dd>{CITATION_STATUS_LABEL[selectedClaim.citationStatus]}</dd>
                <dt>공식 원자료</dt>
                <dd>{OFFICIAL_CHECK_LABEL[selectedClaim.officialSourceCheck] ?? selectedClaim.officialSourceCheck}</dd>
                <dt>꼬리표</dt>
                <dd>
                  <Link href={selectedClaim.tailPath}>꼬리표 페이지 열기</Link>
                </dd>
              </dl>
            ) : (
              <p>문장을 교열하거나 예시 칩을 누르면, 이 숫자의 원문·출처·꼬리표가 여기에 표시됩니다.</p>
            )}
          </div>
          <div className="side-card">
            <h2>정직한 한계</h2>
            <ul>
              <li>공식 원출처 대조는 아직 하지 않았습니다(공식 원자료 미대조 · 0건).</li>
              <li>지금 지원 범위는 6개 품목의 숫자 86개입니다(전체 질문 아님).</li>
              <li>원문에 없는 조건은 채워서 넣지 않으며, 사용자가 채운 조건은 별도 문장으로 표시합니다.</li>
              <li>AI끼리 비교·순위·참거짓 판정은 하지 않습니다.</li>
              <li>
                꼬리표는 {index.weekly_tracking && index.weekly_tracking.week_count >= 2
                  ? `측정 주 ${index.weekly_tracking.week_count}개(${(index.weekly_tracking.measured_weeks ?? []).join(", ")})를 비교한 주간 생존 기록입니다.`
                  : `측정 시점 고정 기록입니다 — 측정 주 ${index.generated_for_week} 1개만 기록되어 있습니다.`}
              </li>
            </ul>
          </div>
          <div className="side-card">
            <h2>0콜 실측 · 보조 지표</h2>
            <p className="small">
              같은 주 43개 질문의 단위 붙은 수치 1,256개 중, 세 종류의 조건 관련 키워드가 한 문장에 함께 검출된 것은 17개(1.4%)였습니다.
              규칙 기반 대리 지표이며 의미 판정이 아닙니다. <Link href="/method/">방법론·한계 보기 →</Link>
            </p>
          </div>
          <div className="side-card">
            <h2>출처</h2>
            <p className="small">
              출처: <a className="genrank-link" href="https://www.genrank.com/" target="_blank" rel="noreferrer">GenRank.com ↗</a> — 측정 주 {index.generated_for_week} · 방법론 {index.methodology_version} · 정적 스냅샷 v2.7. 이 화면의 데이터는
              특정 시점의 스냅샷이 아니라, GenRank.com API v2 에서 주 1회 수집한 기록입니다.{" "}
              <a href="#genrank-api">API 사용 위치·호출 기록 보기 ↓</a>
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}

interface ResultViewProps {
  result: MatcherResult;
  pickedRes: Record<number, TokenResult>;
  confirmed: Record<string, boolean>;
  setPickedRes: React.Dispatch<React.SetStateAction<Record<number, TokenResult>>>;
  setConfirmed: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  slotEdits: Record<string, Record<string, string>>;
  setSlotEdits: React.Dispatch<React.SetStateAction<Record<string, Record<string, string>>>>;
  checkEdits: Record<string, Record<string, string>>;
  setCheckEdits: React.Dispatch<React.SetStateAction<Record<string, Record<string, string>>>>;
  copySentence: (claim: PublicClaim, text: string, plain: string) => void;
  flash: (msg: string) => void;
  userConditionsFor: (claim: PublicClaim) => UserCondition[];
  clearToast: () => void;
  /** 절대주소 조립용 origin — 첫 렌더는 CONFIGURED_SITE_URL, 마운트 뒤 runtimeOrigin() */
  origin: string;
  /** 교열에 걸린 시간(ms) — 새 문장을 직접 교열했을 때만 숫자 */
  elapsedMs: number | null;
}

function ResultView(props: ResultViewProps) {
  const { result } = props;
  // v2.4: 숫자가 하나일 때는 카드 머리의 배지와 겹치므로 요약 줄의 배지를 생략한다(배지 중복 제거)
  const multi = result.tokens.length > 1;
  const numberCount = result.tokens.filter((t) => t.reason !== "no_numeric_token").length;
  return (
    <>
      <div className="small result-summary">
        {multi ? <span className={`state-badge state-${result.state}`}>{STATE_LABEL[result.state]}</span> : null}
        <span>
          숫자 {numberCount}개 · {index.scope.sample_text}
        </span>
        {props.elapsedMs !== null ? (
          <span className="result-done-status" role="status">
            교열 완료 · {props.elapsedMs}ms
          </span>
        ) : null}
      </div>
      {result.tokens.map((t, i) => (
        <TokenCard key={i} t={t} index={i} {...props} />
      ))}
    </>
  );
}

function TokenCard({
  t: rawT,
  index: tokenIndex,
  result,
  pickedRes,
  setPickedRes,
  confirmed,
  setConfirmed,
  slotEdits,
  setSlotEdits,
  checkEdits,
  setCheckEdits,
  copySentence,
  flash,
  userConditionsFor,
  clearToast,
  origin,
}: ResultViewProps & { t: TokenResult; index: number }) {
  // v2.4: 후보를 고른 뒤에는 그 후보로 의미 검사(7~18단계)를 다시 실행한 결과(pickedRes)를 보여 준다
  const t = pickedRes[tokenIndex] ?? rawT;
  const selected = t.selected;
  const confirmKey = selected ? `${tokenIndex}:${selected.claim.claimId}` : "";

  if (t.state === "no_match") {
    return <NoMatchCard t={t} result={result} slotEdits={slotEdits} setSlotEdits={setSlotEdits} checkEdits={checkEdits} setCheckEdits={setCheckEdits} copySentence={copySentence} flash={flash} clearToast={clearToast} />;
  }

  if (t.state === "ambiguous_match" && !selected) {
    return (
      <div className="result-block">
        <div className="result-head">
          <span className="state-badge state-ambiguous_match">{STATE_LABEL.ambiguous_match}</span>
          {t.token.raw ? <span className="num-chip">{t.token.raw}</span> : null}
          <span className="small">{REASON_LABEL[t.reason] ?? t.reason}</span>
        </div>
        <div className="result-body">
          <p className="sentence" style={{ fontSize: 16 }}>
            {t.message}
          </p>
          <div className="candidate-list">
            {t.candidates.map((cand) => (
              <div key={cand.claim.claimId} className="candidate">
                <div className="candidate-main">
                  <div className="candidate-title">
                    {cand.claim.aiSurface} · {cand.claim.rawNumber}
                  </div>
                  <div className="candidate-excerpt">「{cand.claim.publicExcerpt}」</div>
                  <div className="candidate-meta">
                    {cand.claim.measuredAt} · 지표 {cand.claim.metric} · {CITATION_STATUS_LABEL[cand.claim.citationStatus]} · 공식 원자료{" "}
                    {OFFICIAL_CHECK_LABEL[cand.claim.officialSourceCheck]}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-accent"
                  onClick={() => {
                    clearToast();
                    const re = evaluatePicked(index, result.input, tokenIndex, cand.claim.claimId);
                    setPickedRes((p) => ({
                      ...p,
                      [tokenIndex]:
                        re ??
                        {
                          ...t,
                          selected: cand,
                          state: "partial_match",
                          reason: "multiple_candidates",
                          message: "선택한 후보의 의미를 다시 확인하지 못했습니다. 원문 근거를 직접 확인해 주세요.",
                        },
                    }));
                  }}
                >
                  이 답변의 숫자로 교열
                </button>
              </div>
            ))}
          </div>
          <div className="small" style={{ marginTop: 10 }}>
            후보를 고르기 전에는 출처가 확정된 교열문을 만들지 않습니다.
          </div>
        </div>
      </div>
    );
  }

  if (!selected) {
    // v2.7: 최초 인용 원본이 없어 확인할 claim 을 고르지 못한 확인 필요(값 불일치) — 빈 화면으로 두지 않고 안내만 보여 준다
    return (
      <div className="result-block">
        <div className="result-head">
          <span className={`state-badge state-${t.state}`}>{STATE_LABEL[t.state]}</span>
          {t.token.raw ? <span className="num-chip">{t.token.raw}</span> : null}
          <span className="small">{REASON_LABEL[t.reason] ?? t.reason}</span>
        </div>
        <div className="result-body">
          <p className="sentence" style={{ fontSize: 16 }}>
            {t.message}
          </p>
        </div>
      </div>
    );
  }

  if (t.state === "partial_match" && !confirmed[confirmKey]) {
    return (
      <div className="result-block">
        <div className="result-head">
          <span className="state-badge state-partial_match">{STATE_LABEL.partial_match}</span>
          {t.token.raw ? <span className="num-chip">{t.token.raw}</span> : null}
          <span className="small">{REASON_LABEL[t.reason] ?? t.reason}</span>
        </div>
        <div className="result-body">
          <div className="confirm-box">
            <div className="confirm-msg">{t.message}</div>
            <div className="small" style={{ marginBottom: 10 }}>
              원문 근거: {selected.claim.aiSurface} · {selected.claim.measuredAt} · 「{selected.claim.publicExcerpt}」
            </div>
            <div className="copy-row">
              <button
                type="button"
                className="btn btn-accent btn-sm"
                onClick={() => {
                  clearToast();
                  setConfirmed((c) => ({ ...c, [confirmKey]: true }));
                }}
              >
                이 숫자가 맞습니다 · 교열 보기
              </button>
              {t.state === "partial_match" ? (
                <span className="small">확인하기 전에는 출처가 확정된 교열문을 만들지 않습니다.</span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <EditorCard t={t} selected={selected} userConditionsFor={userConditionsFor} slotEdits={slotEdits} setSlotEdits={setSlotEdits} checkEdits={checkEdits} setCheckEdits={setCheckEdits} copySentence={copySentence} origin={origin} />;
}

function EditorCard({
  t,
  selected,
  userConditionsFor,
  slotEdits,
  setSlotEdits,
  checkEdits,
  setCheckEdits,
  copySentence,
  origin,
}: {
  t: TokenResult;
  selected: Candidate;
  userConditionsFor: (claim: PublicClaim) => UserCondition[];
  slotEdits: Record<string, Record<string, string>>;
  setSlotEdits: React.Dispatch<React.SetStateAction<Record<string, Record<string, string>>>>;
  checkEdits: Record<string, Record<string, string>>;
  setCheckEdits: React.Dispatch<React.SetStateAction<Record<string, Record<string, string>>>>;
  copySentence: (claim: PublicClaim, text: string, plain: string) => void;
  origin: string;
}) {
  const claim = selected.claim;
  const userConds = userConditionsFor(claim);
  // v2.4: 화면·기본 복사는 질문 URL을 뺀 짧은 문장, '전체 문장 복사'는 질문 URL 포함
  const sentenceShort = buildCopySentence(claim, userConds, origin, { compact: true });
  const sentenceFull = buildCopySentence(claim, userConds, origin);
  const plainShort = buildCopySentence(claim, [], origin, { compact: true });
  const plainFull = buildCopySentence(claim, [], origin);
  const slotUserConds = userConds.filter((u) => u.field !== "other");
  const slots = mergeConditionSlots(claim, slotUserConds);
  const quote = quotesById.get(claim.evidenceId);
  const stateClass = t.state === "exact_match" ? "state-exact" : t.state === "partial_match" ? "state-confirmed" : "state-ambiguous";
  const badgeLabel = t.state === "partial_match" ? "확인한 숫자 · 교열 문장" : STATE_LABEL[t.state];
  // v2.4: 조건 슬롯에 이미 입력칸이 있는 항목(기준 시점·범위·모집단 등)은 아래 선반에서 중복으로 묻지 않는다
  const SLOT_NAMES = ["대상", "지표", "단위·분모", "기준 시점", "범위·모집단"];
  const shelfItems = claim.checklist.filter((label) => {
    const core = label.replace(/\s*\(.*\)\s*$/, "").trim();
    return !SLOT_NAMES.some((n) => core === n || core.startsWith(n));
  });

  const setSlot = (field: string, value: string) => {
    setSlotEdits((prev) => ({ ...prev, [claim.claimId]: { ...(prev[claim.claimId] ?? {}), [field]: value } }));
  };
  const setCheck = (label: string, value: string) => {
    setCheckEdits((prev) => ({ ...prev, [claim.claimId]: { ...(prev[claim.claimId] ?? {}), [label]: value } }));
  };

  return (
    <div className="result-block">
      <div className="result-head">
        <span className={`state-badge ${stateClass}`}>{badgeLabel}</span>
        <span className="num-chip nowrap">{claim.rawNumber}</span>
        <span className="small">
          {claim.aiSurface} · {claim.measuredAt}
        </span>
        <a className="genrank-link nowrap" href={claim.genrankQuestionUrl} target="_blank" rel="noreferrer" title="이 숫자의 GenRank.com 질문 원문">
          GenRank.com ↗
        </a>
      </div>
      {claim.firstRawNumber && claim.firstRawNumber !== claim.rawNumber ? (
        <div className="small value-history">
          최초 인용({claim.firstMeasuredWeek ?? claim.measuredWeek} 주): {claim.firstRawNumber} → 이번 주({claim.measuredWeek} 주): {claim.rawNumber}
        </div>
      ) : null}
      {selected.origin === "original" && selected.currentClaim && selected.currentClaim.rawNumber !== claim.rawNumber ? (
        <div className="small value-history">
          최초 인용({claim.measuredWeek} 주): {claim.rawNumber} → 이번 주({selected.currentClaim.measuredWeek} 주): {selected.currentClaim.rawNumber} · 아래 문장은 최초 인용 기준입니다
        </div>
      ) : null}
      <div className="result-body">
        <p className="sentence">{sentenceShort}</p>
        <div className="copy-row">
          <button type="button" className="btn btn-accent" onClick={() => copySentence(claim, sentenceShort, plainShort)}>
            짧게 복사
          </button>
          <button type="button" className="btn" onClick={() => copySentence(claim, sentenceFull, plainFull)}>
            전체 문장 복사
          </button>
          <Link className="btn" href={claim.tailPath}>
            꼬리표 보기
          </Link>
          <a className="btn" href={claim.genrankQuestionUrl} target="_blank" rel="noreferrer">
            GenRank 질문 페이지 ↗
          </a>
        </div>
        <ShareCard claim={claim} sentence={sentenceShort} origin={origin} userConditions={userConds} stateLabel={badgeLabel} />
        <div className="meta-line">
          <span>
            인용 상태: {CITATION_STATUS_LABEL[claim.citationStatus]}{" "}
            <a className="genrank-link" href={claim.genrankQuestionUrl} target="_blank" rel="noreferrer">
              GenRank.com 원문 ↗
            </a>
          </span>
          <span>공식 원자료 대조: {OFFICIAL_CHECK_LABEL[claim.officialSourceCheck]}</span>
          <span>자동 추출 · 사용자 확인 필요</span>
          <span>측정 주 {claim.measuredWeek} · 방법론 {claim.methodologyVersion}</span>
          {selected.mergedEvidenceIds.length > 1 ? <span>같은 응답 중복 합침: {selected.mergedEvidenceIds.length}개 조각</span> : null}
        </div>

        <div className="slots">
          <h3>조건 슬롯 5필드 — 원문 복원 · 사용자 입력 · 원문에 없음</h3>
          <div className="slot-grid">
            {slots.map((s) => (
              <div key={s.field} className="slot">
                <span className="slot-label" title={FIELD_KEY[s.field]}>
                  {s.label}
                </span>
                <span className="slot-value">
                  {s.status === "unknown" ? (
                    <input
                      type="text"
                      aria-label={`${shortField(s.field)} 직접 입력`}
                      placeholder="직접 입력 (선택)"
                      value={slotEdits[claim.claimId]?.[s.field] ?? ""}
                      onChange={(e) => setSlot(s.field, e.target.value)}
                    />
                  ) : (
                    s.value ?? "—"
                  )}
                </span>
                <span className={`slot-status st-${s.status}`}>{conditionStatusLabel(s.status)}</span>
              </div>
            ))}
          </div>

          {shelfItems.length > 0 ? (
            <div className="shelf">
              <p className="shelf-note">
                ╲ 조건이 없는 숫자는 아래로 떨어집니다 ╲ — 떨어졌다고 틀린 것은 아니라 근거가 아직 붙지 않았습니다. 직접 채우면
                &lsquo;아래 조건은 작성자가 덧붙인 것이며 AI 답변에는 없습니다&rsquo; 문장으로만 붙습니다.
              </p>
              <div className="dropped">
                {shelfItems.map((label) => (
                  <span className="dropped-item" key={label}>
                    <span>{label}</span>
                    <input
                      type="text"
                      aria-label={`${label} 채우기`}
                      placeholder="채우기"
                      value={checkEdits[claim.claimId]?.[label] ?? ""}
                      onChange={(e) => setCheck(label, e.target.value)}
                    />
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="shelf">
              <p className="shelf-note">
                이 숫자는 원문에 5필드가 모두 있습니다. 다만 공식 원자료는 아직 대조하지 않았습니다(공식 원자료 미대조).
              </p>
            </div>
          )}
        </div>

        <details className="evidence">
          <summary>근거 원문 (접힘 · {claim.aiSurface} · {claim.measuredAt})</summary>
          <blockquote className="evidence-quote">「{quote?.quote ?? claim.publicExcerpt}」</blockquote>
          <div className="small">공개 발췌(≤120자): {claim.publicExcerpt}</div>
          <div className="small" style={{ marginTop: 6 }}>
            전체 문장(질문 URL 포함): {sentenceFull}
          </div>
          <ol className="anchor-list">
            {claim.evidenceAnchors.map((a, i) => (
              <li key={i} className="anchor-item">
                <span className="anchor-role">{ROLE_LABEL[a.role]}</span>
                <span className="anchor-text">&lsquo;{a.text}&rsquo;</span>
                <span className="anchor-rel">
                  {RELATION_LABEL[a.relation]}
                  {a.table ? ` · ${a.table.colIndex + 1}열 ${a.table.colHeader ? `(${a.table.colHeader})` : "(머리글 미제공)"}` : ""} · 위치 {a.start}–{a.end}
                </span>
              </li>
            ))}
          </ol>
          <div className="small" style={{ marginTop: 8 }}>
            인용 상태: {CITATION_STATUS_LABEL[claim.citationStatus]} · 공식 원자료 대조: {OFFICIAL_CHECK_LABEL[claim.officialSourceCheck]} · 응답 해시{" "}
            {claim.responseHash.slice(0, 16)}…
          </div>
          <div className="small" style={{ marginTop: 6 }}>
            출처: GenRank.com · 질문 「{claim.questionText}」 · {claim.measuredWeek} 주 · 방법론 {claim.methodologyVersion} ·{" "}
            <a href={claim.genrankQuestionUrl} target="_blank" rel="noreferrer">
              {claim.genrankQuestionUrl}
            </a>
          </div>
          <div className="small dev-term" style={{ marginTop: 6 }}>
            판정 코드: {STATE_CODE[t.state]} · {t.reason} · {t.clauseText ? `절: 「${t.clauseText}」` : ""} · claimId {claim.claimId}
          </div>
        </details>
      </div>
    </div>
  );
}

function NoMatchCard({
  t,
  result,
  checkEdits,
  setCheckEdits,
  flash,
  clearToast,
}: {
  t: TokenResult;
  result: MatcherResult;
  slotEdits: Record<string, Record<string, string>>;
  setSlotEdits: React.Dispatch<React.SetStateAction<Record<string, Record<string, string>>>>;
  checkEdits: Record<string, Record<string, string>>;
  setCheckEdits: React.Dispatch<React.SetStateAction<Record<string, Record<string, string>>>>;
  copySentence: (claim: PublicClaim, text: string, plain: string) => void;
  flash: (msg: string) => void;
  clearToast: () => void;
}) {
  const key = `nm:${t.token.start}`;
  const checks = checkEdits[key] ?? {};
  const genericLabels = ["기간·시점", "범위·모집단", "산출 기준·조건", "단위·분모"];
  const userConds: UserCondition[] = genericLabels
    .filter((l) => (checks[l] ?? "").trim())
    .map((l) => ({ field: "other", label: l, value: checks[l].trim() }));
  const noMatchCopy = buildNoMatchCopy(result.input, userConds);

  const copy = async () => {
    clearToast();
    try {
      await navigator.clipboard.writeText(noMatchCopy);
      flash("조건을 채운 문장을 복사했습니다. GenRank 근거 없음 · 사용자 입력 라벨이 붙습니다.");
    } catch {
      flash("클립보드에 접근하지 못했습니다.");
    }
  };

  return (
    <div className="result-block">
      <div className="result-head">
        <span className="state-badge state-no_match">{STATE_LABEL.no_match}</span>
        {t.token.raw ? <span className="num-chip nowrap">{t.token.raw}</span> : null}
        <span className="small">{REASON_LABEL[t.reason] ?? t.reason}</span>
      </div>
      <div className="result-body">
        <p className="sentence" style={{ fontSize: 16 }}>
          {t.message}
        </p>
        <div className="no-match-box">
          <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>{result.checklistIntro}</div>
          <ul className="checklist">
            {result.checklist.map((item) => (
              <li key={item.label}>
                <span className={`check-mark ${item.present ? "check-on" : "check-off"}`}>{item.present ? "✓" : "—"}</span>
                <span>{item.label}</span>
                <span className="small">{item.present ? `문장에서: ${item.value}` : "문장에 표시 없음"}</span>
              </li>
            ))}
          </ul>
          <div style={{ marginTop: 12, fontWeight: 700, fontSize: 13 }}>빠진 조건 칸을 직접 채워 문장으로 복사</div>
          <div className="dropped" style={{ marginTop: 6 }}>
            {genericLabels.map((label) => (
              <span className="dropped-item" key={label}>
                <span>{label}</span>
                <input
                  type="text"
                  aria-label={`${label} 직접 입력`}
                  placeholder="직접 입력"
                  value={checks[label] ?? ""}
                  onChange={(e) => setCheckEdits((prev) => ({ ...prev, [key]: { ...(prev[key] ?? {}), [label]: e.target.value } }))}
                />
              </span>
            ))}
          </div>
          <p className="sentence" style={{ fontSize: 14, marginTop: 12, marginBottom: 8 }}>
            {noMatchCopy}
          </p>
          <div className="copy-row">
            <button type="button" className="btn btn-sm" onClick={copy}>
              조건 채운 문장 복사 (GenRank 근거 없음 · 사용자 입력)
            </button>
          </div>
          <div className="small" style={{ marginTop: 8 }}>
            {result.indexScopeText} · no_match 문장에는 GenRank 출처·꼬리표를 붙이지 않습니다.
          </div>
        </div>
        <details className="evidence">
          <summary>이 문장에서 읽은 조건 (내용 판정 아님)</summary>
          <div className="small" style={{ marginTop: 8 }}>
            기간·시점: {result.sentenceConditions.period.join(", ") || "없음"} · 범위·모집단:{" "}
            {result.sentenceConditions.scope.join(", ") || "없음"} · 산출 기준·조건: {result.sentenceConditions.basis.join(", ") || "없음"} ·
            단위: {result.sentenceConditions.units.join(", ") || "없음"}
          </div>
        </details>
      </div>
    </div>
  );
}
