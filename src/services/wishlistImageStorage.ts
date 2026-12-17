import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/*
 * Imagens da Wishlist ficam SOMENTE no aparelho, em
 * <documentos>/wishlist/<userId>/<itemId>/<timestamp>.<ext>
 * Nada vai para o Supabase. O nome muda a cada troca para o cache de imagem
 * não exibir a foto antiga. Na web não há sistema de arquivos: usa a imagem padrão.
 */
const supported = Platform.OS !== 'web';

const itemDirectory = (userId: string, itemId: string) =>
  new Directory(Paths.document, 'wishlist', userId, itemId);

const extensionOf = (uri: string) => /\.(jpe?g|png|webp|heic|gif)$/i.exec(uri)?.[0].toLowerCase() ?? '.jpg';

// null = sem imagem local (mostre a imagem padrão).
export function getWishlistImage(userId: string, itemId: string): string | null {
  if (!supported) return null;
  try {
    const directory = itemDirectory(userId, itemId);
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
export function saveWishlistImage(userId: string, itemId: string, sourceUri: string): string | null {
  if (!supported) return null;
  const directory = itemDirectory(userId, itemId);
  directory.create({ intermediates: true, idempotent: true });
  const target = new File(directory, `${Date.now()}${extensionOf(sourceUri)}`);
  new File(sourceUri).copy(target);

  for (const entry of directory.list()) {
    if (entry instanceof File && entry.name !== target.name) entry.delete();
  }
  return target.uri;
}

export function deleteWishlistImage(userId: string, itemId: string): void {
  if (!supported) return;
  const directory = itemDirectory(userId, itemId);
  if (directory.exists) directory.delete();
}
