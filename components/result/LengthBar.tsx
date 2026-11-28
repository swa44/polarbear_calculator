import { mm } from "@/lib/format";
import type { LengthBarModel } from "@/lib/view/types";

/** 칸 이름을 쓸 최소 폭 (%) */
const LABEL_MIN = 7;

/** 한 변의 설치 모습: 등기구 칸 + 남는 길이 (실제 길이 비율) */
export default function LengthBar({ bar, compact }: { bar: LengthBarModel; compact?: boolean }) {
  const w = (len: number) => (len / bar.total) * 100;
  return (
    <figure className={`lbar ${compact ? "lbar-compact" : ""}`}>
      {!compact && (
        <figcaption className="lbar-head">
          <span className="lbar-title">{bar.title}</span>
          <span className="lbar-total">{mm(bar.total)}</span>
        </figcaption>
      )}
      <div className="lbar-track" role="img" aria-label={`${bar.title} ${mm(bar.total)}: ${bar.caption ?? ""}`}>
        {bar.segments.map((s, i) => (
          <span
            key={i}
            className={`lbar-seg lbar-${s.kind}`}
            style={{ flexBasis: `${w(s.length)}%` }}
            title={s.kind === "cap" ? "사이드캡 공간" : s.kind === "corner" ? "기역자형" : `${s.label}`}
          >
            {s.kind !== "cap" && w(s.length) >= LABEL_MIN && s.label}
          </span>
        ))}
        {bar.leftover > 0 && (
          <span className="lbar-seg lbar-left" style={{ flexBasis: `${w(bar.leftover)}%` }} title="남는 길이">
            {w(bar.leftover) >= LABEL_MIN && bar.leftover}
          </span>
        )}
      </div>
      {bar.caption && (
        <p className="lbar-caption">
          {/* "남는 길이 61mm" / "남는 공간 35mm" 부분만 강조 */}
          {bar.caption.split(/(남는 (?:길이|공간) [\d,]+mm)/).map((part, i) =>
            i % 2 ? (
              <strong key={i} className="lbar-caption-point">
                {part}
              </strong>
            ) : (
              part
            ),
          )}
        </p>
      )}
      {bar.note && <p className="lbar-note">{bar.note}</p>}
    </figure>
  );
}
