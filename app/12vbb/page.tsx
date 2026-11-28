import type { Metadata } from "next";
import BlockBarCalculator from "@/components/calculators/BlockBarCalculator";
import { asset } from "@/lib/basePath";
import { bb12 } from "@/lib/calc/bb12";
import { applyBlockBarPrices, getCafe24Map, getPrices } from "@/lib/products";

export const metadata: Metadata = {
  title: "12V블럭바 자동계산기",
  openGraph: {
    title: "폴라베어 12V블럭바 자동계산기",
    description: "주식회사 폴라베어 제작 및 배포",
  },
};

export default async function Page() {
  const [product, cafe24] = await Promise.all([
    getPrices("12vbb").then((prices) => applyBlockBarPrices(bb12, prices)),
    getCafe24Map("12vbb"),
  ]);

  return (
    <BlockBarCalculator
      title="12V 블럭바 자동계산기"
      product={product}
      cafe24={cafe24}
      thumbs={{
        mid: asset("/12vbb/thumb_n1.png"),
        cover: asset("/12vbb/thumb_2.png"),
        corner: asset("/12vbb/thumb_3.png"),
      }}
      hint={
        <>
          ※ 규격: 50, 100, 200, 300, 400, 500, 1000mm (무제한 사용)
          <br />※ 남는 공간은 규격 특성상 <strong>항상 50~99mm</strong>가 됩니다.
        </>
      }
      warn={{
        title: "3m 넘는 직렬연결은 권장하지 않아요",
        body: "12V 특성상 끝으로 갈수록 빛이 흐려질 수 있어요. 병렬로 나누거나 24V 블럭바를 이용해 주세요.",
        link: { path: "/24vbb", label: "같은 길이로 24V 블럭바 계산하기" },
      }}
      compare={[{ label: "24V 블럭바", path: "/24vbb" }]}
    />
  );
}
