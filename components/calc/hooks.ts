"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { writeParams, type Params } from "@/lib/urlState";

const noopSubscribe = () => () => {};

/**
 * 계산기 본체를 다시 만들 key.
 * - 링크로 새로 들어올 때마다(bfcacheId 변경) 처음부터 시작한다
 *   (cacheComponents 사용 시 Next.js가 떠난 페이지의 상태를 보존하므로)
 * - 서버 렌더 → 브라우저 첫 렌더가 끝나면 한 번 더 만들어 주소창 쿼리(?len=...)로 입력값을 채운다
 *   (서버는 주소 쿼리를 모르므로 처음에는 빈 화면과 같게 그린다)
 */
export function useCalcKey(): { key: string; hydrated: boolean } {
  const { bfcacheId } = useRouter();
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  return { key: `${bfcacheId}:${hydrated ? "c" : "s"}`, hydrated };
}

/**
 * 입력이 멈추고 ms 뒤에 값이 따라온다 (입력 중 계산을 줄이기 위해).
 * flush() 를 부르면 바로 맞춘다 (Enter·결과 보기).
 */
export function useDebounced<T>(value: T, ms = 250): [T, () => void] {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return [debounced, () => setDebounced(value)];
}

/**
 * 입력값을 주소창 쿼리에 맞춘다 (입력이 멈추고 300ms 뒤, 기록은 쌓지 않음).
 * enabled=false(서버 렌더와 맞추는 첫 렌더)에서는 주소를 건드리지 않는다.
 */
export function useUrlSync(enabled: boolean, params: Params) {
  const key = JSON.stringify(params);
  useEffect(() => {
    if (!enabled) return;
    const t = setTimeout(() => writeParams(JSON.parse(key)), 300);
    return () => clearTimeout(t);
  }, [enabled, key]);
}
