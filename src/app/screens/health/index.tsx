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
import HydrationWave from "@/components/HydrationWave";
import { fonts } from "@/theme/fonts";

// Constantes fora do componente: referências estáveis (não recriadas a cada render),
// o que mantém o memo do Gradient / HydrationWave funcionando.
const BACKGROUND_GRADIENT = [colors.health.light, colors.health.medium, colors.health.dark] as const;
const CARD_GRADIENT = [colors.health.light, colors.health.medium, colors.onyx] as const;
const LARGE_CARD_STYLE = { borderColor: colors.health.light };

export default function HealthScreen() {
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
        <LargeCard style={LARGE_CARD_STYLE}>
          <Gradient
            colors={CARD_GRADIENT}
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
              {/* Ondinha de hidratação: depois trocar o 50 pelo valor real */}
              <HydrationWave percentage={50} />
              <View style={styles.headerCard}>
                <Text style={styles.titleCard}>Hidratação</Text>
                <MaterialCommunityIcons name="chevron-right" size={24} color={colors.gray[700]} />
              </View>
              <View style={styles.footer}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 2 }}>
                  <Text style={styles.percentage}>50</Text>
                  <Text style={{
                    fontFamily: fonts.black,
                    fontSize: 18, color:
                      colors.white
                  }}
                  >
                    %
                  </Text>
                </View>
                <Text style={styles.Cardlabel}>Faltam 1L</Text>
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