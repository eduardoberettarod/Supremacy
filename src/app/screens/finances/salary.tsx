import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import FinanceScreenHeader from '@/components/FinanceScreenHeader';
import Scroll from '@/components/Scroll';
import { useSalary } from '@/hooks/useSalary';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { centsToNumber, formatCentsInput, formatCurrency } from '@/utils/currency';
import { sanitizeDigits } from '@/utils/categoryLimit';
import { errorMessage } from '@/utils/errors';

export default function SalaryScreen() {
  const router = useRouter();
  const { salary, loaded, error: loadError, save, reload } = useSalary();
  const [digits, setDigits] = useState('');
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Preenche o campo com o salário já cadastrado (sem sobrescrever o que o usuário já digitou).
  useEffect(() => {
    if (!touched && salary !== null) setDigits(String(Math.round(salary * 100)));
  }, [salary, touched]);

  const amount = centsToNumber(digits);
  const canSave = amount > 0 && amount !== salary && !saving;

  const submit = async () => {
    if (!canSave) return;
    Keyboard.dismiss();
    setSaving(true);
    setError(null);
    try {
      await save(amount);
      router.back();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.page}>
      <Scroll>
        <FinanceScreenHeader title="Salário mensal" subtitle="Finanças • Referência" />

        <View style={styles.content}>
          <View style={styles.section}>
            <Text style={styles.label}>Salário mensal</Text>
            <View style={styles.inputBox}>
              <Text style={styles.prefix}>R$</Text>
              <TextInput
                value={formatCentsInput(digits)}
                onChangeText={(text) => {
                  setTouched(true);
                  setDigits(sanitizeDigits(text));
                  setError(null);
                }}
                keyboardType="number-pad"
                placeholder="0,00"
                placeholderTextColor={colors.gray[500]}
                accessibilityLabel="Salário mensal"
                style={styles.input}
              />
            </View>
            {salary !== null && <Text style={styles.helper}>Salário atual: {formatCurrency(salary)}.</Text>}
            {!loaded && !loadError && <ActivityIndicator color={colors.finances.light} />}
          </View>

          <View style={styles.note}>
            <MaterialCommunityIcons name="information-outline" size={18} color={colors.gray[400]} />
            <Text style={styles.noteText}>
              Serve apenas de referência para calcular tetos em porcentagem das categorias de despesa, que são
              recalculados quando você altera o salário. Ele não é registrado como receita: o recebimento continua
              sendo uma movimentação que você cria.
            </Text>
          </View>

          {!!(error ?? loadError) && (
            <View style={styles.errorBox}>
              <Text style={styles.error} accessibilityLiveRegion="polite">{error ?? loadError}</Text>
              {!error && (
                <Pressable onPress={reload} accessibilityRole="button">
                  <Text style={styles.link}>Tentar novamente</Text>
                </Pressable>
              )}
            </View>
          )}

          <Pressable
            onPress={submit}
            disabled={!canSave}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSave, busy: saving }}
            style={({ pressed }) => [styles.submit, !canSave && styles.dim, pressed && styles.pressed]}
          >
            {saving ? (
              <ActivityIndicator color={colors.black} />
            ) : (
              <>
                <MaterialCommunityIcons name="check-circle-outline" size={20} color={colors.black} />
                <Text style={styles.submitText}>Salvar salário</Text>
              </>
            )}
          </Pressable>
        </View>
      </Scroll>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { gap: 22, marginTop: 24 },
  section: { gap: 10 },
  label: { color: colors.white, fontFamily: fonts.semibold, fontSize: 14 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
  },
  prefix: { color: colors.gray[400], fontFamily: fonts.bold, fontSize: 16 },
  input: { flex: 1, color: colors.white, fontFamily: fonts.bold, fontSize: 18, paddingVertical: 0 },
  helper: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12 },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.surface.border,
  },
  noteText: { flex: 1, color: colors.gray[400], fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  errorBox: { alignItems: 'center', gap: 6 },
  error: { color: colors.red[300], fontFamily: fonts.regular, fontSize: 13, textAlign: 'center' },
  link: { color: colors.finances.light, fontFamily: fonts.medium, padding: 6 },
  submit: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 27,
    backgroundColor: colors.finances.light,
  },
  submitText: { color: colors.black, fontFamily: fonts.bold, fontSize: 16 },
  dim: { opacity: 0.45 },
  pressed: { opacity: 0.8 },
});
