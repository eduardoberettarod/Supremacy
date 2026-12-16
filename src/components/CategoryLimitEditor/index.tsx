import React from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { parsePercent, percentAmount, sanitizeDigits, sanitizePercent } from '@/utils/categoryLimit';
import type { LimitDraft, LimitMode } from '@/utils/categoryLimit';
import { withAlpha } from '@/constants/categoryOptions';
import { colors } from '@/theme/colors';
import { formatCentsInput, formatCurrency } from '@/utils/currency';
import { styles } from './style';

type Props = {
  draft: LimitDraft;
  onChange: (draft: LimitDraft) => void;
  color: string;
  salary: number | null;
  salaryLoaded: boolean;
  salaryLoading: boolean;
  salaryError: string | null;
  onRetrySalary: () => Promise<void>;
  onRegisterSalary: () => void;
};

const MODES: { key: LimitMode; label: string }[] = [
  { key: 'none', label: 'Sem teto' },
  { key: 'fixed', label: 'Valor fixo' },
  { key: 'percent', label: '% do salário' },
];

// Teto de uma categoria de DESPESA: sem teto, valor fixo ou % do salário mensal cadastrado.
export default function CategoryLimitEditor({
  draft,
  onChange,
  color,
  salary,
  salaryLoaded,
  salaryLoading,
  salaryError,
  onRetrySalary,
  onRegisterSalary,
}: Props) {
  const salaryAvailable = salaryLoaded && salary !== null;
  const noSalary = salaryLoaded && salary === null && !salaryError;
  const percentUnavailable = !salaryAvailable;

  const select = (mode: LimitMode) => {
    void Haptics.selectionAsync().catch(() => undefined);
    if (mode === 'percent' && percentUnavailable) {
      return;
    }
    onChange({ ...draft, mode });
  };

  const percent = parsePercent(draft.percentText);

  return (
    <View style={styles.section}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>Teto Orçamentário Mensal</Text>
        <Text style={styles.badge}>Opcional</Text>
      </View>

      <View style={styles.segmented} accessibilityRole="tablist">
        {MODES.map((item) => {
          const selected = item.key === draft.mode;
          const locked = item.key === 'percent' && percentUnavailable;
          return (
            <Pressable
              key={item.key}
              onPress={() => select(item.key)}
              accessibilityRole="button"
              accessibilityState={{ selected, disabled: locked }}
              accessibilityHint={
                !locked
                  ? undefined
                  : salaryLoading && !salaryLoaded
                    ? 'Aguarde a confirmação do salário mensal'
                    : salaryError
                      ? 'Tente carregar o salário novamente'
                      : 'Cadastre o salário mensal para usar esta opção'
              }
              style={[
                styles.segment,
                locked && styles.locked,
                selected && { borderColor: color, backgroundColor: withAlpha(color, 0.14) },
              ]}
            >
              {locked && <MaterialCommunityIcons name="lock-outline" size={12} color={colors.gray[400]} />}
              <Text style={[styles.segmentText, selected && styles.segmentTextSelected]} numberOfLines={1}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {salaryLoading && !salaryLoaded && (
        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color={colors.finances.light} />
          <Text style={styles.helper}>Verificando o salário para liberar tetos percentuais.</Text>
        </View>
      )}

      {!!salaryError && (
        <View style={styles.notice}>
          <Text style={styles.errorText} accessibilityLiveRegion="polite">
            {salaryError}
          </Text>
          <Pressable
            onPress={() => void onRetrySalary()}
            accessibilityRole="button"
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          >
            <Text style={[styles.linkText, { color }]}>Tentar carregar novamente</Text>
          </Pressable>
        </View>
      )}

      {draft.mode === 'none' && <Text style={styles.helper}>Sem limite de gastos para esta categoria.</Text>}

      {draft.mode === 'fixed' && (
        <>
          <View style={styles.inputBox}>
            <Text style={styles.prefix}>R$</Text>
            <TextInput
              value={formatCentsInput(draft.fixedDigits)}
              onChangeText={(text) => onChange({ ...draft, fixedDigits: sanitizeDigits(text) })}
              keyboardType="number-pad"
              placeholder="0,00"
              placeholderTextColor={colors.gray[500]}
              accessibilityLabel="Teto mensal em reais"
              style={styles.input}
            />
          </View>
          <Text style={styles.helper}>Defina um limite para receber alertas antes de ultrapassar suas metas.</Text>
        </>
      )}

      {draft.mode === 'percent' && salaryAvailable && (
        <>
          <View style={styles.inputBox}>
            <TextInput
              value={draft.percentText}
              onChangeText={(text) => onChange({ ...draft, percentText: sanitizePercent(text) })}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={colors.gray[500]}
              accessibilityLabel="Percentual do salário"
              style={styles.input}
            />
            <Text style={styles.prefix}>%</Text>
          </View>
          {salary !== null && percent !== null ? (
            <Text style={styles.preview}>
              {String(percent).replace('.', ',')}% de {formatCurrency(salary)} = {formatCurrency(percentAmount(salary, percent))}
            </Text>
          ) : (
            <Text style={styles.helper}>Informe um percentual entre 0,01% e 100%.</Text>
          )}
          {salary !== null && (
            <Text style={styles.helper}>
              O teto é recalculado automaticamente se o seu salário mudar. Salário base: {formatCurrency(salary)}.
            </Text>
          )}
        </>
      )}

      {noSalary && (
        <View style={styles.notice}>
          <View style={styles.noticeRow}>
            <MaterialCommunityIcons name="information-outline" size={18} color={colors.gray[400]} />
            <Text style={styles.noticeText} accessibilityLiveRegion="polite">
              Para definir o teto em porcentagem, cadastre primeiro seu salário mensal. Ele é só uma referência para o
              cálculo e não é registrado como receita.
            </Text>
          </View>
          <Pressable
            onPress={onRegisterSalary}
            accessibilityRole="button"
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          >
            <Text style={[styles.linkText, { color }]}>Cadastrar salário</Text>
          </Pressable>
        </View>
      )}

    </View>
  );
}
