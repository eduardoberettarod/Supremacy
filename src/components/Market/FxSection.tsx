import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { RefreshSignal, ResourceView } from '@/hooks/useCachedResource';
import { useFxHistory } from '@/hooks/useMarketData';
import { FX_CURRENCIES } from '@/services/market/fxService';
import type { FxCode, FxPeriod, FxQuotes } from '@/services/market/types';
import { colors } from '@/theme/colors';
import { formatBRL, formatDateBr, formatPercent, formatSigned, formatUpdated, fxDecimals } from '@/utils/marketFormat';
import MarketChart, { ChartSeries } from './MarketChart';
import { CURRENCY_ICONS } from './assetIcons';
import { Disclosure, MarketAssetIcon, Notice, SectionHeader, TextOptions, UnderlineTabs, deltaColor, s } from './ui';

const PERIODS: { key: FxPeriod; label: string }[] = [
  { key: '1w', label: '1S' },
  { key: '1m', label: '1M' },
  { key: '3m', label: '3M' },
  { key: '6m', label: '6M' },
  { key: '1y', label: '1A' },
];

type Selection = FxCode | 'compare';

// Cores da comparação: poucas, da mesma família visual do módulo.
const COMPARE_COLORS: Record<FxCode, string> = {
  USD: colors.white,
  EUR: colors.finances.light,
  GBP: colors.purple[500],
  JPY: colors.gray[500],
  CNY: colors.pink[300],
};

export default function FxSection({ quotes, refresh }: { quotes: ResourceView<FxQuotes>; refresh: RefreshSignal }) {
  const [open, setOpen] = useState(false);
  const [selection, setSelection] = useState<Selection>('USD');
  const [period, setPeriod] = useState<FxPeriod>('1m');
  const history = useFxHistory(open ? period : null, refresh);

  const byCode = useMemo(() => {
    const map = new Map<FxCode, FxQuotes['quotes'][number]>();
    quotes.data?.quotes.forEach((quote) => map.set(quote.code, quote));
    return map;
  }, [quotes.data]);

  const source = quotes.data?.source;
  const anyQuote = quotes.data?.quotes[0];
  const note = !anyQuote
    ? 'Cotação de cada moeda em reais.'
    : source === 'ecb'
      ? `Referência diária do BCE de ${formatDateBr(anyQuote.asOf)}. Não é cotação em tempo real; variação sobre o dia útil anterior.`
      : `Última cotação: ${formatUpdated(anyQuote.asOf)}. Variação no dia.`;

  const select = (code: FxCode) => {
    setSelection(code);
    setOpen(true);
  };

  const chartSeries: ChartSeries[] = useMemo(() => {
    if (!history.data) return [];
    if (selection === 'compare') {
      // Todas partem de 0% no início do período, para comparar o comportamento.
      return FX_CURRENCIES.map((currency) => {
        const points = history.data?.[currency.code] ?? [];
        const base = points[0]?.v;
        return {
          key: currency.code,
          label: currency.code,
          color: COMPARE_COLORS[currency.code],
          points: base ? points.map((p) => ({ t: p.t, v: (p.v / base - 1) * 100 })) : [],
        };
      });
    }
    return [{ key: selection, label: selection, color: colors.finances.light, points: history.data[selection] ?? [] }];
  }, [history.data, selection]);

  const decimalsFor = (code: FxCode) => fxDecimals(byCode.get(code)?.rate ?? 1);

  return (
    <View>
      <SectionHeader title="Câmbio" note={note} />
      {quotes.error && !quotes.data && <Notice text={`Câmbio indisponível: ${quotes.error}`} />}
      {quotes.stale && <Notice text="Mostrando as últimas cotações salvas. Não estão atualizadas." />}

      {FX_CURRENCIES.map((currency) => {
        const quote = byCode.get(currency.code);
        const active = open && selection === currency.code;
        const decimals = quote ? fxDecimals(quote.rate) : 4;
        const hasAbs = quote?.changeAbs !== null && quote?.changeAbs !== undefined;
        return (
          <Pressable
            key={currency.code}
            onPress={() => select(currency.code)}
            accessibilityRole="button"
            accessibilityLabel={
              quote
                ? `${currency.name}, 1 ${currency.code} igual a ${formatBRL(quote.rate, decimals)}, variação ${formatPercent(quote.changePercent)}. Ver evolução.`
                : `${currency.name}, cotação indisponível`
            }
            style={({ pressed }) => [s.row, pressed && s.pressed]}
          >
            <View style={s.assetRow}>
              <MarketAssetIcon {...CURRENCY_ICONS[currency.code]} />
              <View style={s.rowLeft}>
                <Text style={[s.rowTitle, active && s.rowTitleActive]}>{currency.symbol} 1</Text>
                <Text style={s.rowSub} numberOfLines={1}>{currency.name} · {currency.code}</Text>
              </View>
            </View>
            <View style={s.rowRight}>
              <Text style={s.rowValue}>{quote ? formatBRL(quote.rate, decimals) : '—'}</Text>
              <Text style={[s.rowDelta, { color: deltaColor(quote?.changePercent) }]}>
                {quote ? formatPercent(quote.changePercent) : '—'}
                {quote && hasAbs ? ` · ${formatSigned(quote.changeAbs as number, decimals)}` : ''}
              </Text>
            </View>
          </Pressable>
        );
      })}

      <Disclosure label="Evolução frente ao real" open={open} onToggle={() => setOpen((value) => !value)}>
        <TextOptions
          items={[...FX_CURRENCIES.map((c) => ({ key: c.code as Selection, label: c.code })), { key: 'compare' as Selection, label: 'Comparar' }]}
          value={selection}
          onChange={setSelection}
        />
        <UnderlineTabs items={PERIODS} value={period} onChange={setPeriod} />
        <MarketChart
          series={chartSeries}
          loading={history.loading}
          error={history.error && !history.data ? history.error : null}
          formatValue={selection === 'compare' ? (v) => formatPercent(v, true, 1) : (v) => formatBRL(v, decimalsFor(selection))}
          showRange={selection !== 'compare'}
        />
        <Text style={s.sectionNote}>
          Fechamento diário de referência do Banco Central Europeu (via Frankfurter); períodos longos podem ter menos pontos.
          {history.stale ? ' Dados salvos, não atuais.' : ''}
        </Text>
      </Disclosure>
    </View>
  );
}
