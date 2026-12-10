import React, { memo } from 'react';
import { Text, View } from 'react-native';
import HealthCard from '@/components/HealthCard';
import { BAR_HEIGHT, styles } from './style';

type Day = { label: string; steps: number };
type Props = { week: readonly Day[] }; // o último item é hoje

// Barras da semana feitas só com Views.
function StepsCard({ week }: Props) {
  const max = Math.max(1, ...week.map((d) => d.steps));
  const today = week[week.length - 1]?.steps ?? 0;
  const formatted = String(today).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return (
    <HealthCard title="Passos" value={formatted} caption="Passos hoje">
      <View style={styles.chart}>
        {week.map((day, i) => {
          const isToday = i === week.length - 1;
          return (
            <View key={i} style={styles.column}>
              <View
                style={[
                  styles.bar,
                  { height: Math.max(8, (day.steps / max) * BAR_HEIGHT) },
                  isToday && styles.barToday,
                ]}
              />
              <Text style={[styles.day, isToday && styles.dayToday]}>{day.label}</Text>
            </View>
          );
        })}
      </View>
    </HealthCard>
  );
}

export default memo(StepsCard);
