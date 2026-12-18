-- =====================================================================
-- Supremacy · Despesas recorrentes · SQL complementar
-- Execute manualmente no Supabase SQL Editor. É idempotente (pode rodar de novo).
--
-- O que já existe e É REUTILIZADO (nada é recriado):
--   public.recurring_expenses            -> configuração da recorrência
--   public.recurring_expense_occurrences -> ocorrências já processadas (pagas)
--   public.financial_categories          -> categorias (o ícone fica no AsyncStorage)
--   public.financial_accounts / financial_transactions -> usados na integração futura
--
-- O que FALTA e é acrescentado aqui:
--   1. recurring_expenses.payment_method  (Boleto / Pix / Débito automático)
--   2. recurring_expenses.account_id passa a aceitar NULL
--   3. Unicidade (recurring_expense_id, due_date) nas ocorrências
--   4. Índices
--   5. Trigger de updated_at
--   6. RLS (habilitar + políticas por auth.uid())
--   7. Função pay_recurring_expense (pagamento atômico e sem duplicidade)
--   8. Índice único da marca `recurring:<ocorrência>` em financial_transactions
--   9. Função register_recurring_occurrence_transaction (movimentação ligada à ocorrência,
--      atômica e sem duplicidade mesmo com chamadas simultâneas)
--
-- ANTES de executar, rode 20261218_recurring_expenses_checks.sql (só SELECTs) e confira o
-- resultado: ele mostra RLS/políticas atuais, chaves estrangeiras compostas, duplicidades que
-- impediriam o índice único e se financial_transactions aceita o INSERT da função do item 9.
-- =====================================================================

-- 1. Forma de pagamento ------------------------------------------------
alter table public.recurring_expenses
  add column if not exists payment_method text not null default 'boleto';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'recurring_expenses_payment_method_check'
      and conrelid = 'public.recurring_expenses'::regclass
  ) then
    alter table public.recurring_expenses
      add constraint recurring_expenses_payment_method_check
      check (payment_method = any (array['boleto'::text, 'pix'::text, 'auto_debit'::text]));
  end if;
end $$;

-- 2. Conta opcional ------------------------------------------------------
-- O app não tem tela de contas e a recorrência não precisa de uma para existir.
-- A conta será escolhida quando o pagamento virar movimentação (financial_transactions
-- continua exigindo account_id).
alter table public.recurring_expenses
  alter column account_id drop not null;

-- 3. Uma ocorrência por vencimento --------------------------------------
-- Impede registrar duas vezes o mesmo vencimento da mesma despesa.
create unique index if not exists recurring_occurrences_expense_due_uidx
  on public.recurring_expense_occurrences (recurring_expense_id, due_date);

-- 4. Índices ---------------------------------------------------------------
create index if not exists recurring_expenses_user_due_idx
  on public.recurring_expenses (user_id, next_due_date);

create index if not exists recurring_expenses_category_idx
  on public.recurring_expenses (category_id);

create index if not exists recurring_occurrences_user_idx
  on public.recurring_expense_occurrences (user_id, recurring_expense_id);

-- 5. updated_at ----------------------------------------------------------------
create or replace function public.recurring_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists recurring_expenses_touch_updated_at on public.recurring_expenses;
create trigger recurring_expenses_touch_updated_at
  before update on public.recurring_expenses
  for each row execute function public.recurring_touch_updated_at();

drop trigger if exists recurring_occurrences_touch_updated_at on public.recurring_expense_occurrences;
create trigger recurring_occurrences_touch_updated_at
  before update on public.recurring_expense_occurrences
  for each row execute function public.recurring_touch_updated_at();

-- 6. RLS ---------------------------------------------------------------------
alter table public.recurring_expenses enable row level security;
alter table public.recurring_expense_occurrences enable row level security;

-- Políticas próprias (nomes fixos): recriadas a cada execução. Políticas que já existiam com
-- outros nomes NÃO são removidas e continuam valendo (políticas permissivas se somam por OU).
-- Por isso o script de conferência lista todas antes: uma antiga com using (true) anularia estas.
drop policy if exists recurring_expenses_owner_all on public.recurring_expenses;
create policy recurring_expenses_owner_all on public.recurring_expenses
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists recurring_occurrences_owner_all on public.recurring_expense_occurrences;
create policy recurring_occurrences_owner_all on public.recurring_expense_occurrences
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 7. Pagamento atômico -----------------------------------------------------
-- Registra a ocorrência como paga e avança next_due_date em uma única transação.
-- p_due_date precisa ser o vencimento atual da despesa: se outro aparelho (ou um
-- toque duplo) já pagou, a função falha com ALREADY_PROCESSED e nada é duplicado.
-- A próxima data (p_next_due_date) é calculada pelo app (regras de mês curto/dia 31).
-- SECURITY INVOKER: a RLS acima continua valendo.
create or replace function public.pay_recurring_expense(
  p_expense_id uuid,
  p_due_date date,
  p_next_due_date date,
  p_amount numeric,
  p_paid_at timestamptz default now()
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_expense public.recurring_expenses%rowtype;
  v_occurrence_id uuid;
  v_still_active boolean;
begin
  if v_uid is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'INVALID_AMOUNT';
  end if;
  if p_next_due_date is null or p_due_date is null or p_next_due_date <= p_due_date then
    raise exception 'INVALID_NEXT_DUE_DATE';
  end if;

  select * into v_expense
  from public.recurring_expenses
  where id = p_expense_id and user_id = v_uid
  for update;

  if not found then
    raise exception 'NOT_FOUND';
  end if;
  if not v_expense.is_active then
    raise exception 'NOT_ACTIVE';
  end if;
  if v_expense.next_due_date <> p_due_date then
    raise exception 'ALREADY_PROCESSED';
  end if;

  -- Se já existe ocorrência deste vencimento, ela é atualizada, EXCETO quando já está ligada a
  -- uma movimentação: valor e data pagos não mudam por baixo de uma movimentação existente.
  insert into public.recurring_expense_occurrences
    (user_id, recurring_expense_id, due_date, amount, status, paid_at)
  values
    (v_uid, p_expense_id, p_due_date, p_amount, 'paid', p_paid_at)
  on conflict (recurring_expense_id, due_date) do update
    set amount = excluded.amount,
        status = 'paid',
        paid_at = excluded.paid_at
    where public.recurring_expense_occurrences.transaction_id is null
  returning id into v_occurrence_id;

  if v_occurrence_id is null then
    select id into v_occurrence_id
    from public.recurring_expense_occurrences
    where recurring_expense_id = p_expense_id and due_date = p_due_date and user_id = v_uid;
  end if;

  -- Se a próxima data passa do término, a recorrência se encerra sozinha.
  v_still_active := not (v_expense.end_date is not null and p_next_due_date > v_expense.end_date);

  update public.recurring_expenses
  set next_due_date = p_next_due_date,
      is_active = v_still_active
  where id = p_expense_id and user_id = v_uid;

  return jsonb_build_object(
    'occurrence_id', v_occurrence_id,
    'next_due_date', p_next_due_date,
    'is_active', v_still_active
  );
end;
$$;

revoke all on function public.pay_recurring_expense(uuid, date, date, numeric, timestamptz) from public, anon;
grant execute on function public.pay_recurring_expense(uuid, date, date, numeric, timestamptz) to authenticated;

-- 8. Marca única da movimentação -------------------------------------------------
-- A movimentação de uma ocorrência leva `recurring:<id da ocorrência>` em notes (mesmo estilo
-- de `wishlist:<id>`). Este índice impede, no banco, duas movimentações com a mesma marca,
-- mesmo que alguém insira direto, fora da função do item 9. Só afeta notes que começam com
-- `recurring:`; todas as outras movimentações ficam como estão.
create unique index if not exists financial_transactions_recurring_marker_uidx
  on public.financial_transactions (user_id, notes)
  where notes like 'recurring:%';

-- 9. Movimentação ligada à ocorrência ---------------------------------------------
-- Cria a saída (expense) de uma ocorrência paga e grava o vínculo em transaction_id, tudo na
-- mesma transação. A linha da ocorrência fica travada (FOR UPDATE): uma segunda chamada
-- simultânea espera, enxerga o vínculo já gravado e devolve a mesma movimentação
-- (created = false). Uma ocorrência só tem uma coluna transaction_id e ela já é UNIQUE no
-- schema; o índice do item 8 cobre o lado da movimentação.
-- p_transaction_date: data local de quem pagou (o servidor está em UTC; o app envia a data
-- do aparelho). SECURITY INVOKER: a RLS de todas as tabelas envolvidas continua valendo.
create or replace function public.register_recurring_occurrence_transaction(
  p_occurrence_id uuid,
  p_account_id uuid,
  p_transaction_date date default current_date
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_occurrence public.recurring_expense_occurrences%rowtype;
  v_expense public.recurring_expenses%rowtype;
  v_marker text;
  v_transaction_id uuid;
  v_created boolean := false;
begin
  if v_uid is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  select * into v_occurrence
  from public.recurring_expense_occurrences
  where id = p_occurrence_id and user_id = v_uid
  for update;

  if not found then
    raise exception 'NOT_FOUND';
  end if;

  -- Já ligada (inclusive por uma chamada que acabou de terminar): nada a criar.
  if v_occurrence.transaction_id is not null then
    return jsonb_build_object('transaction_id', v_occurrence.transaction_id, 'created', false);
  end if;

  if v_occurrence.status <> 'paid' then
    raise exception 'NOT_PAID';
  end if;

  select * into v_expense
  from public.recurring_expenses
  where id = v_occurrence.recurring_expense_id and user_id = v_uid;

  if not found then
    raise exception 'EXPENSE_NOT_FOUND';
  end if;

  perform 1
  from public.financial_accounts
  where id = p_account_id and user_id = v_uid and is_active;

  if not found then
    raise exception 'ACCOUNT_NOT_FOUND';
  end if;

  v_marker := 'recurring:' || v_occurrence.id::text;

  -- Movimentação com a marca mas sem vínculo (resto de uma tentativa antiga): reaproveita.
  select id into v_transaction_id
  from public.financial_transactions
  where user_id = v_uid and notes = v_marker
  order by created_at
  limit 1;

  if v_transaction_id is null then
    insert into public.financial_transactions
      (user_id, account_id, category_id, transaction_type, description, amount,
       transaction_date, status, notes)
    values
      (v_uid, p_account_id, v_expense.category_id, 'expense', v_expense.name, v_occurrence.amount,
       coalesce(p_transaction_date, current_date), 'completed', v_marker)
    returning id into v_transaction_id;
    v_created := true;
  end if;

  update public.recurring_expense_occurrences
  set transaction_id = v_transaction_id
  where id = v_occurrence.id and user_id = v_uid;

  return jsonb_build_object('transaction_id', v_transaction_id, 'created', v_created);
end;
$$;

revoke all on function public.register_recurring_occurrence_transaction(uuid, uuid, date) from public, anon;
grant execute on function public.register_recurring_occurrence_transaction(uuid, uuid, date) to authenticated;
