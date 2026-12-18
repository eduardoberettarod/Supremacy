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

type Tab = 'fx' | 'crypto' | 'indicators';
const TABS: { key: Tab; label: string }[] = [
  { key: 'fx', label: 'Câmbio' },
  { key: 'crypto', label: 'Cripto' },
  { key: 'indicators', label: 'Indicadores do Brasil' },
];

// Descrição e fontes mudam conforme a opção selecionada.
const ABOUT: Record<Tab, { text: string; source: string }> = {
  fx: {
    text: 'Quanto vale 1 unidade de cada moeda em reais. Toque em uma moeda para ver o gráfico e trocar o período.',
    source: 'Fontes: AwesomeAPI (cotação atual) e Banco Central Europeu, via Frankfurter (histórico).',
  },
  crypto: {
    text: 'Preço de cada criptomoeda em reais e variação nas últimas 24 horas. Toque em uma delas para ver o gráfico e trocar o período.',
    source: 'Fonte: CoinGecko.',
  },
  indicators: {
    text: 'Selic, CDI, IPCA e Ibovespa. As taxas anuais são referências do mercado, não rendimento garantido.',
    source: 'Fontes: Banco Central do Brasil (Selic, CDI e IPCA) e Yahoo Finance (Ibovespa, fonte não oficial e com atraso).',
  },
};

export default function MarketScreen() {
  const [tab, setTab] = useState<Tab>('fx');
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
      <Scroll moduleGradient="finances">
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
        <View style={styles.tabs}>
          <UnderlineTabs items={TABS} value={tab} onChange={setTab} variant="filled" tone="onyx" />
        </View>

        {tab === 'fx' && <FxSection quotes={fx} />}
        {tab === 'crypto' && <CryptoSection quotes={crypto} />}
        {tab === 'indicators' && <IndicatorsSection bcb={bcb} ibov={ibov} ibovLoading={ibov.loading} />}

        <View style={styles.about}>
          <Text style={styles.aboutText}>{ABOUT[tab].text}</Text>
          <Text style={styles.aboutSource}>{ABOUT[tab].source}</Text>
        </View>
      </Scroll>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  tabs: { marginTop: 32 },
  about: { marginTop: 14, gap: 4 },
  aboutText: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 13, lineHeight: 19 },
  aboutSource: { color: colors.gray[600], fontFamily: fonts.regular, fontSize: 11, lineHeight: 16 },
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
});
