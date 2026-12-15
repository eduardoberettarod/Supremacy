import React, { memo } from 'react';
import HealthCard from '@/components/HealthCard';
import { formatVolume, splitVolume } from '@/utils/formatNumber';

type Props = {
  consumedMl: number | null;
  goalMl: number | null;
  loading?: boolean;
  onPress?: () => void;
};

// Consumo do dia, meta e progresso: três informações, uma barra.
function HydrationCard({ consumedMl, goalMl, loading, onPress }: Props) {
  const hasData = consumedMl !== null && goalMl !== null && goalMl > 0;

  if (!hasData) {
    return (
      <HealthCard
        icon="water-outline"
        title="Hidratação"
        value="—"
        caption={loading ? 'Carregando…' : 'Sem dados'}
        onPress={onPress}
      />
    );
  }

  const percent = Math.round((consumedMl / goalMl) * 100);
  const { value, unit } = splitVolume(consumedMl);

  return (
    <HealthCard
      icon="water-outline"
      title="Hidratação"
      value={value}
      unit={unit}
      caption={consumedMl >= goalMl ? `Meta de ${formatVolume(goalMl)} alcançada` : `${percent}% de ${formatVolume(goalMl)}`}
      progress={consumedMl / goalMl}
      onPress={onPress}
    />
  );
}

export default memo(HydrationCard);
