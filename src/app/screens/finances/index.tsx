import { useEffect, useMemo, useState } from "react";
import { Pressable, View, Text, TouchableOpacity } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { dialog } from "@/components/Dialog";
import HeaderGradientImage from "@/components/HeaderGradientImage";
import Scroll from "@/components/Scroll";
import FinancesDashboard from "@/components/FinancesDashboard";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fetchUsdBrlTrend, UsdBrlTrend } from "@/services/financesService";
import { colors } from "@/theme/colors";
import { styles } from "./style";
import { fonts } from "@/theme/fonts";
import AnimatedFinancialValue from "@/components/AnimatedFinancialValue";
import { errorMessage } from "@/utils/errors";
import { useTransactions } from "@/hooks/useTransactions";
import { formatCurrency } from "@/utils/currency";
import { localDateKey } from "@/utils/localDate";
import { monthSummary, totalBalance } from "@/utils/transactionsDisplay";

const HEADER_GRADIENT = require("@/assets/image/finances-header-gradient.png");
const HEADER_GRADIENT_RATIO = 1028 / 392;
const VALUES_VISIBLE_KEY = "finances.valuesVisible";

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
  const { transactions, loaded: transactionsLoaded } = useTransactions();
  const todayKey = localDateKey(new Date());
  // Saldo: acumulado de sempre. Receita e despesa: só o mês atual (recomeçam no dia 1).
  const balance = useMemo(() => totalBalance(transactions), [transactions]);
  const month = useMemo(() => monthSummary(transactions, todayKey), [transactions, todayKey]);
  const [valuesVisible, setValuesVisible] = useState(false);
  const [visibilityReady, setVisibilityReady] = useState(false);
  const [dollarTrend, setDollarTrend] = useState<UsdBrlTrend | null>(null);
  const [dollarLoading, setDollarLoading] = useState(true);
  const [dollarError, setDollarError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(VALUES_VISIBLE_KEY)
      .then((stored) => {
        if (active) setValuesVisible(stored === null || stored === "true");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setValuesVisible(false);
        dialog.alert(
          "Não foi possível carregar a preferência",
          `Os valores permanecerão ocultos nesta sessão. ${errorMessage(error)}`,
        );
      })
      .finally(() => {
        if (active) setVisibilityReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!visibilityReady) return;
    AsyncStorage.setItem(VALUES_VISIBLE_KEY, String(valuesVisible)).catch((error: unknown) => {
      dialog.alert("Não foi possível salvar a preferência", errorMessage(error));
    });
  }, [valuesVisible, visibilityReady]);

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
            {transactionsLoaded ? (
              <AnimatedFinancialValue
                value={`${balance < 0 ? "-" : ""}${formatCurrency(Math.abs(balance))}`}
                visible={valuesVisible}
                style={styles.balanceValue}
                containerStyle={styles.financialValueAlignment}
                maskIconSize={8}
              />
            ) : (
              <Text style={styles.balanceValue}>—</Text>
            )}
            <Pressable
              onPress={() => setValuesVisible((visible) => !visible)}
              disabled={!visibilityReady}
              accessibilityRole="button"
              accessibilityLabel={valuesVisible ? "Ocultar valores" : "Mostrar valores"}
              accessibilityState={{ disabled: !visibilityReady }}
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
            {transactionsLoaded ? (
              <AnimatedFinancialValue
                value={`+${formatCurrency(month.income)}`}
                visible={valuesVisible}
                style={styles.transactionValue}
                containerStyle={styles.financialValueAlignment}
                maskIconSize={6}
              />
            ) : (
              <Text style={styles.transactionValue}>—</Text>
            )}
            <Text style={{color: colors.gray[500], fontSize: 14, fontFamily: fonts.bold}}>•</Text>
            {transactionsLoaded ? (
              <AnimatedFinancialValue
                value={`-${formatCurrency(month.expense)}`}
                visible={valuesVisible}
                style={styles.expenseValue}
                containerStyle={styles.financialValueAlignment}
                maskIconSize={6}
              />
            ) : (
              <Text style={styles.expenseValue}>—</Text>
            )}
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
