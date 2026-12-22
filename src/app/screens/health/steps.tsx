import React, { memo, useCallback } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { dialog } from '@/components/Dialog';
import { Chip, DetailPage, GoalStepper } from '@/components/HealthDetail';
import Bars from '@/components/HealthDetail/Bars';
import { styles as ui } from '@/components/HealthDetail/style';
import { useStepsToday } from '@/hooks/useStepsToday';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatNumber } from '@/utils/formatNumber';

const GOALS = [6000, 8000, 10000, 12000];
const weekday = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');

export default function StepsScreen() {
  const {
    steps,
    goal,
    setGoal,
    isGoalLoading,
    goalError,
    week,
    syncError,
    isRequestingAccess,
    refresh,
    requestAccess,
  } = useStepsToday();
  const hasTodaySteps = steps.status === 'ready' && steps.hasTodayRecords;
  const todaySteps = steps.status === 'ready' ? steps.todaySteps : 0;
  const progress = hasTodaySteps && !isGoalLoading ? Math.min(1, todaySteps / goal) : 0;
  const remaining = goal - todaySteps;

  const updateGoal = useCallback((nextGoal: number) => {
    void setGoal(nextGoal).then(() => dialog.toast('Meta atualizada')).catch((error: unknown) => {
      dialog.alert(
        'Não foi possível salvar a meta',
        error instanceof Error ? error.message : String(error),
      );
    });
  }, [setGoal]);

  const explainPermission = () => {
    dialog.alert(
      'Acesso aos passos',
      'O Supremacy precisa ler seus registros de passos no Health Connect para mostrar o total diário e acompanhar sua meta. O acesso é somente de leitura e nenhum outro dado de saúde será solicitado.',
      [
        { text: 'Agora não', style: 'cancel' },
        { text: 'Continuar', onPress: () => { void requestAccess(); } },
      ],
    );
  };

  const stepsMessage = (() => {
    switch (steps.status) {
      case 'loading':
        return 'Carregando passos…';
      case 'permission-required':
        return 'Permita a leitura de passos para consultar seus dados.';
      case 'permission-denied':
        return 'A permissão para ler passos foi negada.';
      case 'unsupported':
        return 'A contagem real de passos está disponível somente no Android.';
      case 'unavailable':
        if (steps.reason === 'provider-update-required') return 'Atualize o Health Connect para consultar os passos.';
        if (steps.reason === 'initialization-failed') return 'Não foi possível iniciar o Health Connect.';
        return 'O Health Connect não está instalado ou disponível neste dispositivo.';
      case 'no-records':
        return 'Nenhum registro de passos foi encontrado no Health Connect nos últimos 7 dias.';
      case 'ready':
        return steps.hasTodayRecords ? '' : 'Nenhum registro de passos de hoje foi encontrado no Health Connect.';
      case 'error':
        return `Erro ao consultar passos: ${steps.message}`;
    }
  })();

  const progressLabel = hasTodaySteps && !isGoalLoading
    ? remaining > 0 ? `Faltam ${formatNumber(remaining)} passos` : 'Meta alcançada'
    : isGoalLoading ? 'Carregando meta diária…' : stepsMessage;
  const canRequestPermission = steps.status === 'permission-required' || steps.status === 'permission-denied';

  return (
    <DetailPage title="Passos">
      <View style={ui.card}>
        <Text style={ui.muted}>Hoje</Text>
        <Text style={ui.value}>{hasTodaySteps ? formatNumber(todaySteps) : '—'}</Text>
        <View style={local.track}>
          <View style={[local.fill, { width: `${progress * 100}%` }]} />
        </View>
        <Text style={ui.muted}>Meta: {isGoalLoading ? '…' : formatNumber(goal)} passos. {progressLabel}</Text>
        {steps.status === 'loading' && <ActivityIndicator color={colors.health.light} />}
      </View>

      <View style={ui.section}>
        <Text style={ui.sectionTitle}>Últimos 7 dias</Text>
        {week.length === 7 ? (
          <Bars items={week.map((d) => ({ key: d.date, label: weekday(d.date), value: d.steps, text: formatNumber(d.steps) }))} />
        ) : (
          <Text style={local.caption}>
            {steps.status === 'loading' ? 'Carregando histórico…' : 'Histórico temporariamente indisponível'}
          </Text>
        )}
        {syncError && <Text style={local.error}>Sincronização pendente: {syncError}</Text>}
      </View>

      {canRequestPermission && (
        <Pressable
          onPress={explainPermission}
          disabled={isRequestingAccess}
          style={({ pressed }) => [ui.link, pressed && ui.pressed]}
          accessibilityRole="button"
        >
          <Text style={local.link}>
            {isRequestingAccess ? 'Solicitando permissão…' : 'Permitir leitura de passos'}
          </Text>
        </Pressable>
      )}

      {steps.status === 'error' && (
        <Pressable onPress={() => { void refresh(); }} style={ui.link} accessibilityRole="button">
          <Text style={local.link}>Tentar novamente</Text>
        </Pressable>
      )}

      <View style={ui.section}>
        <Text style={ui.sectionTitle}>Meta diária</Text>
        {isGoalLoading ? (
          <Text style={local.caption}>Carregando meta salva…</Text>
        ) : (
          <View style={ui.card}>
            <View style={ui.row}>
              {GOALS.map((g) => (
                <Chip key={g} label={formatNumber(g)} selected={g === goal} onPress={() => updateGoal(g)} />
              ))}
            </View>
            <GoalStepper
              value={goal}
              unit="passos"
              step={500}
              min={2000}
              max={30000}
              onChange={updateGoal}
            />
          </View>
        )}
        {goalError && <Text style={local.error}>Não foi possível carregar a meta salva: {goalError}</Text>}
      </View>
    </DetailPage>
  );
}

const local = StyleSheet.create({
  track: { height: 6, borderRadius: 3, backgroundColor: colors.surface.raised, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: colors.health.medium },
  caption: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 13 },
  link: { color: colors.health.light, fontFamily: fonts.medium },
  error: { color: colors.red[300], fontFamily: fonts.regular, fontSize: 13 },
});
