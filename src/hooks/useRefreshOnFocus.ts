import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';

// Recarrega ao focar a tela (respeitando o TTL do cache) e ao voltar para o app (forçado).
export function useRefreshOnFocus(refresh: (force: boolean) => void) {
  const focused = useRef(false);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      refresh(false);
      return () => {
        focused.current = false;
      };
    }, [refresh]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && focused.current) refresh(true);
    });
    return () => subscription.remove();
  }, [refresh]);
}
