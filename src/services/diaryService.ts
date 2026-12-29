import { getCoverUrls } from '@/services/diaryCoverStorage';
import { supabase } from '@/services/supabaseClient';

export type CollectionCategory = 'movie' | 'series' | 'anime' | 'game';
export type CollectionGroup = 'media' | 'games';

const GROUP_CATEGORIES: Record<CollectionGroup, CollectionCategory[]> = {
  media: ['movie', 'series', 'anime'],
  games: ['game'],
};

export const RECENT_ENTRIES = 3;
export const PREVIEW_COVERS = 3;

export type DiaryEntrySummary = {
  id: string;
  title: string;
  content: string;
  date: string; // YYYY-MM-DD
};

export type CollectionPreview = {
  total: number;
  covers: { id: string; name: string; uri: string | null }[];
};

export type CollectionSummary = Record<CollectionGroup, CollectionPreview>;

export async function fetchRecentEntries(userId: string): Promise<DiaryEntrySummary[]> {
  const { data, error } = await supabase
    .from('diary_entries')
    .select('id,title,content,entry_date')
    .eq('user_id', userId)
    .order('entry_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(RECENT_ENTRIES);
  if (error) throw new Error(`Falha ao carregar as entradas: ${error.message}`);

  return data.map((row) => ({ id: row.id, title: row.title, content: row.content, date: row.entry_date }));
}

export async function createEntry(userId: string, title: string, content: string, date: string): Promise<string> {
  const { data, error } = await supabase
    .from('diary_entries')
    .insert({ user_id: userId, title, content, entry_date: date })
    .select('id')
    .single();
  if (error) throw new Error(`Falha ao salvar a nota: ${error.message}`);
  return data.id;
}

// No app a "categoria" da nota é uma tag do diário (diary_tags).
export type DiaryCategory = { id: string; name: string };

export async function fetchCategories(userId: string): Promise<DiaryCategory[]> {
  const { data, error } = await supabase.from('diary_tags').select('id,name').eq('user_id', userId).order('name');
  if (error) throw new Error(`Falha ao carregar as categorias: ${error.message}`);
  return data;
}

export async function createCategory(userId: string, name: string): Promise<DiaryCategory> {
  const { data, error } = await supabase.from('diary_tags').insert({ user_id: userId, name }).select('id,name').single();
  if (error) {
    // 23505: já existe uma categoria com esse nome
    throw new Error(error.code === '23505' ? 'Já existe uma categoria com esse nome.' : error.message);
  }
  return data;
}

// os vínculos em diary_entry_tags saem em cascata; as notas continuam salvas
export async function deleteCategory(userId: string, categoryId: string): Promise<void> {
  const { error } = await supabase.from('diary_tags').delete().eq('user_id', userId).eq('id', categoryId);
  if (error) throw new Error(error.message);
}

export async function setEntryCategory(userId: string, entryId: string, categoryId: string): Promise<void> {
  const { error } = await supabase
    .from('diary_entry_tags')
    .insert({ user_id: userId, entry_id: entryId, tag_id: categoryId });
  if (error) throw new Error(error.message);
}

// Uma consulta por grupo devolve o total e as capas mais recentes.
async function fetchGroup(userId: string, group: CollectionGroup): Promise<CollectionPreview> {
  const { data, count, error } = await supabase
    .from('diary_collection_items')
    .select('id,name,cover_path', { count: 'exact' })
    .eq('user_id', userId)
    .in('category', GROUP_CATEGORIES[group])
    .order('created_at', { ascending: false })
    .limit(PREVIEW_COVERS);
  if (error) throw new Error(`Falha ao carregar a coleção: ${error.message}`);

  const urls = await getCoverUrls(data.flatMap((row) => (row.cover_path ? [row.cover_path as string] : [])));

  return {
    total: count ?? data.length,
    covers: data.map((row) => ({ id: row.id, name: row.name, uri: urls.get(row.cover_path) ?? null })),
  };
}

export async function fetchCollectionSummary(userId: string): Promise<CollectionSummary> {
  const [media, games] = await Promise.all([fetchGroup(userId, 'media'), fetchGroup(userId, 'games')]);
  return { media, games };
}
