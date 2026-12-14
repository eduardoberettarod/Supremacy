export function localDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLastSevenLocalDateKeys(now = new Date()) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + index);
    return localDateKey(date);
  });
}

export function parseLocalDateKey(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function shiftLocalDateKey(key: string, days: number) {
  const date = parseLocalDateKey(key);
  date.setDate(date.getDate() + days);
  return localDateKey(date);
}

export function localDateKeyDaysAgo(days: number, now = new Date()) {
  return localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days));
}

// "qua., 10/12": rótulo curto para datas no formato YYYY-MM-DD.
export function formatLocalDateLabel(key: string) {
  return new Date(`${key}T12:00:00`).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  });
}
