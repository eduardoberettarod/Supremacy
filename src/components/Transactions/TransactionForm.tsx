import React, { useMemo, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { dialog } from '@/components/Dialog';
import { useUnsavedGuard } from '@/components/Dialog/useUnsavedGuard';
import DateInput from '@/components/Recurring/DateInput';
import TypeSwitch from '@/components/Transactions/TypeSwitch';
import MoneyInput from '@/components/Wishlist/MoneyInput';
import { Button } from '@/components/Wishlist/ui';
import { iconGlyph, withAlpha } from '@/constants/categoryOptions';
import { useCategories } from '@/hooks/useCategories';
import type { Transaction, TransactionInput, TransactionType } from '@/services/transactionsService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { centsToNumber } from '@/utils/currency';
import { errorMessage } from '@/utils/errors';
import { dateToDigits, parseDateDigits } from '@/utils/recurrence';
import { todayLocal } from '@/utils/transactionsDisplay';

type Props = {
  initial?: Transaction;
  onSubmit: (input: TransactionInput) => Promise<void>;
};

function Chip({ label, selected, onPress, children }: { label: string; selected: boolean; onPress: () => void; children?: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }} style={[styles.chip, selected && styles.chipSelected]}>
      {children}
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export default function TransactionForm({ initial, onSubmit }: Props) {
  const router = useRouter();
  const { categories, loaded: categoriesLoaded } = useCategories();

  const [type, setType] = useState<TransactionType>(initial?.type ?? 'expense');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [digits, setDigits] = useState(initial ? String(Math.round(initial.amount * 100)) : '');
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '');
  const [dateDigits, setDateDigits] = useState(dateToDigits(initial?.date ?? todayLocal()));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const options = useMemo(() => categories.filter((category) => category.type === type), [categories, type]);
  const amount = centsToNumber(digits);
  const date = parseDateDigits(dateDigits);
  const valid = description.trim() !== '' && amount > 0 && date !== null;

  // A categoria é de um tipo só: ao trocar entre receita e despesa, a escolha anterior é descartada.
  const changeType = (next: TransactionType) => {
    if (next === type) return;
    setType(next);
    setCategoryId('');
  };

  const snapshot = JSON.stringify([type, description, digits, categoryId, dateDigits]);
  const [savedSnapshot] = useState(snapshot);
  const guard = useUnsavedGuard(snapshot !== savedSnapshot, () => submit());

  const submit = async (): Promise<boolean> => {
    if (!valid || saving || !date) return false;
    Keyboard.dismiss();
    setSaving(true);
    setError(null);
    guard.release();
    try {
      await onSubmit({ type, description, amount, categoryId: categoryId || null, date });
      dialog.toast(initial ? 'Movimentação atualizada' : 'Movimentação adicionada');
      return true;
    } catch (e) {
      guard.hold();
      dialog.toast('Não foi possível salvar', 'error', errorMessage(e));
      setError(errorMessage(e));
      setSaving(false);
      return false;
    }
  };

  return (
    <View style={styles.root}>
      <TypeSwitch value={type} onChange={changeType} />

      <View style={styles.section}>
        <Text style={styles.label}>Descrição</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder={type === 'income' ? 'Ex.: Salário' : 'Ex.: Mercado'}
          placeholderTextColor={colors.gray[500]}
          maxLength={60}
          accessibilityLabel="Descrição da movimentação"
          style={styles.input}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Valor</Text>
        <MoneyInput digits={digits} onChange={setDigits} label="Valor da movimentação" />
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Categoria (opcional)</Text>
        {options.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.hint}>
              {categoriesLoaded
                ? `Nenhuma categoria de ${type === 'income' ? 'receita' : 'despesa'} cadastrada.`
                : 'Carregando categorias...'}
            </Text>
            {categoriesLoaded && (
              <Pressable onPress={() => router.push('/screens/finances/categories')} accessibilityRole="button">
                <Text style={styles.link}>Cadastrar categoria</Text>
              </Pressable>
            )}
          </View>
        ) : (
          <View style={styles.chips}>
            {options.map((item) => (
              <Chip
                key={item.id}
                label={item.name}
                selected={item.id === categoryId}
                onPress={() => setCategoryId(item.id === categoryId ? '' : item.id)}
              >
                <View style={[styles.dot, { backgroundColor: withAlpha(item.color, 0.18) }]}>
                  <MaterialCommunityIcons name={iconGlyph(item.iconKey)} size={14} color={item.color} />
                </View>
              </Chip>
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Data</Text>
        <DateInput digits={dateDigits} onChange={setDateDigits} label="Data da movimentação" />
        {!date && dateDigits.length === 8 && <Text style={styles.error}>Data inválida.</Text>}
      </View>

      {!!error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}

      <Button
        label={initial ? 'Salvar alterações' : type === 'income' ? 'Adicionar receita' : 'Adicionar despesa'}
        onPress={() => void submit()}
        disabled={!valid}
        busy={saving}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 22, marginTop: 24 },
  section: { gap: 10 },
  label: { color: colors.gray[300], fontFamily: fonts.medium, fontSize: 13 },
  hint: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12, lineHeight: 18 },
  link: { color: colors.finances.light, fontFamily: fonts.medium, fontSize: 13 },
  input: {
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.surface.border,
    color: colors.white,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.surface.border,
  },
  chipSelected: { borderColor: colors.finances.medium, backgroundColor: colors.onyx },
  chipText: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 12 },
  chipTextSelected: { color: colors.white },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  empty: { gap: 8 },
  error: { color: colors.red[300], fontFamily: fonts.regular, fontSize: 13, textAlign: 'center' },
});
