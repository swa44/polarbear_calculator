import type { CartLine } from "../calc/types";
import { num } from "../format";
import { sumItems, type BarSegment, type ResultGroup, type ResultGroupKey, type ResultItem } from "./types";

type GroupOptions = {
  /** 조명 묶음 이름 (예: "블럭바", "라인조명") */
  lightTitle: string;
  classify: (sku: string) => ResultGroupKey;
  /** 표시 이름 (공통 접두어 떼기) */
  nameOf?: (line: CartLine) => string;
  unitOf?: (sku: string, group: ResultGroupKey) => string;
  specOf?: (sku: string) => string | undefined;
};

const ORDER: ResultGroupKey[] = ["light", "parts", "power"];

/** 장바구니 품목 → 조명 / 부속품 / 전원장치 묶음 (빈 묶음은 뺀다) */
export function groupLines(lines: CartLine[], o: GroupOptions): ResultGroup[] {
  const titles: Record<ResultGroupKey, string> = { light: o.lightTitle, parts: "부속품", power: "전원장치 (SMPS)" };
  const buckets: Record<ResultGroupKey, ResultItem[]> = { light: [], parts: [], power: [] };
  for (const l of lines) {
    const key = o.classify(l.sku);
    buckets[key].push({
      sku: l.sku,
      name: o.nameOf ? o.nameOf(l) : l.name,
      spec: o.specOf?.(l.sku),
      qty: l.quantity,
      unit: o.unitOf?.(l.sku, key) ?? (key === "power" ? "대" : "개"),
      unitPrice: l.unitPrice,
      amount: l.quantity * l.unitPrice,
    });
  }
  return ORDER.filter((k) => buckets[k].length > 0).map((k) => ({
    key: k,
    title: titles[k],
    items: buckets[k],
    subtotal: sumItems(buckets[k]),
  }));
}

/** "블럭바 7개 · 부속품 4종 · 전원장치 1대" */
export function summaryOf(groups: ResultGroup[]): string {
  return groups
    .map((g) => {
      if (g.key === "parts") return `부속품 ${num(g.items.length)}종`;
      const qty = g.items.reduce((s, i) => s + i.qty, 0);
      return g.key === "power" ? `전원장치 ${num(qty)}대` : `${g.title} ${num(qty)}개`;
    })
    .join(" · ");
}

export const stripPrefix = (prefix: string) => (l: CartLine) =>
  l.name.startsWith(prefix) ? l.name.slice(prefix.length) : l.name;

/** [{size, count}] → 막대 칸 (큰 것부터 펼침) */
export function expandSegments(parts: { length: number; label: string; count: number }[]): BarSegment[] {
  return parts.flatMap((p) =>
    Array.from({ length: p.count }, () => ({ length: p.length, label: p.label, kind: "light" as const })),
  );
}
