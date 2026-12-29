// Histórico de desfazer/refazer do texto, sem dependência de React.
export type History<T> = { past: T[]; present: T; future: T[] };

const LIMIT = 100;

export const emptyHistory = <T>(present: T): History<T> => ({ past: [], present, future: [] });

// merge junta a digitação contínua em um único passo, como no Ctrl+Z
export function push<T>(history: History<T>, next: T, merge: boolean): History<T> {
  if (next === history.present) return history;
  const past = merge && history.past.length ? history.past : [...history.past, history.present].slice(-LIMIT);
  return { past, present: next, future: [] };
}

export function undo<T>(history: History<T>): History<T> {
  if (!history.past.length) return history;
  return {
    past: history.past.slice(0, -1),
    present: history.past[history.past.length - 1],
    future: [history.present, ...history.future],
  };
}

export function redo<T>(history: History<T>): History<T> {
  if (!history.future.length) return history;
  return {
    past: [...history.past, history.present],
    present: history.future[0],
    future: history.future.slice(1),
  };
}
