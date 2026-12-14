-- 남영 T5(일반) 전원코드 다시 추가 (카페24 부속 상품 291에 전원코드 옵션 4종 추가됨)
-- 단가는 sync-cafe24.mjs 가 카페24에서 가져옴
insert into public.calculator_products (sku, calculator, name, price, sort_order) values
  ('t5-namyoung-basic-cord-150',    't5', '남영 T5 전원코드 1.5M', 0, 20),
  ('t5-namyoung-basic-cord-300',    't5', '남영 T5 전원코드 3M', 0, 21),
  ('t5-namyoung-basic-cord-150-sw', 't5', '남영 T5 전원코드 1.5M (중간스위치)', 0, 22),
  ('t5-namyoung-basic-cord-300-sw', 't5', '남영 T5 전원코드 3M (중간스위치)', 0, 23)
on conflict (sku) do nothing;
