import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { createServer } from '../mocks/fakeServer';
import type { Server } from '../mocks/fakeServer';
import { storageControl } from '../mocks/asyncStorage';
import { calls, setHandler } from '../mocks/supabaseClient';
import * as service from '@/services/recurringExpensesService';
import type { RecurringExpenseInput } from '@/services/recurringExpensesService';
import { addPayment, readAllPayments, reconcilePayments } from '@/services/recurringPaymentsStorage';
import { registerOccurrenceTransaction } from '@/services/recurringTransactionsService';
import { localDateKey } from '@/utils/localDate';

const USER = 'user-1';
const today = localDateKey(new Date());
const shift = (days: number) => {
  const d = new Date();
  return localDateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days));
};

let server: Server;
beforeEach(() => {
  server = createServer(USER);
  setHandler(server.handler);
  storageControl.reset();
});

const input = (extra: Partial<RecurringExpenseInput> = {}): RecurringExpenseInput => ({
  name: 'Internet',
  amount: 119.9,
  categoryId: 'cat-1',
  frequency: 'monthly',
  paymentMethod: 'pix',
  startDate: shift(3),
  ...extra,
});

// Mesmo caminho do hook: pagamento no banco + gravação local.
async function payAndRecord(expense: service.RecurringExpense) {
  const paid = await service.payRecurringExpense(expense);
  await addPayment(USER, expense.id, {
    id: paid.occurrenceId,
    dueDate: paid.dueDate,
    paidAt: paid.paidAt,
    amount: paid.amount,
    categoryId: expense.categoryId,
    categoryName: null,
  });
  return paid;
}

// Mesmo caminho do hook ao carregar: busca no banco e reconcilia o histórico local.
async function launchApp() {
  const expenses = await service.fetchRecurringExpenses(USER);
  const remote = await service.fetchPaidOccurrences(USER);
  const { history } = await reconcilePayments(USER, remote);
  return { expenses, history };
}

describe('criação', () => {
  it('grava os campos esperados e usa o próprio início quando ele é futuro', async () => {
    const created = await service.createRecurringExpense(USER, input());
    const row = server.tables.recurring_expenses[0];
    assert.equal(row.user_id, USER);
    assert.equal(row.payment_method, 'pix');
    assert.equal(row.interval_count, 1);
    assert.equal(row.is_active, true);
    assert.equal(row.next_due_date, shift(3));
    assert.equal(created.nextDueDate, shift(3));
    assert.equal(created.amount, 119.9);
    assert.equal('account_id' in row, false, 'não envia account_id (a coluna passa a aceitar NULL)');
  });

  it('início no passado: o primeiro vencimento é a próxima ocorrência (não nasce atrasada)', async () => {
    const created = await service.createRecurringExpense(USER, input({ startDate: '2020-01-15' }));
    assert.ok(created.nextDueDate >= today, `${created.nextDueDate} deveria ser >= ${today}`);
    assert.equal(created.nextDueDate.slice(8), '15');
  });

  it('validações barram antes de qualquer chamada ao banco', async () => {
    for (const bad of [{ name: '  ' }, { amount: 0 }, { categoryId: '' }, { startDate: '' }]) {
      await assert.rejects(service.createRecurringExpense(USER, input(bad)));
    }
    assert.equal(calls.length, 0);
  });
});

describe('edição', () => {
  it('edita a mesma linha; sem mudar o calendário o vencimento é mantido', async () => {
    const created = await service.createRecurringExpense(USER, input({ startDate: shift(10) }));
    const saved = await service.updateRecurringExpense(USER, created, input({ startDate: shift(10), name: 'Internet Fibra', amount: 150 }));
    assert.equal(saved.id, created.id);
    assert.equal(saved.name, 'Internet Fibra');
    assert.equal(saved.amount, 150);
    assert.equal(saved.nextDueDate, created.nextDueDate);
    assert.equal(server.tables.recurring_expenses.length, 1);
  });

  it('mudar frequência ou início recalcula o vencimento', async () => {
    const created = await service.createRecurringExpense(USER, input({ startDate: shift(10) }));
    const saved = await service.updateRecurringExpense(USER, created, input({ startDate: shift(2), frequency: 'weekly' }));
    assert.equal(saved.nextDueDate, shift(2));
    assert.equal(saved.frequency, 'weekly');
  });

  it('editar não apaga ocorrências já pagas', async () => {
    const created = await service.createRecurringExpense(USER, input({ startDate: today }));
    await payAndRecord(created);
    await service.updateRecurringExpense(USER, { ...created, nextDueDate: server.tables.recurring_expenses[0].next_due_date }, input({ amount: 999 }));
    assert.equal(server.tables.recurring_expense_occurrences.length, 1);
    assert.equal(server.tables.recurring_expense_occurrences[0].amount, 119.9);
  });
});

describe('situação: pausar, encerrar e retomar', () => {
  it('pausar mantém o calendário e não define término', async () => {
    const created = await service.createRecurringExpense(USER, input());
    const paused = await service.changeRecurringStatus(USER, created, 'pause');
    assert.equal(paused.isActive, false);
    assert.equal(paused.endDate, null);
    assert.equal(paused.nextDueDate, created.nextDueDate);
  });

  it('encerrar define término hoje', async () => {
    const created = await service.createRecurringExpense(USER, input());
    const ended = await service.changeRecurringStatus(USER, created, 'end');
    assert.equal(ended.isActive, false);
    assert.equal(ended.endDate, today);
  });

  it('retomar reativa, limpa o término e pula vencimentos perdidos na pausa', async () => {
    const created = await service.createRecurringExpense(USER, input({ startDate: '2020-01-10' }));
    server.tables.recurring_expenses[0].next_due_date = '2020-02-10'; // ficou parada há anos
    const ended = await service.changeRecurringStatus(USER, { ...created, nextDueDate: '2020-02-10' }, 'end');
    const resumed = await service.changeRecurringStatus(USER, ended, 'resume');
    assert.equal(resumed.isActive, true);
    assert.equal(resumed.endDate, null);
    assert.ok(resumed.nextDueDate >= today);
  });
});

describe('pagamento', () => {
  it('registra a ocorrência e avança o vencimento (mensal, semanal, anual)', async () => {
    for (const [frequency, expected] of [
      ['monthly', '2027-01-20'],
      ['weekly', '2026-12-27'],
      ['yearly', '2027-12-20'],
    ] as const) {
      server = createServer(USER);
      setHandler(server.handler);
      const created = await service.createRecurringExpense(USER, input({ frequency, startDate: '2026-12-20' }));
      server.tables.recurring_expenses[0].next_due_date = '2026-12-20';
      const paid = await service.payRecurringExpense({ ...created, nextDueDate: '2026-12-20' });
      assert.equal(paid.nextDueDate, expected, frequency);
      assert.equal(server.tables.recurring_expense_occurrences.length, 1);
      assert.equal(server.tables.recurring_expense_occurrences[0].status, 'paid');
    }
  });

  it('pagar o mesmo vencimento duas vezes => AlreadyProcessedError e uma única ocorrência', async () => {
    const created = await service.createRecurringExpense(USER, input({ startDate: today }));
    await service.payRecurringExpense(created);
    await assert.rejects(service.payRecurringExpense(created), service.AlreadyProcessedError);
    assert.equal(server.tables.recurring_expense_occurrences.length, 1);
  });

  it('cinco toques simultâneos: um pagamento, quatro "já processado"', async () => {
    const created = await service.createRecurringExpense(USER, input({ startDate: today }));
    const results = await Promise.allSettled(Array.from({ length: 5 }, () => service.payRecurringExpense(created)));
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
    assert.equal(
      results.filter((r) => r.status === 'rejected' && (r.reason as Error) instanceof service.AlreadyProcessedError).length,
      4,
    );
    assert.equal(server.tables.recurring_expense_occurrences.length, 1);
  });

  it('pagar além do término encerra a recorrência', async () => {
    const created = await service.createRecurringExpense(USER, input({ startDate: today }));
    server.tables.recurring_expenses[0].end_date = today;
    const paid = await service.payRecurringExpense(created);
    assert.equal(paid.isActive, false);
  });

  it('despesa pausada não paga', async () => {
    const created = await service.createRecurringExpense(USER, input({ startDate: today }));
    const paused = await service.changeRecurringStatus(USER, created, 'pause');
    await assert.rejects(service.payRecurringExpense(paused), /pausada ou encerrada/);
  });

  it('despesa excluída em outro aparelho => mensagem clara', async () => {
    const created = await service.createRecurringExpense(USER, input({ startDate: today }));
    server.tables.recurring_expenses.length = 0;
    await assert.rejects(service.payRecurringExpense(created), /Despesa não encontrada/);
  });

  it('função ausente no banco gera mensagem orientando a rodar o SQL', async () => {
    setHandler(() => ({ data: null, error: { message: 'Could not find the function public.pay_recurring_expense' } }));
    const expense = { id: 'x', startDate: today, frequency: 'monthly', intervalCount: 1, nextDueDate: today, amount: 1 } as service.RecurringExpense;
    await assert.rejects(service.payRecurringExpense(expense), /Rode o SQL 20261218_recurring_expenses\.sql/);
  });
});

describe('exclusão', () => {
  it('apaga ocorrências e depois a despesa; movimentações financeiras permanecem', async () => {
    const created = await service.createRecurringExpense(USER, input({ startDate: today }));
    const paid = await service.payRecurringExpense(created);
    await registerOccurrenceTransaction(USER, paid.occurrenceId, 'acc-1');
    assert.equal(server.tables.financial_transactions.length, 1);

    await service.deleteRecurringExpense(USER, created.id);
    assert.equal(server.tables.recurring_expenses.length, 0);
    assert.equal(server.tables.recurring_expense_occurrences.length, 0);
    assert.equal(server.tables.financial_transactions.length, 1);

    const order = calls.filter((c) => c.kind === 'query' && c.ops.some((op) => op.method === 'delete')).map((c) => (c.kind === 'query' ? c.table : ''));
    assert.deepEqual(order.slice(-2), ['recurring_expense_occurrences', 'recurring_expenses']);
  });

  it('só apaga o que é do usuário (filtro user_id nas duas exclusões)', async () => {
    const created = await service.createRecurringExpense(USER, input());
    calls.length = 0;
    await service.deleteRecurringExpense(USER, created.id);
    for (const call of calls) {
      assert.ok(call.kind === 'query' && call.ops.some((op) => op.method === 'eq' && op.args[0] === 'user_id' && op.args[1] === USER));
    }
  });

  it('histórico local: mantido ou apagado conforme a escolha (mapa por despesa)', async () => {
    await addPayment(USER, 'exp-1', { id: 'o1', dueDate: '2026-11-10', paidAt: '2026-11-10T12:00:00.000Z', amount: 1, categoryId: null, categoryName: null });
    // após excluir no banco, reconciliar não ressuscita nada (ocorrências foram apagadas)
    await reconcilePayments(USER, await service.fetchPaidOccurrences(USER));
    assert.equal((await readAllPayments(USER))['exp-1'].length, 1);
  });
});

describe('recuperação do histórico local (app fechado durante o pagamento)', () => {
  it('banco confirmou e o app morreu antes de gravar local: a próxima abertura recupera', async () => {
    const created = await service.createRecurringExpense(USER, input({ startDate: today }));
    const paid = await service.payRecurringExpense(created); // <-- app fechado aqui; addPayment nunca rodou
    assert.deepEqual(await readAllPayments(USER), {});

    const { history, expenses } = await launchApp();
    assert.equal(history[created.id].length, 1);
    assert.equal(history[created.id][0].id, paid.occurrenceId);
    assert.equal(history[created.id][0].amount, 119.9);
    assert.equal(expenses[0].nextDueDate, paid.nextDueDate, 'o vencimento já tinha avançado no banco');
  });

  it('resposta perdida: o app nem soube do sucesso; ao reabrir o pagamento aparece uma vez só', async () => {
    const created = await service.createRecurringExpense(USER, input({ startDate: today }));
    await service.payRecurringExpense(created); // resposta "perdida"
    await launchApp();
    await launchApp();
    assert.equal((await readAllPayments(USER))[created.id].length, 1);
  });

  it('tentar pagar de novo com a tela desatualizada recupera pelo caminho "já processado"', async () => {
    const created = await service.createRecurringExpense(USER, input({ startDate: today }));
    await service.payRecurringExpense(created);
    await assert.rejects(service.payRecurringExpense(created), service.AlreadyProcessedError);
    const { history } = await launchApp();
    assert.equal(history[created.id].length, 1);
  });

  it('aparelho novo (armazenamento vazio) reconstrói o histórico completo', async () => {
    const created = await service.createRecurringExpense(USER, input({ startDate: '2026-06-10' }));
    let current = { ...created, nextDueDate: '2026-06-10', startDate: '2026-06-10' };
    server.tables.recurring_expenses[0].next_due_date = '2026-06-10';
    for (let i = 0; i < 4; i += 1) {
      const paid = await payAndRecord(current);
      current = { ...current, nextDueDate: paid.nextDueDate };
    }
    storageControl.reset(); // dados do app limpos
    const { history } = await launchApp();
    assert.deepEqual(history[created.id].map((p) => p.dueDate).sort(), ['2026-06-10', '2026-07-10', '2026-08-10', '2026-09-10']);
  });

  it('mais de 1000 ocorrências pagas são trazidas em páginas, sem repetir nem pular', async () => {
    for (let i = 0; i < 2500; i += 1) {
      server.tables.recurring_expense_occurrences.push({
        id: `occ-${String(i).padStart(5, '0')}`,
        user_id: USER,
        recurring_expense_id: 'exp-x',
        due_date: `2020-01-${String((i % 28) + 1).padStart(2, '0')}`,
        amount: 10,
        status: 'paid',
        paid_at: '2020-01-01T00:00:00.000Z',
        created_at: '2020-01-01T00:00:00.000Z',
      });
    }
    server.tables.recurring_expense_occurrences.push({ id: 'pend', user_id: USER, recurring_expense_id: 'exp-x', due_date: '2030-01-01', amount: 1, status: 'pending', created_at: 'x' });
    calls.length = 0;
    const list = await service.fetchPaidOccurrences(USER);
    assert.equal(list.length, 2500);
    assert.equal(new Set(list.map((p) => p.id)).size, 2500);
    assert.equal(calls.length, 3);
  });

  it('paid_at ausente usa created_at', async () => {
    server.tables.recurring_expense_occurrences.push({ id: 'o', user_id: USER, recurring_expense_id: 'e', due_date: '2026-01-01', amount: 5, status: 'paid', paid_at: null, created_at: '2026-01-02T00:00:00.000Z' });
    const [item] = await service.fetchPaidOccurrences(USER);
    assert.equal(item.paidAt, '2026-01-02T00:00:00.000Z');
  });
});

describe('movimentação ligada à ocorrência (sem duplicidade)', () => {
  async function paidOccurrence() {
    const created = await service.createRecurringExpense(USER, input({ startDate: today }));
    return (await service.payRecurringExpense(created)).occurrenceId;
  }

  it('chamadas simultâneas no mesmo aparelho compartilham uma requisição', async () => {
    const occ = await paidOccurrence();
    const ids = await Promise.all(Array.from({ length: 8 }, () => registerOccurrenceTransaction(USER, occ, 'acc-1')));
    assert.equal(new Set(ids).size, 1);
    assert.equal(server.stats.rpcRegister, 1);
    assert.equal(server.tables.financial_transactions.length, 1);
  });

  it('chamadas simultâneas SEM compartilhar requisição (outro aparelho) ainda criam uma só', async () => {
    const occ = await paidOccurrence();
    // userIds diferentes = chaves diferentes: nenhuma deduplicação no app; só a trava do banco protege
    const ids = await Promise.all(Array.from({ length: 8 }, (_, i) => registerOccurrenceTransaction(`device-${i}`, occ, 'acc-1')));
    assert.equal(server.stats.rpcRegister, 8);
    assert.equal(new Set(ids).size, 1);
    assert.equal(server.stats.transactionInserts, 1);
    assert.equal(server.tables.financial_transactions.length, 1);
  });

  it('repetir depois devolve a mesma movimentação e mantém o vínculo', async () => {
    const occ = await paidOccurrence();
    const first = await registerOccurrenceTransaction(USER, occ, 'acc-1');
    const second = await registerOccurrenceTransaction(USER, occ, 'acc-1');
    assert.equal(first, second);
    assert.equal(server.tables.recurring_expense_occurrences[0].transaction_id, first);
    assert.equal(server.tables.financial_transactions.length, 1);
  });

  it('a movimentação leva valor, descrição, categoria e marca da ocorrência', async () => {
    const occ = await paidOccurrence();
    await registerOccurrenceTransaction(USER, occ, 'acc-1');
    const tx = server.tables.financial_transactions[0];
    assert.equal(tx.notes, `recurring:${occ}`);
    assert.equal(tx.amount, 119.9);
    assert.equal(tx.description, 'Internet');
    assert.equal(tx.category_id, 'cat-1');
  });

  it('erros do banco viram mensagens em português e não criam nada', async () => {
    const created = await service.createRecurringExpense(USER, input({ startDate: today }));
    const occ = (await service.payRecurringExpense(created)).occurrenceId;
    await assert.rejects(registerOccurrenceTransaction(USER, occ, 'conta-inexistente'), /Conta não encontrada/);
    await assert.rejects(registerOccurrenceTransaction(USER, 'nao-existe', 'acc-1'), /Ocorrência não encontrada/);
    server.tables.recurring_expense_occurrences.push({ id: 'pend', user_id: USER, recurring_expense_id: created.id, due_date: '2030-01-01', amount: 1, status: 'pending' });
    await assert.rejects(registerOccurrenceTransaction(USER, 'pend', 'acc-1'), /Só ocorrências pagas/);
    assert.equal(server.tables.financial_transactions.length, 0);
  });

  it('função ausente no banco orienta a rodar o SQL', async () => {
    setHandler((call) => (call.kind === 'rpc' ? { data: null, error: { message: 'x', code: 'PGRST202' } } : { data: null, error: null }));
    await assert.rejects(registerOccurrenceTransaction(USER, 'occ', 'acc-1'), /Rode o SQL 20261218_recurring_expenses\.sql/);
  });

  it('depois de falhar, uma nova tentativa é possível (a requisição em andamento é liberada)', async () => {
    setHandler(() => ({ data: null, error: { message: 'Network request failed' } }));
    await assert.rejects(registerOccurrenceTransaction(USER, 'occ-retry', 'acc-1'));
    setHandler(server.handler);
    const occ = await paidOccurrence();
    assert.ok(await registerOccurrenceTransaction(USER, occ, 'acc-1'));
  });
});
