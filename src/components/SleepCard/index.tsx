import React, { memo } from 'react';
import { Text, View } from 'react-native';
import HealthCard from '@/components/HealthCard';
import { styles } from './style';

type Props = { bedtime: string; wakeTime: string }; // "HH:MM"

// Janela exibida na linha do tempo: das 20h às 12h.
const WINDOW_START = 20 * 60;
const WINDOW = 16 * 60;
const DAY = 24 * 60;

const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

// Linha da noite: mostra quando a pessoa dormiu e acordou.
function SleepCard({ bedtime, wakeTime }: Props) {
  const start = toMinutes(bedtime);
  const duration = (toMinutes(wakeTime) - start + DAY) % DAY;
  const offset = (start - WINDOW_START + DAY) % DAY;
  const left = Math.min(offset, WINDOW);
  const width = Math.min(duration, WINDOW - left);

  const value = `${Math.floor(duration / 60)}h${String(duration % 60).padStart(2, '0')}`;

  return (
    <HealthCard title="Sono" value={value} caption="Última noite">
      <View style={styles.track}>
        <View
          style={[
            styles.sleep,
            { left: `${(left / WINDOW) * 100}%`, width: `${(width / WINDOW) * 100}%` },
          ]}
        />
      </View>
      <View style={styles.times}>
        <Text style={styles.time}>{bedtime}</Text>
        <Text style={styles.time}>{wakeTime}</Text>
      </View>
    </HealthCard>
  );
}

export default memo(SleepCard);
