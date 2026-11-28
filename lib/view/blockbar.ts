import { toCartLines, type BlockBarCalc, type BlockBarProduct } from "../calc/blockbar";
import { mm, pct, watt } from "../format";
import { groupLines, summaryOf } from "./common";
import type { InfoRow, LengthBarModel, ResultAlert, ResultModel } from "./types";

export type BlockBarWarn = {
  title: string;
  body: string;
  link?: { href: string; label: string };
};

/** 블럭바 계산 결과 → 공통 결과 모델 */
export function blockBarView(product: BlockBarProduct, r: BlockBarCalc, warn?: BlockBarWarn): ResultModel {
  const p = product.skuPrefix;
  const isBar = new RegExp(`^${p}-(mid-)?\\d+$`);
  const isSmps = (sku: string) => sku.startsWith(`${product.smpsSkuPrefix}-`);

  const groups = groupLines(toCartLines(product, r), {
    lightTitle: "블럭바",
    classify: (sku) => (isBar.test(sku) ? "light" : isSmps(sku) ? "power" : "parts"),
    nameOf: (l) => {
      if (isBar.test(l.sku)) return l.name.replace(`${product.name} `, "");
      if (isSmps(l.sku)) return l.name;
      return l.name.replace(/\s*\(/, " (");
    },
  });

  const serial = r.connection === "serial";
  const bars: LengthBarModel[] = r.sides.map((side, i) => ({
    title: serial ? "전체" : i === 0 ? "A변" : "B변",
    total: side.used + side.leftover,
    segments: side.items.flatMap((it) =>
      Array.from({ length: it.count }, () => ({
        length: it.size,
        label: it.mid ? `${it.size}·중간` : String(it.size),
        kind: "light" as const,
      })),
    ),
    leftover: side.leftover,
    caption: `설치 ${mm(side.used)} · 남는 공간 ${mm(side.leftover)}`,
  }));

  const info: InfoRow[] = [
    { label: "연결 방식", value: serial ? "직렬연결" : "병렬연결 (A·B변)" },
    { label: "총 소비전력", value: watt(r.totalWatt) },
  ];
  if (r.recommended !== null && r.totalWatt > 0) {
    info.push({
      label: "권장 전원장치",
      value: `${r.recommended}W × 1대`,
      sub: `부하율 ${pct((r.totalWatt / r.recommended) * 100)} · 70% 이하로 여유 있게 쓰는 용량`,
    });
  }

  const alerts: ResultAlert[] = [];
  if (r.showModal && warn) alerts.push({ tone: "warn", ...warn });
  if (r.totalWatt === 0) {
    alerts.push({ tone: "danger", title: "블럭바가 들어가지 않는 길이예요", body: "설치 공간을 다시 확인해 주세요." });
  } else if (r.recommended === null) {
    const max = product.smps[product.smps.length - 1].watt;
    alerts.push({
      tone: "danger",
      title: "전원장치 한 대로는 부족해요",
      body: `총 소비전력 ${watt(r.totalWatt)}가 가장 큰 SMPS(${max}W)의 70%(${watt(max * product.loadLimit)})를 넘어요. 구간을 나누거나 SMPS를 2대 이상으로 나눠 설치해 주세요. 전원장치는 금액에 포함되지 않았어요.`,
    });
  }
  if (r.options.corner) {
    alerts.push({ tone: "info", title: "코너각대를 쓰면 기본 고정클립(피스·양면)은 빠져요" });
  }

  return { total: r.grandTotal, summary: summaryOf(groups), groups, bars, info, alerts };
}
