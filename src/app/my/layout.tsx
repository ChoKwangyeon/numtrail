import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "내 숫자 꼬리표 보관함",
  description:
    "「꼬리까지 복사」로 저장한 숫자 꼬리표 목록. 이 브라우저(localStorage)에만 저장되며 서버 저장은 없습니다. 출처: GenRank.com",
  alternates: { canonical: "/my/" },
  openGraph: {
    title: "내 숫자 꼬리표 보관함 — 숫자꼬리 NumTrail",
    description: "「꼬리까지 복사」로 저장한 숫자 꼬리표 목록 (이 브라우저에만 저장). 출처: GenRank.com",
    url: "/my/",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "숫자꼬리 NumTrail 보관함" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "내 숫자 꼬리표 보관함 — 숫자꼬리 NumTrail",
    description: "「꼬리까지 복사」로 저장한 숫자 꼬리표 목록 (이 브라우저에만 저장).",
    images: ["/og.png"],
  },
};

export default function MyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
