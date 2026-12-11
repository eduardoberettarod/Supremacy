import React, { memo } from 'react';
import { Text, View } from 'react-native';
import HealthCard from '@/components/HealthCard';
import { useStepsToday } from '@/hooks/useStepsToday';
import { formatNumber } from '@/utils/formatNumber';
import { BAR_HEIGHT, styles } from './style';

type Props = { onPress?: () => void };

function getStatusLabel(status: string) {
  switch (status) {
    case 'loading': return 'Carregando passos…';
    case 'permission-required': return 'Toque para permitir acesso aos passos';
    case 'permission-denied': return 'Permissão negada · toque para tentar novamente';
    case 'unsupported': return 'Contagem disponível somente no Android';
    case 'no-records': return 'Sem registros de passos no Health Connect';
    case 'unavailable': return 'Health Connect indisponível';
    case 'error': return 'Erro ao consultar · toque para tentar novamente';
    default: return '';
  }
}

function StepsCard({ onPress }: Props) {
  const { steps, goal, isGoalLoading, week, syncError, goalError } = useStepsToday();
  const hasTodaySteps = steps.status === 'ready' && steps.hasTodayRecords;
  const todaySteps = steps.status === 'ready' ? steps.todaySteps : 0;
  const progress = Math.round((todaySteps / goal) * 100);
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const value = hasTodaySteps ? formatNumber(todaySteps) : '—';
  const caption = isGoalLoading
    ? 'Carregando meta diária'
    : hasTodaySteps
      ? `Meta ${formatNumber(goal)} · ${progress}% concluída`
      : steps.status === 'ready'
        ? `Sem registros hoje · meta ${formatNumber(goal)}`
        : steps.status === 'no-records'
          ? `Sem registros · meta ${formatNumber(goal)}`
          : getStatusLabel(steps.status);
  const max = Math.max(1, ...week.map((day) => day.steps));
  const displayedCaption = syncError || goalError
    ? `${caption} · Sincronização pendente`
    : caption;

  return (
    <HealthCard
      title="Passos"
      value={value}
      caption={displayedCaption}
      captionStyle={steps.status === 'permission-required' ? { fontSize: 12 } : undefined}
      onPress={onPress}
    >
      {week.length > 0 ? (
        <View style={styles.chart}>
          {week.map((day) => {
            const isToday = day.date === todayKey;
            const label = new Date(`${day.date}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'narrow' });
            return (
              <View key={day.date} style={styles.column}>
                <View
                  style={[
                    styles.bar,
                    { height: day.hasRecords ? Math.max(8, (day.steps / max) * BAR_HEIGHT) : 3 },
                    !day.hasRecords && styles.barNoRecord,
                    isToday && day.hasRecords && styles.barToday,
                  ]}
                />
                <Text style={[styles.day, isToday && styles.dayToday]}>{label}</Text>
              </View>
            );
          })}
        </View>
      ) : steps.status === 'permission-required' ? null : (
        <Text style={styles.emptyState}>{getStatusLabel(steps.status)}</Text>
      )}
    </HealthCard>
  );
}

export default memo(StepsCard);
