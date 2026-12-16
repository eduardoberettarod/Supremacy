import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import type { ResourceView } from '@/hooks/useCachedResource';
import type { BcbIndicators, IbovData, Point } from '@/services/market/types';
import { colors } from '@/theme/colors';
import {
  annualToMonthly, formatDateBr, formatDecimal, formatMonthYear, formatPercent, formatSigned, formatUpdated,
} from '@/utils/marketFormat';
import MarketChart, { ChartSeries } from './MarketChart';
import { Disclosure, Notice, SectionHeader, UnderlineTabs, deltaColor, s } from './ui';

type Tab = 'selic' | 'compare' | 'ibov';
type IbovPeriod = '1w' | '1m' | '3m' | '6m' | '1y';

const TABS: { key: Tab; label: string }[] = [
  { key: 'selic', label: 'Selic' },
  { key: 'compare', label: 'Selic, CDI e IPCA' },
  { key: 'ibov', label: 'Ibovespa' },
];
const IBOV_PERIODS: { key: IbovPeriod; label: string }[] = [
  { key: '1w', label: '1S' },
  { key: '1m', label: '1M' },
  { key: '3m', label: '3M' },
  { key: '6m', label: '6M' },
  { key: '1y', label: '1A' },
];
const PERIOD_DAYS: Record<IbovPeriod, number> = { '1w': 7, '1m': 30, '3m': 90, '6m': 182, '1y': 365 };

const pct = (value: number) => `${formatDecimal(value, 2)}%`;

type RowProps = { title: string; sub: string; value: string; lines?: { text: string; color?: string }[] };

function IndicatorRow({ title, sub, value, lines = [] }: RowProps) {
  return (
    <View style={s.row} accessible accessibilityLabel={`${title}: ${value}. ${lines.map((l) => l.text).join('. ')}`}>
      <View style={s.rowLeft}>
        <Text style={s.rowTitle}>{title}</Text>
        <Text style={s.rowSub}>{sub}</Text>
      </View>
      <View style={s.rowRight}>
        <Text style={s.rowValue}>{value}</Text>
        {lines.map((line) => (
          <Text key={line.text} style={[s.rowDelta, { color: line.color ?? colors.gray[500] }]}>{line.text}</Text>
        ))}
      </View>
    </View>
  );
}

const sliceDays = (points: Point[], days: number) => {
  const last = points[points.length - 1];
  if (!last) return [];
  return points.filter((point) => point.t >= last.t - days * 86_400_000);
};

export default function IndicatorsSection({ bcb, ibov, ibovLoading }: { bcb: ResourceView<BcbIndicators>; ibov: ResourceView<IbovData>; ibovLoading: boolean }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('selic');
  const [ibovPeriod, setIbovPeriod] = useState<IbovPeriod>('3m');

  const data = bcb.data;
  const ibovData = ibov.data;

  const series: ChartSeries[] = useMemo(() => {
    if (tab === 'selic') {
      const points = data?.selic?.history ?? [];
      // Estende o último patamar até a data de referência, para o degrau atual aparecer inteiro.
      const extended = points.length && data?.selic ? [...points.slice(0, -1), points[points.length - 1], { t: data.selic.date, v: data.selic.value }] : points;
      return [{ key: 'selic', label: 'Selic', color: colors.finances.light, points: extended }];
    }
    if (tab === 'compare') {
      return [
        { key: 'selic', label: 'Selic', color: colors.finances.light, points: data?.monthly.selic ?? [] },
        { key: 'cdi', label: 'CDI', color: colors.white, points: data?.monthly.cdi ?? [] },
        { key: 'ipca', label: 'IPCA 12m', color: colors.gray[500], points: data?.monthly.ipca12m ?? [] },
      ];
    }
    return [{ key: 'ibov', label: 'Ibovespa', color: colors.finances.light, points: sliceDays(ibovData?.daily ?? [], PERIOD_DAYS[ibovPeriod]) }];
  }, [tab, data, ibovData, ibovPeriod]);

  const unavailable = bcb.error && !data;
  const ibovValue = ibovData ? formatDecimal(ibovData.price, 0) : '—';

  return (
    <View>
      <SectionHeader title="Indicadores no Brasil" note="Taxas anuais são referências do mercado, não rendimento garantido." />
      {unavailable && <Notice text={`Banco Central indisponível: ${bcb.error}`} />}
      {bcb.stale && <Notice text="Mostrando os últimos indicadores salvos. Não estão atualizados." />}

      <IndicatorRow
        title="Selic"
        sub="Meta definida pelo Copom"
        value={data?.selic ? `${pct(data.selic.value)} a.a.` : '—'}
        lines={data?.selic ? [
          { text: `≈ ${pct(annualToMonthly(data.selic.value))} ao mês (conversão aproximada)` },
          { text: `Ref. ${formatDateBr(data.selic.date)}` },
        ] : []}
      />
      <IndicatorRow
        title="CDI"
        sub="Taxa anualizada, base 252"
        value={data?.cdi ? `${pct(data.cdi.value)} a.a.` : '—'}
        lines={data?.cdi ? [{ text: `Ref. ${formatDateBr(data.cdi.date)}` }] : []}
      />
      <IndicatorRow
        title="IPCA"
        sub="Inflação oficial"
        value={data?.ipca12m ? `${pct(data.ipca12m.value)} em 12 meses` : '—'}
        lines={[
          ...(data?.ipcaMonthly ? [{ text: `${pct(data.ipcaMonthly.value)} em ${formatMonthYear(data.ipcaMonthly.date)}` }] : []),
          ...(data?.ipca12m ? [{ text: `Acumulado até ${formatMonthYear(data.ipca12m.date)}` }] : []),
        ]}
      />
      <IndicatorRow
        title="Ibovespa"
        sub="Cotação com atraso"
        value={ibovData ? `${ibovValue} pts` : '—'}
        lines={ibovData ? [
          ...(ibovData.changePercent !== null
            ? [{ text: `${formatPercent(ibovData.changePercent)}${ibovData.changeAbs !== null ? ` · ${formatSigned(ibovData.changeAbs, 0)} pts` : ''}`, color: deltaColor(ibovData.changePercent) }]
            : []),
          { text: formatUpdated(ibovData.asOf) },
        ] : []}
      />
      {ibov.error && !ibovData && !ibovLoading && <Notice text={`Ibovespa indisponível: ${ibov.error}`} />}
      {ibov.stale && <Notice text="Ibovespa: último valor salvo, não está atualizado." />}

      <Disclosure label="Histórico" open={open} onToggle={() => setOpen((value) => !value)}>
        <UnderlineTabs items={TABS} value={tab} onChange={setTab} />
        {tab === 'ibov' && <UnderlineTabs items={IBOV_PERIODS} value={ibovPeriod} onChange={setIbovPeriod} />}
        <MarketChart
          series={series}
          step={tab === 'selic'}
          loading={tab === 'ibov' ? ibov.loading : bcb.loading}
          error={tab === 'ibov' ? (ibov.data ? null : ibov.error) : (bcb.data ? null : bcb.error)}
          formatValue={tab === 'ibov' ? (v) => `${formatDecimal(v, 0)} pts` : pct}
          showRange={tab !== 'compare'}
        />
        <Text style={s.sectionNote}>
          {tab === 'selic' && 'Meta Selic dos últimos 5 anos, mostrada em degraus a cada decisão do Copom.'}
          {tab === 'compare' && 'Últimos 24 meses, um ponto por mês: Selic meta e CDI em % ao ano; IPCA acumulado em 12 meses.'}
          {tab === 'ibov' && 'Fechamento diário. Fonte não oficial (Yahoo Finance), com atraso.'}
        </Text>
      </Disclosure>
    </View>
  );
}
