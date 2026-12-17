import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';

import CryptoSection from '@/components/Market/CryptoSection';
import FxSection from '@/components/Market/FxSection';
import IndicatorsSection from '@/components/Market/IndicatorsSection';
import Overview from '@/components/Market/Overview';
import { Notice, UnderlineTabs } from '@/components/Market/ui';
import FinanceScreenHeader from '@/components/FinanceScreenHeader';
import Scroll from '@/components/Scroll';
import type { RefreshSignal } from '@/hooks/useCachedResource';
import { useBcbIndicators, useCryptoQuotes, useFxHistory, useFxQuotes, useIbov } from '@/hooks/useMarketData';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatUpdated } from '@/utils/marketFormat';

type Tab = 'crypto' | 'indicators';
const TABS: { key: Tab; label: string }[] = [
  { key: 'crypto', label: 'Criptomoedas' },
  { key: 'indicators', label: 'Indicadores do Brasil' },
];

export default function MarketScreen() {
  const [tab, setTab] = useState<Tab>('crypto');
  const [signal, setSignal] = useState<RefreshSignal>({ force: 0, soft: 0 });

  // Atualiza ao voltar para a tela ou ao reabrir o app, respeitando o cache (TTL).
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      setSignal((current) => ({ ...current, soft: current.soft + 1 }));
    }, []),
  );
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setSignal((current) => ({ ...current, soft: current.soft + 1 }));
    });
    return () => subscription.remove();
  }, []);

  const refresh = useCallback(() => setSignal((current) => ({ ...current, force: current.force + 1 })), []);

  const fx = useFxQuotes(signal);
  const fxMonth = useFxHistory('1m', signal);
  const crypto = useCryptoQuotes(signal);
  const bcb = useBcbIndicators(signal);
  const ibov = useIbov(signal);

  const sections = [fx, crypto, bcb, ibov];
  const loading = sections.some((section) => section.loading);
  const newest = useMemo(() => Math.max(0, ...sections.map((section) => section.at)), [fx.at, crypto.at, bcb.at, ibov.at]); // eslint-disable-line react-hooks/exhaustive-deps
  const outdated = sections.some((section) => section.stale || (section.error && !section.data));

  return (
    <View style={styles.page}>
      <Scroll>
        <FinanceScreenHeader
          title="Mercado"
          subtitle={newest ? `Atualizado ${formatUpdated(newest)}` : loading ? 'Atualizando…' : 'Sem dados ainda'}
          right={
            <Pressable
              onPress={refresh}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel="Atualizar cotações"
              accessibilityState={{ busy: loading, disabled: loading }}
              style={({ pressed }) => [styles.refresh, pressed && styles.pressed]}
            >
              {loading ? (
                <ActivityIndicator size="small" color={colors.finances.light} />
              ) : (
                <MaterialCommunityIcons name="refresh" size={20} color={colors.white} />
              )}
            </Pressable>
          }
        />
        {outdated && !loading && <Notice text="Parte dos dados está desatualizada ou indisponível. Toque em atualizar para tentar de novo." />}

        <Overview fx={fx} fxMonth={fxMonth} crypto={crypto} bcb={bcb} ibov={ibov} />
        <FxSection quotes={fx} />
        <View style={styles.tabs}>
          <UnderlineTabs items={TABS} value={tab} onChange={setTab} />
        </View>
        {tab === 'crypto' ? (
          <CryptoSection quotes={crypto} />
        ) : (
          <IndicatorsSection bcb={bcb} ibov={ibov} ibovLoading={ibov.loading} />
        )}

        <Text style={styles.sources}>
          Câmbio: AwesomeAPI e Banco Central Europeu (Frankfurter). Criptomoedas: CoinGecko. Selic, CDI e IPCA: Banco Central do Brasil.
          Ibovespa: Yahoo Finance, fonte não oficial e com atraso. Informativo; não é recomendação de investimento.
        </Text>
      </Scroll>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  tabs: { marginTop: 36 },
  refresh: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
  },
  pressed: { opacity: 0.6 },
  sources: { marginTop: 40, color: colors.gray[600], fontFamily: fonts.regular, fontSize: 11, lineHeight: 16 },
});
