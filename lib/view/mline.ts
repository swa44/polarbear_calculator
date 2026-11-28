import {
  CONNECTION_LABELS,
  decomposeLengthMM,
  DENOMS,
  LOAD_LIMIT,
  toCartLines,
  type LineCounts,
  type MlinePrices,
  type MlineResult,
} from "../calc/mline";
import { mm, num, pct, watt } from "../format";
import { expandSegments, groupLines, summaryOf } from "./common";
import type { BarSegment, Highlight, InfoRow, LengthBarModel, ResultAlert, ResultModel } from "./types";

const CAP = 5; // 사이드캡 공간 (한쪽)

const lineSegments = (counts: LineCounts | null): BarSegment[] =>
  counts ? expandSegments(DENOMS.map((d) => ({ length: d, label: String(d), count: counts[d] || 0 }))) : [];

const corner = (len: number): BarSegment => ({ length: len, label: "ㄱ", kind: "corner" });
const cap: BarSegment = { length: CAP, label: "", kind: "cap" };

/** 매립라인조명 계산 결과 → 공통 결과 모델 */
export function mlineView(r: MlineResult, prices: MlinePrices): ResultModel {
  const { spec } = r;
  const isLine = (sku: string) => sku === `mline-${spec}-corner` || sku.startsWith(`mline-${spec}-line-`);
  const isSmps = (sku: string) => sku.startsWith("mline-smps-");
  const prefix = `매립라인조명 ${spec} `;

  const groups = groupLines(toCartLines(r, prices), {
    lightTitle: "라인조명",
    classify: (sku) => (isLine(sku) ? "light" : isSmps(sku) ? "power" : "parts"),
    nameOf: (l) =>
      l.name
        .replace(prefix, "")
        .replace(/\[(.+?)\]/, " ($1)")
        .replace(/(\S)\(/, "$1 ("),
    unitOf: (sku, g) => (g === "power" ? "대" : sku === "mline-bracket" || sku.endsWith("-sidecap") ? "세트" : "개"),
  });

  // ===== 확보할 공간 + 설치 모습 =====
  const n = r.notice;
  let highlight: Highlight | undefined;
  const bars: LengthBarModel[] = [];
  if (n?.kind === "serial") {
    highlight = {
      title: "이만큼 설치 공간을 확보해 주세요",
      rows: [{ label: "전체", value: mm(n.L + 2 * CAP) }],
      desc: `라인조명 ${mm(n.L)}에 양쪽 사이드캡 공간(각 ${CAP}mm)을 더한 길이예요.`,
    };
    bars.push({
      title: "전체",
      total: n.L + 2 * CAP,
      segments: [cap, ...lineSegments(r.counts), cap],
      leftover: 0,
      caption: `라인조명 ${mm(n.L)} + 사이드캡 공간 ${CAP}mm × 2`,
    });
  } else if (n?.kind === "parallel") {
    highlight = {
      title: "이만큼 설치 공간을 확보해 주세요",
      rows: [
        { label: "A변", value: mm(n.aTot) },
        { label: "B변", value: mm(n.bTot) },
      ],
      desc: `각 변 길이에 기역자형(${n.corner}mm)과 사이드캡 여유(${CAP}mm)를 더한 길이예요.`,
    };
    for (const [title, len, tot] of [
      ["A변", n.A, n.aTot],
      ["B변", n.B, n.bTot],
    ] as const) {
      bars.push({
        title,
        total: tot,
        segments: [...lineSegments(decomposeLengthMM(len)), corner(n.corner), cap],
        leftover: 0,
        caption: `라인조명 ${mm(len)} + 기역자형 ${n.corner}mm + 사이드캡 ${CAP}mm`,
      });
    }
  } else if (n?.kind === "square") {
    highlight = {
      title: "이만큼 설치 공간을 확보해 주세요",
      rows: [
        { label: "A변 (마주 보는 2곳)", value: mm(n.aTot) },
        { label: "B변 (마주 보는 2곳)", value: mm(n.bTot) },
      ],
      desc: `각 변 양 끝에 기역자형(${n.corner}mm)이 들어가는 길이예요.`,
    };
    for (const [title, len, tot] of [
      ["A변 × 2곳", n.A, n.aTot],
      ["B변 × 2곳", n.B, n.bTot],
    ] as const) {
      bars.push({
        title,
        total: tot,
        segments: [corner(n.corner), ...lineSegments(decomposeLengthMM(len)), corner(n.corner)],
        leftover: 0,
        caption: `기역자형 ${n.corner}mm + 라인조명 ${mm(len)} + 기역자형 ${n.corner}mm`,
      });
    }
  }

  // ===== 시공 정보 =====
  const info: InfoRow[] = [
    { label: "연결 방식", value: CONNECTION_LABELS[r.connectionType] },
    { label: "규격", value: `${spec}` },
  ];
  if (r.wire.countStr && r.wire.countStr !== "없음") {
    info.push({ label: "전원선", value: `${r.wire.label} × ${r.wire.countStr}` });
  }
  info.push({ label: "총 소비전력", value: watt(r.totalWatt) });

  const units = r.smpsCombo.items.reduce((s, it) => s + it.count, 0);
  if (units > 0) {
    info.push({
      label: "권장 전원장치",
      value: r.smpsCombo.items.map((it) => `${it.cap}W × ${num(it.count)}대`).join(" + "),
      sub: `전체 부하율 ${pct((r.totalWatt / r.smpsCombo.cap) * 100)} · 70% 이하로 여유 있게 쓰는 용량`,
    });
    if (units > 1) {
      // 원본 renderSmpsCombo 와 같은 방식으로 한 대씩 나눠 담는다
      let remaining = r.totalWatt;
      for (const it of r.smpsCombo.items) {
        for (let i = 0; i < it.count; i++) {
          const alloc = Math.max(0, Math.min(remaining, it.cap * LOAD_LIMIT));
          remaining -= alloc;
          info.push({
            label: `└ ${it.cap}W${it.count > 1 ? ` #${i + 1}` : ""}`,
            value: `${watt(alloc)} 사용`,
            sub: `부하율 ${pct((alloc / it.cap) * 100)}`,
          });
        }
      }
    }
  }

  const alerts: ResultAlert[] = [];
  if (r.equalize) {
    alerts.push({
      tone: "info",
      title: "전원장치는 같은 와트수로 맞춰 드려요",
      body: "조명이 켜지는 속도를 맞추고 시공을 편하게 하기 위해서예요.",
    });
  }
  if (r.smps.empty) alerts.push({ tone: "info", title: "라인조명이 없어 전원장치가 필요 없어요" });

  return { total: r.grandTotal, summary: summaryOf(groups), groups, highlight, bars, info, alerts };
}
