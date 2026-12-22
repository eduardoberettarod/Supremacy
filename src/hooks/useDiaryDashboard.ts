import { useCallback } from 'react';

import { useAuth } from '@/contexts/AuthContext';
import { createUserResource } from '@/hooks/createUserResource';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { fetchCollectionSummary, fetchRecentEntries } from '@/services/diaryService';

// Recursos separados: a falha de um bloco não esconde o outro.
const entries = createUserResource(fetchRecentEntries, 30_000);
const collection = createUserResource(fetchCollectionSummary, 30_000);

// Ignora o TTL: usado depois de criar uma nota.
export const refreshRecentEntries = (userId: string) => entries.load(userId, true);

export function useDiaryDashboard() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';

  const refresh = useCallback(
    (force: boolean) => {
      if (!userId) return;
      void entries.load(userId, force);
      void collection.load(userId, force);
    },
    [userId],
  );
  useRefreshOnFocus(refresh);

  return {
    entries: entries.useResource(userId),
    collection: collection.useResource(userId),
    retry: () => refresh(true),
  };
}
