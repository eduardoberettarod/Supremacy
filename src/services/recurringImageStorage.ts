import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/*
 * Imagens personalizadas das despesas recorrentes ficam SOMENTE no aparelho, em
 * <documentos>/recurring/<userId>/<expenseId>/<timestamp>.<ext>
 * Nada vai para o Supabase Storage nem para o AsyncStorage (que guarda só o histórico).
 * O nome muda a cada troca para o cache de imagem não exibir o logo antigo.
 * Na web não há sistema de arquivos: usa o ícone da categoria.
 */
const supported = Platform.OS !== 'web';

const expenseDirectory = (userId: string, expenseId: string) =>
  new Directory(Paths.document, 'recurring', userId, expenseId);

const extensionOf = (uri: string) => /\.(jpe?g|png|webp|heic|gif)$/i.exec(uri)?.[0].toLowerCase() ?? '.jpg';

// null = sem imagem local (use o ícone da categoria).
export function getRecurringImage(userId: string, expenseId: string): string | null {
  if (!supported) return null;
  try {
    const directory = expenseDirectory(userId, expenseId);
    if (!directory.exists) return null;
    const files = directory
      .list()
      .filter((entry): entry is File => entry instanceof File)
      .sort((a, b) => b.name.localeCompare(a.name));
    return files[0]?.uri ?? null;
  } catch {
    return null;
  }
}

// Copia a imagem escolhida na galeria e só então apaga a anterior.
export function saveRecurringImage(userId: string, expenseId: string, sourceUri: string): string | null {
  if (!supported) return null;
  const directory = expenseDirectory(userId, expenseId);
  directory.create({ intermediates: true, idempotent: true });
  const target = new File(directory, `${Date.now()}${extensionOf(sourceUri)}`);
  new File(sourceUri).copy(target);

  for (const entry of directory.list()) {
    if (entry instanceof File && entry.name !== target.name) entry.delete();
  }
  return target.uri;
}

export function deleteRecurringImage(userId: string, expenseId: string): void {
  if (!supported) return;
  const directory = expenseDirectory(userId, expenseId);
  if (directory.exists) directory.delete();
}
