import React, { useCallback, useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import MoneyInput from '@/components/Wishlist/MoneyInput';
import { Button, StateView } from '@/components/Wishlist/ui';
import { useAuth } from '@/contexts/AuthContext';
import { useCategories } from '@/hooks/useCategories';
import { fetchAccounts } from '@/services/wishlistService';
import type { Account, PurchaseInput } from '@/services/wishlistService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { centsToNumber, formatCurrency } from '@/utils/currency';
import { errorMessage } from '@/utils/errors';

type Props = {
  price: number;
  busy: boolean;
  onConfirm: (input: PurchaseInput) => void;
  onCancel: () => void;
};

function Chips({
  options,
  selected,
  onSelect,
}: {
  options: Account[];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <View style={styles.chips}>
      {options.map((option) => {
        const active = option.id === selected;
        return (
          <Pressable
            key={option.id}
            onPress={() => onSelect(option.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.chip, active && styles.chipSelected]}
          >
            <Text style={[styles.chipText, active && styles.chipTextSelected]}>{option.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Confirmação da compra: deixa claro que uma despesa será lançada.
export default function PurchasePanel({ price, busy, onConfirm, onCancel }: Props) {
  const userId = useAuth().session?.user.id ?? '';
  const categories = useCategories().categories.filter((category) => category.type === 'expense');
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [digits, setDigits] = useState(price ? String(Math.round(price * 100)) : '');
  const amount = centsToNumber(digits);

  const load = useCallback(() => {
    setError(null);
    fetchAccounts(userId)
      .then((list) => {
        setAccounts(list);
        setAccountId(list[0]?.id ?? null);
      })
      .catch((e: unknown) => setError(errorMessage(e)));
  }, [userId]);
  useEffect(load, [load]);

  return (
    <View style={styles.panel}>
      <Text style={styles.label}>Valor pago</Text>
      <MoneyInput digits={digits} onChange={setDigits} label="Valor pago" />

      {!accounts ? (
        <StateView loading={!error} message={error ?? undefined} action="Tentar novamente" onAction={load} />
      ) : (
        <>
          <Text style={styles.label}>Conta</Text>
          {accounts.length > 0 ? (
            <Chips options={accounts} selected={accountId} onSelect={setAccountId} />
          ) : (
            <Text style={styles.note}>Você ainda não tem conta. A conta “Carteira” será criada.</Text>
          )}
        </>
      )}

      {categories.length > 0 && (
        <>
          <Text style={styles.label}>Categoria da despesa (opcional)</Text>
          <Chips
            options={categories}
            selected={categoryId}
            onSelect={(id) => setCategoryId((current) => (current === id ? null : id))}
          />
        </>
      )}

      <Text style={styles.note}>Uma despesa de {formatCurrency(amount)} será lançada no Financeiro.</Text>
      <Button
        label="Confirmar compra"
        busy={busy}
        disabled={!accounts || amount <= 0}
        onPress={() => {
          Keyboard.dismiss();
          onConfirm({ amount, accountId, categoryId });
        }}
      />
      <Button label="Cancelar" variant="secondary" onPress={onCancel} disabled={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.card,
  },
  label: { color: colors.gray[300], fontFamily: fonts.medium, fontSize: 13 },
  note: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, borderWidth: 1, borderColor: colors.surface.border },
  chipSelected: { borderColor: colors.finances.medium, backgroundColor: colors.surface.raised },
  chipText: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 12 },
  chipTextSelected: { color: colors.white },
});
