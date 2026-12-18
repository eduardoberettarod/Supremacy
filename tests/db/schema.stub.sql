-- Stubs do Supabase
create schema if not exists auth;
create table auth.users (id uuid primary key);
create or replace function auth.uid() returns uuid language sql stable as
$$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
do $$ begin
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon; end if;
end $$;
grant usage on schema public, auth to authenticated, anon;

-- Tabelas do usuário (trecho do schema enviado). FKs "duplicadas" do dump = FKs compostas (coluna, user_id)
CREATE TABLE public.financial_accounts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL CHECK (length(TRIM(BOTH FROM name)) > 0),
  account_type text NOT NULL CHECK (account_type = ANY (ARRAY['cash','checking','savings','credit_card'])),
  initial_balance numeric NOT NULL DEFAULT 0,
  currency character(3) NOT NULL DEFAULT 'BRL',
  credit_limit numeric CHECK (credit_limit IS NULL OR credit_limit >= 0),
  color text, icon text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT financial_accounts_pkey PRIMARY KEY (id),
  CONSTRAINT financial_accounts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT financial_accounts_id_user_uk UNIQUE (id, user_id)
);
CREATE TABLE public.financial_categories (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL CHECK (length(TRIM(BOTH FROM name)) > 0),
  category_type text NOT NULL CHECK (category_type = ANY (ARRAY['income','expense'])),
  icon text, color text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT financial_categories_pkey PRIMARY KEY (id),
  CONSTRAINT financial_categories_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT financial_categories_id_user_uk UNIQUE (id, user_id)
);
CREATE TABLE public.financial_transactions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  account_id uuid NOT NULL,
  destination_account_id uuid,
  category_id uuid,
  transaction_type text NOT NULL CHECK (transaction_type = ANY (ARRAY['income','expense','transfer'])),
  description text NOT NULL CHECK (length(TRIM(BOTH FROM description)) > 0),
  amount numeric NOT NULL CHECK (amount > 0),
  destination_amount numeric CHECK (destination_amount IS NULL OR destination_amount > 0),
  transaction_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'completed' CHECK (status = ANY (ARRAY['pending','completed','cancelled'])),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT financial_transactions_pkey PRIMARY KEY (id),
  CONSTRAINT financial_transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT financial_transactions_id_user_uk UNIQUE (id, user_id),
  CONSTRAINT fk_transaction_account FOREIGN KEY (account_id, user_id) REFERENCES public.financial_accounts(id, user_id),
  CONSTRAINT fk_transaction_category FOREIGN KEY (category_id, user_id) REFERENCES public.financial_categories(id, user_id)
);
CREATE TABLE public.recurring_expenses (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  account_id uuid NOT NULL,
  category_id uuid NOT NULL,
  name text NOT NULL CHECK (length(TRIM(BOTH FROM name)) > 0),
  description text,
  amount numeric NOT NULL CHECK (amount > 0),
  frequency text NOT NULL CHECK (frequency = ANY (ARRAY['weekly','monthly','yearly'])),
  interval_count integer NOT NULL DEFAULT 1 CHECK (interval_count > 0),
  start_date date NOT NULL,
  next_due_date date NOT NULL,
  end_date date,
  reminder_days integer NOT NULL DEFAULT 3 CHECK (reminder_days >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT recurring_expenses_pkey PRIMARY KEY (id),
  CONSTRAINT recurring_expenses_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT recurring_expenses_id_user_uk UNIQUE (id, user_id),
  CONSTRAINT fk_recurring_account FOREIGN KEY (account_id, user_id) REFERENCES public.financial_accounts(id, user_id),
  CONSTRAINT fk_recurring_category FOREIGN KEY (category_id, user_id) REFERENCES public.financial_categories(id, user_id)
);
CREATE TABLE public.recurring_expense_occurrences (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  recurring_expense_id uuid NOT NULL,
  transaction_id uuid UNIQUE,
  due_date date NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status = ANY (ARRAY['pending','paid','skipped'])),
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT recurring_expense_occurrences_pkey PRIMARY KEY (id),
  CONSTRAINT recurring_expense_occurrences_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT fk_occurrence_recurring_expense FOREIGN KEY (recurring_expense_id, user_id) REFERENCES public.recurring_expenses(id, user_id),
  CONSTRAINT fk_occurrence_transaction FOREIGN KEY (transaction_id, user_id) REFERENCES public.financial_transactions(id, user_id)
);
grant select, insert, update, delete on all tables in schema public to authenticated;
