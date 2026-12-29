import { useRef, useState } from 'react';

import { editText, formatRange, type NoteStyle, type Range, type RichText } from '@/utils/richText';
import { emptyHistory, push, redo, undo } from '@/utils/textHistory';

// pausa que separa um passo do próximo
const PAUSE = 700;

export function useTextHistory() {
  const [history, setHistory] = useState(() => emptyHistory<RichText>({ text: '', runs: [] }));
  const lastTypedAt = useRef(0);

  return {
    doc: history.present,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    change(text: string, selection: Range, fallback: NoteStyle) {
      const now = Date.now();
      // espaço ou quebra de linha também fecham o passo
      const merge = now - lastTypedAt.current < PAUSE && !/\s$/.test(text);
      lastTypedAt.current = now;
      setHistory((current) =>
        text === current.present.text ? current : push(current, editText(current.present, text, selection, fallback), merge),
      );
    },
    format(selection: Range, patch: Partial<NoteStyle>) {
      lastTypedAt.current = 0;
      setHistory((current) => push(current, formatRange(current.present, selection, patch), false));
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
