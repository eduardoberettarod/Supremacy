import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { dialog } from '@/components/Dialog';
import { useAuth } from '@/contexts/AuthContext';
import { errorMessage } from '@/utils/errors';

export const MOODS = [
  { id: 'awful', label: 'Péssimo', icon: 'emoticon-cry-outline' },
  { id: 'bad', label: 'Mal', icon: 'emoticon-sad-outline' },
  { id: 'neutral', label: 'Neutro', icon: 'emoticon-neutral-outline' },
  { id: 'good', label: 'Bem', icon: 'emoticon-happy-outline' },
  { id: 'great', label: 'Ótimo', icon: 'emoticon-excited-outline' },
] as const;

export type MoodId = (typeof MOODS)[number]['id'];

// Humor atual: só no aparelho, por usuário, sem histórico.
export function useMood() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const key = `diary.mood.${userId}`;
  const [mood, setMood] = useState<MoodId | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    setMood(null);
    setReady(false);
    AsyncStorage.getItem(key)
      .then((stored) => {
        if (active) setMood(MOODS.find((item) => item.id === stored)?.id ?? null);
      })
      .catch((error: unknown) => {
        if (active) dialog.toast('Não foi possível carregar o humor', 'error', errorMessage(error));
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [key]);

  // Tocar de novo no humor selecionado limpa a escolha.
  const select = (next: MoodId) => {
    const value = next === mood ? null : next;
    setMood(value);
    const saving = value ? AsyncStorage.setItem(key, value) : AsyncStorage.removeItem(key);
    saving.catch((error: unknown) => dialog.toast('Não foi possível salvar o humor', 'error', errorMessage(error)));
  };

  return { mood, ready, select };
}
