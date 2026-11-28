import {
  comboToCounts,
  countsToCartLines,
  INSTALL_TYPES,
  priceFromCounts,
  sumCounts,
  type Combo,
  type ComboList,
  type InstallType,
  type TubeProduct,
} from "../calc/tube";
import { mm, num } from "../format";
import { groupLines, summaryOf } from "./common";
import type { LengthBarModel, ResultAlert, ResultModel } from "./types";

/** 전원선을 직접 연결하려면 필요한 남는 길이 */
export const DIRECT_WIRE_MIN = 70;

export type ComboTag = "최저가" | "개수 최소";

/** 조합 목록에서 각 조합의 특징 태그 (조합이 2개 이상일 때만) */
export function comboTags(combos: Combo[]): ComboTag[][] {
  if (combos.length < 2) return combos.map(() => []);
  const minCost = Math.min(...combos.map((c) => c.cost));
  const minPieces = Math.min(...combos.map((c) => c.combo.length));
  return combos.map((c) => {
    const tags: ComboTag[] = [];
    if (c.cost === minCost) tags.push("최저가");
    if (c.combo.length === minPieces) tags.push("개수 최소");
    return tags;
  });
}

/** "1200 × 2 · 600 × 1" */
export function comboText(product: TubeProduct, combo: Combo): string {
  const cm = comboToCounts(product, combo);
  return product.sizes
    .filter((s) => cm[s.label] > 0)
    .map((s) => `${s.label} × ${cm[s.label]}`)
    .join(" · ");
}

export const comboPrice = (product: TubeProduct, combo: Combo) => priceFromCounts(product, comboToCounts(product, combo));

/** 한 변의 설치 모습 (등기구 실제 길이 기준) */
export function comboBar(product: TubeProduct, title: string, space: number, combo: Combo): LengthBarModel {
  const byLabel = Object.fromEntries(product.sizes.map((s) => [s.label, s]));
  const pieces = [...combo.combo].sort((a, b) => byLabel[b].length - byLabel[a].length);
  return {
    title,
    total: space,
    segments: pieces.map((label) => ({ length: byLabel[label].length, label, kind: "light" as const })),
    leftover: combo.remaining,
    caption: `등기구 실제 길이 ${mm(combo.used)} · 남는 길이 ${mm(combo.remaining)}`,
    // "1,160mm × 2 + 560mm × 1"
    note: product.sizes
      .map((s) => ({ s, n: combo.combo.filter((l) => l === s.label).length }))
      .filter((x) => x.n > 0)
      .map((x) => `${mm(x.s.length)} × ${x.n}`)
      .join(" + "),
  };
}

/** 변 이름: ㅡ자는 "전체", 나머지는 A·B·C·D변 */
export const sideTitle = (type: InstallType, i: number) =>
  type === "straight" ? "전체" : `${INSTALL_TYPES[type].sides[i].label}변`;

/** 입력 길이 (조합 목록 제목 "1440mm 조합 리스트" 에서 읽지 않고 used + remaining 으로) */
export const sideSpace = (list: ComboList) => {
  const c = list.combos[0];
  return c.used + c.remaining;
};

/** T5·T3 선택 조합 → 공통 결과 모델 (설치 모습 막대는 변별 조합 선택 카드에서 따로 그린다) */
export function tubeView(product: TubeProduct, type: InstallType, lists: ComboList[], picks: number[]): ResultModel {
  const counts = sumCounts(
    product,
    lists.map((l, i) => comboToCounts(product, l.combos[picks[i] ?? 0] ?? l.combos[0])),
  );
  const groups = groupLines(countsToCartLines(product, counts), {
    // "남영 디밍 T5" → "디밍T5", "누빔 T5" → "누빔T5", "T3"
    lightTitle: product.name.replace(/^남영\s*/, "").replace(/\s+/g, ""),
    classify: () => "light",
    nameOf: (l) => `${l.name.replace(`${product.name} `, "")}mm`,
  });

  const def = INSTALL_TYPES[type];
  const alerts: ResultAlert[] = [];
  const fallbackSides = lists.map((l, i) => (l.fallback ? sideTitle(type, i) : null)).filter(Boolean);
  if (fallbackSides.length) {
    alerts.push({
      tone: "warn",
      title: `${fallbackSides.join("·")}은 ${def.minRem}~${def.maxRem}mm가 남는 조합이 없어요`,
      body: "가장 가까운 조합을 보여드려요. 남는 길이를 확인하고 골라 주세요.",
    });
  }
  alerts.push({
    tone: "info",
    title: `남는 길이가 ${DIRECT_WIRE_MIN}mm 이상이면 전원선을 직접 연결할 수 있어요`,
    body: "커넥터를 분리해 연결하면 어떤 조합이든 설치할 수 있어요.",
  });

  const sides = lists.length > 1 ? ` · ${num(lists.length)}개 변` : "";
  return {
    total: groups.reduce((s, g) => s + g.subtotal, 0),
    summary: summaryOf(groups) + sides,
    groups,
    bars: [],
    info: [],
    alerts,
  };
}
