import { StyleSheet, View, Text } from "react-native";
import { colors } from "@/theme/colors";

import HeartIcon from "@/assets/HeartIcon.svg";

import LargeCard from "@/components/LargeCard";
import Scroll from "@/components/Scroll";
import Gradient from "@/components/Gradient";
import { styles } from "./styles";

export default function HealthScreen() {
  return (
    <Scroll>
      <View>

      </View>
      <View style={{ marginTop: 100 }}>
        <LargeCard>
          <Gradient
            colors={[colors.health.light, colors.health.medium, colors.onyx]}
            style={StyleSheet.absoluteFill}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <HeartIcon
              width={50}
              height={50}
            />
            <Text style={styles.label}>
              Seus indicadores de saúde estão {"\n"}equilibrados hoje
            </Text>
          </View>
        </LargeCard>
      </View>
    </Scroll>
  )
}
