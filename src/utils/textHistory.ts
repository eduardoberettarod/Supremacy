// Histórico de desfazer/refazer do texto, sem dependência de React.
export type TextHistory = { past: string[]; present: string; future: string[] };

const LIMIT = 100;

export const emptyHistory: TextHistory = { past: [], present: '', future: [] };

// merge junta a digitação contínua em um único passo, como no Ctrl+Z
export function typeText(history: TextHistory, text: string, merge: boolean): TextHistory {
  if (text === history.present) return history;
  const past = merge && history.past.length ? history.past : [...history.past, history.present].slice(-LIMIT);
  return { past, present: text, future: [] };
}

export function undo(history: TextHistory): TextHistory {
  if (!history.past.length) return history;
  return {
    past: history.past.slice(0, -1),
    present: history.past[history.past.length - 1],
    future: [history.present, ...history.future],
  };
}

export function redo(history: TextHistory): TextHistory {
  if (!history.future.length) return history;
  return {
    past: [...history.past, history.present],
    present: history.future[0],
    future: history.future.slice(1),
  };
}
