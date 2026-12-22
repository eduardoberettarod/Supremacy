import React, { useMemo, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';

import { useUnsavedGuard } from '@/components/Dialog/useUnsavedGuard';
import { dialog } from '@/components/Dialog';
import DateInput from '@/components/Recurring/DateInput';
import ExpenseIcon from '@/components/Recurring/ExpenseIcon';
import MoneyInput from '@/components/Wishlist/MoneyInput';
import { Button } from '@/components/Wishlist/ui';
import { iconGlyph, withAlpha } from '@/constants/categoryOptions';
import { useCategories } from '@/hooks/useCategories';
import type { ImageChange } from '@/hooks/useRecurringExpenses';
import { PAYMENT_METHODS } from '@/services/recurringExpensesService';
import type { PaymentMethod, RecurringExpense, RecurringExpenseInput } from '@/services/recurringExpensesService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { centsToNumber } from '@/utils/currency';
import { errorMessage } from '@/utils/errors';
import {
  FREQUENCY_LABELS,
  dateToDigits,
  parseDateDigits,
  scheduleSummary,
  shortMonthNote,
} from '@/utils/recurrence';
import type { Frequency } from '@/utils/recurrence';

type Props = {
  initial?: RecurringExpense;
  onSubmit: (input: RecurringExpenseInput, image: ImageChange) => Promise<void>;
};

const FREQUENCIES = Object.keys(FREQUENCY_LABELS) as Frequency[];

function Chip({ label, selected, onPress, children }: { label: string; selected: boolean; onPress: () => void; children?: React.ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      {children}
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export default function ExpenseForm({ initial, onSubmit }: Props) {
  const router = useRouter();
  const { categories, loaded: categoriesLoaded } = useCategories();
  const expenseCategories = useMemo(() => categories.filter((category) => category.type === 'expense'), [categories]);

  const [name, setName] = useState(initial?.name ?? '');
  const [digits, setDigits] = useState(initial ? String(Math.round(initial.amount * 100)) : '');
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '');
  const [frequency, setFrequency] = useState<Frequency>(initial?.frequency ?? 'monthly');
  const [dateDigits, setDateDigits] = useState(initial ? dateToDigits(initial.startDate) : '');
  const [method, setMethod] = useState<PaymentMethod | ''>(initial?.paymentMethod ?? '');
  const [picked, setPicked] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amount = centsToNumber(digits);
  const startDate = parseDateDigits(dateDigits);
  const valid = name.trim() !== '' && amount > 0 && categoryId !== '' && startDate !== null && method !== '';
  const category = categories.find((item) => item.id === categoryId);
  const preview = picked ?? (removed ? null : (initial?.imageUri ?? null));
  const note = startDate ? shortMonthNote(startDate, frequency) : null;

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (!result.canceled) {
        setPicked(result.assets[0].uri);
        setRemoved(false);
      }
    } catch (e) {
      dialog.toast('Não foi possível abrir a galeria', 'error', errorMessage(e));
    }
  };

  const removeImage = () => {
    setPicked(null);
    setRemoved(true);
  };

  const snapshot = JSON.stringify([name, digits, categoryId, frequency, dateDigits, method, picked, removed]);
  const [savedSnapshot] = useState(snapshot);
  const guard = useUnsavedGuard(snapshot !== savedSnapshot, () => submit());

  const submit = async (): Promise<boolean> => {
    if (!valid || saving || !startDate || !method) return false;
    Keyboard.dismiss();
    setSaving(true);
    setError(null);
    guard.release();
    try {
      const image: ImageChange = picked ? { uri: picked } : removed ? 'remove' : 'keep';
      await onSubmit({ name, amount, categoryId, frequency, paymentMethod: method, startDate }, image);
      dialog.toast(initial ? 'Despesa atualizada' : 'Despesa adicionada');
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
      <View style={styles.logoRow}>
        <Pressable onPress={pickImage} accessibilityRole="button" accessibilityLabel="Escolher imagem">
          <ExpenseIcon uri={preview} category={category} size={72} />
        </Pressable>
        <View style={styles.logoText}>
          <Pressable onPress={pickImage} accessibilityRole="button">
            <Text style={styles.link}>{preview ? 'Trocar imagem' : 'Adicionar logo (opcional)'}</Text>
          </Pressable>
          {preview ? (
            <Pressable onPress={removeImage} accessibilityRole="button">
              <Text style={styles.removeLink}>Remover imagem</Text>
            </Pressable>
          ) : (
            <Text style={styles.hint}>Sem imagem, usamos o ícone da categoria.</Text>
          )}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Nome da despesa</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Ex.: Netflix"
          placeholderTextColor={colors.gray[500]}
          maxLength={60}
          accessibilityLabel="Nome da despesa"
          style={styles.input}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Valor</Text>
        <MoneyInput digits={digits} onChange={setDigits} label="Valor da despesa" />
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Categoria</Text>
        {expenseCategories.length === 0 ? (
          <View style={styles.emptyCategories}>
            <Text style={styles.hint}>
              {categoriesLoaded ? 'Nenhuma categoria de despesa cadastrada.' : 'Carregando categorias...'}
            </Text>
            {categoriesLoaded && (
              <Pressable onPress={() => router.push('/screens/finances/categories')} accessibilityRole="button">
                <Text style={styles.link}>Cadastrar categoria</Text>
              </Pressable>
            )}
          </View>
        ) : (
          <View style={styles.chips}>
            {expenseCategories.map((item) => (
              <Chip key={item.id} label={item.name} selected={item.id === categoryId} onPress={() => setCategoryId(item.id)}>
                <View style={[styles.dot, { backgroundColor: withAlpha(item.color, 0.18) }]}>
                  <MaterialCommunityIcons name={iconGlyph(item.iconKey)} size={14} color={item.color} />
                </View>
              </Chip>
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Frequência</Text>
        <View style={styles.chips}>
          {FREQUENCIES.map((option) => (
            <Chip key={option} label={FREQUENCY_LABELS[option]} selected={option === frequency} onPress={() => setFrequency(option)} />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Data do primeiro vencimento</Text>
        <DateInput digits={dateDigits} onChange={setDateDigits} label="Data do primeiro vencimento" />
        {startDate ? (
          <Text style={styles.hint}>
            {scheduleSummary(startDate, frequency)}
            {note ? `. ${note}` : ''}
          </Text>
        ) : (
          dateDigits.length === 8 && <Text style={styles.error}>Data inválida.</Text>
        )}
        {initial && (
          <Text style={styles.hint}>Alterar a data ou a frequência recalcula o próximo vencimento. O histórico é mantido.</Text>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Forma de pagamento</Text>
        <View style={styles.chips}>
          {PAYMENT_METHODS.map((option) => (
            <Chip key={option.key} label={option.label} selected={option.key === method} onPress={() => setMethod(option.key)} />
          ))}
        </View>
      </View>

      {!!error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}

      <Button label={initial ? 'Salvar alterações' : 'Criar despesa recorrente'} onPress={() => void submit()} disabled={!valid} busy={saving} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 22, marginTop: 24 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  logoText: { flex: 1, gap: 6 },
  section: { gap: 10 },
  label: { color: colors.gray[300], fontFamily: fonts.medium, fontSize: 13 },
  hint: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12, lineHeight: 18 },
  link: { color: colors.finances.light, fontFamily: fonts.medium, fontSize: 13 },
  removeLink: { color: colors.red[300], fontFamily: fonts.medium, fontSize: 13 },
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
  emptyCategories: { gap: 8 },
  error: { color: colors.red[300], fontFamily: fonts.regular, fontSize: 13, textAlign: 'center' },
});
