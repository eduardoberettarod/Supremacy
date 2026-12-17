import React, { useState } from 'react';
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import MoneyInput from '@/components/Wishlist/MoneyInput';
import WishImage from '@/components/Wishlist/WishImage';
import { Button } from '@/components/Wishlist/ui';
import type { WishlistInput, WishlistItem } from '@/services/wishlistService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { centsToNumber } from '@/utils/currency';
import { errorMessage } from '@/utils/errors';
import { monthsUntil } from '@/utils/wishlistPlan';

const SUGGESTIONS = ['Eletrônicos', 'Casa', 'Vestuário', 'Lazer', 'Estudos', 'Saúde'];

type Props = {
  initial?: WishlistItem;
  categories: string[]; // categorias já usadas pelo usuário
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

export default function WishForm({ initial, categories, onSubmit }: Props) {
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
  const [picked, setPicked] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const price = centsToNumber(digits);
  const valid = name.trim() !== '' && category.trim() !== '' && price > 0 && Number(months) > 0;
  const options = Array.from(new Set([...categories.filter(Boolean), ...SUGGESTIONS]));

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
      Alert.alert('Não foi possível abrir a galeria', errorMessage(e));
    }
  };

  const submit = async () => {
    if (!valid || saving) return;
    Keyboard.dismiss();
    setSaving(true);
    setError(null);
    try {
      const reschedule = months !== initialMonths || !initial?.targetDate;
      await onSubmit({ name, price, category, description, months: Number(months) }, reschedule, picked);
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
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
        <Field
          label="Categoria"
          placeholder="Digite ou escolha abaixo"
          value={category}
          onChangeText={setCategory}
          maxLength={30}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.chips}>
            {options.map((option) => (
              <Pressable
                key={option}
                onPress={() => setCategory(option)}
                accessibilityRole="button"
                accessibilityState={{ selected: option === category }}
                style={[styles.chip, option === category && styles.chipSelected]}
              >
                <Text style={[styles.chipText, option === category && styles.chipTextSelected]}>{option}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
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

      {!!error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}

      <Button label={initial ? 'Salvar alterações' : 'Adicionar desejo'} onPress={submit} disabled={!valid} busy={saving} />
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
  chips: { flexDirection: 'row', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, borderWidth: 1, borderColor: colors.surface.border },
  chipSelected: { borderColor: colors.finances.medium, backgroundColor: colors.surface.raised },
  chipText: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 12 },
  chipTextSelected: { color: colors.white },
  error: { color: colors.red[300], fontFamily: fonts.regular, fontSize: 13, textAlign: 'center' },
});
