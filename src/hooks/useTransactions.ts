import { useCallback } from 'react';

import { useAuth } from '@/contexts/AuthContext';
import { createUserResource } from '@/hooks/createUserResource';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import * as service from '@/services/transactionsService';
import type { Transaction, TransactionInput } from '@/services/transactionsService';

// Cache compartilhado: dashboard, lista, formulário e detalhe leem o mesmo estado.
const resource = createUserResource<Transaction[]>(service.fetchTransactions, 30_000);
const EMPTY: Transaction[] = [];

// Chamado por quem cria movimentações fora desta tela (ex.: pagamento de despesa recorrente).
export const refreshTransactions = (userId: string) => resource.load(userId, true);

export function useTransactions() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const state = resource.useResource(userId);

  const refresh = useCallback(
    (force: boolean) => {
      if (userId) void resource.load(userId, force);
    },
    [userId],
  );
  useRefreshOnFocus(refresh);

  const requireUser = useCallback(() => {
    if (!userId) throw new Error('Sessão expirada. Entre novamente.');
    return userId;
  }, [userId]);

  // Mantém a lista ordenada por data (mais recente primeiro), como o banco devolve.
  const sorted = (list: Transaction[]) =>
    [...list].sort((a, b) => b.date.localeCompare(a.date));

  const create = useCallback(
    async (input: TransactionInput) => {
      const created = await service.createTransaction(requireUser(), input);
      if (resource.get(userId).data) resource.mutate(userId, (previous) => sorted([created, ...(previous ?? [])]));
      else await resource.load(userId, true);
      return created;
    },
    [userId, requireUser],
  );

  const update = useCallback(
    async (current: Transaction, input: TransactionInput) => {
      const saved = await service.updateTransaction(requireUser(), current, input);
      resource.mutate(userId, (previous) => sorted((previous ?? []).map((item) => (item.id === saved.id ? saved : item))));
      return saved;
    },
    [userId, requireUser],
  );

  const remove = useCallback(
    async (id: string) => {
      await service.deleteTransaction(requireUser(), id);
      resource.mutate(userId, (previous) => (previous ?? []).filter((item) => item.id !== id));
    },
    [userId, requireUser],
  );

  const removeAll = useCallback(async () => {
    await service.deleteAllTransactions(requireUser());
    resource.mutate(userId, () => []);
  }, [userId, requireUser]);

  const reload = useCallback(() => resource.load(userId, true), [userId]);

  return {
    transactions: state.data ?? EMPTY,
    loaded: state.data !== null,
    loading: state.loading,
    error: state.error,
    create,
    update,
    remove,
    removeAll,
    reload,
  };
}
