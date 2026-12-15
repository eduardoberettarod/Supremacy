import { View, StyleSheet } from "react-native";
import HeaderGradientImage from "@/components/HeaderGradientImage";

const HEADER_GRADIENT = require("@/assets/image/gradient-diary.png");
const HEADER_GRADIENT_RATIO = 1028 / 385;

export default function DiaryScreen() {
  return (
    <View style={styles.screen}>
      <HeaderGradientImage
        source={HEADER_GRADIENT}
        aspectRatio={HEADER_GRADIENT_RATIO}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
