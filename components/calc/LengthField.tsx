"use client";

import type { ReactNode } from "react";
import { formatLengthInput } from "@/lib/format";
import { hideKeyboard } from "@/lib/hideKeyboard";

/** 길이 입력칸 (숫자 키패드 + 천 단위 쉼표 + 칸 아래 오류·안내) */
export default function LengthField({
  id,
  label,
  value,
  onChange,
  onEnter,
  onBlur,
  error,
  hint,
  placeholder = "길이를 입력해주세요",
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  /** Enter(키패드 완료) */
  onEnter?: () => void;
  onBlur?: () => void;
  /** 빨간 오류 문구 (있으면 칸 테두리도 빨갛게) */
  error?: string | null;
  /** 오류가 없을 때 보여줄 안내 (주황) */
  hint?: ReactNode;
  placeholder?: string;
  disabled?: boolean;
}) {
  const msgId = `${id}-msg`;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <input
          type="text"
          id={id}
          className={`input ${error ? "input-error" : ""}`}
          inputMode="numeric"
          enterKeyHint="done"
          autoComplete="off"
          placeholder={placeholder}
          disabled={disabled}
          value={value}
          aria-invalid={!!error}
          aria-describedby={error || hint ? msgId : undefined}
          onChange={(e) => onChange(formatLengthInput(e.target.value))}
          onBlur={onBlur}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              hideKeyboard();
              onEnter?.();
            }
          }}
        />
        <span className="unit">mm</span>
      </div>
      {error ? (
        <p id={msgId} className="field-msg field-error">
          {error}
        </p>
      ) : (
        hint && (
          <div id={msgId} className="field-msg field-hint">
            {hint}
          </div>
        )
      )}
    </div>
  );
}
