import { Pressable, View, Text } from "react-native";
import { router } from "expo-router";
import { colors } from "@/theme/colors";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import Scroll from "@/components/Scroll";
import HeaderGradientImage from "@/components/HeaderGradientImage";
import { styles } from "./styles";
import HydrationCard from "@/components/HydrationCard";
import BodyCard from "@/components/BodyCard";
import StepsCard from "@/components/StepsCard";
import SleepCard from "@/components/SleepCard";
import { useHydration } from "@/hooks/useHydration";
import { useBodyMetrics } from "@/hooks/useBodyMetrics";
import { useSleepRecords } from "@/hooks/useSleepRecords";
import { formatClock } from "@/utils/sleep";
import LargeCard from "@/components/LargeCard";
import { Entypo } from "@expo/vector-icons";
import { Image } from "expo-image";
import GlassCard from "@/components/GlassCard";

const HEADER_GRADIENT = require("@/assets/image/gradient-health.png");
const HEADER_GRADIENT_RATIO = 1028 / 385;
const HEALTH_BANNER = require("@/assets/image/bannerHealth.jpeg");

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

  return (
    <View style={{ flex: 1 }}>
      <HeaderGradientImage
        source={HEADER_GRADIENT}
        aspectRatio={HEADER_GRADIENT_RATIO}
        origin="top"
        rotation={0}
      />
      <Scroll>
        <View style={styles.content}>
          <LargeCard>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Entypo name="heart" size={46} color={colors.health.light} />
              <Text style={styles.label}>
                Acompanhe seus indicadores de saúde de hoje
              </Text>
            </View>
          </LargeCard>

          <View style={styles.grid}>
            <View style={styles.cards}>
              <HydrationCard
                consumedMl={hydration?.consumedMl ?? null}
                goalMl={hydration?.goalMl ?? null}
                loading={hydrationLoading}
                onPress={openHydration}
              />
              <BodyCard
                weightKg={metrics?.weightKg ?? null}
                heightCm={metrics?.heightCm ?? null}
                loading={!bodyLoaded && bodyLoading}
                onPress={openBody}
              />
            </View>

            <View style={styles.cards}>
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

          <View style={styles.banner}>
            <Image
              source={HEALTH_BANNER}
              style={styles.bannerImage}
              contentFit="cover"
            />
            <View style={styles.bannerContent}>
              <GlassCard style={styles.bannerCard} contentStyle={styles.bannerCardContent}>
                <View style={styles.bannerCopy}>
                  <Text style={styles.bannerTitle}>Sua saúde em foco</Text>
                  <Text style={styles.bannerSubtitle}>
                    Acompanhe seus indicadores
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Ver dados de saúde"
                  onPress={openBody}
                  style={({ pressed }) => [
                    styles.bannerButton,
                    pressed && styles.bannerButtonPressed,
                  ]}
                >
                  <Text style={styles.bannerButtonText}>Ver dados</Text>
                  <View style={styles.bannerButtonIcon}>
                    <MaterialCommunityIcons name="arrow-right" size={18} color={colors.white} />
                  </View>
                </Pressable>
              </GlassCard>
            </View>
          </View>
        </View>
      </Scroll>
    </View>
  )
}
