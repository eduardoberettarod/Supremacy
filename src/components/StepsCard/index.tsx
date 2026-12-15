import React, { memo } from 'react';
import HealthCard from '@/components/HealthCard';
import { useStepsToday } from '@/hooks/useStepsToday';
import { formatNumber } from '@/utils/formatNumber';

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

// Passos de hoje e progresso da meta. O histórico semanal fica na tela de detalhe.
function StepsCard({ onPress }: Props) {
  const { steps, goal, isGoalLoading, syncError, goalError } = useStepsToday();
  const hasTodaySteps = steps.status === 'ready' && steps.hasTodayRecords;
  const todaySteps = steps.status === 'ready' ? steps.todaySteps : 0;
  const ratio = goal > 0 ? todaySteps / goal : 0;
  const caption = isGoalLoading
    ? 'Carregando meta diária'
    : hasTodaySteps
      ? `${Math.round(ratio * 100)}% de ${formatNumber(goal)}`
      : steps.status === 'ready'
        ? `Sem registros hoje · meta ${formatNumber(goal)}`
        : steps.status === 'no-records'
          ? `Sem registros · meta ${formatNumber(goal)}`
          : getStatusLabel(steps.status);
  const displayedCaption = syncError || goalError
    ? `${caption} · Sincronização pendente`
    : caption;

  return (
    <HealthCard
      icon="walk"
      title="Passos"
      value={hasTodaySteps ? formatNumber(todaySteps) : '—'}
      caption={displayedCaption}
      captionStyle={steps.status === 'permission-required' ? { fontSize: 12 } : undefined}
      progress={hasTodaySteps && !isGoalLoading ? ratio : undefined}
      onPress={onPress}
    />
  );
}

export default memo(StepsCard);
