create type public.app_role as enum ('admin', 'student');

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null default '',
  created_at timestamptz not null default now()
);
grant select on public.cards to authenticated;
grant all on public.cards to service_role;
alter table public.cards enable row level security;

create table public.discounts (
  id uuid primary key default gen_random_uuid(),
  business_name text not null,
  category text not null check (category in ('Food', 'Clothing', 'Tech', 'Entertainment', 'Transit', 'Services')),
  discount_text text not null,
  card_id uuid not null references public.cards(id) on delete cascade,
  conditions text not null default '',
  address text not null,
  lat double precision not null,
  lng double precision not null,
  last_checked date not null default current_date,
  active boolean not null default true,
  sample_data boolean not null default false,
  created_at timestamptz not null default now()
);
grant select on public.discounts to authenticated;
grant insert, update, delete on public.discounts to authenticated;
grant all on public.discounts to service_role;
alter table public.discounts enable row level security;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create table public.user_cards (
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  card_id uuid not null references public.cards(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, card_id)
);
grant select, insert, delete on public.user_cards to authenticated;
grant all on public.user_cards to service_role;
alter table public.user_cards enable row level security;

create table public.favourites (
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  discount_id uuid not null references public.discounts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, discount_id)
);
grant select, insert, delete on public.favourites to authenticated;
grant all on public.favourites to service_role;
alter table public.favourites enable row level security;

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  discount_id uuid not null references public.discounts(id) on delete cascade,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);
grant select, insert on public.reports to authenticated;
grant update on public.reports to authenticated;
grant all on public.reports to service_role;
alter table public.reports enable row level security;

create index discounts_card_id_idx on public.discounts(card_id);
create index discounts_active_category_idx on public.discounts(active, category);
create index user_cards_card_id_idx on public.user_cards(card_id);
create index favourites_discount_id_idx on public.favourites(discount_id);
create index favourites_user_created_idx on public.favourites(user_id, created_at desc);
create index reports_user_created_idx on public.reports(user_id, created_at desc);
create index reports_discount_id_idx on public.reports(discount_id);
create index reports_status_created_idx on public.reports(status, created_at desc);
create index user_roles_user_id_idx on public.user_roles(user_id);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, coalesce(trim(new.raw_user_meta_data ->> 'display_name'), ''));
  insert into public.user_roles (user_id, role) values (new.id, 'student');
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create policy "Students can read cards" on public.cards
  for select to authenticated using (true);

create policy "Students read active discounts and admins read all" on public.discounts
  for select to authenticated
  using (active or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins add discounts" on public.discounts
  for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit discounts" on public.discounts
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete discounts" on public.discounts
  for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Users read own profile and admins read profiles" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = user_id or (select public.has_role((select auth.uid()), 'admin')));
create policy "Users update own display name" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Users read own roles and admins read roles" on public.user_roles
  for select to authenticated
  using ((select auth.uid()) = user_id or (select public.has_role((select auth.uid()), 'admin')));

create policy "Users read own cards" on public.user_cards
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add own cards" on public.user_cards
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users remove own cards" on public.user_cards
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users read own favourites" on public.favourites
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add own favourites" on public.favourites
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users remove own favourites" on public.favourites
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users read own reports and admins read all" on public.reports
  for select to authenticated
  using ((select auth.uid()) = user_id or (select public.has_role((select auth.uid()), 'admin')));
create policy "Users create own reports" on public.reports
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Admins update reports" on public.reports
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

insert into public.cards (name, description) values
  ('SPC', 'Student Price Card partner savings'),
  ('ISIC', 'International Student Identity Card offers'),
  ('NSCC Student ID', 'Discounts available with your NSCC student card'),
  ('Amazon Prime Student', 'Offers included with Prime Student membership'),
  ('UNiDAYS', 'Verified student offers through UNiDAYS');

with seed(business_name, category, discount_text, card_name, conditions, address, lat, lng, last_checked, created_at) as (
  values
    ('The Wooden Monkey', 'Food', '15% off your food bill', 'NSCC Student ID', 'Dine in only. Show your valid student ID before ordering. Alcohol excluded.', '1707 Grafton St, Halifax, NS', 44.6448, -63.5736, '2026-12-10'::date, '2026-12-08T10:00:00Z'::timestamptz),
    ('Café Lara', 'Food', '10% off coffee and baked goods', 'SPC', 'Valid on regular-priced drinks and baked goods. One discount per visit.', '2345 Gottingen St, Halifax, NS', 44.6539, -63.5824, '2026-12-09'::date, '2026-12-06T10:00:00Z'::timestamptz),
    ('Good Robot Brewing Company', 'Food', '$2 off selected food items', 'ISIC', 'Valid Sunday to Thursday with a food purchase. Students under legal drinking age may order food only.', '2736 Robie St, Halifax, NS', 44.6505, -63.5948, '2026-12-08'::date, '2026-11-30T10:00:00Z'::timestamptz),
    ('Two If By Sea Café', 'Food', 'Free small coffee with a breakfast sandwich', 'SPC', 'Valid weekdays before 11 a.m. at the Dartmouth location.', '66 Ochterloney St, Dartmouth, NS', 44.6652, -63.5682, '2026-12-07'::date, '2026-12-04T10:00:00Z'::timestamptz),
    ('Pete''s Frootique & Fine Foods', 'Food', '5% off groceries on Tuesdays', 'NSCC Student ID', 'Excludes gift cards and sale items. Show student ID at checkout.', '1595 Bedford Hwy, Bedford, NS', 44.7286, -63.6574, '2026-12-05'::date, '2026-11-25T10:00:00Z'::timestamptz),
    ('Biscuit General Store', 'Clothing', '10% off regular-priced clothing', 'SPC', 'In-store purchases only. Cannot be combined with other promotions.', '5432 Doyle St, Halifax, NS', 44.6459, -63.5714, '2026-12-10'::date, '2026-12-09T10:00:00Z'::timestamptz),
    ('Makenew Curated Thrift', 'Clothing', '15% off one pre-loved item', 'NSCC Student ID', 'Valid once per month on regular-priced items.', '2469 Agricola St, Halifax, NS', 44.6562, -63.5941, '2026-12-06'::date, '2026-12-02T10:00:00Z'::timestamptz),
    ('H&M Mic Mac Mall', 'Clothing', '10% off full-price styles through UNiDAYS', 'UNiDAYS', 'Generate a current UNiDAYS code before checkout. Exclusions may apply.', '21 Micmac Blvd, Dartmouth, NS', 44.6865, -63.5567, '2026-12-04'::date, '2026-11-28T10:00:00Z'::timestamptz),
    ('The Loop at Mills', 'Clothing', '10% off Halifax apparel', 'SPC', 'Valid on regular-priced locally branded apparel and accessories.', '1583 Grafton St, Halifax, NS', 44.6452, -63.5731, '2026-12-03'::date, '2026-11-27T10:00:00Z'::timestamptz),
    ('Amazon Prime Student', 'Tech', 'Six-month Prime Student trial', 'Amazon Prime Student', 'New eligible Prime Student members only. Membership renews at the student rate unless cancelled.', 'Online · available to Halifax students', 44.6488, -63.5752, '2026-12-10'::date, '2026-12-07T10:00:00Z'::timestamptz),
    ('GameShift Halifax', 'Tech', '10% off pre-owned games', 'SPC', 'Valid on pre-owned games and accessories. Consoles excluded.', '5201 Duke St, Halifax, NS', 44.6475, -63.5727, '2026-12-08'::date, '2026-12-01T10:00:00Z'::timestamptz),
    ('Best Buy Dartmouth Crossing', 'Tech', 'Student pricing on selected accessories', 'ISIC', 'Selected items only. Ask an associate to confirm eligibility before purchase.', '45 Logiealmond Close, Dartmouth, NS', 44.7024, -63.6125, '2026-12-02'::date, '2026-11-26T10:00:00Z'::timestamptz),
    ('Neptune Theatre', 'Entertainment', '20% off selected student rush tickets', 'NSCC Student ID', 'Limited availability. Purchase in person with valid student ID; seating restrictions apply.', '1593 Argyle St, Halifax, NS', 44.6457, -63.5735, '2026-12-09'::date, '2026-12-08T10:00:00Z'::timestamptz),
    ('Cineplex Scotiabank Theatre', 'Entertainment', 'Discounted Tuesday movie admission', 'SPC', 'General admission only. Premium screenings and online fees are not included.', '190 Chain Lake Dr, Halifax, NS', 44.6511, -63.6739, '2026-12-05'::date, '2026-11-29T10:00:00Z'::timestamptz),
    ('The Board Room Game Café', 'Entertainment', 'Half-price game time before 5 p.m.', 'ISIC', 'Valid Monday to Thursday. Food and drink purchases are separate.', '1256 Barrington St, Halifax, NS', 44.6417, -63.5750, '2026-12-04'::date, '2026-12-03T10:00:00Z'::timestamptz),
    ('Halifax Transit', 'Transit', 'Student monthly pass savings', 'NSCC Student ID', 'Eligible students must carry valid student identification while using the pass.', '200 Ilsley Ave, Dartmouth, NS', 44.6952, -63.6065, '2026-12-07'::date, '2026-12-01T10:00:00Z'::timestamptz),
    ('Maritime Bus', 'Transit', '10% off selected intercity routes', 'ISIC', 'Book using the student fare option and present your ISIC when boarding.', '1161 Hollis St, Halifax, NS', 44.6386, -63.5708, '2026-12-01'::date, '2026-11-24T10:00:00Z'::timestamptz),
    ('Moksha Yoga Halifax', 'Services', '15% off a 10-class pass', 'NSCC Student ID', 'Valid for new and returning students. Pass expiry and studio terms apply.', '1515 Dresden Row, Halifax, NS', 44.6437, -63.5781, '2026-12-09'::date, '2026-12-05T10:00:00Z'::timestamptz),
    ('The Hair Loft', 'Services', '10% off weekday haircuts', 'SPC', 'Appointments Monday to Thursday only. Show your card before payment.', '5526 Young St, Halifax, NS', 44.6586, -63.6014, '2026-12-06'::date, '2026-11-30T10:00:00Z'::timestamptz),
    ('Dartmouth Sportsplex', 'Services', 'Student rate on monthly fitness memberships', 'NSCC Student ID', 'Valid on eligible monthly memberships. Registration and facility terms apply.', '110 Wyse Rd, Dartmouth, NS', 44.6719, -63.5683, '2026-12-03'::date, '2026-11-25T10:00:00Z'::timestamptz)
)
insert into public.discounts (business_name, category, discount_text, card_id, conditions, address, lat, lng, last_checked, active, sample_data, created_at)
select s.business_name, s.category, s.discount_text, c.id, s.conditions, s.address, s.lat, s.lng, s.last_checked, true, true, s.created_at
from seed s join public.cards c on c.name = s.card_name;