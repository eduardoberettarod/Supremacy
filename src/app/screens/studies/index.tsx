import { View } from "react-native";
import HeaderGradientImage from "@/components/HeaderGradientImage";
import ModulePlaceholder from "@/components/ModulePlaceholder";

const HEADER_GRADIENT = require("@/assets/image/gradient-studies.png");
const HEADER_GRADIENT_RATIO = 1028 / 385;

export default function StudiesScreen() {
  return (
    <View style={{ flex: 1 }}>
      <HeaderGradientImage
        source={HEADER_GRADIENT}
        aspectRatio={HEADER_GRADIENT_RATIO}
      />
      <ModulePlaceholder title="Estudos" />
    </View>
  );
}
