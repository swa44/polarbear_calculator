import Link from "next/link";
import type { ReactNode } from "react";
import { num, won } from "@/lib/format";
import type { ResultAlert, ResultModel } from "@/lib/view/types";
import { ChevronRight } from "@/components/ui";
import LengthBar from "./LengthBar";

export type CompareLink = { label: string; href: string };

/**
 * 6개 계산기 공통 결과 화면
 * 총액 → 주의 → 확보할 공간 → (계산기별 내용) → 설치 모습 → 품목 → 시공 정보 → 안내 → 다른 제품 비교
 */
export default function ResultView({
  model,
  children,
  compare,
}: {
  model: ResultModel;
  /** 계산기별 내용 (T5: 변별 조합 선택) */
  children?: ReactNode;
  compare?: CompareLink[];
}) {
  const important = model.alerts.filter((a) => a.tone !== "info");
  const notes = model.alerts.filter((a) => a.tone === "info");

  return (
    <div className="result">
      <div className="card summary-card">
        <div className="summary-label">총 예상 금액</div>
        <div className="summary-total" data-total={model.total}>
          {won(model.total)}
        </div>
        <div className="summary-line">{model.summary}</div>
        {model.groups.length > 1 && (
          <div className="summary-rows">
            {model.groups.map((g) => (
              <div className="summary-row" key={g.key} data-sub={g.title} data-amount={g.subtotal}>
                <span>{g.title}</span>
                <span>{won(g.subtotal)}</span>
              </div>
            ))}
          </div>
        )}
        <p className="summary-note">자사몰 판매가 기준 · 배송비 별도 · 실제 시공 환경에 따라 달라질 수 있어요</p>
      </div>

      {important.map((a, i) => (
        <Alert key={`i${i}`} alert={a} />
      ))}

      {model.highlight && (
        <section className="card highlight">
          <h3 className="highlight-title">{model.highlight.title}</h3>
          <div className="highlight-rows">
            {model.highlight.rows.map((r) => (
              <div className="highlight-row" key={r.label}>
                <span>{r.label}</span>
                <strong>{r.value}</strong>
              </div>
            ))}
          </div>
          {model.highlight.desc && <p className="highlight-desc">{model.highlight.desc}</p>}
        </section>
      )}

      {children}

      {model.bars.length > 0 && (
        <section className="card result-section">
          <h3 className="result-title">설치 모습</h3>
          <div className="lbar-list">
            {model.bars.map((b) => (
              <LengthBar key={b.title} bar={b} />
            ))}
          </div>
        </section>
      )}

      <section className="card result-section">
        <h3 className="result-title">품목</h3>
        {model.groups.map((g) => (
          <div className="item-group" key={g.key} data-subtotal={g.subtotal}>
            <div className="item-group-head">{g.title}</div>
            {g.items.map((it) => (
              <div className="item-row" key={it.sku ?? it.name} data-sku={it.sku} data-qty={it.qty} data-amount={it.amount}>
                <div className="item-main">
                  <div className="item-name">
                    {it.name}
                    {it.spec && <span className="item-spec">{it.spec}</span>}
                  </div>
                  <div className="item-sub">
                    {won(it.unitPrice)} × {num(it.qty)}
                    {it.unit}
                  </div>
                </div>
                <div className="item-amount">{won(it.amount)}</div>
              </div>
            ))}
            <div className="item-group-foot">
              <span>합계</span>
              <span>{won(g.subtotal)}</span>
            </div>
          </div>
        ))}
      </section>

      {model.info.length > 0 && (
        <section className="card result-section">
          <h3 className="result-title">시공 정보</h3>
          <div className="kv-list">
            {model.info.map((r) => (
              <div className="kv-row" key={r.label}>
                <span>{r.label}</span>
                <span>
                  {r.value}
                  {r.sub && <small>{r.sub}</small>}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {notes.map((a, i) => (
        <Alert key={`n${i}`} alert={a} />
      ))}

      {compare && compare.length > 0 && (
        <section className="compare">
          <h3 className="compare-title">같은 길이로 다른 제품 계산해 보기</h3>
          <div className="compare-links">
            {compare.map((c) => (
              <Link key={c.href} href={c.href} className="compare-link">
                {c.label}
                <ChevronRight />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** 알림 박스 (위험·주의·안내 3종) */
export function Alert({ alert: a }: { alert: ResultAlert }) {
  return (
    <div className={`alert alert-${a.tone}`} role={a.tone === "info" ? undefined : "alert"}>
      <span className="alert-icon" aria-hidden="true" />
      <div className="alert-text">
        <strong>{a.title}</strong>
        {a.body && <p>{a.body}</p>}
        {a.link && (
          <Link href={a.link.href} className="alert-link">
            {a.link.label}
            <ChevronRight />
          </Link>
        )}
      </div>
    </div>
  );
}
