"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import PurchasePanel, { type PurchaseInfo } from "./PurchasePanel";
import { useScrollLock } from "./useScrollLock";

export { useScrollLock };

type Props = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** 있으면 하단에 "장바구니 담기" 버튼 (카페24 매핑이 없으면 숨김) */
  purchase?: PurchaseInfo;
};

/**
 * 계산 결과 시트 (모바일: 아래에서 올라오는 시트, PC: 가운데 창)
 * "장바구니 담기"는 새 창을 겹쳐 띄우지 않고 같은 시트 안에서 다음 화면으로 넘어간다.
 */
export default function ResultSheet({ open, onClose, children, purchase }: Props) {
  useScrollLock(open);
  const [view, setView] = useState<"result" | "purchase">("result");
  const contentRef = useRef<HTMLDivElement>(null);
  const canBuy = !!purchase && purchase.lines.length > 0 && Object.keys(purchase.map).length > 0;

  const close = () => {
    setView("result");
    onClose();
  };
  const closeRef = useRef(close);
  const viewRef = useRef(view);
  useEffect(() => {
    closeRef.current = close;
    viewRef.current = view;
  });

  // ESC: 장바구니 단계면 결과로, 결과면 닫기 / 열릴 때 포커스를 시트로, 닫히면 원래 자리로
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    contentRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (viewRef.current === "purchase") setView("result");
      else closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  const buying = view === "purchase" && canBuy;
  return (
    <div
      className="sheet"
      role="dialog"
      aria-modal="true"
      aria-label={buying ? "장바구니 담기" : "계산 결과"}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="sheet-content" ref={contentRef} tabIndex={-1}>
        <div className="sheet-header">
          {buying ? (
            <button type="button" className="sheet-back" aria-label="계산 결과로 돌아가기" onClick={() => setView("result")}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m12 5-5 5 5 5" />
              </svg>
            </button>
          ) : null}
          <h2>{buying ? "장바구니 담기" : "계산 결과"}</h2>
          <div className="sheet-header-actions">
            <button type="button" className="modal-close" aria-label="닫기" onClick={close}>
              ✕
            </button>
          </div>
        </div>

        {buying && purchase ? (
          <PurchasePanel key="purchase" {...purchase} onBack={() => setView("result")} />
        ) : (
          <>
            <div className="sheet-body" key="result">
              {children}
            </div>
            <div className={`sheet-footer ${canBuy ? "sheet-footer-split" : ""}`}>
              <button type="button" className="btn btn-secondary" onClick={close}>
                닫기
              </button>
              {canBuy && (
                <button type="button" className="btn btn-primary" onClick={() => setView("purchase")}>
                  장바구니 담기
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
