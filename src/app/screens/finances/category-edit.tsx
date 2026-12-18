import React, { useCallback } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import CategoryForm from '@/components/CategoryForm';
import FinanceScreenHeader from '@/components/FinanceScreenHeader';
import Scroll from '@/components/Scroll';
import { useCategories } from '@/hooks/useCategories';
import { useSalary } from '@/hooks/useSalary';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

export default function CategoryEditScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { categories, loaded, error, update, reload } = useCategories();
  const {
    salary,
    loaded: salaryLoaded,
    loading: salaryLoading,
    error: salaryError,
    reload: reloadSalary,
  } = useSalary();

  const category = categories.find((item) => item.id === id);
  const openSalary = useCallback(() => router.push('/screens/finances/salary'), [router]);
  const goBack = useCallback(() => router.back(), [router]);

  return (
    <View style={styles.page}>
      <Scroll moduleGradient="finances">
        <FinanceScreenHeader
          title="Editar categoria"
          subtitle={category ? (category.type === 'expense' ? 'Despesa' : 'Receita') : undefined}
        />

        {category ? (
          // key: ao abrir outra categoria o formulário recomeça com os dados dela
          <CategoryForm
            key={category.id}
            initial={category}
            categories={categories}
            salary={salary}
            salaryLoaded={salaryLoaded}
            salaryLoading={salaryLoading}
            salaryError={salaryError}
            onRetrySalary={reloadSalary}
            onSubmit={(input) => update(category.id, input)}
            onDone={goBack}
            onRegisterSalary={openSalary}
          />
        ) : (
          <View style={styles.state}>
            {!loaded && !error ? (
              <ActivityIndicator color={colors.finances.light} />
            ) : (
              <>
                <Text style={error ? styles.error : styles.text}>{error ?? 'Categoria não encontrada.'}</Text>
                <Pressable onPress={error ? reload : goBack} accessibilityRole="button" style={styles.link}>
                  <Text style={styles.linkText}>{error ? 'Tentar novamente' : 'Voltar'}</Text>
                </Pressable>
              </>
            )}
          </View>
        )}
      </Scroll>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  state: { alignItems: 'center', gap: 12, paddingVertical: 48 },
  text: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 14, textAlign: 'center' },
  error: { color: colors.red[300], fontFamily: fonts.regular, fontSize: 13, textAlign: 'center' },
  link: { padding: 8 },
  linkText: { color: colors.finances.light, fontFamily: fonts.medium },
});
