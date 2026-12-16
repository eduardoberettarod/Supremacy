import { useCallback } from 'react';

import { useAuth } from '@/contexts/AuthContext';
import { createUserResource } from '@/hooks/createUserResource';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { createCategory, deleteCategory, fetchCategories, updateCategory } from '@/services/categoriesService';
import type { FinancialCategory, NewCategory } from '@/services/categoriesService';

// Cache compartilhado: dashboard e a tela de categorias leem o mesmo estado.
const resource = createUserResource<FinancialCategory[]>(fetchCategories, 30_000);

const EMPTY: FinancialCategory[] = [];

// Usado quando algo fora desta tela muda as categorias (ex.: salário alterado recalcula tetos em %).
export const refreshCategories = (userId: string) => resource.load(userId, true);

export function useCategories() {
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

  // Lança o erro para o formulário mostrar a mensagem ao usuário.
  const create = useCallback(
    async (input: NewCategory) => {
      if (!userId) throw new Error('Sessão expirada. Entre novamente.');
      const created = await createCategory(userId, input);
      if (resource.get(userId).data) resource.mutate(userId, (previous) => [created, ...(previous ?? [])]);
      else await resource.load(userId, true);
    },
    [userId],
  );

  const update = useCallback(
    async (categoryId: string, input: NewCategory) => {
      if (!userId) throw new Error('Sessão expirada. Entre novamente.');
      const updated = await updateCategory(userId, categoryId, input);
      if (resource.get(userId).data) {
        resource.mutate(userId, (previous) => (previous ?? []).map((c) => (c.id === categoryId ? updated : c)));
      } else await resource.load(userId, true);
    },
    [userId],
  );

  const remove = useCallback(
    async (categoryId: string) => {
      if (!userId) throw new Error('Sessão expirada. Entre novamente.');
      await deleteCategory(userId, categoryId);
      resource.mutate(userId, (previous) => (previous ?? []).filter((category) => category.id !== categoryId));
    },
    [userId],
  );

  const reload = useCallback(() => resource.load(userId, true), [userId]);

  return {
    categories: state.data ?? EMPTY,
    loaded: state.data !== null,
    loading: state.loading,
    error: state.error,
    create,
    update,
    remove,
    reload,
  };
}
