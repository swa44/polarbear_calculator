"use client";

import { useState, type ReactNode } from "react";
import { ChevronRight } from "@/components/ui";

export type MethodOption<T extends string> = { value: T; label: string };

/**
 * 설치 방식 선택.
 * 고르기 전: 선택지 목록 / 고른 뒤: "설치 방식 [ㄱ자 간접박스] 변경" 한 줄로 접힘.
 * "변경"을 누르면 그 자리에서 다시 펼쳐지고, 입력한 길이는 그대로 둔다.
 */
export default function MethodPicker<T extends string>({
  label,
  title,
  desc,
  options,
  value,
  onChange,
  intro,
}: {
  /** 접힌 줄의 이름 (예: "설치 방식") */
  label: string;
  title: string;
  desc: string;
  options: MethodOption<T>[];
  value: T | null;
  onChange: (v: T) => void;
  /** 처음 고를 때만 위에 보여줄 설명 이미지 */
  intro?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);

  if (current && !open) {
    return (
      <div className="method-row">
        <span className="method-row-label">{label}</span>
        <span className="chip">{current.label}</span>
        <button type="button" className="method-change" onClick={() => setOpen(true)}>
          변경
        </button>
      </div>
    );
  }

  return (
    <section className="card method-picker">
      {!current && intro}
      <h2 className="section-title">{title}</h2>
      <p className="section-desc">{current ? "바꿀 방식을 골라주세요. 입력한 길이는 그대로 남아요." : desc}</p>
      <div className="option-list">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className={`option-btn ${o.value === value ? "active" : ""}`}
            aria-pressed={o.value === value}
            onClick={() => {
              onChange(o.value);
              setOpen(false);
            }}
          >
            {o.label}
            <ChevronRight />
          </button>
        ))}
      </div>
    </section>
  );
}
