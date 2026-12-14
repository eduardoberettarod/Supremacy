import { StyleSheet } from 'react-native'
import Gradient from "@/components/Gradient";
import ModulePlaceholder from "@/components/ModulePlaceholder";
import Scroll from "@/components/Scroll";
import { colors } from "@/theme/colors";

const BACKGROUND_GRADIENT = [colors.finances.light, colors.finances.medium, colors.finances.dark] as const;

export default function FinancesScreen() {
  return (
    <Scroll>
      <Gradient
        colors={BACKGROUND_GRADIENT}
        style={StyleSheet.absoluteFill}
        origin="top"
      />
    </Scroll>
  );
}
