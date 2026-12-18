import AsyncStorage from '@react-native-async-storage/async-storage';

/*
 * Histórico de pagamentos das despesas recorrentes: SOMENTE no aparelho (AsyncStorage).
 * Não existe tabela de histórico no Supabase. Um único mapa por usuário
 * (despesa -> pagamentos), com escrita em fila para duas gravações seguidas não
 * sobrescreverem uma à outra.
 *
 * O id de cada pagamento é o id da ocorrência no banco (recurring_expense_occurrences):
 * é ele que impede duplicidade aqui e que vai ligar o pagamento a uma movimentação.
 *
 * FONTE DA VERDADE: a ocorrência paga no Supabase. O histórico local é uma cópia que pode
 * ficar para trás (app fechado entre o pagamento no banco e a gravação local, falha de
 * disco, dados limpos). reconcilePayments() traz de volta o que faltar, sem nunca apagar:
 * o histórico mantido de despesas excluídas só existe aqui.
 */
export type RecurringPayment = {
  id: string; // id da ocorrência paga
  dueDate: string; // YYYY-MM-DD do vencimento pago
  paidAt: string; // ISO: data efetiva do pagamento
  amount: number;
  categoryId: string | null;
  categoryName: string | null; // cópia do nome na hora do pagamento
};

export type PaymentsByExpense = Record<string, RecurringPayment[]>;

// Ocorrência paga como o banco a devolve, já com a despesa a que pertence.
export type RemotePayment = RecurringPayment & { expenseId: string };

export type ReconcileResult = { history: PaymentsByExpense; added: number; updated: number };

const storageKey = (userId: string) => `@supremacy/finance/recurring-payments:${userId}`;

function isPayment(value: unknown): value is RecurringPayment {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.dueDate === 'string' &&
    typeof item.paidAt === 'string' &&
    typeof item.amount === 'number'
  );
}

function parseHistory(raw: string): PaymentsByExpense | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const result: PaymentsByExpense = {};
  for (const [expenseId, list] of Object.entries(parsed)) {
    if (Array.isArray(list)) result[expenseId] = list.filter(isPayment);
  }
  return result;
}

// Leitura para exibição: nunca lança. Falha de leitura = histórico vazio na tela.
export async function readAllPayments(userId: string): Promise<PaymentsByExpense> {
  try {
    const raw = await AsyncStorage.getItem(storageKey(userId));
    return (raw && parseHistory(raw)) || {};
  } catch {
    return {};
  }
}

/*
 * Leitura para GRAVAR: lança se o armazenamento não responder, porque gravar por cima de um
 * "vazio" causado por uma falha de leitura apagaria o histórico inteiro. Se o conteúdo
 * existir mas estiver corrompido, guarda uma cópia antes de recomeçar (e, se nem a cópia
 * for possível, também lança, em vez de sobrescrever).
 */
async function readForWrite(userId: string): Promise<PaymentsByExpense> {
  const key = storageKey(userId);
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return {};
  const parsed = parseHistory(raw);
  if (parsed) return parsed;
  await AsyncStorage.setItem(`${key}:corrupt:${Date.now()}`, raw);
  return {};
}

let queue: Promise<unknown> = Promise.resolve();

// Fila única por processo: leitura, alteração e gravação de uma chamada terminam antes da próxima.
// `change` devolve true quando alterou o mapa (e só então ele é gravado).
function update(userId: string, change: (all: PaymentsByExpense) => boolean): Promise<PaymentsByExpense> {
  const run = queue
    .catch(() => undefined)
    .then(async () => {
      const all = await readForWrite(userId);
      if (change(all)) await AsyncStorage.setItem(storageKey(userId), JSON.stringify(all));
      return all;
    });
  queue = run;
  return run;
}

// Idempotente: um pagamento com o mesmo id não é gravado duas vezes.
export function addPayment(userId: string, expenseId: string, payment: RecurringPayment) {
  return update(userId, (all) => {
    const list = all[expenseId] ?? [];
    if (list.some((current) => current.id === payment.id)) return false;
    all[expenseId] = [...list, payment];
    return true;
  });
}

// Só é chamado quando a pessoa escolhe, ao excluir a despesa, apagar também o histórico.
export function removeExpensePayments(userId: string, expenseId: string) {
  return update(userId, (all) => {
    if (!(expenseId in all)) return false;
    delete all[expenseId];
    return true;
  });
}

/*
 * Reconciliação com as ocorrências pagas do banco (aditiva):
 *  - ocorrência paga que falta no aparelho  -> é acrescentada;
 *  - ocorrência que já existe               -> data, vencimento e valor passam a ser os do banco
 *                                              (nome/categoria gravados na hora do pagamento ficam);
 *  - mesmo vencimento da mesma despesa com outro id local -> o registro do banco substitui o local
 *                                              (o id antigo não existe mais lá, seria um duplicado);
 *  - registro só local (despesa excluída com histórico mantido) -> nunca é tocado.
 * Só grava se algo mudou. Roda na mesma fila das demais escritas, então não perde um addPayment
 * que esteja acontecendo ao mesmo tempo.
 */
export function reconcilePayments(userId: string, remote: readonly RemotePayment[]): Promise<ReconcileResult> {
  let added = 0;
  let updated = 0;

  return update(userId, (all) => {
    for (const item of remote) {
      const { expenseId, ...payment } = item;
      const list = all[expenseId] ?? [];

      const sameId = list.findIndex((current) => current.id === payment.id);
      if (sameId >= 0) {
        const current = list[sameId];
        if (current.dueDate === payment.dueDate && current.paidAt === payment.paidAt && current.amount === payment.amount) {
          continue;
        }
        const next = list.slice();
        next[sameId] = { ...current, dueDate: payment.dueDate, paidAt: payment.paidAt, amount: payment.amount };
        all[expenseId] = next;
        updated += 1;
        continue;
      }

      const sameDue = list.findIndex((current) => current.dueDate === payment.dueDate);
      if (sameDue >= 0) {
        const next = list.slice();
        next[sameDue] = { ...payment, categoryName: list[sameDue].categoryName ?? payment.categoryName };
        all[expenseId] = next;
        updated += 1;
        continue;
      }

      all[expenseId] = [...list, payment];
      added += 1;
    }
    return added > 0 || updated > 0;
  }).then((history) => ({ history, added, updated }));
}

export const sortPayments = (payments: readonly RecurringPayment[]) =>
  [...payments].sort((a, b) => b.paidAt.localeCompare(a.paidAt));
