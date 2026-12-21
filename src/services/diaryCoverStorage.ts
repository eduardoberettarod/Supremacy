import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import { supabase } from '@/services/supabaseClient';

/*
 * Capas da coleção no Supabase Storage (bucket privado), em
 * <userId>/<itemId>/<timestamp>.<ext>
 * O banco guarda só o caminho; a exibição usa URL assinada.
 */
const BUCKET = 'diary-collection';
const URL_TTL_S = 60 * 60;

const TYPES: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', gif: 'image/gif',
};

// Reaproveita a URL enquanto ela vale, para o cache de imagem não baixar a capa de novo.
const signed = new Map<string, { url: string; expiresAt: number }>();

export async function getCoverUrls(paths: string[]): Promise<Map<string, string>> {
  const now = Date.now();
  const missing = paths.filter((path) => (signed.get(path)?.expiresAt ?? 0) < now + 5 * 60_000);

  if (missing.length > 0) {
    // Falha aqui não derruba o card: a capa vira a imagem padrão.
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(missing, URL_TTL_S);
    for (const file of data ?? []) {
      if (file.path && file.signedUrl) signed.set(file.path, { url: file.signedUrl, expiresAt: now + URL_TTL_S * 1000 });
    }
  }

  return new Map(paths.flatMap((path) => {
    const hit = signed.get(path);
    return hit ? [[path, hit.url] as const] : [];
  }));
}

export async function uploadCover(userId: string, itemId: string, sourceUri: string): Promise<string> {
  const extension = /\.(jpe?g|png|webp|heic|gif)(?=$|\?)/i.exec(sourceUri)?.[1].toLowerCase() ?? 'jpg';
  const path = `${userId}/${itemId}/${Date.now()}.${extension}`;
  const body = Platform.OS === 'web'
    ? await (await fetch(sourceUri)).arrayBuffer()
    : await new File(sourceUri).bytes();

  const { error } = await supabase.storage.from(BUCKET).upload(path, body, { contentType: TYPES[extension] });
  if (error) throw new Error(`Falha ao enviar a capa: ${error.message}`);
  return path;
}

export async function deleteCover(path: string): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) throw new Error(`Falha ao remover a capa: ${error.message}`);
  signed.delete(path);
}
