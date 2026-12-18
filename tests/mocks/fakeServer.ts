/*
 * "Servidor" em memória que imita o Supabase + as funções SQL da migration
 * (pay_recurring_expense, register_recurring_occurrence_transaction), com as mesmas regras e
 * mensagens de erro. A semântica SQL real foi validada no Postgres (ver tests/db).
 */
import type { Call, Op, Result } from './supabaseClient';

type Row = Record<string, any>;
export type Server = ReturnType<typeof createServer>;

const ok = (data: unknown): Result => ({ data, error: null });
const fail = (message: string, code?: string): Result => ({ data: null, error: { message, code } });

export function createServer(userId: string) {
  let seq = 0;
  const tables: Record<string, Row[]> = {
    recurring_expenses: [],
    recurring_expense_occurrences: [],
    financial_transactions: [],
  };
  const accounts = [{ id: 'acc-1', user_id: userId, is_active: true }];
  const stats = { rpcPay: 0, rpcRegister: 0, transactionInserts: 0 };
  // Serializa as funções SQL como o FOR UPDATE do banco faria.
  let lock: Promise<unknown> = Promise.resolve();
  const exclusive = <T,>(work: () => T): Promise<T> => {
    const run = lock.then(() => new Promise<T>((resolve) => setTimeout(() => resolve(work()), 5)));
    lock = run.catch(() => undefined);
    return run;
  };

  const id = (prefix: string) => `${prefix}-${(seq += 1)}`;
  const find = (table: string, ops: Op[]) => {
    const filters = ops.filter((op) => op.method === 'eq').map((op) => op.args as [string, unknown]);
    return tables[table].filter((row) => filters.every(([column, value]) => row[column] === value));
  };

  function query(table: string, ops: Op[]): Result {
    const has = (method: string) => ops.find((op) => op.method === method);
    const insert = has('insert');
    const update = has('update');
    const del = has('delete');
    const single = has('single') || has('maybeSingle');

    if (insert) {
      const row = {
        id: id(table === 'recurring_expenses' ? 'exp' : 'row'),
        created_at: new Date().toISOString(),
        end_date: null,
        interval_count: 1,
        ...(insert.args[0] as Row),
      };
      tables[table].push(row);
      return ok(single ? row : [row]);
    }
    if (update) {
      const rows = find(table, ops);
      rows.forEach((row) => Object.assign(row, update.args[0] as Row));
      if (single) return rows.length ? ok(rows[0]) : fail('JSON object requested, multiple (or no) rows returned', 'PGRST116');
      return ok(rows);
    }
    if (del) {
      const rows = find(table, ops);
      tables[table] = tables[table].filter((row) => !rows.includes(row));
      return ok(null);
    }

    let rows = find(table, ops);
    for (const op of ops.filter((o) => o.method === 'order').reverse()) {
      const [column, options] = op.args as [string, { ascending?: boolean } | undefined];
      const direction = options?.ascending === false ? -1 : 1;
      rows = [...rows].sort((a, b) => (a[column] < b[column] ? -direction : a[column] > b[column] ? direction : 0));
    }
    const range = has('range');
    if (range) rows = rows.slice(range.args[0] as number, (range.args[1] as number) + 1);
    if (single) return ok(rows[0] ?? null);
    return ok(rows);
  }

  function rpc(fn: string, args: Record<string, any>): Promise<Result> {
    if (fn === 'pay_recurring_expense') {
      stats.rpcPay += 1;
      return exclusive(() => {
        const expense = tables.recurring_expenses.find((row) => row.id === args.p_expense_id && row.user_id === userId);
        if (!expense) return fail('NOT_FOUND');
        if (!expense.is_active) return fail('NOT_ACTIVE');
        if (expense.next_due_date !== args.p_due_date) return fail('ALREADY_PROCESSED');
        let occurrence = tables.recurring_expense_occurrences.find(
          (row) => row.recurring_expense_id === expense.id && row.due_date === args.p_due_date,
        );
        if (!occurrence) {
          occurrence = { id: id('occ'), user_id: userId, recurring_expense_id: expense.id, due_date: args.p_due_date, created_at: new Date().toISOString(), transaction_id: null };
          tables.recurring_expense_occurrences.push(occurrence);
        }
        if (!occurrence.transaction_id) Object.assign(occurrence, { amount: args.p_amount, status: 'paid', paid_at: args.p_paid_at });
        const active = !(expense.end_date && args.p_next_due_date > expense.end_date);
        Object.assign(expense, { next_due_date: args.p_next_due_date, is_active: active });
        return ok({ occurrence_id: occurrence.id, next_due_date: args.p_next_due_date, is_active: active });
      });
    }

    if (fn === 'register_recurring_occurrence_transaction') {
      stats.rpcRegister += 1;
      return exclusive(() => {
        const occurrence = tables.recurring_expense_occurrences.find((row) => row.id === args.p_occurrence_id);
        if (!occurrence) return fail('NOT_FOUND');
        if (occurrence.transaction_id) return ok({ transaction_id: occurrence.transaction_id, created: false });
        if (occurrence.status !== 'paid') return fail('NOT_PAID');
        const expense = tables.recurring_expenses.find((row) => row.id === occurrence.recurring_expense_id);
        if (!expense) return fail('EXPENSE_NOT_FOUND');
        if (!accounts.some((account) => account.id === args.p_account_id && account.is_active)) return fail('ACCOUNT_NOT_FOUND');
        const marker = `recurring:${occurrence.id}`;
        let transaction = tables.financial_transactions.find((row) => row.notes === marker);
        const created = !transaction;
        if (!transaction) {
          transaction = { id: id('tx'), notes: marker, amount: occurrence.amount, transaction_date: args.p_transaction_date, description: expense.name, category_id: expense.category_id };
          tables.financial_transactions.push(transaction);
          stats.transactionInserts += 1;
        }
        occurrence.transaction_id = transaction.id;
        return ok({ transaction_id: transaction.id, created });
      });
    }
    return Promise.resolve(fail(`função desconhecida: ${fn}`, 'PGRST202'));
  }

  return {
    tables,
    stats,
    handler: (call: Call): Result | Promise<Result> => (call.kind === 'rpc' ? rpc(call.fn, call.args) : query(call.table, call.ops)),
  };
}
