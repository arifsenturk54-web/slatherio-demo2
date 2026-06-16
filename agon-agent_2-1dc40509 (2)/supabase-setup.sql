-- ============================================================================
-- NeonSerpent — Supabase Veritabanı Kurulum Scripti
-- ----------------------------------------------------------------------------
-- KULLANIM:
--   1) Supabase panelinize girin → SQL Editor
--   2) Bu dosyanın TAMAMINI yapıştırın → "Run" deyin
--   3) Tüm tablolar, ayarlar ve market ürünleri otomatik oluşturulur
--
-- NOT: Sunucu "service_role" anahtarı kullandığı için RLS'i bypass eder;
--      yine de güvenlik için RLS açık tutulur ve istemci sadece kendi
--      verisini okuyabilir.
-- ============================================================================

-- ---- TABLOLAR --------------------------------------------------------------

create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        text,
  username     text,
  balance_coin numeric not null default 1000,
  balance_real numeric not null default 0,
  active_skin  text default 'default',
  is_admin     boolean default false,
  is_banned    boolean default false,
  cheat_flags  integer default 0,
  created_at   timestamptz default now()
);

create table if not exists public.user_details (
  id            uuid primary key references auth.users(id) on delete cascade,
  full_name     text,
  phone         text,
  country       text,
  city          text,
  date_of_birth text,
  created_at    timestamptz default now()
);

create table if not exists public.transactions (
  id          serial primary key,
  user_id     uuid not null,
  type        text,
  amount_coin numeric default 0,
  amount_real numeric default 0,
  note        text,
  created_at  timestamptz default now()
);

create table if not exists public.market_items (
  id          serial primary key,
  item_key    text not null unique,
  name        text,
  description text,
  price_coin  integer default 0,
  color       text,
  color2      text,
  pattern     text default 'solid',
  rarity      text default 'common',
  active      boolean default true,
  created_at  timestamptz default now()
);

create table if not exists public.inventory (
  id         serial primary key,
  user_id    uuid not null,
  item_key   text not null,
  created_at timestamptz default now()
);

create table if not exists public.game_sessions (
  id            serial primary key,
  user_id       uuid not null,
  entry_fee     integer default 0,
  status        text default 'active',
  food_eaten    integer default 0,
  reported_food integer default 0,
  coins_earned  integer default 0,
  duration_ms   bigint default 0,
  started_at    timestamptz default now(),
  ended_at      timestamptz
);

create table if not exists public.anticheat_logs (
  id            serial primary key,
  user_id       uuid not null,
  session_id    integer,
  reason        text,
  reported_food integer,
  accepted_food integer,
  duration_ms   bigint,
  created_at    timestamptz default now()
);

create table if not exists public.deposits (
  id           serial primary key,
  user_id      uuid not null,
  amount_usd   numeric default 0,
  currency     text,
  status       text default 'created',
  cp_txn_id    text,
  pay_address  text,
  pay_amount   text,
  checkout_url text,
  qrcode_url   text,
  meta         jsonb,
  created_at   timestamptz default now()
);

create table if not exists public.withdrawals (
  id           serial primary key,
  user_id      uuid not null,
  amount_usd   numeric default 0,
  currency     text,
  address      text,
  status       text default 'pending',
  txid         text,
  processed_at timestamptz,
  created_at   timestamptz default now()
);

create table if not exists public.settings (
  id    serial primary key,
  key   text not null unique,
  value text
);

-- ---- ROW LEVEL SECURITY ----------------------------------------------------
-- Sunucu service_role ile çalıştığı için RLS'i atlar. Aşağıdaki politikalar
-- doğrudan istemci erişimine karşı koruma sağlar.

alter table public.profiles       enable row level security;
alter table public.user_details   enable row level security;
alter table public.transactions   enable row level security;
alter table public.inventory      enable row level security;
alter table public.game_sessions  enable row level security;
alter table public.deposits       enable row level security;
alter table public.withdrawals    enable row level security;
alter table public.anticheat_logs enable row level security;
alter table public.market_items   enable row level security;
alter table public.settings       enable row level security;

-- Kullanıcı sadece kendi verisini okuyabilir
do $$
begin
  if not exists (select 1 from pg_policies where tablename='profiles' and policyname='own_profile') then
    create policy own_profile on public.profiles for select using (auth.uid() = id);
  end if;
  if not exists (select 1 from pg_policies where tablename='user_details' and policyname='own_details') then
    create policy own_details on public.user_details for select using (auth.uid() = id);
  end if;
  if not exists (select 1 from pg_policies where tablename='transactions' and policyname='own_tx') then
    create policy own_tx on public.transactions for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where tablename='inventory' and policyname='own_inv') then
    create policy own_inv on public.inventory for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where tablename='game_sessions' and policyname='own_sessions') then
    create policy own_sessions on public.game_sessions for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where tablename='deposits' and policyname='own_deposits') then
    create policy own_deposits on public.deposits for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where tablename='withdrawals' and policyname='own_withdrawals') then
    create policy own_withdrawals on public.withdrawals for select using (auth.uid() = user_id);
  end if;
  -- Market herkese açık okunur
  if not exists (select 1 from pg_policies where tablename='market_items' and policyname='market_public') then
    create policy market_public on public.market_items for select using (true);
  end if;
end $$;

-- ---- VARSAYILAN AYARLAR ----------------------------------------------------
insert into public.settings (key, value) values
  ('entry_fee_coin', '100'),
  ('coin_per_food', '5'),
  ('coin_per_usd', '1000'),
  ('min_convert_coin', '5000'),
  ('min_real_to_coin_usd', '1'),
  ('min_withdraw_usd', '10'),
  ('max_food_per_second', '12'),
  ('max_food_per_session', '5000'),
  ('boost_food_cost_per_sec', '4'),
  ('bot_aggression', '0.5'),
  ('bot_count', '8'),
  ('cp_public_key', ''),
  ('cp_private_key', ''),
  ('cp_merchant_id', ''),
  ('cp_ipn_secret', ''),
  ('cp_merchant_email', '')
on conflict (key) do nothing;

-- ---- MARKET ÜRÜNLERİ (KOSTÜMLER) -------------------------------------------
insert into public.market_items (item_key, name, description, price_coin, color, color2, pattern, rarity, active) values
  ('emerald_glow',   'Zümrüt Parıltısı', 'Klasik yeşilin parlak versiyonu.',           2000,  '#39ff8a', '#0fae5e', 'solid', 'common',    true),
  ('cyan_pulse',     'Siyan Nabız',      'Elektrik mavisi tonlarıyla hız.',            3500,  '#2de2e6', '#1577a0', 'solid', 'rare',      true),
  ('magma_serpent',  'Magma Yılanı',     'Lavdan doğmuş ateşli kırmızı-turuncu.',      5000,  '#ff7b3f', '#c41e1e', 'solid', 'rare',      true),
  ('neon_pink',      'Neon Fuşya',       'Gece kulübü vibeli parlak pembe.',           4500,  '#ff2e97', '#a01060', 'solid', 'rare',      true),
  ('void_purple',    'Boşluk Moru',      'Derin uzayın mor karanlığı.',                9000,  '#a06bff', '#4b1f9e', 'solid', 'epic',      true),
  ('shadow_phantom', 'Gölge Hayalet',    'Karanlıkta kaybolan kömür siyahı.',          7000,  '#4a4a5a', '#1a1a22', 'solid', 'epic',      true),
  ('gold_emperor',   'Altın İmparator',  'Sadece şampiyonlara yakışan altın.',        15000,  '#ffd23f', '#b8860b', 'solid', 'legendary', true),
  ('frost_wyrm',     'Buz Ejderi',       'Buz mavisi pullarla kaplı efsane.',         18000,  '#a8f0ff', '#2b8fb5', 'solid', 'legendary', true),
  ('rainbow_prism',  'Gökkuşağı Prizma', 'Sürekli renk değiştiren çok renkli deri.',  22000,  '#ff5fa2', '#5fd0ff', 'solid', 'legendary', true)
on conflict (item_key) do nothing;

-- ---- YENİ KULLANICI İÇİN OTOMATİK PROFİL (opsiyonel ama önerilir) ----------
-- Kullanıcı kayıt olduğunda otomatik profil satırı oluşturur.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, username, balance_coin, balance_real, active_skin)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    1000, 0, 'default'
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- KURULUM TAMAMLANDI ✅
-- Bir admin kullanıcı yapmak için (kendi e-postanızla):
--   update public.profiles set is_admin = true where email = 'sizin@email.com';
-- ============================================================================
