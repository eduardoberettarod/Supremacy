import { supabase } from '@/services/supabaseClient';
import { localDateKey } from '@/utils/localDate';

/*
 * PREPARAÇÃO PARA A PÁGINA DE MOVIMENTAÇÕES — ainda não é chamada pelo fluxo de pagamento.
 *
 * Quando a tela de movimentações existir, ela (ou o pagamento) chama
 * registerOccurrenceTransaction(userId, occurrenceId, accountId) e a saída é criada ligada
 * à ocorrência.
 *
 * A proteção contra duplicidade está NO BANCO, não aqui. Consultar e depois inserir pelo app
 * deixa uma janela em que duas chamadas simultâneas não veem nada e as duas inserem (foi
 * reproduzido: 8 chamadas => 8 movimentações). Por isso tudo roda na função
 * register_recurring_occurrence_transaction (SQL 20261218_recurring_expenses.sql):
 *   - trava a linha da ocorrência (FOR UPDATE): a segunda chamada espera e devolve a mesma
 *     movimentação;
 *   - cria a movimentação e grava recurring_expense_occurrences.transaction_id na mesma transação
 *     (nunca sobra movimentação sem vínculo);
 *   - índice único (user_id, notes) para a marca `recurring:<ocorrência>` barra qualquer INSERT
 *     direto que tente repetir a marca.
 * Aqui no app há só uma camada extra: chamadas simultâneas da mesma ocorrência neste aparelho
 * compartilham uma única requisição.
 */

type RegisterResult = { transaction_id: string; created: boolean };

const SQL_HINT = 'Rode o SQL 20261218_recurring_expenses.sql no Supabase.';

const inflight = new Map<string, Promise<string>>();

function failureMessage(error: { message: string; code?: string }): string {
  const { message } = error;
  if (message.includes('register_recurring_occurrence_transaction') || error.code === 'PGRST202') {
    return `Falta a função de movimentação no banco. ${SQL_HINT}`;
  }
  // Os códigos com prefixo (ACCOUNT_/EXPENSE_NOT_FOUND) vêm antes de NOT_FOUND, que está contido neles.
  if (message.includes('ACCOUNT_NOT_FOUND')) return 'Conta não encontrada ou inativa.';
  if (message.includes('EXPENSE_NOT_FOUND')) return 'A despesa desta ocorrência não existe mais.';
  if (message.includes('NOT_FOUND')) return 'Ocorrência não encontrada. Ela pode ter sido excluída.';
  if (message.includes('NOT_PAID')) return 'Só ocorrências pagas geram movimentação.';
  if (message.includes('NOT_AUTHENTICATED')) return 'Sessão expirada. Entre novamente.';
  return `Falha ao criar a movimentação: ${message}`;
}

async function register(userId: string, occurrenceId: string, accountId: string): Promise<string> {
  // Leitura apenas (sem corrida possível): a movimentação leva a data LOCAL do pagamento.
  const occurrence = await supabase
    .from('recurring_expense_occurrences')
    .select('paid_at')
    .eq('id', occurrenceId)
    .eq('user_id', userId)
    .maybeSingle();
  if (occurrence.error) throw new Error(`Falha ao carregar a ocorrência: ${occurrence.error.message}`);
  const paidAt = (occurrence.data as { paid_at: string | null } | null)?.paid_at;

  const { data, error } = await supabase.rpc('register_recurring_occurrence_transaction', {
    p_occurrence_id: occurrenceId,
    p_account_id: accountId,
    // O servidor está em UTC e viraria o dia à noite no Brasil: a data local vai calculada daqui.
    p_transaction_date: localDateKey(paidAt ? new Date(paidAt) : new Date()),
  });
  if (error) throw new Error(failureMessage(error));
  return (data as RegisterResult).transaction_id;
}

// Idempotente: repetir a chamada (toque duplo, nova tentativa, outro aparelho) devolve a mesma movimentação.
export function registerOccurrenceTransaction(
  userId: string,
  occurrenceId: string,
  accountId: string,
): Promise<string> {
  const key = `${userId}:${occurrenceId}`;
  const running = inflight.get(key);
  if (running) return running;

  const request = register(userId, occurrenceId, accountId).finally(() => inflight.delete(key));
  inflight.set(key, request);
  return request;
}
