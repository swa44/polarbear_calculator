/**
 * 모든 계산기가 결과 화면에 넘기는 공통 형식.
 * lib/calc 의 계산 결과를 lib/view/<계산기>.ts 가 이 모양으로 바꾸고,
 * components/result/ResultView 하나가 6개 계산기를 같은 모양으로 그린다.
 */

export type ResultItem = {
  sku?: string;
  /** 표시 이름 (공통 접두어를 뗀 이름. 예: "1000mm", "고정클립 (피스형)") */
  name: string;
  /** 보조 설명 (예: "실제 1,160mm") */
  spec?: string;
  qty: number;
  /** 수량 단위 (개·세트·대) */
  unit: string;
  unitPrice: number;
  amount: number;
};

export type ResultGroupKey = "light" | "parts" | "power";

export type ResultGroup = {
  key: ResultGroupKey;
  title: string;
  items: ResultItem[];
  subtotal: number;
};

export type BarSegment = {
  length: number;
  /** 칸 안에 쓰는 짧은 이름 (예: "1000") */
  label: string;
  kind: "light" | "corner" | "cap";
};

/** 한 변의 설치 모습 막대 */
export type LengthBarModel = {
  title: string;
  /** 막대 전체 길이 (= 입력 길이 또는 확보할 공간) */
  total: number;
  segments: BarSegment[];
  /** 남는 길이 (0이면 표시 안 함) */
  leftover: number;
  /** 막대 아래 설명 */
  caption?: string;
  /** 설명 아래 줄 (T5·T3: 실제 길이 구성 "1,160mm × 2 + 560mm × 1") */
  note?: string;
};

export type InfoRow = { label: string; value: string; sub?: string };

export type ResultAlert = {
  tone: "danger" | "warn" | "info";
  title: string;
  body?: string;
  link?: { href: string; label: string };
};

/** 결과 위쪽에 크게 보여줄 핵심 치수 (매립라인: 확보할 설치 공간) */
export type Highlight = {
  title: string;
  rows: { label: string; value: string }[];
  desc?: string;
};

export type ResultModel = {
  total: number;
  /** 총액 아래 한 줄 요약 (예: "블럭바 7개 · 부속품 12개 · 전원장치 1대") */
  summary: string;
  groups: ResultGroup[];
  highlight?: Highlight;
  bars: LengthBarModel[];
  info: InfoRow[];
  alerts: ResultAlert[];
};

export const sumItems = (items: ResultItem[]) => items.reduce((s, i) => s + i.amount, 0);
