"use client";

import { won } from "@/lib/format";
import { ChevronRight } from "@/components/ui";

/**
 * 화면 아래 고정 바: 입력하는 동안 총 예상 금액이 바로 바뀌고, 누르면 결과 시트가 열린다.
 * total 이 없으면 안내 문구만 보여준다.
 */
export default function StickyTotal({
  total,
  summary,
  message,
  onOpen,
}: {
  total: number | null;
  summary?: string;
  /** 결과가 없을 때 안내 (예: "길이를 입력하면 바로 계산돼요") */
  message: string;
  onOpen: () => void;
}) {
  const ready = total !== null;
  return (
    <div className="sticky-total" role="region" aria-label="예상 금액">
      <div className="sticky-total-inner">
        <div className="sticky-total-text" aria-live="polite">
          {ready ? (
            <>
              <span className="sticky-total-label">총 예상 금액</span>
              <strong className="sticky-total-amount">{won(total)}</strong>
              {summary && <span className="sticky-total-sub">{summary}</span>}
            </>
          ) : (
            <span className="sticky-total-msg">{message}</span>
          )}
        </div>
        <button type="button" className="btn btn-primary sticky-total-btn" onClick={onOpen}>
          결과 보기
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
