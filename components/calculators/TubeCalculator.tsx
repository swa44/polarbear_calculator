"use client";

import { useMemo, useState } from "react";
import { COLOR_DESC_6500 } from "@/lib/cafe24";
import {
  calculate,
  comboToCounts,
  countsToCartLines,
  INSTALL_TYPES,
  sumCounts,
  type CalcResult,
  type ComboList,
  type InstallType,
  type TubeProduct,
} from "@/lib/calc/tube";
import { formatLengthInput, mm, num, parseLengthInput, won } from "@/lib/format";
import type { Addon, Cafe24Map } from "@/lib/products";
import { hrefWith, joinLengths, readParams, splitLengths } from "@/lib/urlState";
import { comboBar, comboPrice, comboTags, comboText, DIRECT_WIRE_MIN, sideSpace, sideTitle, tubeView } from "@/lib/view/tube";
import ResultSheet from "@/components/ResultSheet";
import ResultView from "@/components/result/ResultView";
import LengthBar from "@/components/result/LengthBar";
import { PageHead } from "@/components/ui";
import LengthField from "@/components/calc/LengthField";
import MethodPicker from "@/components/calc/MethodPicker";
import StickyTotal from "@/components/calc/StickyTotal";
import { useCalcKey, useDebounced, useUrlSync } from "@/components/calc/hooks";

type Intro = { kind: "youtube"; videoId: string } | { kind: "image"; src: string; alt: string };

type Props = {
  title: string;
  product: TubeProduct;
  /** 카페24 옵션 매핑 (장바구니 담기) */
  cafe24: Cafe24Map;
  /** 장바구니 단계에서 고르는 추가 품목 (양방향 연결잭 등) */
  addons?: Addon[];
  intro: Intro;
  /** 같은 길이로 계산해 볼 다른 계산기 */
  compare?: { label: string; path: string }[];
};

const TYPE_OPTIONS: { value: InstallType; label: string }[] = [
  { value: "straight", label: "ㅡ자 간접박스" },
  { value: "L", label: "ㄱ자 간접박스" },
  { value: "square", label: "ㅁ자 간접박스 (우물천장)" },
];

/** 한 변 최대 길이 (조합 수가 너무 많아지지 않도록) */
const MAX_LEN = 30000;

const isType = (v: string | null): v is InstallType => !!v && v in INSTALL_TYPES;

type Evaluated = { errors: (string | null)[]; result: CalcResult | null };

function evaluate(product: TubeProduct, type: InstallType | null, inputs: string[]): Evaluated {
  if (!type) return { errors: [], result: null };
  const shortest = Math.min(...product.sizes.map((s) => s.length));
  const nums = inputs.map(parseLengthInput);
  const errors = nums.map((n) => {
    if (isNaN(n) || n <= 0) return "길이를 입력해주세요";
    if (n > MAX_LEN) return `한 변은 ${num(MAX_LEN)}mm까지 계산할 수 있어요`;
    if (n < shortest) return `가장 짧은 등기구가 ${num(shortest)}mm라서 그보다 길어야 해요`;
    return null;
  });
  if (errors.some(Boolean)) return { errors, result: null };
  return { errors, result: calculate(product, type, nums) };
}

const keyOf = (type: InstallType | null, inputs: string[]) => `${type ?? ""}|${inputs.join("|")}`;

function TubeCalculatorInner({ title, product, intro, cafe24, addons, compare, fromUrl }: Props & { fromUrl: boolean }) {
  // 주소창 쿼리(?type=L&len=2800,1500&pick=0,2)에서 처음 값을 읽는다
  const [initial] = useState(() => {
    const q = fromUrl ? readParams() : new URLSearchParams();
    const t = q.get("type");
    const type = isType(t) ? t : null;
    const inputs = type ? splitLengths(q.get("len"), INSTALL_TYPES[type].sides.length, formatLengthInput) : [];
    const picks = (q.get("pick") ?? "").split(",").map((v) => Number(v) || 0);
    const ok = !!evaluate(product, type, inputs).result?.ok;
    return { type, inputs, picks, ok };
  });

  const [type, setType] = useState<InstallType | null>(initial.type);
  const [inputs, setInputs] = useState<string[]>(initial.inputs);
  const [touched, setTouched] = useState<boolean[]>([]);
  const [submitted, setSubmitted] = useState(initial.ok);
  const [wantOpen, setWantOpen] = useState(initial.ok);

  const [debouncedKey, flush] = useDebounced(keyOf(type, inputs));
  const { errors, result } = useMemo(() => {
    const [t, ...rest] = debouncedKey.split("|");
    return evaluate(product, isType(t) ? t : null, rest);
  }, [product, debouncedKey]);
  const lists: ComboList[] = result?.ok ? result.lists : [];

  // 변별 선택 조합 (입력이 바뀌면 다시 최저가부터)
  const [sel, setSel] = useState({ key: keyOf(initial.type, initial.inputs), picks: initial.picks });
  const picks = lists.map((l, i) => {
    const p = sel.key === debouncedKey ? (sel.picks[i] ?? 0) : 0;
    return p < l.combos.length ? p : 0;
  });
  const setPick = (side: number, idx: number) =>
    setSel({ key: debouncedKey, picks: lists.map((_, i) => (i === side ? idx : picks[i])) });

  // (React Compiler가 알아서 메모이즈하므로 직접 useMemo 하지 않는다)
  const model = type && lists.length ? tubeView(product, type, lists, picks) : null;
  const cartLines = lists.length
    ? countsToCartLines(product, sumCounts(product, lists.map((l, i) => comboToCounts(product, l.combos[picks[i]]))))
    : [];

  // 입력값 → 주소창 (새로고침·공유·다른 계산기로 넘기기)
  const lenParam = joinLengths(inputs);
  const pickParam = picks.some((p) => p > 0) ? picks.join(",") : undefined;
  useUrlSync(fromUrl, type ? { type, len: lenParam, pick: pickParam } : {});

  const chooseType = (t: InstallType) => {
    // 바꿔도 이미 입력한 길이는 앞에서부터 그대로 둔다
    setInputs((prev) => INSTALL_TYPES[t].sides.map((_, i) => prev[i] ?? ""));
    setType(t);
    setTouched([]);
    setSubmitted(false);
    setWantOpen(false);
  };

  const openResult = () => {
    flush();
    setSubmitted(true);
    const now = evaluate(product, type, inputs);
    if (now.result?.ok) setWantOpen(true);
    else {
      const first = now.errors.findIndex(Boolean);
      if (first >= 0) document.getElementById(`len-${first}`)?.focus();
    }
  };

  const reset = () => {
    setInputs((prev) => prev.map(() => ""));
    setTouched([]);
    setSubmitted(false);
    setWantOpen(false);
    document.getElementById("len-0")?.focus();
  };

  const sheetOpen = wantOpen && !!model;
  const typeLabel = TYPE_OPTIONS.find((o) => o.value === type)?.label;

  return (
    <div className={`page calc-page ${type ? "has-sticky" : ""}`}>
      <PageHead title={title} />

      <MethodPicker
        label="설치 타입"
        title="설치 타입 선택"
        desc="먼저 설치 타입을 선택해주세요."
        options={TYPE_OPTIONS}
        value={type}
        onChange={chooseType}
        intro={
          intro.kind === "youtube" ? (
            <div className="media yt-embed">
              <iframe
                src={`https://www.youtube.com/embed/${intro.videoId}?enablejsapi=1`}
                title="YouTube video player"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={intro.src} alt={intro.alt} />
            </div>
          )
        }
      />

      {type && (
        <section className="card step-in">
          <h2 className="section-title">설치할 공간의 길이를 입력해주세요</h2>
          <p className="section-desc">입력하면 아래에서 금액이 바로 계산돼요.</p>
          <div className="fields">
            {INSTALL_TYPES[type].sides.map((side, i) => (
              <LengthField
                key={side.id}
                id={`len-${i}`}
                label={type === "straight" ? "전체 길이" : `${side.label}변 길이`}
                value={inputs[i] ?? ""}
                onChange={(v) => {
                  setInputs((prev) => prev.map((p, j) => (j === i ? v : p)));
                  setWantOpen(false);
                }}
                onBlur={() => setTouched((t) => Object.assign([...t], { [i]: !!inputs[i] }))}
                onEnter={openResult}
                error={(touched[i] || submitted) && debouncedKey === keyOf(type, inputs) ? errors[i] : null}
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

      {type && (
        <StickyTotal
          total={model?.total ?? null}
          summary={model?.summary}
          message="길이를 입력하면 바로 계산돼요"
          onOpen={openResult}
        />
      )}

      <ResultSheet
        open={sheetOpen}
        onClose={() => setWantOpen(false)}
        purchase={{ lines: cartLines, map: cafe24, addons, colorDesc: COLOR_DESC_6500 }}
        shareText={model ? `${title} · ${typeLabel} · ${won(model.total)}` : undefined}
      >
        {model && type && (
          <ResultView
            model={model}
            compare={compare?.map((c) => ({ label: c.label, href: hrefWith(c.path, { type, len: lenParam }) }))}
          >
            {lists.map((l, i) => (
              <ComboSide
                key={l.sideId}
                product={product}
                title={sideTitle(type, i)}
                list={l}
                pick={picks[i]}
                onPick={(idx) => setPick(i, idx)}
              />
            ))}
          </ResultView>
        )}
      </ResultSheet>
    </div>
  );
}

/** 한 변의 조합: 설치 모습 + 선택 조합 + "다른 조합 보기" (모달 없이 그 자리에서 펼침) */
function ComboSide({
  product,
  title,
  list,
  pick,
  onPick,
}: {
  product: TubeProduct;
  title: string;
  list: ComboList;
  pick: number;
  onPick: (idx: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const tags = comboTags(list.combos);
  const combo = list.combos[pick];
  const space = sideSpace(list);
  const others = list.combos.length - 1;

  return (
    <section className="card result-section combo-side">
      <div className="combo-side-head">
        <h3>
          {title} <span className="combo-side-len">{mm(space)}</span>
        </h3>
        <strong>{won(comboPrice(product, combo))}</strong>
      </div>

      <LengthBar compact bar={comboBar(product, title, space, combo)} />

      <div className="combo-current">
        <ComboTags tags={tags[pick]} />
        <div className="combo-text">{comboText(product, combo)}</div>
        <div className="combo-meta">
          남는 길이 <strong>{mm(combo.remaining)}</strong>
          {combo.remaining >= DIRECT_WIRE_MIN ? (
            <span className="combo-ok">✓ 전원선 직접 연결 가능</span>
          ) : (
            <span className="combo-no">커넥터 분리 연결</span>
          )}
        </div>
      </div>

      {others > 0 && (
        <button type="button" className="combo-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? "접기" : `다른 조합 보기 (${others}개)`}
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d={open ? "m5 12 5-5 5 5" : "m5 8 5 5 5-5"} />
          </svg>
        </button>
      )}

      {open && (
        <div className="combo-options" role="radiogroup" aria-label={`${title} 조합`}>
          {list.combos.map((c, idx) => (
            <button
              key={idx}
              type="button"
              role="radio"
              aria-checked={idx === pick}
              className={`combo-option ${idx === pick ? "active" : ""}`}
              onClick={() => {
                onPick(idx);
                setOpen(false);
              }}
            >
              <span className="combo-option-main">
                <ComboTags tags={tags[idx]} />
                <span className="combo-text">{comboText(product, c)}</span>
                <span className="combo-option-rem">
                  남는 길이 {mm(c.remaining)}
                  {c.remaining >= DIRECT_WIRE_MIN && <span className="combo-ok">✓ 직접 연결</span>}
                </span>
              </span>
              <span className="combo-option-price">{won(comboPrice(product, c))}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function ComboTags({ tags }: { tags: string[] }) {
  if (!tags.length) return null;
  return (
    <span className="combo-tags">
      {tags.map((t) => (
        <span key={t} className="combo-tag">
          {t}
        </span>
      ))}
    </span>
  );
}

/**
 * 링크로 새로 들어올 때마다 처음 화면부터 시작하고, 주소에 입력값이 있으면 그 값으로 채운다.
 * (브라우저 뒤로/앞으로 가기에서는 입력하던 상태가 유지된다)
 */
export default function TubeCalculator(props: Props) {
  const { key, hydrated } = useCalcKey();
  return <TubeCalculatorInner key={key} {...props} fromUrl={hydrated} />;
}
