import { describe, expect, it } from "vitest";
import {
  confirmedProcessCount,
  getMissingProcess,
  MISSING_PROCESS_ITEMS,
  missingProcesses,
  missingProcessesLine,
  missingProcessStatus,
  OFFICIAL_SOURCES,
  processesForScope,
  STANDARD_CONTRACT_CHECKS,
} from "@/lib/checklist";
import { SCOPES } from "@/lib/landing";

describe("v6 누락 공정 감지기 — 철거·방수·보양·전기증설·폐기물 5공정", () => {
  it("5공정이 정확히 철거·방수·보양·전기증설·폐기물 순서다", () => {
    expect(MISSING_PROCESS_ITEMS.map((m) => m.id)).toEqual(["demolition", "waterproof", "protection", "electrical", "waste"]);
    expect(MISSING_PROCESS_ITEMS.map((m) => m.ko)).toEqual(["철거", "방수", "보양", "전기증설", "폐기물"]);
    expect(MISSING_PROCESS_ITEMS.every((m) => m.question.endsWith("?"))).toBe(true);
    expect(MISSING_PROCESS_ITEMS.every((m) => m.why.length > 15)).toBe(true);
  });

  it("아무것도 표시하지 않으면 5공정 모두 누락 의심 · 상태 문구에 5개 이름이 들어간다", () => {
    const s = missingProcessStatus({});
    expect(missingProcesses({}).length).toBe(5);
    expect(confirmedProcessCount({})).toBe(0);
    expect(s).toContain("미확인 5공정");
    expect(s).toContain("철거·방수·보양·전기증설·폐기물");
  });

  it("탭해서 포함 확인하면 미확인에서 빠지고, 5개 다 확인하면 상태가 바뀐다", () => {
    const checked = { demolition: true, waterproof: true, protection: true, electrical: true, waste: true };
    expect(missingProcesses(checked)).toEqual([]);
    expect(confirmedProcessCount(checked)).toBe(5);
    expect(missingProcessStatus(checked)).toContain("5공정 모두 견적서에 포함 확인");
    expect(missingProcessesLine(checked)).toBe("");
    const half = { demolition: true, waste: true };
    expect(missingProcesses(half).map((m) => m.ko)).toEqual(["방수", "보양", "전기증설"]);
    expect(missingProcessStatus(half)).toContain("미확인 3공정: 방수·보양·전기증설");
  });

  it("누락 공정 확인 한 줄 — 줄바꿈 없음 · 업체 이름이 있으면 「A업체 사장님,」으로 시작", () => {
    const line = missingProcessesLine({ demolition: true, waterproof: true, protection: true }, "A업체");
    expect(line).not.toContain("\n");
    expect(line.startsWith("A업체 사장님, ")).toBe(true);
    expect(line).toContain("전기증설");
    expect(line).toContain("폐기물");
    expect(line).not.toContain("철거 범위");
    const anon = missingProcessesLine({});
    expect(anon.startsWith("사장님, ")).toBe(true);
    expect(anon).toContain("철거");
  });

  it("공정위·소비자원 공개 기준 — 표준계약서 핵심 체크 5항목 · 공식 원문 URL 2곳", () => {
    expect(STANDARD_CONTRACT_CHECKS.length).toBe(5);
    expect(STANDARD_CONTRACT_CHECKS.map((c) => c.title)).toEqual([
      "공사 범위·내역서",
      "공사비·지급 방법",
      "공사 일정·지연 배상",
      "공사 변경·추가 비용",
      "하자 보수·계약 해제",
    ]);
    expect(STANDARD_CONTRACT_CHECKS.every((c) => c.ask.endsWith("?") && c.basis.length > 10)).toBe(true);
    expect(OFFICIAL_SOURCES.map((s) => s.id)).toEqual(["ftc", "kca"]);
    expect(OFFICIAL_SOURCES[0].url).toContain("ftc.go.kr");
    expect(OFFICIAL_SOURCES[1].url).toContain("kca.go.kr");
    expect(STANDARD_CONTRACT_CHECKS.some((c) => (c.ask + c.basis).includes("방수"))).toBe(true);
  });

  it("공정 범위 페이지(/scope)마다 강조할 공정이 있고 5개 범위가 모두 채워진다", () => {
    expect(SCOPES.map((s) => s.slug)).toEqual(["kitchen", "bath", "wallpaper", "flooring", "full"]);
    for (const s of SCOPES) {
      const procs = processesForScope(s.slug);
      expect(procs.length).toBeGreaterThanOrEqual(4);
      expect(procs.every((p) => getMissingProcess(p.id))).toBe(true);
    }
    expect(processesForScope("bath").map((p) => p.id)).toContain("waterproof");
    expect(processesForScope("full").length).toBe(5);
    expect(processesForScope("unknown").length).toBe(5);
  });
});
