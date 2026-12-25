create table public.standings (
  id uuid primary key default auth.uid(),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.standings enable row level security;
grant select on public.standings to anon, authenticated;
grant insert, update on public.standings to authenticated;
create policy "anyone can read" on public.standings for select using (true);
create policy "owner inserts" on public.standings for insert to authenticated with check (id = auth.uid());
create policy "owner updates" on public.standings for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
