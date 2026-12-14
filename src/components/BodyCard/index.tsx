import React, { memo } from 'react';
import { Text, View } from 'react-native';
import HealthCard from '@/components/HealthCard';
import { calculateBmi, formatDecimal } from '@/utils/body';
import { styles } from './style';

type Props = {
  weightKg: number | null;
  heightCm: number | null;
  loading?: boolean;
  onPress?: () => void;
};

// Ficha de medidas: linhas simples separadas por um filete.
function BodyCard({ weightKg, heightCm, loading, onPress }: Props) {
  const bmi = calculateBmi(weightKg, heightCm);
  const hasWeight = weightKg !== null;

  return (
    <HealthCard
      title="Dados corporais"
      value={hasWeight ? formatDecimal(weightKg, 1) : '—'}
      unit={hasWeight ? 'kg' : undefined}
      caption={hasWeight ? 'Peso atual' : loading ? 'Carregando…' : 'Toque para cadastrar'}
      onPress={onPress}
    >
      <View style={styles.row}>
        <Text style={styles.name}>Altura</Text>
        <Text style={styles.data}>{heightCm ? `${formatDecimal(heightCm / 100, 2)} m` : '—'}</Text>
      </View>
      <View style={[styles.row, styles.divider]}>
        <Text style={styles.name}>IMC</Text>
        <Text style={styles.data}>{bmi !== null ? formatDecimal(bmi, 1) : '—'}</Text>
      </View>
    </HealthCard>
  );
}

export default memo(BodyCard);
