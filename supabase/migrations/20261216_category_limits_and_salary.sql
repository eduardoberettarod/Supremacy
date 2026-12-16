-- =========================================================
-- SUPREMACY | FINANCIAL MODULE
-- Teto orçamentário por valor fixo ou % do salário + salário mensal
-- Rode UMA vez no SQL Editor do Supabase, ANTES de abrir o app atualizado.
-- Depende de: public.set_updated_at() e public.financial_categories.
-- =========================================================

-- 1. SALÁRIO MENSAL DE REFERÊNCIA (uma linha por usuário)
--    Não é uma receita: serve só para calcular tetos em porcentagem.
create table if not exists public.financial_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  monthly_salary numeric(14,2) not null check (monthly_salary > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.financial_profiles enable row level security;

drop policy if exists "Users manage their own financial profile" on public.financial_profiles;
create policy "Users manage their own financial profile"
on public.financial_profiles
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop trigger if exists trg_financial_profiles_updated_at on public.financial_profiles;
create trigger trg_financial_profiles_updated_at
before update on public.financial_profiles
for each row execute function public.set_updated_at();


-- 2. TIPO DE TETO NAS CATEGORIAS
--    limit_enabled e monthly_limit já existem e continuam valendo:
--    monthly_limit é SEMPRE o teto em reais (para % do salário, é calculado pelo banco).
alter table public.financial_categories
  add column if not exists limit_type text not null default 'fixed',
  add column if not exists limit_percent numeric(5,2);

alter table public.financial_categories
  drop constraint if exists check_category_limit_type,
  add constraint check_category_limit_type
    check (limit_type in ('fixed', 'percent_of_salary')),
  drop constraint if exists check_category_limit_percent,
  add constraint check_category_limit_percent
    check (limit_percent is null or (limit_percent > 0 and limit_percent <= 100));


-- 3. REGRAS E CÁLCULO DO TETO (antes de inserir/atualizar uma categoria)
create or replace function public.sync_category_limit()
returns trigger
language plpgsql
as $$
declare
  salary numeric(14,2);
begin
  -- Receitas e tetos desativados: nenhum limite guardado
  if new.category_type = 'income' or not new.limit_enabled then
    new.limit_enabled := false;
    new.limit_type := 'fixed';
    new.monthly_limit := null;
    new.limit_percent := null;
    return new;
  end if;

  if new.limit_type = 'percent_of_salary' then
    if new.limit_percent is null then
      raise exception 'Informe o percentual do teto';
    end if;

    select monthly_salary into salary
    from public.financial_profiles
    where user_id = new.user_id;

    if salary is null then
      raise exception 'SALARY_REQUIRED';
    end if;

    new.monthly_limit := round(salary * new.limit_percent / 100, 2);

    if new.monthly_limit <= 0 then
      raise exception 'O teto calculado precisa ser maior que zero';
    end if;
  else
    new.limit_percent := null;

    if new.monthly_limit is null or new.monthly_limit <= 0 then
      raise exception 'Informe um valor maior que zero para o teto';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_sync_category_limit on public.financial_categories;
create trigger trg_sync_category_limit
before insert or update on public.financial_categories
for each row execute function public.sync_category_limit();


-- 4. SALÁRIO ALTEROU -> RECALCULA OS TETOS EM PORCENTAGEM
--    O update dispara o trigger acima, que refaz monthly_limit com o novo salário.
create or replace function public.recalculate_percent_limits()
returns trigger
language plpgsql
as $$
begin
  update public.financial_categories
  set updated_at = now()
  where user_id = new.user_id
    and limit_enabled
    and limit_type = 'percent_of_salary';

  return new;
end;
$$;

drop trigger if exists trg_recalculate_percent_limits on public.financial_profiles;
create trigger trg_recalculate_percent_limits
after insert or update of monthly_salary on public.financial_profiles
for each row execute function public.recalculate_percent_limits();
