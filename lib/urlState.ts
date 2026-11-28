/**
 * 계산기 입력값 ↔ 주소창 쿼리 (?type=L&len=2800,1500)
 * - 새로고침해도 입력이 남고, 주소를 그대로 보내면 같은 결과가 열린다
 * - 다른 계산기로 같은 길이를 넘길 때도 쓴다
 */

export type Params = Record<string, string | undefined | null>;

/** 현재 주소의 쿼리 (서버에서는 빈 값) */
export function readParams(): URLSearchParams {
  return new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
}

function toQuery(params: Params): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  // 쉼표는 그대로 두어 주소를 읽기 쉽게
  const s = q.toString().replace(/%2C/gi, ",");
  return s ? `?${s}` : "";
}

/** 주소창 쿼리만 바꾼다 (기록을 쌓지 않음) */
export function writeParams(params: Params) {
  const next = toQuery(params);
  if (next === window.location.search) return;
  window.history.replaceState(null, "", `${window.location.pathname}${next}${window.location.hash}`);
}

export function hrefWith(path: string, params: Params): string {
  return `${path}${toQuery(params)}`;
}

/** "2800,1500" → ["2,800", "1,500"] (입력칸 형식) */
export function splitLengths(v: string | null, count: number, format: (s: string) => string): string[] {
  const parts = (v ?? "").split(",");
  return Array.from({ length: count }, (_, i) => format(parts[i] ?? ""));
}

/** ["2,800", "1,500"] → "2800,1500" (전부 비면 undefined) */
export function joinLengths(values: string[]): string | undefined {
  const raw = values.map((v) => v.replace(/[^0-9]/g, ""));
  return raw.some(Boolean) ? raw.join(",") : undefined;
}
