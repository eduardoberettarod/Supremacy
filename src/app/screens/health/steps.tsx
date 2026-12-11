import React, { memo, useCallback } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Chip, DetailPage, GoalStepper } from '@/components/HealthDetail';
import WeeklyStepsChart from '@/components/HealthDetail/WeeklyStepsChart';
import { styles as ui } from '@/components/HealthDetail/style';
import { useStepsToday } from '@/hooks/useStepsToday';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatNumber } from '@/utils/formatNumber';

const GOALS = [6000, 8000, 10000, 12000];
const SIZE = 220;
const STROKE = 18;
const RADIUS = (SIZE - STROKE) / 2;
const LENGTH = 2 * Math.PI * RADIUS;

const Donut = memo(function Donut({ progress }: { progress: number }) {
  const circle = { cx: SIZE / 2, cy: SIZE / 2, r: RADIUS, strokeWidth: STROKE, fill: 'none' };
  return (
    <Svg width={SIZE} height={SIZE}>
      <Circle {...circle} stroke={colors.gray[900]} />
      {progress > 0 && (
        <Circle
          {...circle}
          stroke={colors.health.medium}
          strokeLinecap={progress < 1 ? 'round' : 'butt'}
          strokeDasharray={[LENGTH, LENGTH]}
          strokeDashoffset={LENGTH * (1 - progress)}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
      )}
    </Svg>
  );
});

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
    void setGoal(nextGoal).catch((error: unknown) => {
      Alert.alert(
        'Não foi possível salvar a meta',
        error instanceof Error ? error.message : String(error),
      );
    });
  }, [setGoal]);

  const explainPermission = () => {
    Alert.alert(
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
    <DetailPage>
      <View style={[ui.card, local.card]}>
        <View>
          <Donut progress={progress} />
          <View style={local.center}>
            <Text style={local.value}>{hasTodaySteps ? formatNumber(todaySteps) : '—'}</Text>
            <Text style={local.caption}>
              de {isGoalLoading ? '…' : formatNumber(goal)} passos
            </Text>
          </View>
        </View>
        <Text style={ui.sectionTitle}>{progressLabel}</Text>
        {steps.status === 'loading' && <ActivityIndicator color={colors.health.light} />}
      </View>

      <View style={ui.section}>
        <Text style={ui.sectionTitle}>Últimos 7 dias</Text>
        {week.length === 7 ? (
          <WeeklyStepsChart days={week} />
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
          <>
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
              buttonsBelow
            />
          </>
        )}
        {goalError && <Text style={local.error}>Não foi possível carregar a meta salva: {goalError}</Text>}
      </View>
    </DetailPage>
  );
}

const local = StyleSheet.create({
  card: { alignItems: 'center', gap: 14 },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  value: { color: colors.white, fontFamily: fonts.black, fontSize: 40 },
  caption: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 13 },
  link: { color: colors.health.light, fontFamily: fonts.medium },
  error: { color: colors.red[300], fontFamily: fonts.regular, fontSize: 13 },
});
