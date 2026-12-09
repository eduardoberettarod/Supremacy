import { Text, View } from "react-native";

import { colors } from "@/theme/colors";

type Props = {
  title: string;
};

// Tela provisória das páginas, até que cada módulo seja implementado.
export default function ModulePlaceholder({ title }: Props) {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: colors.white, fontSize: 18 }}>{title}</Text>
    </View>
  );
}
