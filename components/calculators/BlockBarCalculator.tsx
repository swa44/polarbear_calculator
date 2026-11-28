"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import {
  calculate,
  toCartLines,
  type BlockBarOptions,
  type BlockBarProduct,
  type BlockBarResult,
  type Connection,
} from "@/lib/calc/blockbar";
import { formatLengthInput, num, parseLengthInput, won } from "@/lib/format";
import type { Cafe24Map } from "@/lib/products";
import { hrefWith, joinLengths, readParams, splitLengths, type Params } from "@/lib/urlState";
import { blockBarView } from "@/lib/view/blockbar";
import ResultSheet from "@/components/ResultSheet";
import ResultView from "@/components/result/ResultView";
import { ChevronRight, PageHead } from "@/components/ui";
import LengthField from "@/components/calc/LengthField";
import MethodPicker from "@/components/calc/MethodPicker";
import StickyTotal from "@/components/calc/StickyTotal";
import { useCalcKey, useDebounced, useUrlSync } from "@/components/calc/hooks";

type Props = {
  /** 페이지 제목 (h1) */
  title: string;
  product: BlockBarProduct;
  /** 카페24 옵션 매핑 (장바구니 담기) */
  cafe24: Cafe24Map;
  /** 부속품 썸네일 (basePath 포함 경로) */
  thumbs: { mid: string; cover: string; corner: string };
  /** 하단 규격 안내문 */
  hint: ReactNode;
  /** 길이가 product.warnLength 를 넘을 때 안내 (12V: 24V 계산기로 같은 길이 넘기기) */
  warn: { title: string; body: string; link?: { path: string; label: string } };
  /** 같은 길이로 계산해 볼 다른 계산기 */
  compare?: { label: string; path: string }[];
};

const CONN_OPTIONS: { value: Connection; label: string }[] = [
  { value: "serial", label: "직렬연결" },
  { value: "parallel", label: "병렬연결" },
];

const MAX_LEN = 100000;
const OPT_KEYS = ["mid", "cover", "corner"] as const;
const NO_OPTS: BlockBarOptions = { mid: false, cover: false, corner: false };

const isConn = (v: string | null): v is Connection => v === "serial" || v === "parallel";
const sidesOf = (c: Connection) => (c === "serial" ? 1 : 2);

type Evaluated = { errors: (string | null)[]; result: BlockBarResult | null };

function evaluate(product: BlockBarProduct, conn: Connection | null, inputs: string[], opts: BlockBarOptions): Evaluated {
  if (!conn) return { errors: [], result: null };
  const nums = inputs.map(parseLengthInput);
  const errors = nums.map((n) =>
    isNaN(n) || n <= 0 ? "길이를 입력해주세요" : n > MAX_LEN ? `${num(MAX_LEN)}mm까지 계산할 수 있어요` : null,
  );
  if (errors.some(Boolean)) return { errors, result: null };
  return { errors, result: calculate(product, conn, nums, opts) };
}

const optParam = (o: BlockBarOptions) => OPT_KEYS.filter((k) => o[k]).join(",") || undefined;
const keyOf = (conn: Connection | null, inputs: string[], o: BlockBarOptions) =>
  `${conn ?? ""}|${optParam(o) ?? ""}|${inputs.join("|")}`;
const parseKey = (key: string) => {
  const [c, o, ...rest] = key.split("|");
  const opts = { ...NO_OPTS };
  o.split(",").forEach((k) => k in opts && (opts[k as keyof BlockBarOptions] = true));
  return { conn: isConn(c) ? c : null, opts, inputs: rest };
};

function BlockBarCalculatorInner({ title, product, thumbs, hint, warn, cafe24, compare, fromUrl }: Props & { fromUrl: boolean }) {
  // 주소창 쿼리(?conn=serial&len=2835&opt=mid,cover)에서 처음 값을 읽는다
  const [initial] = useState(() => {
    const q = fromUrl ? readParams() : new URLSearchParams();
    const parsed = parseKey(`${q.get("conn") ?? ""}|${q.get("opt") ?? ""}|`);
    const conn = parsed.conn;
    const opts = parsed.opts;
    if (opts.mid) opts.corner = false;
    const inputs = conn ? splitLengths(q.get("len"), sidesOf(conn), formatLengthInput) : [];
    const ok = !!evaluate(product, conn, inputs, opts).result?.ok;
    return { conn, opts, inputs, ok };
  });

  const [connection, setConnection] = useState<Connection | null>(initial.conn);
  const [inputs, setInputs] = useState<string[]>(initial.inputs);
  const [opts, setOpts] = useState<BlockBarOptions>(initial.opts);
  const [touched, setTouched] = useState<boolean[]>([]);
  const [submitted, setSubmitted] = useState(initial.ok);
  const [wantOpen, setWantOpen] = useState(initial.ok);

  const currentKey = keyOf(connection, inputs, opts);
  const [debouncedKey, flush] = useDebounced(currentKey);
  const { errors, result } = useMemo(() => {
    const k = parseKey(debouncedKey);
    return evaluate(product, k.conn, k.inputs, k.opts);
  }, [product, debouncedKey]);
  const calc = result?.ok ? result : null;

  // 입력값 → 주소창
  const params: Params = connection ? { conn: connection, len: joinLengths(inputs), opt: optParam(opts) } : {};
  const paramsKey = JSON.stringify(params);
  useUrlSync(fromUrl, params);

  const warnLink = warn.link && { href: hrefWith(warn.link.path, params), label: warn.link.label };
  const model = useMemo(
    () => (calc ? blockBarView(product, calc, { title: warn.title, body: warn.body, link: warnLink }) : null),
    // warnLink 는 params 로부터 만들어지므로 paramsKey 로 대신한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [product, calc, warn.title, warn.body, paramsKey],
  );

  const chooseConnection = (c: Connection) => {
    setInputs((prev) => Array.from({ length: sidesOf(c) }, (_, i) => prev[i] ?? ""));
    setConnection(c);
    setTouched([]);
    setSubmitted(false);
    setWantOpen(false);
  };

  const openResult = () => {
    flush();
    setSubmitted(true);
    const now = evaluate(product, connection, inputs, opts);
    if (now.result?.ok) setWantOpen(true);
    else {
      const first = now.errors.findIndex(Boolean);
      if (first >= 0) document.getElementById(`len-${first}`)?.focus();
    }
  };

  const reset = () => {
    setInputs((prev) => prev.map(() => ""));
    setOpts(NO_OPTS);
    setTouched([]);
    setSubmitted(false);
    setWantOpen(false);
    document.getElementById("len-0")?.focus();
  };

  /** 입력칸 아래 경고 (12V 3m·24V 5m 초과) */
  const lengthWarn = (i: number) => {
    const n = parseLengthInput(inputs[i]);
    const over = n > product.warnLength && (connection === "serial" || product.warnParallel);
    if (!over) return undefined;
    return (
      <>
        <strong>{warn.title}</strong>
        {warnLink && (
          <Link href={warnLink.href} className="field-hint-link">
            {warnLink.label}
            <ChevronRight />
          </Link>
        )}
      </>
    );
  };

  const accessory = (key: keyof BlockBarOptions, name: string, desc: string, thumb: string, disabled = false) => (
    <label className="option-card" key={key}>
      <span className="row-top">
        <input
          type="checkbox"
          checked={opts[key]}
          disabled={disabled}
          onChange={(e) => {
            const v = e.target.checked;
            // 중간연결형을 고르면 코너각대는 쓸 수 없다
            setOpts((o) => ({ ...o, [key]: v, ...(key === "mid" && v ? { corner: false } : {}) }));
          }}
        />
        <span className="label-text">
          <strong>{name}</strong>
          <span className="desc">{desc}</span>
        </span>
      </span>
      <span className="acc-thumb">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumb} alt={`${name} 예시 이미지`} loading="lazy" />
      </span>
    </label>
  );

  const field = (i: number, label: string) => (
    <LengthField
      key={i}
      id={`len-${i}`}
      label={label}
      value={inputs[i] ?? ""}
      placeholder="예: 2,835"
      onChange={(v) => {
        setInputs((prev) => prev.map((p, j) => (j === i ? v : p)));
        setWantOpen(false);
      }}
      onBlur={() => setTouched((t) => Object.assign([...t], { [i]: !!inputs[i] }))}
      onEnter={openResult}
      error={(touched[i] || submitted) && debouncedKey === currentKey ? errors[i] : null}
      hint={lengthWarn(i)}
    />
  );

  return (
    <div className={`page calc-page ${connection ? "has-sticky" : ""}`}>
      <PageHead title={title} />

      <MethodPicker
        label="설치 방식"
        title="설치 방식 선택"
        desc="먼저 연결 방식을 선택해주세요."
        options={CONN_OPTIONS}
        value={connection}
        onChange={chooseConnection}
      />

      {connection && (
        <>
          <section className="card step-in">
            <h2 className="section-title">설치할 공간의 길이를 입력해주세요</h2>
            <p className="section-desc">입력하면 아래에서 금액이 바로 계산돼요.</p>
            <div className="fields">
              {connection === "serial" ? field(0, "전체 길이") : [field(0, "A변 길이"), field(1, "B변 길이")]}
            </div>

            <fieldset className="option-group checkbox-group">
              <legend className="section-title option-legend">부속품 선택</legend>
              <p className="section-desc">고르지 않으면 기본 구성으로 계산돼요. 필수 부속품은 자동으로 들어가요.</p>
              {accessory("mid", product.midLabel, "가운데에 전원입력 가능", thumbs.mid)}
              {accessory("cover", "아크릴 커버", "빛의 산란보조 및 먼지방지", thumbs.cover)}
              {accessory("corner", "코너각대", "블럭바 45도 설치가이드", thumbs.corner, opts.mid)}
            </fieldset>

            <div className="actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
                다시 입력
              </button>
            </div>
          </section>

          <p className="hint">{hint}</p>

          <StickyTotal
            total={model?.total ?? null}
            summary={model?.summary}
            message="길이를 입력하면 바로 계산돼요"
            onOpen={openResult}
          />
        </>
      )}

      <ResultSheet
        open={wantOpen && !!model}
        onClose={() => setWantOpen(false)}
        purchase={{ lines: calc ? toCartLines(product, calc) : [], map: cafe24 }}
        shareText={model ? `${title} · ${won(model.total)}` : undefined}
      >
        {model && (
          <ResultView
            model={model}
            compare={compare?.map((c) => ({ label: c.label, href: hrefWith(c.path, params) }))}
          />
        )}
      </ResultSheet>
    </div>
  );
}

/**
 * 링크로 새로 들어올 때마다 처음 화면부터 시작하고, 주소에 입력값이 있으면 그 값으로 채운다.
 * (브라우저 뒤로/앞으로 가기에서는 입력하던 상태가 유지된다)
 */
export default function BlockBarCalculator(props: Props) {
  const { key, hydrated } = useCalcKey();
  return <BlockBarCalculatorInner key={key} {...props} fromUrl={hydrated} />;
}
