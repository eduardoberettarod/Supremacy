import { StyleSheet, View, Text } from "react-native";
import { router } from "expo-router";
import { colors } from "@/theme/colors";

import { Entypo } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import LargeCard from "@/components/LargeCard";
import Scroll from "@/components/Scroll";
import Gradient from "@/components/Gradient";
import { styles } from "./styles";
import TextHeader from "@/components/TextHeader";
import MediumCard from "@/components/MediumCard";
import HydrationWave from "@/components/HydrationWave";
import BodyCard from "@/components/BodyCard";
import StepsCard from "@/components/StepsCard";
import SleepCard from "@/components/SleepCard";
import { fonts } from "@/theme/fonts";
import { useHydration } from "@/hooks/useHydration";
import { useBodyMetrics } from "@/hooks/useBodyMetrics";
import { useSleepRecords } from "@/hooks/useSleepRecords";
import { formatVolume } from "@/utils/formatNumber";
import { formatClock } from "@/utils/sleep";

// Constantes fora do componente: referências estáveis (não recriadas a cada render),
// o que mantém o memo do Gradient / HydrationWave funcionando.
const BACKGROUND_GRADIENT = [colors.health.light, colors.health.medium, colors.health.dark] as const;


// Fora do componente para manter a referência estável (memo dos cards).
const openHydration = () => router.push("/screens/health/hydration");
const openSteps = () => router.push("/screens/health/steps");
const openBody = () => router.push("/screens/health/body");
const openSleep = () => router.push("/screens/health/sleep");

export default function HealthScreen() {
  const { day: hydration, loading: hydrationLoading } = useHydration();
  const { metrics, loaded: bodyLoaded, loading: bodyLoading } = useBodyMetrics();
  const { records, loading: sleepLoading } = useSleepRecords();
  const lastSleep = records[0];

  const hydrationPercent = hydration ? Math.round((hydration.consumedMl / hydration.goalMl) * 100) : 0;
  const hydrationRemaining = hydration ? hydration.goalMl - hydration.consumedMl : 0;
  const hydrationCaption = !hydration
    ? hydrationLoading ? "Carregando…" : "Sem dados"
    : hydrationRemaining > 0 ? `Faltam ${formatVolume(hydrationRemaining)}` : "Meta alcançada";

  return (
    <Scroll>
      <Gradient
        colors={BACKGROUND_GRADIENT}
        style={StyleSheet.absoluteFill}
        origin="bottom"
      />
      <View>
        <TextHeader
          title={'Saúde'}
        />
      </View>
      <View style={{ marginTop: 50 }}>
        <LargeCard>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Entypo name="heart" size={46} color={colors.health.light} />
            <Text style={styles.label}>
              Acompanhe seus indicadores {"\n"}de saúde de hoje
            </Text>
          </View>
        </LargeCard>

        <View style={{ marginTop: 12 }}>

          <View style={styles.cards}>
            <MediumCard onPress={openHydration}>
              <HydrationWave percentage={hydrationPercent} />
              <View style={styles.headerCard}>
                <Text style={styles.titleCard}>Hidratação</Text>
                <MaterialCommunityIcons name="chevron-right" size={24} color={colors.gray[700]} />
              </View>
              <View style={styles.footer}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 2 }}>
                  <Text style={styles.percentage}>{hydration ? hydrationPercent : "—"}</Text>
                  {hydration && (
                    <Text style={{
                      fontFamily: fonts.black,
                      fontSize: 18, color:
                        colors.white
                    }}
                    >
                      %
                    </Text>
                  )}
                </View>
                <Text style={styles.Cardlabel}>{hydrationCaption}</Text>
              </View>
            </MediumCard>
            <BodyCard
              weightKg={metrics?.weightKg ?? null}
              heightCm={metrics?.heightCm ?? null}
              loading={!bodyLoaded && bodyLoading}
              onPress={openBody}
            />
          </View>

          <View style={[styles.cards, { marginTop: 6 }]}>
            <StepsCard onPress={openSteps} />
            <SleepCard
              bedtime={lastSleep ? formatClock(lastSleep.sleepStart) : null}
              wakeTime={lastSleep ? formatClock(lastSleep.sleepEnd) : null}
              durationMinutes={lastSleep ? lastSleep.durationMinutes : null}
              loading={sleepLoading}
              onPress={openSleep}
            />
          </View>

        </View>
      </View>
    </Scroll>
  )
}