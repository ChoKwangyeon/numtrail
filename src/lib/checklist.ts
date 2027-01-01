/**
 * v6 (2027-01-02) 「누락 공정 감지기」 + 공정위·소비자원 공개 기준 체크리스트
 *
 * - 인테리어 견적서에서 **빠지기 쉬운 5개 공정**(철거·방수·보양·전기증설·폐기물)을
 *   사용자가 탭해서 「견적서에 포함 확인」으로 표시하면, 확인되지 않은 공정을
 *   「누락 의심」으로 세어 한 줄 질문으로 복사해 준다.
 * - 근거는 공개 자료 두 곳만 쓴다(지어낸 수치·통계 없음):
 *     ① 공정거래위원회 「실내건축·창호 공사 표준계약서」(표준약관 제10079호, 2018)
 *        — 공사 범위와 물량, 자재의 제조사·규격을 적은 별도 내역서 제출,
 *          공사비(계약금·중도금·잔금) 지급 방법, 공사 일정·지체 보상, 공사 변경, 하자 보수.
 *     ② 한국소비자원 피해예방주의보 「주택 인테리어·리모델링 업체 선정에 주의해야」(2016-10-21)
 *        — 계약서에 자재·규격과 하자담보기간 명시(방수 3년·냉난방설비 2년·실내의장 등 1년),
 *          1,500만 원 이상 공사는 건설산업지식정보시스템(kiscon.net)에서 등록 여부 확인.
 * - 공정별 「왜 빠지기 쉬운가」는 위 자료들이 확인하라고 안내하는 항목(공사 범위·내역서,
 *   자재 규격, 하자담보기간, 추가 비용)을 그대로 옮긴 것이며, 공사비 비율 같은 수치는 만들지 않는다.
 * - 이 모듈은 순수 함수만 둔다(브라우저·node 공용 · 단위 테스트 tests/checklist.test.ts).
 */

export type MissingProcessId = "demolition" | "waterproof" | "protection" | "electrical" | "waste";

export interface MissingProcessItem {
  id: MissingProcessId;
  /** 첫 화면 칩에 쓰는 짧은 이름 */
  ko: string;
  /** 확인 질문(사장님께 묻는 말) */
  question: string;
  /** 왜 빠지기 쉬운가 — 공개 자료가 확인하라고 안내하는 항목 */
  why: string;
  /** 공정 범위 페이지(/scope/{slug}/)에서 강조할지 */
  scopes: string[];
}

/** 빠지기 쉬운 5개 공정 — 철거·방수·보양·전기증설·폐기물 */
export const MISSING_PROCESS_ITEMS: MissingProcessItem[] = [
  {
    id: "demolition",
    ko: "철거",
    question: "철거 범위(남길 것·버릴 것)와 철거비가 견적에 포함인가요?",
    why: "공정위 표준계약서는 공사 범위와 물량을 적은 별도 내역서를 요구합니다 — 철거 범위를 뭉뚱그리면 나중에 추가 청구되기 쉽습니다.",
    scopes: ["kitchen", "bath", "wallpaper", "flooring", "full"],
  },
  {
    id: "waterproof",
    ko: "방수",
    question: "욕실·베란다 방수 공사와 물 채움 확인이 포함인가요?",
    why: "소비자원은 계약서에 하자담보기간을 적도록 안내합니다 — 방수는 건설산업기본법 시행령상 하자담보책임기간이 3년인 공종입니다.",
    scopes: ["bath", "kitchen", "full"],
  },
  {
    id: "protection",
    ko: "보양",
    question: "엘리베이터·복도·바닥 보양(보호 덮개)과 철거가 포함인가요?",
    why: "공용부 보양이 빠지면 공사 중 손상 배상이 내 몫이 됩니다 — 표준계약서의 공사 범위·내역서에 적어야 할 가설·부대 항목입니다.",
    scopes: ["wallpaper", "flooring", "full"],
  },
  {
    id: "electrical",
    ko: "전기증설",
    question: "콘센트·조명 전기증설(전열 증설)이 견적에 포함인가요?",
    why: "소비자원은 자재·규격과 함께 공사 범위를 상세히 적도록 안내합니다 — 전기·수도 증설은 견적서에 없이 나중에 추가 청구되기 쉬운 항목입니다.",
    scopes: ["kitchen", "bath", "wallpaper", "flooring", "full"],
  },
  {
    id: "waste",
    ko: "폐기물",
    question: "철거 폐기물 수거·운반·처리비가 견적에 포함인가요?",
    why: "공정위 표준계약서의 공사비·지급 방법에 들어가야 할 부대 비용입니다 — 처리 주체와 비용을 정하지 않으면 준공 직전에 별도 청구되기 쉽습니다.",
    scopes: ["kitchen", "bath", "wallpaper", "flooring", "full"],
  },
];

export function getMissingProcess(id: string): MissingProcessItem | undefined {
  return MISSING_PROCESS_ITEMS.find((x) => x.id === id);
}

/** 견적서에 「포함 확인」으로 표시하지 않은(미확인) 공정 — 기본 상태에서는 5개 모두 누락 의심 */
export function missingProcesses(checked: Record<string, boolean>): MissingProcessItem[] {
  return MISSING_PROCESS_ITEMS.filter((x) => !checked[x.id]);
}

/** 포함 확인한 공정 수 */
export function confirmedProcessCount(checked: Record<string, boolean>): number {
  return MISSING_PROCESS_ITEMS.length - missingProcesses(checked).length;
}

/** 화면 상태 문구 — 미확인 공정 이름을 그대로 나열한다 */
export function missingProcessStatus(checked: Record<string, boolean>): string {
  const missing = missingProcesses(checked);
  if (missing.length === 0) {
    return `5공정 모두 견적서에 포함 확인 — 표준계약서 별도 내역서에 항목·물량·자재 규격이 적혀 있는지 보세요.`;
  }
  return `미확인 ${missing.length}공정: ${missing.map((m) => m.ko).join("·")} — 견적서에 포함됐는지 사장님께 확인하세요.`;
}

/** 누락 의심 공정을 사장님께 묻는 한 줄(줄바꿈 없음) — 모두 확인되면 빈 문자열 */
export function missingProcessesLine(checked: Record<string, boolean>, name?: string): string {
  const missing = missingProcesses(checked);
  if (missing.length === 0) return "";
  const who = (name || "").trim().slice(0, 24);
  const head = who ? `${who} 사장님, ` : "사장님, ";
  const asks = missing.map((m) => m.question.replace(/\?$/, "")).join(" / ");
  return `${head}견적서에서 확인 부탁드려요: ${asks}? 포함이면 금액이 어디에 적혀 있는지만 알려주세요.`;
}

/* ── 공정위·소비자원 공개 기준 — 표준계약서 핵심 체크 5항목 ───────────────── */

export interface ContractCheckItem {
  id: string;
  title: string;
  ask: string;
  basis: string;
}

export const STANDARD_CONTRACT_CHECKS: ContractCheckItem[] = [
  {
    id: "scope-sheet",
    title: "공사 범위·내역서",
    ask: "공사 범위와 물량, 자재의 제조사·규격을 적은 별도 내역서를 받았나요?",
    basis: "공정위 실내건축·창호 공사 표준계약서 — 공사 범위와 물량, 자재의 제품(제조사)·규격을 기재한 별도 내역서 제출",
  },
  {
    id: "payment",
    title: "공사비·지급 방법",
    ask: "계약금·중도금·잔금 지급 시점이 공정 진행에 맞게 적혀 있나요?",
    basis: "공정위 표준계약서 주요 설명 항목 — 공사비(계약금, 중도금, 잔금) 및 지급 방법",
  },
  {
    id: "schedule-penalty",
    title: "공사 일정·지연 배상",
    ask: "착공일·준공일이 날짜로 적혀 있고 지연 시 지체 보상(배상) 조항이 있나요?",
    basis: "공정위 표준계약서 주요 설명 항목 — 공사 일정, 연체료 및 지체 보상금",
  },
  {
    id: "change-extra",
    title: "공사 변경·추가 비용",
    ask: "추가·변경 공사는 서면(문자 포함) 합의 뒤 진행하는 조항이 있나요?",
    basis: "공정위 표준계약서 — 공사 변경, 총 공사 금액 인상 금지(원자재 가격 상승 이유 포함)",
  },
  {
    id: "warranty-cancel",
    title: "하자 보수·계약 해제",
    ask: "하자 보수 기간(방수 3년·냉난방설비 2년·실내의장 등 1년)과 계약 해제·위약금이 적혀 있나요?",
    basis: "공정위 표준계약서 — 하자 보수, 계약 보증 및 해제, 위약금 · 소비자원 주의보 — 건설산업기본법 시행령 제30조 하자담보책임기간",
  },
];

export interface OfficialSource {
  id: string;
  label: string;
  url: string;
  note: string;
}

export const OFFICIAL_SOURCES: OfficialSource[] = [
  {
    id: "ftc",
    label: "공정거래위원회 — 실내건축·창호 공사 표준계약서(표준약관 제10079호, 2018)",
    url: "https://www.ftc.go.kr/www/selectBbsNttView.do?bordCd=3&key=201&nttSn=40720",
    note: "공사 범위·물량·자재 제조사·규격 내역서, 공사비 지급 방법, 공사 일정·지체 보상, 하자 보수, 계약 해제·위약금",
  },
  {
    id: "kca",
    label: "한국소비자원 — 피해예방주의보 「주택 인테리어·리모델링 업체 선정에 주의해야」(2016-10-21)",
    url: "https://www.kca.go.kr/home/sub.do?menukey=4005&mode=view&no=1001947436",
    note: "계약서에 자재·규격과 하자담보기간 명시(방수 3년 · 냉난방설비 2년 · 실내의장·미장·타일·도장·창호 1년), 1,500만 원 이상은 건설산업지식정보시스템(kiscon.net)에서 등록 확인",
  },
];

/** 공정 목록 페이지(/scope/{slug}/)에 강조할 누락 공정 */
export function processesForScope(scopeSlug: string): MissingProcessItem[] {
  const hits = MISSING_PROCESS_ITEMS.filter((x) => x.scopes.includes(scopeSlug));
  return hits.length > 0 ? hits : MISSING_PROCESS_ITEMS;
}
