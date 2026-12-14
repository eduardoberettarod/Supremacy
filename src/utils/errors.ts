const OFFLINE_PATTERN = /network request failed|failed to fetch|network error|fetch failed|timed? ?out|internet/i;

export function errorMessage(error: unknown): string {
  let raw: string;
  if (error instanceof Error) raw = error.message;
  else if (typeof error === 'object' && error !== null && 'message' in error) {
    raw = String((error as { message: unknown }).message);
  } else raw = String(error);

  if (OFFLINE_PATTERN.test(raw)) return 'Sem conexão com a internet. Verifique sua rede e tente novamente.';
  return raw;
}
