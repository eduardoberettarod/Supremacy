import React, { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import CategoryForm from '@/components/CategoryForm';
import CategoryInfoNote from '@/components/CategoryInfoNote';
import FinanceScreenHeader from '@/components/FinanceScreenHeader';
import CategoryList from '@/components/CategoryList';
import Scroll from '@/components/Scroll';
import { useCategories } from '@/hooks/useCategories';
import { useSalary } from '@/hooks/useSalary';
import type { FinancialCategory } from '@/services/categoriesService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { errorMessage } from '@/utils/errors';

type Tab = 'create' | 'list';

export default function CategoriesScreen() {
  const router = useRouter();
  const { categories, loaded, loading, error, create, remove, reload } = useCategories();
  const {
    salary,
    loaded: salaryLoaded,
    loading: salaryLoading,
    error: salaryError,
    reload: reloadSalary,
  } = useSalary();
  const [tab, setTab] = useState<Tab>('create');

  const showList = useCallback(() => setTab('list'), []);
  const showCreate = useCallback(() => setTab('create'), []);
  const openSalary = useCallback(() => router.push('/screens/finances/salary'), [router]);
  const openEdit = useCallback(
    (category: FinancialCategory) =>
      router.push({ pathname: '/screens/finances/category-edit', params: { id: category.id } }),
    [router],
  );

  const confirmDelete = useCallback(
    (category: FinancialCategory) =>
      Alert.alert(`Excluir "${category.name}"?`, 'Essa ação não pode ser desfeita.', [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            remove(category.id).catch((e: unknown) => Alert.alert('Não foi possível excluir', errorMessage(e)));
          },
        },
      ]),
    [remove],
  );

  const tabs: { key: Tab; label: string }[] = [
    { key: 'create', label: 'Criar categoria' },
    { key: 'list', label: `Minhas categorias${loaded ? ` (${categories.length})` : ''}` },
  ];

  return (
    <View style={styles.page}>
      <Scroll>
        <FinanceScreenHeader
          title="Categorias"
          subtitle="Finanças • Organização"
        />

        <View style={styles.tabs} accessibilityRole="tablist">
          {tabs.map((item) => {
            const active = item.key === tab;
            return (
              <Pressable
                key={item.key}
                onPress={() => setTab(item.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[styles.tab, active && styles.tabActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]} numberOfLines={1}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <CategoryInfoNote />

        {/* As duas abas ficam montadas: trocar de aba não apaga o que foi digitado. */}
        <View style={tab === 'create' ? undefined : styles.hidden}>
          <CategoryForm
            categories={categories}
            salary={salary}
            salaryLoaded={salaryLoaded}
            salaryLoading={salaryLoading}
            salaryError={salaryError}
            onRetrySalary={reloadSalary}
            onSubmit={create}
            onDone={showList}
            onRegisterSalary={openSalary}
          />
        </View>
        <View style={tab === 'list' ? undefined : styles.hidden}>
          <CategoryList
            categories={categories}
            loading={loading}
            error={error}
            onRetry={reload}
            onDelete={confirmDelete}
            onEdit={openEdit}
            onCreate={showCreate}
          />
        </View>
      </Scroll>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  tabs: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 20,
    padding: 4,
    borderRadius: 20,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.surface.border,
  },
  tab: {
    flex: 1,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabActive: { backgroundColor: colors.surface.raised, borderColor: colors.surface.borderStrong },
  tabText: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 13 },
  tabTextActive: { color: colors.white, fontFamily: fonts.semibold },
  hidden: { display: 'none' },
});
