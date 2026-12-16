import { useEffect, useState } from "react";
import { Pressable, View, Text, TouchableOpacity } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import HeaderGradientImage from "@/components/HeaderGradientImage";
import Scroll from "@/components/Scroll";
import FinancesDashboard from "@/components/FinancesDashboard";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fetchUsdBrlTrend, UsdBrlTrend } from "@/services/financesService";
import { colors } from "@/theme/colors";
import { styles } from "./style";
import { fonts } from "@/theme/fonts";

const HEADER_GRADIENT = require("@/assets/image/finances-header-gradient.png");
const HEADER_GRADIENT_RATIO = 1028 / 392;

function formatExchangeRate(rate: number) {
  return `R$ ${rate.toFixed(4).replace(".", ",")}`;
}

function formatPercentage(value: number) {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2).replace(".", ",")}%`;
}

export default function FinancesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [valuesVisible, setValuesVisible] = useState(true);
  const hiddenValue = "****";
  const [dollarTrend, setDollarTrend] = useState<UsdBrlTrend | null>(null);
  const [dollarLoading, setDollarLoading] = useState(true);
  const [dollarError, setDollarError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchUsdBrlTrend(controller.signal)
      .then((trend) => {
        if (active) setDollarTrend(trend);
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        setDollarError(error instanceof Error ? error.message : String(error));
      })
      .finally(() => {
        if (active) setDollarLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return (
    <View style={styles.screen}>
      <View style={styles.summaryCard}>
        <HeaderGradientImage source={HEADER_GRADIENT} aspectRatio={HEADER_GRADIENT_RATIO} />
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <Text style={styles.balanceLabel}>Seu saldo</Text>
          </View>
          <View style={styles.balanceValueRow}>
            <Text style={styles.balanceValue}>
              {valuesVisible ? "R$ 12.480,50" : hiddenValue}
            </Text>
            <Pressable
              onPress={() => setValuesVisible((visible) => !visible)}
              accessibilityRole="button"
              accessibilityLabel={valuesVisible ? "Ocultar valores" : "Mostrar valores"}
              style={styles.visibilityButton}
            >
              <MaterialCommunityIcons
                name={valuesVisible ? "eye-outline" : "eye-off-outline"}
                size={24}
                color={colors.gray[400]}
              />
            </Pressable>
          </View>
          <View style={styles.transactionValues}>
            <Text style={styles.transactionValue}>
              {valuesVisible ? "+R$ 3.250,00" : hiddenValue}
            </Text>
            <Text style={{color: colors.gray[500], fontSize: 14, fontFamily: fonts.bold}}>•</Text>
            <Text style={styles.expenseValue}>
              {valuesVisible ? "-R$ 1.480,00" : hiddenValue}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.subHeader}
          activeOpacity={0.8}
          onPress={() => router.push("/screens/finances/market")}
          accessibilityRole="button"
          accessibilityLabel="Abrir Mercado"
        >
          <View style={styles.subHeaderContent}>
            <Text style={styles.subText}>Dólar:</Text>
            {dollarLoading && (
              <Text style={styles.subValue}>Carregando...</Text>
            )}
            {dollarError && (
              <Text style={styles.dollarError} accessibilityRole="alert">
                Cotação indisponível
              </Text>
            )}
            {dollarTrend && (
              <>
                <Text style={styles.dollarRate}>
                  {formatExchangeRate(dollarTrend.rate)}
                </Text>
                <Text
                  style={[
                    styles.subValue,
                    { color: dollarTrend.changePercent >= 0 ? colors.dolar : colors.red[700] },
                  ]}
                >
                  {formatPercentage(dollarTrend.changePercent)}
                </Text>
              </>
            )}
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.gray[600]} />
        </TouchableOpacity>
      </View>
      {/* O cabeçalho já cobre a área segura: compensa o recuo do topo do Scroll */}
      <Scroll style={{ marginTop: -insets.top }}>
        <FinancesDashboard valuesVisible={valuesVisible} />
      </Scroll>
    </View>
  );
}
