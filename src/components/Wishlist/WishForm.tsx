import React, { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

import { useUnsavedGuard } from '@/components/Dialog/useUnsavedGuard';
import { dialog } from '@/components/Dialog';
import MoneyInput from '@/components/Wishlist/MoneyInput';
import WishImage from '@/components/Wishlist/WishImage';
import { Button } from '@/components/Wishlist/ui';
import { WISH_CATEGORIES, wishCategoryOf } from '@/constants/wishCategories';
import type { WishlistInput, WishlistItem } from '@/services/wishlistService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { centsToNumber } from '@/utils/currency';
import { errorMessage } from '@/utils/errors';
import { normalizePurchaseUrl } from '@/utils/purchaseLink';
import { monthsUntil } from '@/utils/wishlistPlan';

type Props = {
  initial?: WishlistItem;
  onSubmit: (input: WishlistInput, reschedule: boolean, imageSource: string | null) => Promise<void>;
};

function Field({ label, style, ...rest }: TextInputProps & { label: string }) {
  return (
    <View style={styles.section}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...rest}
        accessibilityLabel={label}
        placeholderTextColor={colors.gray[500]}
        style={[styles.input, style]}
      />
    </View>
  );
}

export default function WishForm({ initial, onSubmit }: Props) {
  // Na edição, o prazo mostrado é o que ainda falta.
  const [initialMonths] = useState(() =>
    initial?.targetDate
      ? String(monthsUntil(initial.targetDate).months)
      : String(initial?.targetMonths ?? ''),
  );
  const [name, setName] = useState(initial?.name ?? '');
  const [digits, setDigits] = useState(initial?.price ? String(Math.round(initial.price * 100)) : '');
  const [category, setCategory] = useState(initial?.category ?? '');
  const [months, setMonths] = useState(initialMonths);
  const [description, setDescription] = useState(initial?.description ?? '');
  const [purchaseLocation, setPurchaseLocation] = useState(initial?.purchaseLocation ?? '');
  const [purchaseLocationIsLink, setPurchaseLocationIsLink] = useState(initial?.purchaseLocationIsLink ?? false);
  const [picked, setPicked] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const price = centsToNumber(digits);
  const locationIsValid =
    !purchaseLocationIsLink || !purchaseLocation.trim() || normalizePurchaseUrl(purchaseLocation) !== null;
  const valid =
    name.trim() !== '' &&
    category.trim() !== '' &&
    price > 0 &&
    Number(months) > 0 &&
    locationIsValid;

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled) setPicked(result.assets[0].uri);
    } catch (e) {
      dialog.toast('Não foi possível abrir a galeria', 'error', errorMessage(e));
    }
  };

  const snapshot = JSON.stringify([name, digits, category, months, description, purchaseLocation, purchaseLocationIsLink, picked]);
  const [savedSnapshot] = useState(snapshot);
  const guard = useUnsavedGuard(snapshot !== savedSnapshot, () => submit());

  const submit = async (): Promise<boolean> => {
    if (!valid || saving) return false;
    Keyboard.dismiss();
    setSaving(true);
    setError(null);
    guard.release();
    try {
      const reschedule = months !== initialMonths || !initial?.targetDate;
      await onSubmit(
        {
          name,
          price,
          category,
          description,
          months: Number(months),
          purchaseLocation,
          purchaseLocationIsLink,
        },
        reschedule,
        picked,
      );
      dialog.toast(initial ? 'Meta atualizada' : 'Meta criada');
      return true;
    } catch (e) {
      guard.hold();
      dialog.toast('Não foi possível salvar', 'error', errorMessage(e));
      setError(errorMessage(e));
      setSaving(false);
      return false;
    }
  };

  const preview = picked ?? initial?.imageUri ?? null;

  return (
    <View style={styles.root}>
      <Pressable onPress={pickImage} accessibilityRole="button" style={styles.picker}>
        <WishImage uri={preview} style={styles.preview} iconSize={48} />
        <Text style={styles.link}>{preview ? 'Trocar imagem' : 'Escolher imagem (opcional)'}</Text>
      </Pressable>

      <Field
        label="Nome do produto"
        placeholder="Ex.: Fone de ouvido"
        value={name}
        onChangeText={setName}
        maxLength={80}
      />

      <View style={styles.section}>
        <Text style={styles.label}>Valor do produto</Text>
        <MoneyInput digits={digits} onChange={setDigits} label="Valor do produto" />
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Categoria</Text>
        <View style={styles.chips}>
          {WISH_CATEGORIES.map((option) => {
            const selected = category !== '' && option === wishCategoryOf(category);
            return (
              <Pressable
                key={option}
                onPress={() => setCategory(option)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{option}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Field
        label={initial ? 'Meses até a compra' : 'Prazo para a compra (meses)'}
        placeholder="Ex.: 8"
        value={months}
        onChangeText={(text) => setMonths(text.replace(/\D/g, '').replace(/^0+/, '').slice(0, 3))}
        keyboardType="number-pad"
      />

      <Field
        label="Descrição (opcional)"
        placeholder="Modelo, cor, onde comprar"
        value={description}
        onChangeText={setDescription}
        multiline
        maxLength={500}
        style={styles.multiline}
      />

      <View style={styles.section}>
        <Text style={styles.label}>Onde comprar? (opcional)</Text>
        <TextInput
          accessibilityLabel="Onde comprar? (opcional)"
          placeholder={purchaseLocationIsLink ? 'https://exemplo.com/produto' : 'Ex.: Loja ou site'}
          placeholderTextColor={colors.gray[500]}
          value={purchaseLocation}
          onChangeText={setPurchaseLocation}
          autoCapitalize={purchaseLocationIsLink ? 'none' : 'sentences'}
          autoCorrect={!purchaseLocationIsLink}
          keyboardType={purchaseLocationIsLink ? 'url' : 'default'}
          style={styles.input}
        />
        <Pressable
          onPress={() => setPurchaseLocationIsLink((current) => !current)}
          accessibilityRole="checkbox"
          accessibilityLabel="O local informado é um link"
          accessibilityState={{ checked: purchaseLocationIsLink }}
          style={styles.checkboxRow}
        >
          <View style={[styles.checkbox, purchaseLocationIsLink && styles.checkboxChecked]}>
            {purchaseLocationIsLink && (
              <MaterialCommunityIcons name="check" size={16} color={colors.black} />
            )}
          </View>
          <Text style={styles.checkboxLabel}>O local informado é um link</Text>
        </Pressable>
        {!locationIsValid && (
          <Text style={styles.error}>Informe um link válido, começando com http:// ou https://.</Text>
        )}
      </View>

      {!!error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}

      <Button label={initial ? 'Salvar alterações' : 'Adicionar meta'} onPress={() => void submit()} disabled={!valid} busy={saving} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 22, marginTop: 24 },
  picker: { gap: 10 },
  preview: { width: '100%', aspectRatio: 1, borderRadius: 24 },
  link: { color: colors.finances.light, fontFamily: fonts.medium, fontSize: 13, textAlign: 'center' },
  section: { gap: 10 },
  label: { color: colors.gray[300], fontFamily: fonts.medium, fontSize: 13 },
  input: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.surface.border,
    color: colors.white,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  multiline: { minHeight: 96, paddingTop: 12, textAlignVertical: 'top' },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 2 },
  checkbox: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.gray[500],
  },
  checkboxChecked: { borderColor: colors.finances.light, backgroundColor: colors.finances.light },
  checkboxLabel: { color: colors.gray[300], fontFamily: fonts.regular, fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, borderWidth: 1, borderColor: colors.surface.border },
  chipSelected: { borderColor: colors.surface.borderStrong, backgroundColor: colors.onyx },
  chipText: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 12 },
  chipTextSelected: { color: colors.white },
  error: { color: colors.red[300], fontFamily: fonts.regular, fontSize: 13, textAlign: 'center' },
});
