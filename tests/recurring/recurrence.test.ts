import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { RecurringExpense } from '@/services/recurringExpensesService';
import {
  averageLastThreeMonths,
  daysUntil,
  firstOccurrenceOnOrAfter,
  isDueSoon,
  monthEndKey,
  monthlyEquivalent,
  nextOccurrenceAfter,
  occurrenceDate,
  parseDateDigits,
  previousOccurrenceBefore,
  recurrenceStatus,
  scheduleNextDue,
} from '@/utils/recurrence';
import { expenseSituation, recurringSummary, upcomingExpenses } from '@/utils/recurringDisplay';

const TODAY = '2026-12-18';

function expense(partial: Partial<RecurringExpense> & { id: string }): RecurringExpense {
  return {
    name: partial.id,
    amount: 100,
    categoryId: 'cat',
    frequency: 'monthly',
    intervalCount: 1,
    paymentMethod: 'boleto',
    startDate: '2026-01-10',
    nextDueDate: TODAY,
    endDate: null,
    isActive: true,
    imageUri: null,
    ...partial,
  };
}

describe('frequências: datas de vencimento', () => {
  it('mensal no dia 31 usa o último dia dos meses curtos e volta ao 31', () => {
    const dates = [0, 1, 2, 3].map((i) => occurrenceDate('2027-01-31', 'monthly', 1, i));
    assert.deepEqual(dates, ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  });

  it('mensal no dia 29/30/31 em ano bissexto', () => {
    assert.equal(occurrenceDate('2028-01-31', 'monthly', 1, 1), '2028-02-29');
    assert.equal(occurrenceDate('2027-01-30', 'monthly', 1, 1), '2027-02-28');
  });

  it('anual em 29/02 cai em 28/02 nos anos comuns e volta a 29/02 no bissexto', () => {
    assert.equal(occurrenceDate('2028-02-29', 'yearly', 1, 1), '2029-02-28');
    assert.equal(occurrenceDate('2028-02-29', 'yearly', 1, 4), '2032-02-29');
  });

  it('semanal soma 7 dias e atravessa mês e ano', () => {
    assert.equal(occurrenceDate('2026-12-28', 'weekly', 1, 1), '2027-01-04');
    assert.equal(occurrenceDate('2026-12-28', 'weekly', 1, 0), '2026-12-28');
  });

  it('próximo vencimento depois de pagar: mensal, semanal e anual', () => {
    assert.equal(nextOccurrenceAfter('2026-12-20', 'monthly', 1, '2026-12-20'), '2027-01-20');
    assert.equal(nextOccurrenceAfter('2026-12-20', 'weekly', 1, '2026-12-20'), '2026-12-27');
    assert.equal(nextOccurrenceAfter('2026-12-20', 'yearly', 1, '2026-12-20'), '2027-12-20');
  });

  it('o dia âncora não se perde ao pagar em sequência (31 -> 28 -> 31)', () => {
    const feb = nextOccurrenceAfter('2027-01-31', 'monthly', 1, '2027-01-31');
    const mar = nextOccurrenceAfter('2027-01-31', 'monthly', 1, feb);
    assert.equal(feb, '2027-02-28');
    assert.equal(mar, '2027-03-31');
  });

  it('data de início passada vai para a próxima ocorrência a partir de hoje', () => {
    assert.equal(scheduleNextDue('2026-01-31', 'monthly', 1, TODAY), '2026-12-31');
    assert.equal(scheduleNextDue('2026-01-05', 'weekly', 1, TODAY), '2026-12-21'); // 05/01 + 50 semanas (49 = 14/12, já passou)
    assert.equal(scheduleNextDue('2024-02-29', 'yearly', 1, TODAY), '2027-02-28');
  });

  it('início hoje ou no futuro é o próprio vencimento', () => {
    assert.equal(scheduleNextDue(TODAY, 'monthly', 1, TODAY), TODAY);
    assert.equal(scheduleNextDue('2027-03-01', 'monthly', 1, TODAY), '2027-03-01');
  });

  it('vencimento anterior', () => {
    assert.equal(previousOccurrenceBefore('2026-01-10', 'monthly', 1, '2026-12-10'), '2026-11-10');
    assert.equal(previousOccurrenceBefore('2026-01-10', 'monthly', 1, '2026-01-10'), null);
  });

  it('firstOccurrenceOnOrAfter confere com força bruta para todas as frequências', () => {
    for (const frequency of ['weekly', 'monthly', 'yearly'] as const) {
      for (const start of ['2024-02-29', '2026-01-31', '2026-03-01', '2025-12-31']) {
        for (let offset = 0; offset < 800; offset += 13) {
          const from = new Date(2026, 0, 1 + offset);
          const fromKey = `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(from.getDate()).padStart(2, '0')}`;
          const got = firstOccurrenceOnOrAfter(start, frequency, 1, fromKey);
          let index = 0;
          while (occurrenceDate(start, frequency, 1, index) < fromKey) index += 1;
          assert.equal(got.date, occurrenceDate(start, frequency, 1, index), `${frequency} ${start} a partir de ${fromKey}`);
        }
      }
    }
  });
});

describe('janela do carrossel (hoje até +5 dias)', () => {
  it('limites: hoje e +5 entram; -1 e +6 não', () => {
    assert.equal(isDueSoon('2026-12-18', TODAY), true);
    assert.equal(isDueSoon('2026-12-23', TODAY), true);
    assert.equal(isDueSoon('2026-12-24', TODAY), false);
    assert.equal(isDueSoon('2026-12-17', TODAY), false);
  });

  it('atravessa virada de mês e de ano', () => {
    assert.equal(isDueSoon('2027-01-02', '2026-12-28'), true); // +5
    assert.equal(isDueSoon('2027-01-03', '2026-12-28'), false); // +6
  });

  it('daysUntil é exato em dias civis, também na troca de horário de verão', () => {
    assert.equal(daysUntil('2026-03-09', '2026-03-07'), 2);
    assert.equal(daysUntil('2026-11-02', '2026-10-31'), 2);
    assert.equal(daysUntil('2026-12-17', TODAY), -1);
  });

  it('upcomingExpenses exclui atrasadas, pausadas e encerradas e ordena por vencimento', () => {
    const list = [
      expense({ id: 'atrasada', nextDueDate: '2026-12-10' }),
      expense({ id: 'ontem', nextDueDate: '2026-12-17' }),
      expense({ id: 'hoje', nextDueDate: '2026-12-18' }),
      expense({ id: 'em5', nextDueDate: '2026-12-23' }),
      expense({ id: 'em6', nextDueDate: '2026-12-24' }),
      expense({ id: 'em2-b', name: 'Bravo', nextDueDate: '2026-12-20' }),
      expense({ id: 'em2-a', name: 'Alfa', nextDueDate: '2026-12-20' }),
      expense({ id: 'pausada', nextDueDate: '2026-12-19', isActive: false }),
      expense({ id: 'encerrada', nextDueDate: '2026-12-19', isActive: false, endDate: '2026-12-01' }),
    ];
    assert.deepEqual(upcomingExpenses(list, TODAY).map((e) => e.id), ['hoje', 'em2-a', 'em2-b', 'em5']);
  });

  it('despesa atrasada continua com a situação "Atrasada" na lista completa', () => {
    const late = expense({ id: 'x', nextDueDate: '2026-12-15' });
    assert.deepEqual(expenseSituation(late, [], TODAY), { label: 'Atrasada há 3 dias', tone: 'bad' });
  });
});

describe('resumo do dashboard', () => {
  it('conta ativas e pendentes do mês (inclui atrasadas); ignora pausadas e encerradas', () => {
    const list = [
      expense({ id: 'a', nextDueDate: '2026-12-10' }), // atrasada => pendente
      expense({ id: 'b', nextDueDate: '2026-12-31' }), // fim do mês => pendente
      expense({ id: 'c', nextDueDate: '2027-01-01' }), // mês seguinte => não pendente
      expense({ id: 'd', nextDueDate: '2026-12-20', isActive: false }), // pausada
      expense({ id: 'e', nextDueDate: '2026-12-20', isActive: false, endDate: '2026-12-01' }), // encerrada
    ];
    assert.deepEqual(recurringSummary(list, TODAY), { total: 3, pending: 2 });
  });

  it('sem despesas', () => {
    assert.deepEqual(recurringSummary([], TODAY), { total: 0, pending: 0 });
  });

  it('monthEndKey', () => {
    assert.equal(monthEndKey('2028-02-10'), '2028-02-29');
    assert.equal(monthEndKey('2026-12-18'), '2026-12-31');
  });
});

describe('situação, valores e datas digitadas', () => {
  it('situação da recorrência', () => {
    assert.equal(recurrenceStatus({ isActive: true, endDate: null, nextDueDate: TODAY }), 'active');
    assert.equal(recurrenceStatus({ isActive: false, endDate: null, nextDueDate: TODAY }), 'paused');
    assert.equal(recurrenceStatus({ isActive: false, endDate: '2026-12-01', nextDueDate: TODAY }), 'ended');
    assert.equal(recurrenceStatus({ isActive: true, endDate: '2026-12-01', nextDueDate: TODAY }), 'ended');
  });

  it('equivalente mensal', () => {
    assert.equal(monthlyEquivalent(100, 'monthly', 1), 100);
    assert.equal(monthlyEquivalent(120, 'yearly', 1), 10);
    assert.equal(monthlyEquivalent(10, 'weekly', 1), 43.33);
  });

  it('média dos últimos 3 meses usa só pagamentos do período', () => {
    const now = new Date(2026, 11, 18);
    const avg = averageLastThreeMonths(
      [
        { amount: 100, paidAt: new Date(2026, 10, 10).toISOString() },
        { amount: 200, paidAt: new Date(2026, 9, 10).toISOString() },
        { amount: 999, paidAt: new Date(2026, 5, 10).toISOString() },
      ],
      now,
    );
    assert.equal(avg, 150);
    assert.equal(averageLastThreeMonths([], now), null);
  });

  it('parseDateDigits valida o calendário', () => {
    assert.equal(parseDateDigits('31022026'), null);
    assert.equal(parseDateDigits('29022026'), null);
    assert.equal(parseDateDigits('29022028'), '2028-02-29');
    assert.equal(parseDateDigits('20122026'), '2026-12-20');
    assert.equal(parseDateDigits('2012202'), null);
  });
});
