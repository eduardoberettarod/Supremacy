import React, { memo } from 'react';
import HealthCard from '@/components/HealthCard';
import { formatDuration } from '@/utils/sleep';

type Props = {
  bedtime: string | null; // "HH:MM"
  wakeTime: string | null; // "HH:MM"
  durationMinutes: number | null;
  loading?: boolean;
  onPress?: () => void;
};

// Duração da última noite; os horários entram como apoio, sem linha do tempo.
function SleepCard({ bedtime, wakeTime, durationMinutes, loading, onPress }: Props) {
  const hasRecord = bedtime !== null && wakeTime !== null && durationMinutes !== null;

  return (
    <HealthCard
      icon="sleep"
      title="Sono"
      value={hasRecord ? formatDuration(durationMinutes) : '—'}
      caption={hasRecord ? `${bedtime} – ${wakeTime}` : loading ? 'Carregando…' : 'Toque para registrar'}
      onPress={onPress}
    />
  );
}

export default memo(SleepCard);
