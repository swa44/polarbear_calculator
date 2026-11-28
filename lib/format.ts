/** 화면 표시용 숫자 형식 (계산값은 그대로 두고 보여줄 때만 맞춘다) */

const nf = new Intl.NumberFormat("ko-KR");

/** 1234 → "1,234" */
export const num = (n: number) => nf.format(n);

/** 47700 → "47,700원" */
export const won = (n: number) => `${nf.format(n)}원`;

/** 2835 → "2,835mm" */
export const mm = (n: number) => `${nf.format(n)}mm`;

/** 소비전력: 소수 첫째 자리까지, .0 은 뗀다 (72.35 → "72.4W", 45 → "45W") */
export const watt = (n: number) => `${nf.format(Math.round(n * 10) / 10)}W`;

/** 비율: 52.345 → "52%" */
export const pct = (n: number) => `${Math.round(n)}%`;

/** 입력칸: 숫자만 남기고 천 단위 쉼표 */
export function formatLengthInput(v: string): string {
  const digits = v.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, "");
  return digits ? nf.format(Number(digits)) : "";
}

/** 입력칸 문자열 → 숫자 (빈칸·잘못된 값은 NaN) */
export function parseLengthInput(v: string | undefined): number {
  const digits = (v ?? "").replace(/[^0-9]/g, "");
  return digits ? Number(digits) : NaN;
}
