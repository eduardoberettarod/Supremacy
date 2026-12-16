import React, { memo, useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import CategoryLimitEditor from '@/components/CategoryLimitEditor';
import {
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  DEFAULT_COLOR,
  DEFAULT_ICON_KEY,
  MAX_NAME_LENGTH,
  colorLabel,
  nameKey,
  normalizeName,
  withAlpha,
} from '@/constants/categoryOptions';
import type { CategoryIconKey } from '@/constants/categoryOptions';
import type { CategoryType, FinancialCategory, NewCategory } from '@/services/categoriesService';
import { colors } from '@/theme/colors';
import { EMPTY_DRAFT, draftFromLimit, draftToLimit } from '@/utils/categoryLimit';
import type { LimitDraft } from '@/utils/categoryLimit';
import { errorMessage } from '@/utils/errors';
import { styles } from './style';

type Props = {
  initial?: FinancialCategory; // presente = modo edição
  categories: FinancialCategory[];
  salary: number | null;
  salaryLoaded: boolean;
  salaryLoading: boolean;
  salaryError: string | null;
  onRetrySalary: () => Promise<void>;
  onSubmit: (input: NewCategory) => Promise<void>;
  onDone: () => void;
  onRegisterSalary: () => void;
};

const TYPES: { key: CategoryType; label: string }[] = [
  { key: 'expense', label: 'Despesa' },
  { key: 'income', label: 'Receita' },
];

const tick = () => {
  void Haptics.selectionAsync().catch(() => undefined);
};

// Estado próprio: digitar não re-renderiza o restante da tela.
function CategoryForm({
  initial,
  categories,
  salary,
  salaryLoaded,
  salaryLoading,
  salaryError,
  onRetrySalary,
  onSubmit,
  onDone,
  onRegisterSalary,
}: Props) {
  const editing = initial !== undefined;
  const [type, setType] = useState<CategoryType>(initial?.type ?? 'expense');
  const [name, setName] = useState(initial?.name ?? '');
  const [iconKey, setIconKey] = useState<CategoryIconKey>(initial?.iconKey ?? DEFAULT_ICON_KEY);
  const [color, setColor] = useState<string>(initial?.color ?? DEFAULT_COLOR);
  const [draft, setDraft] = useState<LimitDraft>(() => (initial ? draftFromLimit(initial.limit) : EMPTY_DRAFT));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = normalizeName(name);
  // Na edição a própria categoria não conta como duplicada.
  const duplicate = useMemo(
    () =>
      trimmed !== '' &&
      categories.some((c) => c.id !== initial?.id && c.type === type && nameKey(c.name) === nameKey(trimmed)),
    [categories, initial?.id, trimmed, type],
  );

  const { valid: limitValid, limit } = draftToLimit(draft);
  const percentBlocked = type === 'expense' && draft.mode === 'percent' && (!salaryLoaded || salary === null);
  const limitOk = type === 'income' || (limitValid && !percentBlocked);
  const nextLimit = type === 'expense' ? limit : null;
  const changed =
    !initial ||
    trimmed !== initial.name ||
    iconKey !== initial.iconKey ||
    color !== initial.color ||
    JSON.stringify(nextLimit) !== JSON.stringify(initial.limit);
  const canSubmit = trimmed !== '' && !duplicate && limitOk && changed && !saving;

  const pick = useCallback(<T,>(setter: (value: T) => void, value: T) => {
    tick();
    setter(value);
    setError(null);
  }, []);

  const submit = async () => {
    if (!canSubmit) return;
    Keyboard.dismiss();
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        name: trimmed,
        type,
        color,
        iconKey,
        limit: nextLimit,
      });
      if (!editing) {
        setType('expense');
        setName('');
        setIconKey(DEFAULT_ICON_KEY);
        setColor(DEFAULT_COLOR);
        setDraft(EMPTY_DRAFT);
      }
      onDone();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      {/* Tipo (o banco exige income/expense). Não muda depois de criada. */}
      {!editing && (
      <View style={styles.section}>
      <View style={styles.segmented}>
        {TYPES.map((item) => {
          const selected = item.key === type;
          return (
            <Pressable
              key={item.key}
              onPress={() => pick(setType, item.key)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[styles.segment, selected && { borderColor: color, backgroundColor: withAlpha(color, 0.14) }]}
            >
              <Text style={[styles.segmentText, selected && { color: colors.white }]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.helper}>
        {type === 'expense'
          ? 'Categorias de despesa podem ter teto orçamentário.'
          : 'Categorias de receita só classificam entradas de dinheiro. Para registrar um recebimento, crie uma movimentação.'}
      </Text>
      </View>
      )}

      {/* Nome */}
      <View style={styles.section}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>Nome da Categoria</Text>
          <Text style={styles.counter}>{name.length}/{MAX_NAME_LENGTH}</Text>
        </View>
        <View style={[styles.inputBox, duplicate && styles.inputBoxError]}>
          <MaterialCommunityIcons name="tag-outline" size={18} color={colors.gray[500]} />
          <TextInput
            value={name}
            onChangeText={(text) => {
              setName(text);
              setError(null);
            }}
            onSubmitEditing={submit}
            maxLength={MAX_NAME_LENGTH}
            placeholder="Ex.: Assinaturas & Software"
            placeholderTextColor={colors.gray[500]}
            returnKeyType="done"
            autoCapitalize="sentences"
            accessibilityLabel="Nome da categoria"
            style={styles.input}
          />
        </View>
        {duplicate && (
          <Text style={styles.fieldError} accessibilityLiveRegion="polite">
            Você já tem uma categoria com esse nome.
          </Text>
        )}
      </View>

      {/* Ícone */}
      <View style={styles.section}>
        <Text style={styles.label}>Ícone Representativo</Text>
        <View style={styles.panel}>
          {CATEGORY_ICONS.map((icon) => {
            const selected = icon.key === iconKey;
            return (
              <Pressable
                key={icon.key}
                onPress={() => pick(setIconKey, icon.key)}
                accessibilityRole="button"
                accessibilityLabel={icon.label}
                accessibilityState={{ selected }}
                style={styles.iconCell}
              >
                <View style={[styles.iconBox, selected && { borderColor: color, backgroundColor: withAlpha(color, 0.14) }]}>
                  <MaterialCommunityIcons name={icon.glyph} size={22} color={selected ? color : colors.gray[400]} />
                  <Text numberOfLines={1} style={[styles.iconLabel, selected && styles.iconLabelSelected]}>
                    {icon.label}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Cor */}
      <View style={styles.section}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>Identidade Visual</Text>
          <Text style={[styles.colorName, { color }]}>{colorLabel(color)}</Text>
        </View>
        <View style={styles.panel}>
          {CATEGORY_COLORS.map((item) => {
            const selected = item.value === color;
            return (
              <Pressable
                key={item.key}
                onPress={() => pick(setColor, item.value)}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                accessibilityState={{ selected }}
                style={styles.colorCell}
              >
                <View style={[styles.colorRing, selected && styles.colorRingSelected]}>
                  <View style={[styles.colorDot, { backgroundColor: item.value }]}>
                    {selected && <MaterialCommunityIcons name="check" size={16} color={colors.black} />}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Teto orçamentário (só para despesas) */}
      {type === 'expense' && (
        <CategoryLimitEditor
          draft={draft}
          onChange={(next) => {
            setDraft(next);
            setError(null);
          }}
          color={color}
          salary={salary}
          salaryLoaded={salaryLoaded}
          salaryLoading={salaryLoading}
          salaryError={salaryError}
          onRetrySalary={onRetrySalary}
          onRegisterSalary={onRegisterSalary}
        />
      )}

      {/* Dica */}
      <View style={styles.tip}>
        <View style={[styles.tipBadge, { backgroundColor: withAlpha(color, 0.16) }]}>
          <MaterialCommunityIcons name="trending-up" size={22} color={color} />
        </View>
        <View style={styles.tipBody}>
          <Text style={styles.tipTitle}>Dica Financeira</Text>
          <Text style={styles.tipText}>
            Categorias focadas ajudam você a identificar padrões e economizar no fim do mês.
          </Text>
        </View>
      </View>

      {!!error && (
        <Text style={styles.formError} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}

      <Pressable
        onPress={submit}
        disabled={!canSubmit}
        accessibilityRole="button"
        accessibilityState={{ disabled: !canSubmit, busy: saving }}
        style={({ pressed }) => [styles.submit, { backgroundColor: color }, !canSubmit && styles.dim, pressed && styles.pressed]}
      >
        {saving ? (
          <ActivityIndicator color={colors.black} />
        ) : (
          <>
            <MaterialCommunityIcons name={editing ? 'check-circle-outline' : 'plus-circle-outline'} size={20} color={colors.black} />
            <Text style={styles.submitText}>{editing ? 'Salvar alterações' : 'Criar Categoria'}</Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

export default memo(CategoryForm);
