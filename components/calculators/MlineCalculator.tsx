"use client";

import { useMemo, useState } from "react";
import { asset } from "@/lib/basePath";
import { COLOR_DESC_6500 } from "@/lib/cafe24";
import {
  calculate,
  CONNECTION_LABELS,
  toCartLines,
  type ConnectionType,
  type MlineCalcResult,
  type MlinePrices,
  type Spec,
  type WireType,
} from "@/lib/calc/mline";
import { formatLengthInput, num, parseLengthInput, won } from "@/lib/format";
import type { Cafe24Map } from "@/lib/products";
import { joinLengths, readParams, splitLengths } from "@/lib/urlState";
import { mlineView } from "@/lib/view/mline";
import ResultSheet from "@/components/ResultSheet";
import ResultView from "@/components/result/ResultView";
import { PageHead } from "@/components/ui";
import LengthField from "@/components/calc/LengthField";
import MethodPicker from "@/components/calc/MethodPicker";
import StickyTotal from "@/components/calc/StickyTotal";
import { useCalcKey, useDebounced, useUrlSync } from "@/components/calc/hooks";

const SAMPLE_IMAGES: Record<ConnectionType, string> = {
  serial: asset("/mline/sample-serial.jpg"),
  parallel: asset("/mline/sample-parallel.jpg"),
  square: asset("/mline/sample-square.jpg"),
};

const CONN_OPTIONS: { value: ConnectionType; label: string }[] = [
  { value: "serial", label: CONNECTION_LABELS.serial },
  { value: "parallel", label: CONNECTION_LABELS.parallel },
  { value: "square", label: CONNECTION_LABELS.square },
];

const LENGTH_LABELS: Record<ConnectionType, string[]> = {
  serial: ["전체 길이"],
  parallel: ["A변 길이", "B변 길이"],
  square: ["A변 길이 (마주 보는 2개 변)", "B변 길이 (마주 보는 2개 변)"],
};

const MAX_LEN = 100000;

const isConn = (v: string | null): v is ConnectionType => v === "serial" || v === "parallel" || v === "square";
const isSpec = (v: string | null): v is Spec => v === "40" || v === "60";
const isWire = (v: string | null): v is WireType => v === "wire1" || v === "wire10" || v === "mixed";
const sidesOf = (c: ConnectionType) => (c === "serial" ? 1 : 2);

type State = { conn: ConnectionType | null; spec: Spec | null; wire: WireType | null; inputs: string[] };
type Evaluated = {
  specError: string | null;
  wireError: string | null;
  errors: (string | null)[];
  result: MlineCalcResult | null;
};

function lengthError(v: string): string | null {
  const n = parseLengthInput(v);
  if (isNaN(n) || n <= 0) return "길이를 입력해주세요";
  if (n > MAX_LEN) return `${num(MAX_LEN)}mm까지 계산할 수 있어요`;
  if (n % 100 !== 0) {
    const lo = Math.floor(n / 100) * 100;
    const hi = lo + 100;
    return `100mm 단위로 입력해주세요 (${lo > 0 ? `${num(lo)} 또는 ` : ""}${num(hi)})`;
  }
  return null;
}

function evaluate(s: State, prices: MlinePrices): Evaluated {
  const empty = { specError: null, wireError: null, errors: [], result: null };
  if (!s.conn) return empty;
  const specError = s.spec ? null : "규격을 선택해주세요";
  const wireError = s.wire ? null : "전원선 종류를 선택해주세요";
  const errors = s.inputs.map(lengthError);
  if (specError || wireError || errors.some(Boolean)) return { specError, wireError, errors, result: null };
  const raw = s.inputs.map((v) => v.replace(/[^0-9]/g, ""));
  const result = calculate(
    {
      connectionType: s.conn,
      spec: s.spec,
      wireType: s.wire,
      ...(s.conn === "serial" ? { length: raw[0] } : { a: raw[0], b: raw[1] }),
    },
    prices,
  );
  return { specError, wireError, errors, result };
}

const keyOf = (s: State) => JSON.stringify(s);

type Props = { prices: MlinePrices; cafe24: Cafe24Map };

function MlineCalculatorInner({ prices, cafe24, fromUrl }: Props & { fromUrl: boolean }) {
  // 주소창 쿼리(?conn=parallel&spec=40&wire=mixed&len=2800,1500)에서 처음 값을 읽는다
  const [initial] = useState(() => {
    const q = fromUrl ? readParams() : new URLSearchParams();
    const c = q.get("conn");
    const conn = isConn(c) ? c : null;
    const s = q.get("spec");
    const w = q.get("wire");
    const state: State = {
      conn,
      spec: isSpec(s) ? s : null,
      wire: isWire(w) ? w : null,
      inputs: conn ? splitLengths(q.get("len"), sidesOf(conn), formatLengthInput) : [],
    };
    return { state, ok: !!evaluate(state, prices).result?.ok };
  });

  const [state, setState] = useState<State>(initial.state);
  const { conn, spec, wire, inputs } = state;
  const [touched, setTouched] = useState<boolean[]>([]);
  const [submitted, setSubmitted] = useState(initial.ok);
  const [wantOpen, setWantOpen] = useState(initial.ok);

  const currentKey = keyOf(state);
  const [debouncedKey, flush] = useDebounced(currentKey);
  const ev = useMemo(() => evaluate(JSON.parse(debouncedKey) as State, prices), [debouncedKey, prices]);
  const fresh = debouncedKey === currentKey;
  const r = ev.result?.ok ? ev.result.result : null;
  const model = useMemo(() => (r ? mlineView(r, prices) : null), [r, prices]);

  // 입력값 → 주소창
  const lenParam = joinLengths(inputs);
  useUrlSync(fromUrl, conn ? { conn, spec, wire, len: lenParam } : {});

  const update = (patch: Partial<State>) => {
    setState((s) => ({ ...s, ...patch }));
    setWantOpen(false);
  };

  const chooseConnection = (c: ConnectionType) => {
    update({ conn: c, inputs: Array.from({ length: sidesOf(c) }, (_, i) => inputs[i] ?? "") });
    setTouched([]);
    setSubmitted(false);
  };

  const openResult = () => {
    flush();
    setSubmitted(true);
    const now = evaluate(state, prices);
    if (now.result?.ok) {
      setWantOpen(true);
      return;
    }
    const first = now.specError ? "specSelect" : now.wireError ? "wiringSelect" : `len-${now.errors.findIndex(Boolean)}`;
    document.getElementById(first)?.focus();
  };

  const reset = () => {
    setState((s) => ({ ...s, spec: null, wire: null, inputs: s.inputs.map(() => "") }));
    setTouched([]);
    setSubmitted(false);
    setWantOpen(false);
  };

  const showErr = (on: boolean, msg: string | null) => (on && fresh ? msg : null);

  return (
    <div className={`page calc-page ${conn ? "has-sticky" : ""}`}>
      <PageHead title="매립라인조명 자동계산기" />

      <MethodPicker
        label="설치 방식"
        title="설치 방식 선택"
        desc="먼저 연결 방식을 선택해주세요."
        options={CONN_OPTIONS}
        value={conn}
        onChange={chooseConnection}
      />

      {conn && (
        <section className="card step-in" id="lengthSection">
          {/* 1. 규격 */}
          <div className="guide-img">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset("/mline/spec-guide.jpg")} alt="규격 선택 가이드" />
          </div>
          <div className="field">
            <label htmlFor="specSelect">규격 선택</label>
            <select
              id="specSelect"
              className={`input ${showErr(submitted, ev.specError) ? "input-error" : ""}`}
              value={spec ?? ""}
              onChange={(e) => update({ spec: isSpec(e.target.value) ? e.target.value : null })}
            >
              <option value="">선택</option>
              <option value="40">40</option>
              <option value="60">60</option>
            </select>
            {showErr(submitted, ev.specError) && <p className="field-msg field-error">{ev.specError}</p>}
          </div>

          {/* 2. 전원선 */}
          <div className="guide-img guide-img-gap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset("/mline/wire-guide.jpg")} alt="전원선 선택 가이드" />
          </div>
          <div className="field">
            <label htmlFor="wiringSelect">전원선 종류</label>
            <select
              id="wiringSelect"
              className={`input ${showErr(submitted, ev.wireError) ? "input-error" : ""}`}
              value={wire ?? ""}
              onChange={(e) => update({ wire: isWire(e.target.value) ? e.target.value : null })}
            >
              <option value="">선택 (AS·시공 편의상 10구 또는 혼합형 권장)</option>
              <option value="wire1">전원선 1구(2m)</option>
              <option value="wire10">전원선 10구(10.5m)</option>
              <option value="mixed">혼합형(5개 미만은 낱개형으로 계산)</option>
            </select>
            {showErr(submitted, ev.wireError) && <p className="field-msg field-error">{ev.wireError}</p>}
          </div>

          {/* 3. 길이 */}
          <div className="guide-img guide-img-gap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={SAMPLE_IMAGES[conn]} alt="설치 방식 샘플" />
          </div>
          <div className="fields fields-flush">
            {LENGTH_LABELS[conn].map((label, i) => (
              <LengthField
                key={i}
                id={`len-${i}`}
                label={label}
                value={inputs[i] ?? ""}
                placeholder="100mm 단위 (예: 2,800)"
                onChange={(v) => update({ inputs: inputs.map((p, j) => (j === i ? v : p)) })}
                onBlur={() => setTouched((t) => Object.assign([...t], { [i]: !!inputs[i] }))}
                onEnter={openResult}
                error={showErr(touched[i] || submitted, ev.errors[i] ?? null)}
              />
            ))}
          </div>

          <div className="actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
              다시 입력
            </button>
          </div>
        </section>
      )}

      {conn && (
        <StickyTotal
          total={model?.total ?? null}
          summary={model?.summary}
          message="규격·전원선을 고르고 길이를 입력하면 바로 계산돼요"
          onOpen={openResult}
        />
      )}

      <ResultSheet
        open={wantOpen && !!model}
        onClose={() => setWantOpen(false)}
        purchase={{ lines: r ? toCartLines(r, prices) : [], map: cafe24, colorDesc: COLOR_DESC_6500 }}
        shareText={model ? `매립라인조명 계산 결과 · ${won(model.total)}` : undefined}
      >
        {model && <ResultView model={model} />}
      </ResultSheet>
    </div>
  );
}

/**
 * 링크로 새로 들어올 때마다 처음 화면부터 시작하고, 주소에 입력값이 있으면 그 값으로 채운다.
 * (브라우저 뒤로/앞으로 가기에서는 입력하던 상태가 유지된다)
 */
export default function MlineCalculator(props: Props) {
  const { key, hydrated } = useCalcKey();
  return <MlineCalculatorInner key={key} {...props} fromUrl={hydrated} />;
}
