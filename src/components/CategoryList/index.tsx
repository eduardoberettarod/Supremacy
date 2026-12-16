import React, { memo, useMemo } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { iconGlyph, withAlpha } from '@/constants/categoryOptions';
import type { FinancialCategory } from '@/services/categoriesService';
import { colors } from '@/theme/colors';
import { formatCurrency } from '@/utils/currency';
import { styles } from './style';

type Props = {
  categories: FinancialCategory[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onDelete: (category: FinancialCategory) => void;
  onEdit: (category: FinancialCategory) => void;
  onCreate: () => void;
};

const Row = memo(function Row({ category, onDelete, onEdit }: { category: FinancialCategory; onDelete: Props['onDelete']; onEdit: Props['onEdit'] }) {
  const { limit } = category;
  const amount = category.monthlyLimit !== null ? formatCurrency(category.monthlyLimit) : null;
  const meta =
    category.type === 'income'
      ? 'Receita'
      : limit?.type === 'percent'
        ? `Teto ${String(limit.percent).replace('.', ',')}% do salário${amount ? ` · ${amount}` : ''}`
        : amount
          ? `Teto ${amount}/mês`
          : 'Sem teto definido';

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => onEdit(category)}
        accessibilityRole="button"
        accessibilityLabel={`Editar ${category.name}`}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
      <View style={[styles.badge, { backgroundColor: withAlpha(category.color, 0.14), borderColor: withAlpha(category.color, 0.4) }]}>
        <MaterialCommunityIcons name={iconGlyph(category.iconKey)} size={22} color={category.color} />
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>{category.name}</Text>
        <Text style={styles.meta}>{meta}</Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={20} color={colors.gray[600]} />
      </Pressable>
      <Pressable
        onPress={() => onDelete(category)}
        accessibilityRole="button"
        accessibilityLabel={`Excluir ${category.name}`}
        style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
      >
        <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.gray[500]} />
      </Pressable>
    </View>
  );
});

function CategoryList({ categories, loading, error, onRetry, onDelete, onEdit, onCreate }: Props) {
  const groups = useMemo(
    () => [
      { title: 'Despesas', items: categories.filter((c) => c.type === 'expense') },
      { title: 'Receitas', items: categories.filter((c) => c.type === 'income') },
    ],
    [categories],
  );

  if (categories.length === 0) {
    if (error) {
      return (
        <View style={styles.state}>
          <Text style={styles.stateError} accessibilityLiveRegion="polite">{error}</Text>
          <Pressable onPress={onRetry} accessibilityRole="button" style={styles.link}>
            <Text style={styles.linkText}>Tentar novamente</Text>
          </Pressable>
        </View>
      );
    }
    if (loading) {
      return (
        <View style={styles.state}>
          <ActivityIndicator color={colors.finances.light} />
        </View>
      );
    }
    return (
      <View style={styles.state}>
        <Text style={styles.stateText}>Você ainda não tem categorias.</Text>
        <Pressable onPress={onCreate} accessibilityRole="button" style={styles.link}>
          <Text style={styles.linkText}>Criar categoria</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {groups.map(
        (group) =>
          group.items.length > 0 && (
            <View key={group.title} style={styles.section}>
              <Text style={styles.sectionTitle}>{group.title} · {group.items.length}</Text>
              {group.items.map((category) => (
                <Row key={category.id} category={category} onDelete={onDelete} onEdit={onEdit} />
              ))}
            </View>
          ),
      )}
    </View>
  );
}

export default memo(CategoryList);
