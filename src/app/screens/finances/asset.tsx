import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import MarketChart from '@/components/Market/MarketChart';
import { DeltaValue, Notice, UnderlineTabs } from '@/components/Market/ui';
import FinanceScreenHeader from '@/components/FinanceScreenHeader';
import Scroll from '@/components/Scroll';
import { useCryptoHistory, useCryptoQuotes, useFxHistory, useFxQuotes } from '@/hooks/useMarketData';
import { CRYPTO_ASSETS } from '@/services/market/cryptoService';
import { FX_CURRENCIES } from '@/services/market/fxService';
import type { CryptoPeriod, FxPeriod, Point } from '@/services/market/types';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { cryptoDecimals, formatBRL, formatCompactBRL, fxDecimals } from '@/utils/marketFormat';

const CRYPTO_PERIODS: { key: CryptoPeriod; label: string }[] = [
  { key: '1d', label: '1D' },
  { key: '1w', label: '1S' },
  { key: '1m', label: '1M' },
  { key: '3m', label: '3M' },
  { key: '6m', label: '6M' },
  { key: '1y', label: '1A' },
];
// O câmbio vem de referências diárias, então não há período de 1 dia.
const FX_PERIODS = CRYPTO_PERIODS.filter((item) => item.key !== '1d');

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

// Página própria de uma moeda ou criptomoeda: preço atual, gráfico de linha e troca de período.
export default function AssetScreen() {
  const params = useLocalSearchParams<{ kind?: string | string[]; id?: string | string[] }>();
  const kind = first(params.kind);
  const id = first(params.id);

  const crypto = kind === 'crypto' ? CRYPTO_ASSETS.find((asset) => asset.id === id) : undefined;
  const currency = kind === 'fx' ? FX_CURRENCIES.find((item) => item.code === id) : undefined;

  const [period, setPeriod] = useState<CryptoPeriod>('1m');

  // Cada tipo de ativo só busca o que usa; o resto fica desligado (chave nula).
  const cryptoQuotes = useCryptoQuotes(undefined, !!crypto);
  const fxQuotes = useFxQuotes(undefined, !!currency);
  const cryptoHistory = useCryptoHistory(crypto ? crypto.id : null, period);
  const fxHistory = useFxHistory(currency ? (period as FxPeriod) : null);

  const history = crypto ? cryptoHistory : fxHistory;
  const points: Point[] = useMemo(() => {
    if (crypto) return cryptoHistory.data ?? [];
    if (currency) return fxHistory.data?.[currency.code] ?? [];
    return [];
  }, [crypto, currency, cryptoHistory.data, fxHistory.data]);

  if (!crypto && !currency) {
    return (
      <Scroll moduleGradient="finances">
        <FinanceScreenHeader title="Ativo" />
        <View style={local.body}>
          <Notice text="Não foi possível encontrar este ativo." />
        </View>
      </Scroll>
    );
  }

  const cryptoQuote = crypto ? cryptoQuotes.data?.find((quote) => quote.id === crypto.id) : undefined;
  const fxQuote = currency ? fxQuotes.data?.quotes.find((quote) => quote.code === currency.code) : undefined;

  const price = cryptoQuote?.price ?? fxQuote?.rate ?? null;
  const decimals = crypto ? cryptoDecimals(price ?? 1) : fxDecimals(price ?? 1);
  const todayChange = crypto ? cryptoQuote?.changePercent24h ?? null : fxQuote?.changePercent ?? null;
  const todayLabel = crypto ? 'em 24 h' : fxQuote?.delayed ? 'no último dia útil' : 'no dia';
  const name = crypto ? crypto.name : (currency?.name ?? '');
  const subtitle = crypto ? 'Preço em reais' : 'Cotação em reais';
  const ticker = crypto ? crypto.symbol : (currency?.code ?? '');
  const periodLabel = (crypto ? CRYPTO_PERIODS : FX_PERIODS).find((item) => item.key === period)?.label ?? '';

  const firstValue = points[0]?.v;
  const lastValue = points[points.length - 1]?.v;
  const periodChange = firstValue && lastValue ? (lastValue / firstValue - 1) * 100 : null;
  const min = points.length ? Math.min(...points.map((point) => point.v)) : null;
  const max = points.length ? Math.max(...points.map((point) => point.v)) : null;
  const money = (value: number | null) => (value === null ? '—' : formatBRL(value, decimals));

  const quotesError = crypto ? cryptoQuotes : fxQuotes;
  const stats: { label: string; value?: string; delta?: number | null }[] = [
    { label: `Variação em ${periodLabel}`, delta: periodChange },
    { label: `Mínima em ${periodLabel}`, value: money(min) },
    { label: `Máxima em ${periodLabel}`, value: money(max) },
    ...(crypto && cryptoQuote?.marketCap ? [{ label: 'Valor de mercado', value: formatCompactBRL(cryptoQuote.marketCap) }] : []),
  ];

  return (
    <Scroll moduleGradient="finances">
      <FinanceScreenHeader title={name} subtitle={subtitle} />

      <View style={local.body}>
        <View style={local.hero}>
          <Text style={local.ticker}>{ticker}</Text>
          <Text style={local.price} numberOfLines={1} adjustsFontSizeToFit>{price !== null ? formatBRL(price, decimals) : '—'}</Text>
          <View style={local.todayRow}>
            <DeltaValue value={todayChange} size={13} />
            <Text style={local.todayLabel}>{todayLabel}</Text>
          </View>
        </View>

        {quotesError.error && !quotesError.data && <Notice text={`Cotação indisponível: ${quotesError.error}`} />}
        {quotesError.stale && <Notice text="Cotação salva anteriormente. Não está atualizada." />}

        <View style={local.chartArea}>
          <MarketChart
            series={[{ key: String(id), label: ticker, color: colors.finances.light, points }]}
            height={220}
            formatValue={(value) => formatBRL(value, decimals)}
            loading={history.loading}
            error={history.error && !history.data ? history.error : null}
          />
          {history.stale && <Notice text="Gráfico salvo anteriormente. Não está atualizado." />}
          <UnderlineTabs items={crypto ? CRYPTO_PERIODS : FX_PERIODS} value={period} onChange={setPeriod} variant="filled" tone="onyx" />
          <Text style={local.hint}>Toque e arraste no gráfico para ver o valor em cada momento.</Text>
        </View>

        <View style={local.stats}>
          {stats.map((stat) => (
            <View key={stat.label} style={local.statRow}>
              <Text style={local.statLabel}>{stat.label}</Text>
              {stat.delta !== undefined ? <DeltaValue value={stat.delta} size={15} weight={fonts.semibold} /> : <Text style={local.statValue}>{stat.value}</Text>}
            </View>
          ))}
        </View>

        <Text style={local.source}>
          {crypto
            ? 'Preços em reais. Fonte: CoinGecko.'
            : 'Cotação atual: AwesomeAPI. Histórico: referência diária do Banco Central Europeu (Frankfurter).'}
          {' Informativo; não é recomendação de investimento.'}
        </Text>
      </View>
    </Scroll>
  );
}

const local = StyleSheet.create({
  body: { marginTop: 28 },
  hero: { gap: 2 },
  ticker: { color: colors.gray[400], fontFamily: fonts.semibold, fontSize: 14, letterSpacing: 0.5 },
  price: { color: colors.white, fontFamily: fonts.black, fontSize: 36, fontVariant: ['tabular-nums'] },
  todayRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  todayLabel: { color: colors.gray[500], fontFamily: fonts.medium, fontSize: 13 },
  chartArea: { marginTop: 24, gap: 14 },
  hint: { color: colors.gray[600], fontFamily: fonts.regular, fontSize: 11 },
  stats: { marginTop: 24 },
  statRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, borderBottomWidth: 1, borderBottomColor: colors.surface.border },
  statLabel: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 14 },
  statValue: { color: colors.white, fontFamily: fonts.semibold, fontSize: 15, fontVariant: ['tabular-nums'] },
  source: { marginTop: 32, color: colors.gray[600], fontFamily: fonts.regular, fontSize: 11, lineHeight: 16 },
});
