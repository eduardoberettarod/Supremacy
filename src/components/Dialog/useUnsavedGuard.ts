import { useRef } from 'react';
import { usePreventRemove } from '@react-navigation/native';
import { useNavigation } from 'expo-router';

import { dialog } from '@/components/Dialog';

type Save = () => Promise<boolean>;

export function askUnsaved(save: Save, discard: () => void) {
  dialog.alert('Salvar alterações?', 'Há alterações que ainda não foram salvas.', [
    {
      text: 'Salvar',
      order: 0,
      onPress: () => {
        void save().then((ok) => {
          // o erro da operação já mostra um aviso; aqui cobre campos incompletos
          if (!ok && !dialog.pending()) dialog.toast('Não foi possível salvar', 'error', 'Confira os campos. O que você preencheu foi mantido.');
        });
      },
    },
    { text: 'Continuar editando', style: 'cancel', order: 1 },
    { text: 'Descartar e sair', style: 'destructive', order: 2, onPress: discard },
  ]);
}

// Chame release() antes de uma operação que navega sozinha, e hold() se ela falhar.
export function useUnsavedGuard(dirty: boolean, save: Save, { leaveAfterSave = false } = {}) {
  const navigation = useNavigation();
  const released = useRef(false);

  usePreventRemove(dirty, ({ data }) => {
    const leave = () => navigation.dispatch(data.action);
    if (released.current) return leave();
    askUnsaved(async () => {
      const ok = await save();
      if (ok && leaveAfterSave) leave();
      return ok;
    }, leave);
  });

  return {
    release: () => void (released.current = true),
    hold: () => void (released.current = false),
  };
}
