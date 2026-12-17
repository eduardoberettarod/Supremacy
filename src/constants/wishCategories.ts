import { nameKey } from '@/constants/categoryOptions';

export const WISH_CATEGORIES = ['Eletrônicos', 'Casa', 'Vestuário', 'Lazer', 'Estudos', 'Saúde', 'Outros'];

// Categorias fora da lista (cadastradas antes, como texto livre) contam como "Outros".
export const wishCategoryOf = (category: string) =>
  WISH_CATEGORIES.find((option) => nameKey(option) === nameKey(category)) ?? 'Outros';
