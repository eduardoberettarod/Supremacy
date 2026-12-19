import type { ComponentProps } from 'react';
import type { MaterialCommunityIcons } from '@expo/vector-icons';

export type IconGlyph = ComponentProps<typeof MaterialCommunityIcons>['name'];

/* ---------- Ícones representativos (a escolha fica no armazenamento local) ---------- */

export const CATEGORY_ICONS = [
  { key: 'food', label: 'Comida', glyph: 'silverware-fork-knife' },
  { key: 'car', label: 'Carro', glyph: 'car-outline' },
  { key: 'bus', label: 'Ônibus', glyph: 'bus' },
  { key: 'shopping', label: 'Compras', glyph: 'shopping-outline' },
  { key: 'leisure', label: 'Lazer', glyph: 'gamepad-variant-outline' },
  { key: 'maintenance', label: 'Reparos', glyph: 'wrench-outline' },
  { key: 'home', label: 'Moradia', glyph: 'home-outline' },
  { key: 'health', label: 'Saúde', glyph: 'medical-bag' },
  { key: 'studies', label: 'Estudos', glyph: 'book-open-page-variant-outline' },
  { key: 'travel', label: 'Viagens', glyph: 'airplane' },
  { key: 'fitness', label: 'Academia', glyph: 'dumbbell' },
  { key: 'subscription', label: 'Assinatura', glyph: 'credit-card-outline' },
  { key: 'dating', label: 'Encontros', glyph: 'glass-flute' },
  { key: 'work', label: 'Trabalho', glyph: 'briefcase-outline' },
  { key: 'bills', label: 'Contas', glyph: 'lightbulb-outline' },
  { key: 'salary', label: 'Salário', glyph: 'cash-multiple' },
  { key: 'invest', label: 'Invest.', glyph: 'chart-line' },
  { key: 'gift', label: 'Presente', glyph: 'gift-outline' },
  { key: 'pets', label: 'Pets', glyph: 'paw-outline' },
  { key: 'phone', label: 'Celular', glyph: 'cellphone' },
  { key: 'transfer', label: 'Transferência', glyph: 'swap-horizontal' },
  { key: 'other', label: 'Outros', glyph: 'dots-horizontal-circle-outline' },
] as const satisfies readonly { key: string; label: string; glyph: IconGlyph }[];

export type CategoryIconKey = (typeof CATEGORY_ICONS)[number]['key'];

export const DEFAULT_ICON_KEY: CategoryIconKey = 'food';

export const isIconKey = (value: unknown): value is CategoryIconKey =>
  CATEGORY_ICONS.some((icon) => icon.key === value);

export const iconGlyph = (key: string): IconGlyph =>
  CATEGORY_ICONS.find((icon) => icon.key === key)?.glyph ?? 'tag-outline';

/* ---------- Paleta de identidade visual (21 cores) ---------- */

export const CATEGORY_COLORS = [
  { key: 'purple', label: 'Roxo Finanças', value: '#B794F6' },
  { key: 'emerald', label: 'Esmeralda', value: '#34D399' },
  { key: 'blue', label: 'Azul', value: '#38BDF8' },
  { key: 'pink', label: 'Rosa', value: '#F472B6' },
  { key: 'amber', label: 'Âmbar', value: '#FBBF24' },
  { key: 'coral', label: 'Coral', value: '#F87171' },
  { key: 'snow', label: 'Neve', value: '#F1F5F9' },
  { key: 'orange', label: 'Laranja', value: '#FB923C' },
  { key: 'lime', label: 'Lima', value: '#A3E635' },
  { key: 'teal', label: 'Turquesa', value: '#2DD4BF' },
  { key: 'indigo', label: 'Índigo', value: '#818CF8' },
  { key: 'magenta', label: 'Magenta', value: '#E879F9' },
  { key: 'cyan', label: 'Ciano', value: '#22D3EE' },
  { key: 'bronze', label: 'Bronze', value: '#C8A27C' },
  { key: 'red', label: 'Vermelho', value: '#EF4444' },
  { key: 'green', label: 'Verde', value: '#22C55E' },
  { key: 'yellow', label: 'Amarelo', value: '#FDE047' },
  { key: 'navy', label: 'Azul-marinho', value: '#2563EB' },
  { key: 'violet', label: 'Violeta', value: '#A78BFA' },
  { key: 'slate', label: 'Cinza', value: '#94A3B8' },
  { key: 'rose', label: 'Rosa-claro', value: '#FB7185' },
] as const;

export type CategoryColorKey = (typeof CATEGORY_COLORS)[number]['key'];

const COLOR = Object.fromEntries(CATEGORY_COLORS.map((c) => [c.key, c.value])) as Record<CategoryColorKey, string>;

export const DEFAULT_COLOR: string = CATEGORY_COLORS[0].value;

export const colorLabel = (hex: string) =>
  CATEGORY_COLORS.find((c) => c.value.toLowerCase() === hex.toLowerCase())?.label ?? 'Personalizada';

// "#B794F6" + 0.14 -> "#B794F624"
export const withAlpha = (hex: string, alpha: number) =>
  `${hex}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`;

/* ---------- Categorias criadas por padrão (despesas) ---------- */

export const DEFAULT_CATEGORIES: readonly { name: string; iconKey: CategoryIconKey; color: string }[] = [
  { name: 'Saúde', iconKey: 'health', color: COLOR.coral },
  { name: 'Lazer', iconKey: 'leisure', color: COLOR.purple },
  { name: 'Comida', iconKey: 'food', color: COLOR.orange },
  { name: 'Transporte', iconKey: 'car', color: COLOR.blue },
  { name: 'Compras', iconKey: 'shopping', color: COLOR.pink },
  { name: 'Moradia', iconKey: 'home', color: COLOR.teal },
  { name: 'Estudos', iconKey: 'studies', color: COLOR.indigo },
  { name: 'Viagens', iconKey: 'travel', color: COLOR.cyan },
  { name: 'Trabalho', iconKey: 'work', color: COLOR.bronze },
  { name: 'Contas', iconKey: 'bills', color: COLOR.amber },
];

export const ADDITIONAL_DEFAULT_CATEGORIES: readonly { name: string; iconKey: CategoryIconKey; color: string }[] = [
  { name: 'Academia', iconKey: 'fitness', color: COLOR.emerald },
  { name: 'Assinatura', iconKey: 'subscription', color: COLOR.blue },
  { name: 'Encontros', iconKey: 'dating', color: COLOR.pink },
];

export const PHONE_TRANSFER_DEFAULT_CATEGORIES: readonly { name: string; iconKey: CategoryIconKey; color: string }[] = [
  { name: 'Celular', iconKey: 'phone', color: COLOR.violet },
  { name: 'Transferência', iconKey: 'transfer', color: COLOR.slate },
];

export const DEFAULT_INCOME_CATEGORIES: readonly { name: string; iconKey: CategoryIconKey; color: string }[] = [
  { name: 'Salário', iconKey: 'salary', color: COLOR.emerald },
  { name: 'Freelance', iconKey: 'work', color: COLOR.blue },
  { name: 'Investimentos', iconKey: 'invest', color: COLOR.teal },
  { name: 'Outras receitas', iconKey: 'other', color: COLOR.purple },
];

/* ---------- Regras do formulário ---------- */

export const MAX_NAME_LENGTH = 30;
export const MAX_LIMIT_DIGITS = 11; // até R$ 999.999.999,99 (cabe em numeric(14,2))

export const normalizeName = (name: string) => name.trim().replace(/\s+/g, ' ');

// Compara nomes sem diferenciar maiúsculas/acentos: "Saude" == "saúde"
export const nameKey = (name: string) =>
  normalizeName(name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const defaultIconKeyForName = (name: string): CategoryIconKey | undefined =>
  [...DEFAULT_CATEGORIES, ...ADDITIONAL_DEFAULT_CATEGORIES, ...PHONE_TRANSFER_DEFAULT_CATEGORIES, ...DEFAULT_INCOME_CATEGORIES].find(
    (d) => nameKey(d.name) === nameKey(name),
  )?.iconKey;
