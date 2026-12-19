-- =====================================================================
-- Supremacy · Movimentações · SQL complementar
-- Execute manualmente no Supabase SQL Editor. É idempotente (pode rodar de novo).
-- Rode DEPOIS de 20261218_recurring_expenses.sql (a função de pagamento recorrente já existe lá).
--
-- O que já existe e É REUTILIZADO (nada é recriado):
--   public.financial_transactions  -> as movimentações (receita/despesa)
--   public.financial_accounts      -> conta usada pela movimentação (exigida pelo schema)
--   public.financial_categories    -> categorias
--   public.recurring_expense_occurrences.transaction_id -> liga o pagamento recorrente à movimentação
--
-- O que FALTA e é acrescentado aqui:
--   1. RLS em financial_accounts e financial_transactions (políticas por auth.uid())
--   2. Índices para a listagem (por usuário e data)
--   3. Trigger de updated_at
--   4. Função ensure_default_account (cria a conta "Carteira" uma única vez, sem corrida)
--
-- ATENÇÃO: se já existirem outras políticas nessas tabelas, elas continuam valendo (políticas
-- permissivas se somam por OU). Uma antiga com using (true) anularia as abaixo: confira em
-- Authentication > Policies antes de confiar na isolação entre usuários.
-- =====================================================================

-- 1. RLS ---------------------------------------------------------------------
alter table public.financial_accounts enable row level security;
alter table public.financial_transactions enable row level security;

drop policy if exists financial_accounts_owner_all on public.financial_accounts;
create policy financial_accounts_owner_all on public.financial_accounts
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists financial_transactions_owner_all on public.financial_transactions;
create policy financial_transactions_owner_all on public.financial_transactions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 2. Índices -------------------------------------------------------------------
create index if not exists financial_transactions_user_date_idx
  on public.financial_transactions (user_id, transaction_date desc, created_at desc);

create index if not exists financial_transactions_category_idx
  on public.financial_transactions (category_id);

create index if not exists financial_accounts_user_idx
  on public.financial_accounts (user_id, is_active, created_at);

-- Pagamentos recorrentes ainda sem movimentação (usado na sincronização do app).
create index if not exists recurring_occurrences_unlinked_idx
  on public.recurring_expense_occurrences (user_id)
  where transaction_id is null and status = 'paid';

-- 3. updated_at ----------------------------------------------------------------
create or replace function public.transactions_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists financial_transactions_touch_updated_at on public.financial_transactions;
create trigger financial_transactions_touch_updated_at
  before update on public.financial_transactions
  for each row execute function public.transactions_touch_updated_at();

-- 4. Conta padrão ----------------------------------------------------------------
-- financial_transactions exige account_id e o app ainda não tem tela de contas. Esta função
-- devolve a conta ativa mais antiga do usuário ou cria a "Carteira" (dinheiro). O lock por
-- usuário impede que duas chamadas simultâneas criem duas carteiras.
create or replace function public.ensure_default_account()
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_account_id uuid;
begin
  if v_uid is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('default_account:' || v_uid::text, 0));

  select id into v_account_id
  from public.financial_accounts
  where user_id = v_uid and is_active
  order by created_at
  limit 1;

  if v_account_id is null then
    insert into public.financial_accounts (user_id, name, account_type)
    values (v_uid, 'Carteira', 'cash')
    returning id into v_account_id;
  end if;

  return v_account_id;
end;
$$;

revoke all on function public.ensure_default_account() from public, anon;
grant execute on function public.ensure_default_account() to authenticated;
