import { useCallback } from 'react';

import { useAuth } from '@/contexts/AuthContext';
import { createUserResource } from '@/hooks/createUserResource';
import { refreshCategories } from '@/hooks/useCategories';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { fetchSalary, saveSalary } from '@/services/salaryService';
import type { SalaryState } from '@/services/salaryService';

// Objeto (e não número) porque "sem salário" é null e o cache trata data === null como "não carregado".
const resource = createUserResource<SalaryState>(fetchSalary, 30_000);

export function useSalary() {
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

  const save = useCallback(
    async (monthlySalary: number) => {
      if (!userId) throw new Error('Sessão expirada. Entre novamente.');
      await saveSalary(userId, monthlySalary);
      resource.mutate(userId, () => ({ monthlySalary }));
      await refreshCategories(userId); // o banco recalculou os tetos em %
    },
    [userId],
  );

  const reload = useCallback(() => resource.load(userId, true), [userId]);

  return {
    salary: state.data?.monthlySalary ?? null,
    loaded: state.data !== null,
    loading: state.loading,
    error: state.error,
    save,
    reload,
  };
}
