import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { dialog } from '@/components/Dialog';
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
      dialog.alert(`Excluir "${category.name}"?`, 'Essa ação não pode ser desfeita.', [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            remove(category.id).then(() => dialog.toast('Categoria excluída', 'delete')).catch((e: unknown) => dialog.toast('Não foi possível excluir', 'error', errorMessage(e)));
          },
        },
      ]),
    [remove],
  );

  const tabs: { key: Tab; label: string }[] = [
    { key: 'create', label: 'Nova categoria' },
    { key: 'list', label: `Minhas categorias${loaded ? ` (${categories.length})` : ''}` },
  ];

  return (
    <View style={styles.page}>
      <Scroll moduleGradient="finances">
        <FinanceScreenHeader
          title="Categorias"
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

        {/* As duas abas ficam montadas: trocar de aba não apaga o que foi digitado. */}
        <View style={tab === 'create' ? undefined : styles.hidden}>
          <CategoryInfoNote />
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
  tabs: { flexDirection: 'row', marginTop: 16, marginBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.surface.border },
  tab: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: colors.finances.medium },
  tabText: { color: colors.gray[400], fontFamily: fonts.medium, fontSize: 13 },
  tabTextActive: { color: colors.white, fontFamily: fonts.semibold },
  hidden: { display: 'none' },
});
