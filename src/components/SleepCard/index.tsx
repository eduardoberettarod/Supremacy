import React, { memo } from 'react';
import { Text, View } from 'react-native';
import HealthCard from '@/components/HealthCard';
import { formatDuration } from '@/utils/sleep';
import { styles } from './style';

type Props = {
  bedtime: string | null; // "HH:MM"
  wakeTime: string | null; // "HH:MM"
  durationMinutes: number | null;
  loading?: boolean;
  onPress?: () => void;
};

// Janela exibida na linha do tempo: das 20h às 12h.
const WINDOW_START = 20 * 60;
const WINDOW = 16 * 60;
const DAY = 24 * 60;

const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

// Linha da noite: mostra quando a pessoa dormiu e acordou.
function SleepCard({ bedtime, wakeTime, durationMinutes, loading, onPress }: Props) {
  const hasRecord = bedtime !== null && wakeTime !== null && durationMinutes !== null;

  let left = 0;
  let width = 0;
  if (hasRecord) {
    const offset = (toMinutes(bedtime) - WINDOW_START + DAY) % DAY;
    left = Math.min(offset, WINDOW);
    width = Math.min(durationMinutes, WINDOW - left);
  }

  return (
    <HealthCard
      title="Sono"
      value={hasRecord ? formatDuration(durationMinutes) : '—'}
      caption={hasRecord ? 'Última noite' : loading ? 'Carregando…' : 'Toque para registrar'}
      onPress={onPress}
    >
      <View style={styles.track}>
        {hasRecord && (
          <View
            style={[
              styles.sleep,
              { left: `${(left / WINDOW) * 100}%`, width: `${(width / WINDOW) * 100}%` },
            ]}
          />
        )}
      </View>
      <View style={styles.times}>
        <Text style={styles.time}>{bedtime ?? '—'}</Text>
        <Text style={styles.time}>{wakeTime ?? '—'}</Text>
      </View>
    </HealthCard>
  );
}

export default memo(SleepCard);
