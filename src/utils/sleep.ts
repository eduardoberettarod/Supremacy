export const SLEEP_QUALITIES = ['ruim', 'regular', 'boa', 'excelente'] as const;
export type SleepQuality = (typeof SLEEP_QUALITIES)[number];

export const MAX_SLEEP_MINUTES = 20 * 60;

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// 450 -> "7h30"
export const formatDuration = (minutes: number) =>
  `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;

// ISO (UTC) -> "HH:MM" no fuso local do aparelho
export function formatClock(iso: string) {
  const date = new Date(iso);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

// Digitação "2310" -> "23:10"
export function maskTime(text: string) {
  const digits = text.replace(/\D/g, '').slice(0, 4);
  return digits.length <= 2 ? digits : `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

function parseClock(text: string) {
  const match = /^(\d{2}):(\d{2})$/.exec(text.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? { hours, minutes } : null;
}

export type SleepInterval = { start: Date; end: Date; durationMinutes: number };

/*
 * `wakeDateKey` é a data local em que a pessoa acordou (= sleep_date).
 * Se o horário de dormir é maior que o de acordar, a noite atravessou a
 * meia-noite e o início cai no dia anterior. A duração vem da diferença real
 * entre os dois instantes locais, então fuso e horário de verão ficam corretos.
 */
export function buildSleepInterval(
  wakeDateKey: string,
  bedtime: string,
  wakeTime: string,
  now = new Date(),
): SleepInterval | { error: string } {
  const bed = parseClock(bedtime);
  const wake = parseClock(wakeTime);
  if (!bed) return { error: 'Informe o horário de dormir no formato HH:MM.' };
  if (!wake) return { error: 'Informe o horário de acordar no formato HH:MM.' };

  const [year, month, day] = wakeDateKey.split('-').map(Number);
  const end = new Date(year, month - 1, day, wake.hours, wake.minutes);
  const bedMinutes = bed.hours * 60 + bed.minutes;
  const wakeMinutes = wake.hours * 60 + wake.minutes;
  if (bedMinutes === wakeMinutes) return { error: 'Os horários de dormir e acordar não podem ser iguais.' };

  const startDay = bedMinutes < wakeMinutes ? day : day - 1;
  const start = new Date(year, month - 1, startDay, bed.hours, bed.minutes);

  if (end.getTime() > now.getTime()) return { error: 'O horário de acordar ainda não aconteceu.' };

  const durationMinutes = Math.round((end.getTime() - start.getTime()) / 60000);
  if (durationMinutes > MAX_SLEEP_MINUTES) return { error: 'A duração máxima de um registro é 20h.' };

  return { start, end, durationMinutes };
}
