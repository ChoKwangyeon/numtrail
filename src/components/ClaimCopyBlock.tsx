"use client";

import { useEffect, useState } from "react";
import { buildCopySentence } from "@/lib/editor";
import { CONFIGURED_SITE_URL, runtimeOrigin } from "@/lib/site";
import type { PublicClaim } from "@/lib/schema";
import CopyButton from "./CopyButton";

interface Props {
  claim: PublicClaim;
  /** 문장 blockquote 를 함께 그릴지 (아니면 복사 버튼만) */
  showQuote?: boolean;
  className?: string;
  /** 짧게 복사(질문 URL 제외) 기본 문장 대신 전체 문장을 보여 줄지 */
  full?: boolean;
}

/**
 * 꼬리표·사례·/my 페이지의 복사 문장 — 절대주소를 siteUrl() 한 곳에서 조립한다.
 * 서버 렌더에서는 NEXT_PUBLIC_SITE_URL 이 있으면 그 주소, 없으면 경로만.
 * 브라우저에서는 실제 서빙 origin(window.location.origin + basePath)으로 절대주소를 만든다.
 *
 * v2.4: 복사문 전문 저장(prop) 경로를 없앴다 — localStorage 에는 꼬리표 ID만 저장한다.
 */
export default function ClaimCopyBlock({ claim, showQuote = true, className, full = true }: Props) {
  const [sentence, setSentence] = useState(() => buildCopySentence(claim, [], CONFIGURED_SITE_URL, full ? {} : { compact: true }));

  useEffect(() => {
    const origin = runtimeOrigin();
    setSentence(buildCopySentence(claim, [], origin, full ? {} : { compact: true }));
  }, [claim, full]);

  return (
    <>
      {showQuote ? <blockquote className="case-quote">{sentence}</blockquote> : null}
      <CopyButton text={sentence} claimId={claim.claimId} className={className} />
    </>
  );
}
