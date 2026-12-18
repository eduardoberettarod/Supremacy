-- =====================================================================
-- Supremacy · Despesas recorrentes · CONFERÊNCIA ANTES DA MIGRATION
-- Somente SELECT: não altera nada. Rode no Supabase SQL Editor e envie/cole o resultado
-- de cada bloco. O schema enviado (dump) não mostra políticas RLS, índices únicos
-- compostos nem o comportamento ON DELETE; estes blocos mostram.
-- =====================================================================

-- 1. RLS ligado? (relrowsecurity = true) --------------------------------------------
-- Esperado após a migration: recurring_expenses e recurring_expense_occurrences = true.
-- financial_* devem estar true também (o app já grava nelas pelo cliente).
select c.relname as tabela, c.relrowsecurity as rls_ligado, c.relforcerowsecurity as rls_forcado
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('recurring_expenses', 'recurring_expense_occurrences',
                    'financial_transactions', 'financial_accounts', 'financial_categories')
order by c.relname;

-- 2. TODAS as políticas atuais nessas tabelas ---------------------------------------
-- Procure: using = true / sem filtro por user_id (anularia as políticas da migration, pois
-- políticas permissivas se somam por OU), e políticas de outro nome que já cubram o mesmo.
-- Em financial_transactions precisa existir INSERT/SELECT/UPDATE para o dono: a função
-- register_recurring_occurrence_transaction é SECURITY INVOKER e depende delas.
select tablename, policyname, permissive, roles, cmd, qual as using_expr, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('recurring_expenses', 'recurring_expense_occurrences',
                    'financial_transactions', 'financial_accounts', 'financial_categories')
order by tablename, cmd, policyname;

-- 3. Chaves estrangeiras envolvidas -------------------------------------------------
-- O dump mostra cada FK duas vezes (ex.: fk_recurring_account). Isso indica FK COMPOSTA
-- (coluna, user_id). Confirme: colunas, confmatchtype = 's' (MATCH SIMPLE: é o que permite
-- account_id NULL) e confdeltype (a = no action, c = cascade, n = set null).
select con.conname as fk,
       con.conrelid::regclass as tabela,
       (select string_agg(a.attname, ', ' order by k.ord)
          from unnest(con.conkey) with ordinality k(attnum, ord)
          join pg_attribute a on a.attrelid = con.conrelid and a.attnum = k.attnum) as colunas,
       con.confrelid::regclass as referencia,
       (select string_agg(a.attname, ', ' order by k.ord)
          from unnest(con.confkey) with ordinality k(attnum, ord)
          join pg_attribute a on a.attrelid = con.confrelid and a.attnum = k.attnum) as colunas_ref,
       con.confmatchtype as match_type,
       con.confdeltype as on_delete
from pg_constraint con
where con.contype = 'f'
  and con.conrelid in ('public.recurring_expenses'::regclass,
                       'public.recurring_expense_occurrences'::regclass,
                       'public.financial_transactions'::regclass)
order by con.conrelid::regclass::text, con.conname;

-- 4. Índices e constraints únicas existentes -----------------------------------------
-- Esperado: UNIQUE (id, user_id) em recurring_expenses, financial_transactions,
-- financial_accounts e financial_categories (as FKs compostas exigem), e UNIQUE em
-- recurring_expense_occurrences.transaction_id.
select tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in ('recurring_expenses', 'recurring_expense_occurrences',
                    'financial_transactions', 'financial_accounts', 'financial_categories')
order by tablename, indexname;

-- 5. Duplicidades que IMPEDIRIAM o índice único (recurring_expense_id, due_date) ------
-- Esperado: nenhuma linha. Se houver, resolva antes (a migration falha ao criar o índice).
select recurring_expense_id, due_date, count(*) as qtd, array_agg(id) as ids, array_agg(status) as status
from public.recurring_expense_occurrences
group by recurring_expense_id, due_date
having count(*) > 1;

-- 6. Duplicidades que IMPEDIRIAM o índice da marca `recurring:` ------------------------
-- Esperado: nenhuma linha.
select user_id, notes, count(*) as qtd
from public.financial_transactions
where notes like 'recurring:%'
group by user_id, notes
having count(*) > 1;

-- 7. Ocorrências que já existiam (o app só grava 'paid') --------------------------------
-- Linhas 'pending'/'skipped' antigas não aparecem no histórico; 'paid' sem paid_at usam created_at.
select status, count(*) as qtd, count(*) filter (where paid_at is null) as sem_paid_at,
       count(*) filter (where transaction_id is not null) as com_movimentacao
from public.recurring_expense_occurrences
group by status
order by status;

-- 8. Colunas de recurring_expenses ---------------------------------------------------
-- account_id: is_nullable deve virar YES; payment_method deve existir após a migration.
select column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'recurring_expenses'
order by ordinal_position;

-- 9. Triggers existentes (evitar updated_at duplicado) ---------------------------------
select event_object_table as tabela, trigger_name, action_timing, event_manipulation, action_statement
from information_schema.triggers
where event_object_schema = 'public'
  and event_object_table in ('recurring_expenses', 'recurring_expense_occurrences')
order by 1, 2;

-- 10. Permissões de tabela do papel authenticated (RLS precisa de GRANT) -----------------
select table_name, string_agg(privilege_type, ', ' order by privilege_type) as privilegios
from information_schema.role_table_grants
where table_schema = 'public' and grantee = 'authenticated'
  and table_name in ('recurring_expenses', 'recurring_expense_occurrences',
                     'financial_transactions', 'financial_accounts', 'financial_categories')
group by table_name
order by table_name;
