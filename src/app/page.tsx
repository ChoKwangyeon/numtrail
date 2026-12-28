import type { Metadata } from "next";
import EditorApp from "@/components/EditorApp";
import publicIndex from "@/data/public_index_v2_7.json";
import type { PublicIndex } from "@/lib/schema";

const idx = publicIndex as unknown as PublicIndex;

export const metadata: Metadata = {
  title: "숫자꼬리 NumTrail — 숫자를 붙여넣으면 빠진 조건을 찾아 꼬리까지 복사합니다",
  description: `붙여 넣은 문장에서 조건이 빠진 숫자를 찾아, 원문에서 복원되는 꼬리와 원문에서도 확인되지 않는 꼬리를 나눠 보여 주고 완성된 인용 문장을 원클릭으로 복사합니다. 출처: GenRank.com · 측정 주 ${idx.generated_for_week} · 방법론 ${idx.methodology_version}.`,
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return <EditorApp />;
}
