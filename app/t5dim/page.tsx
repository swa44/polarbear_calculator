import type { Metadata } from "next";
import TubeCalculator from "@/components/calculators/TubeCalculator";
import { asset } from "@/lib/basePath";
import { t5dim } from "@/lib/calc/t5dim";
import { addonsFrom, applyTubePrices, getCafe24Map, getPrices, tubeAddonDefs } from "@/lib/products";

export const metadata: Metadata = {
  title: "남영 디밍 T5 자동계산기",
  openGraph: { title: "폴라베어 남영 디밍 T5 자동계산기", description: "주식회사 폴라베어 제작 및 배포" },
};

export default async function Page() {
  const [prices, cafe24] = await Promise.all([getPrices("t5dim"), getCafe24Map("t5dim")]);
  const product = applyTubePrices(t5dim, prices);

  return (
    <TubeCalculator
      title="남영 디밍 T5 자동계산기"
      product={product}
      cafe24={cafe24}
      addons={addonsFrom(prices, tubeAddonDefs("t5-namyoung", { cords: false }))}
      compare={[{ label: "남영 T5", path: "/t5" }, { label: "누빔 T5", path: "/t5nu" }, { label: "T3", path: "/t3" }]}
      intro={{ kind: "image", src: asset("/t5dim/t5nammain.webp"), alt: "남영 디밍 T5 설명 이미지" }}
    />
  );
}
