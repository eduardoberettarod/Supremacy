import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { storageControl } from '../mocks/asyncStorage';
import {
  addPayment,
  readAllPayments,
  reconcilePayments,
  removeExpensePayments,
  sortPayments,
} from '@/services/recurringPaymentsStorage';
import type { RecurringPayment, RemotePayment } from '@/services/recurringPaymentsStorage';

const USER = 'user-1';
const KEY = `@supremacy/finance/recurring-payments:${USER}`;

const payment = (id: string, dueDate: string, extra: Partial<RecurringPayment> = {}): RecurringPayment => ({
  id,
  dueDate,
  paidAt: `${dueDate}T15:00:00.000Z`,
  amount: 100,
  categoryId: 'cat',
  categoryName: 'Moradia',
  ...extra,
});
const remote = (expenseId: string, p: RecurringPayment): RemotePayment => ({ ...p, expenseId });

beforeEach(() => storageControl.reset());

describe('histórico local: gravação', () => {
  it('addPayment é idempotente pelo id da ocorrência', async () => {
    await addPayment(USER, 'exp', payment('occ-1', '2026-12-10'));
    await addPayment(USER, 'exp', payment('occ-1', '2026-12-10'));
    assert.equal((await readAllPayments(USER)).exp.length, 1);
  });

  it('gravações simultâneas não se sobrescrevem (fila)', async () => {
    await Promise.all(
      Array.from({ length: 25 }, (_, i) => addPayment(USER, i % 2 ? 'exp-a' : 'exp-b', payment(`occ-${i}`, '2026-12-10'))),
    );
    const all = await readAllPayments(USER);
    assert.equal(all['exp-a'].length + all['exp-b'].length, 25);
  });

  it('removeExpensePayments apaga só a despesa pedida', async () => {
    await addPayment(USER, 'exp-a', payment('occ-1', '2026-12-10'));
    await addPayment(USER, 'exp-b', payment('occ-2', '2026-12-10'));
    await removeExpensePayments(USER, 'exp-a');
    const all = await readAllPayments(USER);
    assert.equal('exp-a' in all, false);
    assert.equal(all['exp-b'].length, 1);
  });

  it('históricos de usuários diferentes ficam separados', async () => {
    await addPayment('u1', 'exp', payment('occ-1', '2026-12-10'));
    assert.deepEqual(await readAllPayments('u2'), {});
  });

  it('ignora registros inválidos ao ler', async () => {
    storageControl.set(KEY, JSON.stringify({ exp: [payment('ok', '2026-12-10'), { id: 1 }, null] }));
    assert.equal((await readAllPayments(USER)).exp.length, 1);
  });

  it('sortPayments: mais recente primeiro', () => {
    const sorted = sortPayments([payment('a', '2026-10-10'), payment('b', '2026-12-10')]);
    assert.deepEqual(sorted.map((p) => p.id), ['b', 'a']);
  });
});

describe('histórico local: falhas de armazenamento não apagam dados', () => {
  it('falha de LEITURA ao gravar rejeita e não sobrescreve o histórico existente', async () => {
    await addPayment(USER, 'exp', payment('occ-1', '2026-11-10'));
    const before = storageControl.raw(KEY);

    storageControl.failNext('getItem');
    await assert.rejects(addPayment(USER, 'exp', payment('occ-2', '2026-12-10')));
    assert.equal(storageControl.raw(KEY), before, 'o histórico anterior continua intacto');

    // a fila não trava: a próxima gravação funciona
    await addPayment(USER, 'exp', payment('occ-2', '2026-12-10'));
    assert.equal((await readAllPayments(USER)).exp.length, 2);
  });

  it('falha de GRAVAÇÃO rejeita e mantém o que existia; reconciliar depois recupera', async () => {
    await addPayment(USER, 'exp', payment('occ-1', '2026-11-10'));
    storageControl.failNext('setItem');
    await assert.rejects(addPayment(USER, 'exp', payment('occ-2', '2026-12-10')));
    assert.equal((await readAllPayments(USER)).exp.length, 1);

    const result = await reconcilePayments(USER, [remote('exp', payment('occ-2', '2026-12-10'))]);
    assert.equal(result.added, 1);
    assert.equal((await readAllPayments(USER)).exp.length, 2);
  });

  it('conteúdo corrompido é guardado em cópia antes de recomeçar', async () => {
    storageControl.set(KEY, '{isto não é json');
    await addPayment(USER, 'exp', payment('occ-1', '2026-12-10'));
    const backups = storageControl.keys().filter((key) => key.startsWith(`${KEY}:corrupt:`));
    assert.equal(backups.length, 1);
    assert.equal(storageControl.raw(backups[0]), '{isto não é json');
    assert.equal((await readAllPayments(USER)).exp.length, 1);
  });

  it('leitura para exibição nunca lança', async () => {
    storageControl.failNext('getItem');
    assert.deepEqual(await readAllPayments(USER), {});
  });
});

describe('reconciliação com as ocorrências pagas do Supabase', () => {
  it('pagamento que o banco registrou e o aparelho perdeu (app fechado no meio) volta', async () => {
    await addPayment(USER, 'exp', payment('occ-1', '2026-11-10'));
    const result = await reconcilePayments(USER, [
      remote('exp', payment('occ-1', '2026-11-10')),
      remote('exp', payment('occ-2', '2026-12-10', { categoryName: null })),
    ]);
    assert.equal(result.added, 1);
    assert.deepEqual(
      (await readAllPayments(USER)).exp.map((p) => p.id),
      ['occ-1', 'occ-2'],
    );
  });

  it('recupera tudo quando o armazenamento local foi limpo', async () => {
    const result = await reconcilePayments(USER, [
      remote('exp-a', payment('a1', '2026-10-10')),
      remote('exp-a', payment('a2', '2026-11-10')),
      remote('exp-b', payment('b1', '2026-12-01')),
    ]);
    assert.equal(result.added, 3);
    assert.equal((await readAllPayments(USER))['exp-a'].length, 2);
  });

  it('é idempotente: rodar de novo não duplica nem regrava', async () => {
    const list = [remote('exp', payment('occ-1', '2026-11-10'))];
    await reconcilePayments(USER, list);
    storageControl.failNext('setItem'); // se tentasse gravar, falharia
    const again = await reconcilePayments(USER, list);
    assert.deepEqual([again.added, again.updated], [0, 0]);
    assert.equal((await readAllPayments(USER)).exp.length, 1);
  });

  it('o banco é a fonte da verdade para valor e datas; nome/categoria locais são preservados', async () => {
    await addPayment(USER, 'exp', payment('occ-1', '2026-11-10', { amount: 100, categoryName: 'Nome antigo' }));
    const result = await reconcilePayments(USER, [
      remote('exp', payment('occ-1', '2026-11-10', { amount: 120, paidAt: '2026-11-12T10:00:00.000Z', categoryName: null })),
    ]);
    assert.equal(result.updated, 1);
    const [saved] = (await readAllPayments(USER)).exp;
    assert.equal(saved.amount, 120);
    assert.equal(saved.paidAt, '2026-11-12T10:00:00.000Z');
    assert.equal(saved.categoryName, 'Nome antigo');
  });

  it('mesmo vencimento com outro id local é substituído, sem duplicar', async () => {
    await addPayment(USER, 'exp', payment('id-antigo', '2026-11-10', { categoryName: 'Moradia' }));
    await reconcilePayments(USER, [remote('exp', payment('id-novo', '2026-11-10', { categoryName: null }))]);
    const list = (await readAllPayments(USER)).exp;
    assert.deepEqual(list.map((p) => p.id), ['id-novo']);
    assert.equal(list[0].categoryName, 'Moradia');
  });

  it('nunca apaga: histórico mantido de despesa excluída continua', async () => {
    await addPayment(USER, 'excluida', payment('old-1', '2026-05-10'));
    await reconcilePayments(USER, [remote('viva', payment('occ-1', '2026-11-10'))]);
    const all = await readAllPayments(USER);
    assert.equal(all.excluida.length, 1);
    assert.equal(all.viva.length, 1);
  });

  it('reconciliação e gravação simultâneas não perdem nenhum pagamento', async () => {
    await Promise.all([
      addPayment(USER, 'exp', payment('occ-novo', '2026-12-10')),
      reconcilePayments(USER, [remote('exp', payment('occ-1', '2026-11-10'))]),
      addPayment(USER, 'exp', payment('occ-novo-2', '2027-01-10')),
    ]);
    const ids = (await readAllPayments(USER)).exp.map((p) => p.id).sort();
    assert.deepEqual(ids, ['occ-1', 'occ-novo', 'occ-novo-2']);
  });
});
