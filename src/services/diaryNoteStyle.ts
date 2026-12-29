import AsyncStorage from '@react-native-async-storage/async-storage';

import { colors } from '@/theme/colors';
import type { NoteStyle, Run } from '@/utils/richText';

export type { NoteStyle };

export const NOTE_SIZES = [14, 16, 17, 20, 24, 28, 32, 48];

export const NOTE_COLORS = [
  { name: 'Branco', value: colors.white },
  { name: 'Cinza', value: colors.gray[400] },
  { name: 'Rosa', value: colors.diary.medium },
  { name: 'Vermelho', value: colors.red[400] },
  { name: 'Laranja', value: colors.orange[400] },
  { name: 'Amarelo', value: colors.yellow[300] },
  { name: 'Verde', value: colors.health.medium },
  { name: 'Azul', value: colors.sky[400] },
  { name: 'Roxo', value: colors.purple[400] },
];

export const DEFAULT_NOTE_STYLE: NoteStyle = { size: 17, color: colors.white, bold: false };

// A aparência fica só no aparelho; o texto continua no Supabase.
export async function saveNoteStyle(userId: string, entryId: string, runs: Run[]): Promise<void> {
  await AsyncStorage.setItem(`diary:note-style:${userId}:${entryId}`, JSON.stringify({ runs }));
}
