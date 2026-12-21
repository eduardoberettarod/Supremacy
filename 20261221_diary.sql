-- =====================================================================
-- Supremacy · Diário · SQL completo
-- Execute manualmente no Supabase SQL Editor. É idempotente (pode rodar de novo).
--
-- Cria:
--   public.diary_entries           -> entradas diárias (linha do tempo e pesquisa)
--   public.diary_tags              -> tags personalizadas
--   public.diary_entry_tags        -> vínculo N:N entre entradas e tags
--   public.diary_collection_items  -> "Minha coleção"
--   bucket privado diary-collection + políticas em storage.objects
--
-- O humor NÃO tem tabela: fica só no aparelho (AsyncStorage).
-- =====================================================================

-- 1. Entradas ----------------------------------------------------------
create table if not exists public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default '' check (char_length(title) <= 200),
  content text not null default '',
  entry_date date not null default current_date, -- o app envia a data local
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- busca textual em português (tela de pesquisa)
  search_vector tsvector generated always as
    (to_tsvector('portuguese'::regconfig, title || ' ' || content)) stored,
  constraint diary_entries_not_empty check (btrim(title) <> '' or btrim(content) <> ''),
  constraint diary_entries_id_user_key unique (id, user_id)
);

-- 2. Tags --------------------------------------------------------------
create table if not exists public.diary_tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint diary_tags_id_user_key unique (id, user_id)
);

-- "Viagem" e "viagem " são a mesma tag para o mesmo usuário
create unique index if not exists diary_tags_user_name_uidx
  on public.diary_tags (user_id, lower(btrim(name)));

-- 3. Entradas x tags ---------------------------------------------------
-- As chaves compostas (id, user_id) impedem ligar a entrada de um usuário à tag de outro.
create table if not exists public.diary_entry_tags (
  entry_id uuid not null,
  tag_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (entry_id, tag_id),
  foreign key (entry_id, user_id) references public.diary_entries (id, user_id) on delete cascade,
  foreign key (tag_id, user_id) references public.diary_tags (id, user_id) on delete cascade
);

-- 4. Minha coleção -----------------------------------------------------
create table if not exists public.diary_collection_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  category text not null check (category in ('movie', 'series', 'anime', 'game')),
  cover_path text, -- caminho no bucket: <user_id>/<item_id>/<arquivo>
  rating numeric(3,1) check (rating between 0 and 10),
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint diary_collection_cover_owner
    check (cover_path is null or starts_with(cover_path, user_id::text || '/'))
);

-- 5. Índices -----------------------------------------------------------
create index if not exists diary_entries_user_date_idx
  on public.diary_entries (user_id, entry_date desc, created_at desc);
create index if not exists diary_entries_search_idx
  on public.diary_entries using gin (search_vector);
create index if not exists diary_entry_tags_tag_idx
  on public.diary_entry_tags (tag_id);
create index if not exists diary_entry_tags_user_idx
  on public.diary_entry_tags (user_id);
create index if not exists diary_collection_user_category_idx
  on public.diary_collection_items (user_id, category, created_at desc);

-- 6. updated_at --------------------------------------------------------
create or replace function public.diary_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists diary_entries_touch_updated_at on public.diary_entries;
create trigger diary_entries_touch_updated_at
  before update on public.diary_entries
  for each row execute function public.diary_touch_updated_at();

drop trigger if exists diary_tags_touch_updated_at on public.diary_tags;
create trigger diary_tags_touch_updated_at
  before update on public.diary_tags
  for each row execute function public.diary_touch_updated_at();

drop trigger if exists diary_collection_touch_updated_at on public.diary_collection_items;
create trigger diary_collection_touch_updated_at
  before update on public.diary_collection_items
  for each row execute function public.diary_touch_updated_at();

-- 7. RLS e permissões --------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['diary_entries', 'diary_tags', 'diary_entry_tags', 'diary_collection_items']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_owner_all', t);
    execute format(
      'create policy %I on public.%I for all to authenticated
         using (user_id = (select auth.uid()))
         with check (user_id = (select auth.uid()))', t || '_owner_all', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- 8. Storage: capas da coleção ------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('diary-collection', 'diary-collection', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/gif'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Cada usuário só enxerga e altera a própria pasta.
drop policy if exists diary_covers_select on storage.objects;
create policy diary_covers_select on storage.objects for select to authenticated
  using (bucket_id = 'diary-collection' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists diary_covers_insert on storage.objects;
create policy diary_covers_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'diary-collection' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists diary_covers_update on storage.objects;
create policy diary_covers_update on storage.objects for update to authenticated
  using (bucket_id = 'diary-collection' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'diary-collection' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists diary_covers_delete on storage.objects;
create policy diary_covers_delete on storage.objects for delete to authenticated
  using (bucket_id = 'diary-collection' and (storage.foldername(name))[1] = (select auth.uid())::text);
