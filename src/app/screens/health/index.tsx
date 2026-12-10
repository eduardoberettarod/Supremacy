import { StyleSheet, View, Text } from "react-native";
import { colors } from "@/theme/colors";

import { Entypo } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import LargeCard from "@/components/LargeCard";
import Scroll from "@/components/Scroll";
import Gradient from "@/components/Gradient";
import { styles } from "./styles";
import TextHeader from "@/components/TextHeader";
import MediumCard from "@/components/MediumCard";

export default function HealthScreen() {
  return (
    <Scroll>
      <Gradient
        colors={[colors.health.light, colors.health.medium, colors.health.dark]}
        style={StyleSheet.absoluteFill}
        origin="bottom"
      />
      <View>
        <TextHeader
          title={'Saúde'}
        />
      </View>
      <View style={{ marginTop: 50 }}>
        <LargeCard
          style={{ borderColor: colors.health.light }}
        >
          <Gradient
            colors={[colors.health.light, colors.health.medium, colors.onyx]}
            style={StyleSheet.absoluteFill}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Entypo name="heart" size={46} color={colors.health.light} />
            <Text style={styles.label}>
              Seus indicadores de saúde estão {"\n"}equilibrados hoje
            </Text>
          </View>
        </LargeCard>

        <View style={{ marginTop: 12 }}>

          <View style={styles.cards}>
            <MediumCard>
              <View style={styles.headerCard}>
                <Text>Hidratação</Text>
                <MaterialCommunityIcons name="chevron-right" size={24} color={colors.gray[700]} />
              </View>
            </MediumCard>
            <MediumCard>
              <Text>sadds</Text>
            </MediumCard>
          </View>

        </View>
      </View>
    </Scroll>
  )
}
