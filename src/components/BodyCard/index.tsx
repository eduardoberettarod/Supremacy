import React, { memo } from 'react';
import HealthCard from '@/components/HealthCard';
import { calculateBmi, formatDecimal } from '@/utils/body';

type Props = {
  weightKg: number | null;
  heightCm: number | null;
  loading?: boolean;
  onPress?: () => void;
};

// Peso em destaque; altura e IMC em uma única linha de apoio.
function BodyCard({ weightKg, heightCm, loading, onPress }: Props) {
  const bmi = calculateBmi(weightKg, heightCm);
  const hasWeight = weightKg !== null;

  const details = [
    heightCm ? `${formatDecimal(heightCm / 100, 2)} m` : null,
    bmi !== null ? `IMC ${formatDecimal(bmi, 1)}` : null,
  ].filter(Boolean).join(' · ');

  return (
    <HealthCard
      icon="human"
      title="Dados corporais"
      value={hasWeight ? formatDecimal(weightKg, 1) : '—'}
      unit={hasWeight ? 'kg' : undefined}
      caption={hasWeight ? details || 'Altura não informada' : loading ? 'Carregando…' : 'Toque para cadastrar'}
      onPress={onPress}
    />
  );
}

export default memo(BodyCard);
