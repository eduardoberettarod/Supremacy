import { useRef, useState } from 'react';

import { emptyHistory, redo, typeText, undo } from '@/utils/textHistory';

// pausa que separa um passo do próximo
const PAUSE = 700;

export function useTextHistory() {
  const [history, setHistory] = useState(emptyHistory);
  const lastTypedAt = useRef(0);

  return {
    text: history.present,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    change(text: string) {
      const now = Date.now();
      // espaço ou quebra de linha também fecham o passo
      const merge = now - lastTypedAt.current < PAUSE && !/\s$/.test(text);
      lastTypedAt.current = now;
      setHistory((current) => typeText(current, text, merge));
    },
    undo() {
      lastTypedAt.current = 0;
      setHistory(undo);
    },
    redo() {
      lastTypedAt.current = 0;
      setHistory(redo);
    },
  };
}
