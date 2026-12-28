"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  text: string;
  label?: string;
  claimId?: string;
  className?: string;
}

/**
 * 복사 버튼 — v2.4: localStorage 에는 꼬리표 ID만 저장한다(문장 전문 저장 prop 삭제).
 * 예전 버전이 남긴 numtrail_claim_* 키가 있으면 함께 지운다.
 */
export default function CopyButton({ text, label = "꼬리까지 복사", claimId, className }: Props) {
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState("");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  function scheduleClear() {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      setMsg("");
      timerRef.current = null;
    }, 2400);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setMsg("출처와 꼬리표 링크가 포함된 문장을 복사했습니다.");
      if (claimId) {
        try {
          const key = "numtrail_my_claims";
          const prev = JSON.parse(localStorage.getItem(key) || "[]") as string[];
          const next = Array.from(new Set([claimId, ...prev])).slice(0, 100);
          localStorage.setItem(key, JSON.stringify(next));
          // v2.4: 복사문 전문·사용자 입력 조건은 저장하지 않는다. 꼬리표 ID만 저장하고 예전 문장 키는 지운다.
          localStorage.removeItem(`numtrail_claim_${claimId}`);
        } catch {
          // localStorage 사용 불가 시 조용히 무시 (브라우저 저장만)
        }
      }
      scheduleClear();
    } catch {
      setCopied(false);
      setMsg("클립보드에 접근하지 못했습니다. 문장을 길게 눌러 직접 복사해 주세요.");
      scheduleClear();
    }
  }

  return (
    <span className="copy-button-wrap">
      <button type="button" className={className ?? "btn btn-primary"} onClick={copy}>
        {copied ? "복사됨" : label}
      </button>
      {msg ? (
        <span role="status" className="toast toast-inline">
          {msg}
        </span>
      ) : null}
    </span>
  );
}
