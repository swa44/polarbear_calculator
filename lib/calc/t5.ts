import type { TubeProduct } from "./tube";

/** 남영 T5 (일반). 길이는 디밍 T5와 같음 (단가는 Supabase 값이 우선, 여기는 기본값) */
export const t5: TubeProduct = {
  skuPrefix: "t5-namyoung-basic",
  name: "남영 T5",
  sizes: [
    { label: "1200", length: 1160, price: 6700 },
    { label: "900", length: 860, price: 6200 },
    { label: "600", length: 560, price: 5800 },
    { label: "400", length: 390, price: 6100 },
    // 주광색만 3,800원 (DB sku: t5-namyoung-basic-300-6500k)
    { label: "300", length: 300, price: 4800, colorPrices: { 주광색: 3800 } },
  ],
};
