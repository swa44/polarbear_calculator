-- 남영 디밍 T5를 /t5 → /t5dim 으로 옮기고, /t5 는 일반 남영 T5 로 쓴다
-- 1) 디밍 T5 품목(t5-namyoung-*, 연결잭 포함)의 소속 계산기를 t5dim 으로 (sku·단가·카페24 매핑은 그대로)
update public.calculator_products
set calculator = 't5dim'
where calculator = 't5'
  and sku like 't5-namyoung-%'
  and sku not like 't5-namyoung-basic-%';

-- 2) 일반 남영 T5 (300mm 는 주광색만 3,800원, 나머지 색온도 4,800원)
insert into public.calculator_products (sku, calculator, name, price, sort_order) values
  ('t5-namyoung-basic-1200',      't5', '남영 T5 1200', 6700, 0),
  ('t5-namyoung-basic-900',       't5', '남영 T5 900', 6200, 1),
  ('t5-namyoung-basic-600',       't5', '남영 T5 600', 5800, 2),
  ('t5-namyoung-basic-400',       't5', '남영 T5 400', 6100, 3),
  ('t5-namyoung-basic-300',       't5', '남영 T5 300', 4800, 4),
  ('t5-namyoung-basic-300-6500k', 't5', '남영 T5 300 주광색', 3800, 4),
  -- 부속 (디밍 T5 부속 상품 291과 같음, 단가는 sync-cafe24.mjs 가 카페24에서 가져옴. 0원이면 화면에 안 보임)
  ('t5-namyoung-basic-jack-30',     't5', '남영 T5 양방향 연결잭 30cm', 0, 10),
  ('t5-namyoung-basic-jack-60',     't5', '남영 T5 양방향 연결잭 60cm', 0, 11),
  ('t5-namyoung-basic-jack-120',    't5', '남영 T5 양방향 연결잭 1.2M', 0, 12),
  ('t5-namyoung-basic-cord-150',    't5', '남영 T5 전원코드 1.5M', 0, 20),
  ('t5-namyoung-basic-cord-300',    't5', '남영 T5 전원코드 3M', 0, 21),
  ('t5-namyoung-basic-cord-150-sw', 't5', '남영 T5 전원코드 1.5M (중간스위치)', 0, 22),
  ('t5-namyoung-basic-cord-300-sw', 't5', '남영 T5 전원코드 3M (중간스위치)', 0, 23)
on conflict (sku) do nothing;
