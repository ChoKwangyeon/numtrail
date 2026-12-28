"use client";

/**
 * 「내 꼬리표 보관함」 — 이 브라우저(localStorage)에만 저장되는 다시 찾아올 이유.
 *
 * - 「짧게 복사」·「꼬리까지 복사」를 누르면 그 숫자의 꼬리표 ID 가 이 보관함에 자동 저장된다(서버 저장 0).
 * - 저장 개수 배지 · 불러오기(보기) · 개별 삭제 · 전체 비우기 · claimId 직접 추가가 실제로 동작한다.
 * - 처음 방문자를 위해 '예시 1건(저장 안 됨)'을 명시적으로 구분해 보여 주고, 「이 예시를 보관함에 담기」로 실제 저장을 해 볼 수 있다.
 */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

export interface VaultItem {
  claimId: string;
  rawNumber: string;
  target: string;
  aiSurface: string;
  measuredAt: string;
  statusLabel: string;
  weekCount: number;
  /** 2026-12-29 보완 3: GenRank.com 질문 원문 링크 (데이터 옆 링크) */
  genrankQuestionUrl: string;
}

export interface VaultExampleItem {
  claimId: string;
  rawNumber: string;
  target: string;
  aiSurface: string;
  measuredAt: string;
  missing: string[];
  genrankQuestionUrl: string;
}

const STORAGE_KEY = "numtrail_my_claims";

function readIds(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export default function TagVault({
  catalog,
  example,
}: {
  catalog: VaultItem[];
  example: VaultExampleItem;
}) {
  const [ids, setIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [note, setNote] = useState("");
  const [manual, setManual] = useState("");

  const reload = useCallback(() => {
    setIds(readIds());
    setReady(true);
  }, []);

  useEffect(() => {
    reload();
    const onChange = () => reload();
    window.addEventListener("numtrail-vault-changed", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener("numtrail-vault-changed", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [reload]);

  const byId = new Map(catalog.map((c) => [c.claimId, c]));

  const write = (next: string[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // localStorage 사용 불가 시 무시
    }
    setIds(next);
    window.dispatchEvent(new Event("numtrail-vault-changed"));
  };

  const add = (claimId: string) => {
    const item = byId.get(claimId);
    const next = Array.from(new Set([claimId, ...ids])).slice(0, 100);
    write(next);
    setNote(item ? `보관함에 담았습니다 — ${item.rawNumber} (${item.target})` : "보관함에 담았습니다.");
  };

  const remove = (claimId: string) => {
    const next = ids.filter((x) => x !== claimId);
    write(next);
    const item = byId.get(claimId);
    setNote(item ? `보관함에서 삭제했습니다 — ${item.rawNumber}` : "보관함에서 삭제했습니다.");
  };

  const clear = () => {
    try {
      for (const id of ids) localStorage.removeItem(`numtrail_claim_${id}`);
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setIds([]);
    window.dispatchEvent(new Event("numtrail-vault-changed"));
    setNote("이 브라우저의 보관함을 비웠습니다.");
  };

  const addManual = () => {
    const id = manual.trim();
    if (!/^clm_[0-9a-f]{12}$/.test(id)) {
      setNote("꼬리표 ID 형식이 아닙니다 — 예: clm_4885d96a611b (꼬리표 페이지 주소의 마지막 부분)");
      return;
    }
    if (!byId.has(id)) {
      setNote("이 스냅샷에 없는 꼬리표 ID 입니다 — 주소(꼬리표 페이지)의 ID 를 확인해 주세요.");
      return;
    }
    add(id);
    setManual("");
  };

  const exampleSaved = ids.includes(example.claimId);
  return (
    <section className="side-card vault-card" id="vault" aria-label="내 꼬리표 보관함">
      <div className="card-head">
        <h2>내 꼬리표 보관함</h2>
        <span className="vault-count" aria-label={`보관함 저장 개수 ${ids.length}개`}>
          <strong>{ids.length}</strong>개
        </span>
      </div>
      <p className="small">
        「짧게 복사」·「꼬리까지 복사」를 누르면 그 숫자의 꼬리표가 이 브라우저(localStorage)에 자동 저장됩니다. 서버 저장 0 ·
        복사문 전문은 저장하지 않습니다.
      </p>

      {ready && ids.length === 0 ? (
        <p className="vault-empty small" role="status" data-notice="vault-empty">
          아직 저장된 꼬리표가 없습니다. 아래 <strong>예시</strong>를 담아 보거나, 교열 결과에서 「짧게 복사」를 눌러 보세요.
        </p>
      ) : null}

      {ids.length > 0 ? (
        <>
          <ul className="vault-list">
            {ids.map((id) => {
              const item = byId.get(id);
              return (
                <li key={id} className="vault-item">
                  <div className="vault-item-main">
                    {item ? (
                      <>
                        <div className="vault-item-title">
                          <strong>{item.rawNumber}</strong> — {item.target}
                        </div>
                        <div className="small">
                          {item.aiSurface} · {item.measuredAt} · 최근 상태: {item.statusLabel}
                          {item.weekCount <= 1 ? " · 측정 시점 고정 기록" : ` · 측정 주 ${item.weekCount}개`}{" "}
                          <a className="genrank-link nowrap" href={item.genrankQuestionUrl} target="_blank" rel="noreferrer">
                            GenRank.com ↗
                          </a>
                        </div>
                      </>
                    ) : (
                      <div className="small dev-term">{id}</div>
                    )}
                  </div>
                  <div className="vault-item-actions">
                    <Link className="btn btn-sm" href={`/t/${id}/`}>
                      불러오기
                    </Link>
                    <button type="button" className="btn btn-sm btn-ghost" aria-label={`${item ? item.rawNumber : id} 보관함에서 삭제`} onClick={() => remove(id)}>
                      삭제
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="vault-tools">
            <button type="button" className="btn btn-sm" onClick={clear}>
              보관함 전체 비우기 ({ids.length})
            </button>
            <Link className="small" href="/my/">
              전체 보관함 페이지 →
            </Link>
          </div>
        </>
      ) : null}

      <div className="vault-example" aria-label="예시 꼬리표 — 저장 안 됨">
        <div className="vault-example-head">
          <span className="example-badge">예시 1건 · 저장 안 됨</span>
          <span className="small">실제 저장된 항목과 구분됩니다</span>
        </div>
        <div className="vault-item-title">
          <strong>{example.rawNumber}</strong> — {example.target}
        </div>
        <div className="small">
          {example.aiSurface} · {example.measuredAt} · 빠진 꼬리: {example.missing.join(", ") || "없음"}{" "}
          <a className="genrank-link nowrap" href={example.genrankQuestionUrl} target="_blank" rel="noreferrer">
            GenRank.com ↗
          </a>
        </div>
        <div className="vault-item-actions">
          <Link className="btn btn-sm" href={`/t/${example.claimId}/`}>
            예시 꼬리표 보기
          </Link>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => add(example.claimId)}
            disabled={exampleSaved}
            title={exampleSaved ? "이미 보관함에 있습니다" : "예시 꼬리표를 내 보관함에 실제로 저장합니다"}
          >
            {exampleSaved ? "보관함에 담김 ✓" : "이 예시를 보관함에 담기"}
          </button>
        </div>
      </div>

      <details className="vault-manual">
        <summary>꼬리표 ID 로 직접 저장하기</summary>
        <div className="vault-manual-row">
          <input
            type="text"
            aria-label="꼬리표 ID 직접 입력"
            placeholder="clm_4885d96a611b"
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addManual();
            }}
          />
          <button type="button" className="btn btn-sm" onClick={addManual}>
            저장
          </button>
        </div>
      </details>

      {note ? (
        <p className="vault-note" role="status">
          {note}
        </p>
      ) : null}
    </section>
  );
}
