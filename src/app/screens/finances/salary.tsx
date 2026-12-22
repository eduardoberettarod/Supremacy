import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { dialog } from '@/components/Dialog';
import { useUnsavedGuard } from '@/components/Dialog/useUnsavedGuard';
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

  const guard = useUnsavedGuard(touched && amount !== (salary ?? 0), () => submit());

  const submit = async (): Promise<boolean> => {
    if (!canSave) return false;
    Keyboard.dismiss();
    setSaving(true);
    setError(null);
    try {
      await save(amount);
      dialog.toast('Salário salvo');
      guard.release();
      router.back();
      return true;
    } catch (e) {
      dialog.toast('Não foi possível salvar', 'error', errorMessage(e));
      setError(errorMessage(e));
      return false;
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.page}>
      <Scroll moduleGradient="finances">
        <FinanceScreenHeader title="Salário" />

        <View style={styles.content}>
          <View style={styles.section}>
            <Text style={styles.label}>Valor mensal</Text>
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

          <Text style={styles.noteText}>
            Usado só para calcular tetos em porcentagem. Não é registrado como receita.
          </Text>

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
            onPress={() => void submit()}
            disabled={!canSave}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSave, busy: saving }}
            style={({ pressed }) => [styles.submit, !canSave && styles.dim, pressed && styles.pressed]}
          >
            {saving ? (
              <ActivityIndicator color={colors.black} />
            ) : (
              <Text style={styles.submitText}>Salvar salário</Text>
            )}
          </Pressable>
        </View>
      </Scroll>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { gap: 24, marginTop: 32 },
  section: { gap: 10 },
  label: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 13 },
  inputBox: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 64, borderBottomWidth: 1, borderBottomColor: colors.surface.borderStrong },
  prefix: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 20 },
  input: { flex: 1, color: colors.white, fontFamily: fonts.bold, fontSize: 36, paddingVertical: 0, fontVariant: ['tabular-nums'] },
  helper: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12 },
  noteText: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  errorBox: { alignItems: 'center', gap: 6 },
  error: { color: colors.red[300], fontFamily: fonts.regular, fontSize: 13, textAlign: 'center' },
  link: { color: colors.finances.light, fontFamily: fonts.medium, padding: 6 },
  submit: { height: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 25, backgroundColor: colors.finances.light },
  submitText: { color: colors.black, fontFamily: fonts.semibold, fontSize: 15 },
  dim: { opacity: 0.45 },
  pressed: { opacity: 0.8 },
});
