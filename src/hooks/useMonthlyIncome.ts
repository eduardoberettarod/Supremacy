import { useCallback } from 'react';

import { useAuth } from '@/contexts/AuthContext';
import { createUserResource } from '@/hooks/createUserResource';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { fetchMonthlyIncome } from '@/services/incomeService';
import type { IncomeState } from '@/services/incomeService';

const resource = createUserResource<IncomeState>(fetchMonthlyIncome);

export function useMonthlyIncome() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const state = resource.useResource(userId);

  // Sempre recarrega ao focar: o salário pode ter mudado em outra tela.
  const refresh = useCallback(() => {
    if (userId) void resource.load(userId, true);
  }, [userId]);
  useRefreshOnFocus(refresh);

  return {
    income: state.data?.monthlyIncome ?? null,
    loaded: state.data !== null,
    error: state.error,
    reload: refresh,
  };
}
