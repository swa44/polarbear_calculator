"use client";

import { useMemo, useState } from "react";
import { availableColors, buildPurchase, cartUrl, COLOR_DESC } from "@/lib/cafe24";
import type { CartLine } from "@/lib/calc/types";
import { num, won } from "@/lib/format";
import type { Addon, Cafe24Map } from "@/lib/products";

export type PurchaseInfo = {
  lines: CartLine[];
  map: Cafe24Map;
  /** 함께 담을 수 있는 부속 (양방향 연결잭·전원코드 등), group 별로 묶어 보여주고 수량은 여기서 고른다 */
  addons?: Addon[];
  /** 제품별 색온도 설명 (예: T5·T3·매립라인 주광색 6500K) */
  colorDesc?: Record<string, string>;
};

/** 결과 시트 안의 "장바구니 담기" 단계: 색온도·부속 선택 → 자사몰 장바구니로 이동 */
export default function PurchasePanel({ lines, map, addons = [], colorDesc, onBack }: PurchaseInfo & { onBack: () => void }) {
  const colors = useMemo(() => availableColors(lines, map), [lines, map]);
  const [color, setColor] = useState<string | null>(colors.length === 1 ? colors[0] : null);
  const [moving, setMoving] = useState(false);
  const needColor = colors.length > 0 && !color;
  const [addonQty, setAddonQty] = useState<Record<string, number>>({});
  const setQty = (sku: string, q: number) => setAddonQty((s) => ({ ...s, [sku]: Math.max(0, Math.min(99, q)) }));
  const addonLines: CartLine[] = addons
    .filter((a) => (addonQty[a.sku] ?? 0) > 0)
    .map((a) => ({ sku: a.sku, name: a.name, quantity: addonQty[a.sku], unitPrice: a.unitPrice }));
  const { items, missing, payload } = buildPurchase([...lines, ...addonLines], map, color);
  const total = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const addonGroups = [...new Set(addons.map((a) => a.group))];

  const go = () => {
    if (needColor || !payload.length) return;
    setMoving(true);
    window.location.assign(cartUrl(payload));
  };

  return (
    <>
      <div className="sheet-body sheet-body-slide">
        <p className="purchase-lead">
          <strong>폴라베어마켓 장바구니에 한 번에 담아드려요.</strong>
          <br />
          색온도를 고르고 필요한 부속을 더한 뒤 이동하세요.
        </p>

        {colors.length > 0 && (
          <section className="purchase-block">
            <h4>색온도 선택</h4>
            <div className="color-options" role="radiogroup" aria-label="색온도">
              {colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={color === c}
                  className={`color-option ${color === c ? "active" : ""}`}
                  data-color={c}
                  onClick={() => setColor(c)}
                >
                  <span className="color-name">{c}</span>
                  <span className="color-desc">{colorDesc?.[c] ?? COLOR_DESC[c]}</span>
                </button>
              ))}
            </div>
            <p className="purchase-hint">선택한 색온도가 조명 품목 전체에 적용돼요. 부속품·SMPS는 그대로 담겨요.</p>
          </section>
        )}

        {addonGroups.map((group) => (
          <section className="purchase-block" key={group}>
            <h4>
              {group} <span className="purchase-optional">(선택)</span>
            </h4>
            <div className="addon-list">
              {addons
                .filter((a) => a.group === group)
                .map((a) => {
                  const q = addonQty[a.sku] ?? 0;
                  return (
                    <div className={`addon-row ${q > 0 ? "active" : ""}`} key={a.sku}>
                      <div>
                        <div className="addon-name">{a.name}</div>
                        <div className="addon-price">{won(a.unitPrice)}</div>
                      </div>
                      <div className="stepper">
                        <button
                          type="button"
                          aria-label={`${a.name} 빼기`}
                          disabled={q === 0}
                          onClick={() => setQty(a.sku, q - 1)}
                        >
                          −
                        </button>
                        <span aria-live="polite">{q}</span>
                        <button type="button" aria-label={`${a.name} 더하기`} onClick={() => setQty(a.sku, q + 1)}>
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </section>
        ))}

        <section className="purchase-block">
          <h4>담길 품목</h4>
          {needColor ? (
            <p className="purchase-hint">색온도를 고르면 담길 품목이 표시돼요.</p>
          ) : (
            <>
              <div className="purchase-items">
                {items.map((i) => (
                  <div className="purchase-item" key={i.sku}>
                    <span>
                      {i.name}
                      {i.color && <span className="purchase-color"> · {i.color}</span>} × {num(i.quantity)}
                    </span>
                    <span>{won(i.quantity * i.unitPrice)}</span>
                  </div>
                ))}
              </div>
              <div className="purchase-total">
                <span>합계</span>
                <strong>{won(total)}</strong>
              </div>
              {addonLines.length > 0 && (
                <p className="purchase-hint">계산 결과 금액에 선택한 부속이 더해진 금액이에요.</p>
              )}
              {missing.length > 0 && (
                <p className="purchase-warn">
                  자사몰에서 판매하지 않는 품목은 담기지 않아요: {missing.map((m) => m.name).join(", ")}
                </p>
              )}
            </>
          )}
        </section>
      </div>

      <div className="sheet-footer sheet-footer-split">
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          이전
        </button>
        <button type="button" className="btn btn-primary" disabled={needColor || !payload.length || moving} onClick={go}>
          {moving ? "이동 중…" : needColor ? "색온도를 골라주세요" : "장바구니에 담고 이동"}
        </button>
      </div>
    </>
  );
}
