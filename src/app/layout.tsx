import type { Metadata } from "next";
import Link from "next/link";
import publicIndex from "@/data/public_index_v2_7.json";
import type { PublicIndex } from "@/lib/schema";
import { CONFIGURED_SITE_URL } from "@/lib/site";
import "./globals.css";

const index = publicIndex as unknown as PublicIndex;
const SITE = CONFIGURED_SITE_URL;

export const metadata: Metadata = {
  ...(SITE ? { metadataBase: new URL(SITE) } : {}),
  title: {
    default: "숫자꼬리 NumTrail — 평당가 역산 견적 영수증 · 누락 공정 감지기(철거·방수·보양·전기증설·폐기물)",
    template: "%s — 숫자꼬리 NumTrail",
  },
  description:
    "인테리어 견적을 받고 답장 쓰기 직전 30초에 여는 도구. 평수·총액 → 평당가 역산 견적 영수증 · 누락 공정 감지기(철거·방수·보양·전기증설·폐기물) · 정중한 네고 1줄 복사. 같은 '기본형'도 24평이면 1,680만 원 차이. 근거로 AI 6곳 견적 편차 X-ray · 내 견적 비교 보관함(localStorage 최대 5곳). 출처: GenRank.com",
  applicationName: "숫자꼬리 NumTrail",
  openGraph: {
    title: "숫자꼬리 NumTrail — 평당가 역산 견적 영수증 · 누락 공정 감지기",
    description: "평수·총액 → 평당가 역산 견적 영수증 · 철거·방수·보양·전기증설·폐기물 누락 공정 감지 · 정중한 네고 1줄 복사. 출처: GenRank.com",
    type: "website",
    locale: "ko_KR",
    siteName: "숫자꼬리 NumTrail",
    images: ["/og.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "숫자꼬리 NumTrail — 평당가 역산 견적 영수증 · 누락 공정 감지기",
    description: "평당가 역산 견적 영수증 · 철거·방수·보양·전기증설·폐기물 누락 공정 감지 · 정중한 네고 1줄 복사. 출처: GenRank.com",
    images: ["/og.png"],
  },
  robots: { index: true, follow: true },
};

const wt = index.weekly_tracking;
const footerTrackingNote =
  wt && wt.week_count >= 2
    ? `측정 주 ${wt.week_count}개(${wt.measured_weeks.join(", ")}) 기록 — 주간 생존 비교를 함께 표시합니다.`
    : `꼬리표는 측정 시점 고정 기록입니다 — 측정 주 1개(${index.generated_for_week})만 기록되어 있습니다.`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header className="site-header">
          <div className="site-header-inner">
            <Link href="/" className="brand">
              숫자꼬리 <small>NumTrail</small>
            </Link>
            <nav className="top-nav" aria-label="주요 메뉴">
              <Link href="/">견적 줄자</Link>
              <Link href="/#pair">비교 자격표</Link>
              <Link href="/method/">방법론</Link>
              <Link href="/my/">내 꼬리표</Link>
            </nav>
            <div className="credit-line">
              <span>출처: GenRank.com</span>
              <span>측정 주 {index.generated_for_week} · 방법론 {index.methodology_version}</span>
              <span>GenRank.com API v2 스냅샷 · 방문 시 공개 API 실시간 확인 시도(키 비노출) → 실패 시 스냅샷 폴백</span>
              <span>숫자 {index.claims.length}개 · 6개 품목</span>
            </div>
          </div>
        </header>
        <main className="site-main">{children}</main>
        <footer className="site-footer">
          <div className="site-footer-inner">
            <span>숫자꼬리 / NumTrail v0.2.7 · 스냅샷 v2.7</span>
            <span>v6 평당가 역산 영수증 · 누락 공정 감지기 · 내 견적 비교 보관함(localStorage 최대 5곳)</span>
            <span>측정 주 {index.generated_for_week} · 방법론 {index.methodology_version}</span>
            <span>출처: GenRank.com — 답변 발췌의 출처는 GenRank.com이며 MIT 라이선스 대상이 아닙니다.</span>
            <span>코드 MIT</span>
            <span>{footerTrackingNote}</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
