import React, { useId, useMemo, useState } from 'react';
import { ActivityIndicator, LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import type { Point } from '@/services/market/types';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatAxisDate, formatDateBr, formatDayMonth, formatClock } from '@/utils/marketFormat';
import { DeltaValue } from './ui';

export type ChartSeries = { key: string; label: string; color: string; points: Point[] };

type Props = {
  series: ChartSeries[];
  formatValue: (value: number) => string;
  height?: number;
  step?: boolean; // taxas em degraus (Selic)
  loading?: boolean;
  error?: string | null;
  compact?: boolean; // sem textos: linha pequena de resumo
  showRange?: boolean; // mostra "mín · máx" abaixo
  axisInset?: number;
};

const PAD_TOP = 8;
const PAD_BOTTOM = 8;

function nearest(points: Point[], t: number): Point {
  let best = points[0];
  for (const point of points) if (Math.abs(point.t - t) < Math.abs(best.t - t)) best = point;
  return best;
}

function buildPath(points: Point[], x: (t: number) => number, y: (v: number) => number, step: boolean): string {
  let d = '';
  points.forEach((point, i) => {
    const px = x(point.t).toFixed(1);
    const py = y(point.v).toFixed(1);
    if (i === 0) d += `M${px} ${py}`;
    else if (step) d += `L${px} ${y(points[i - 1].v).toFixed(1)}L${px} ${py}`;
    else d += `L${px} ${py}`;
  });
  return d;
}

function buildAreaPath(points: Point[], x: (t: number) => number, y: (v: number) => number, bottom: number, step: boolean): string {
  const line = buildPath(points, x, y, step);
  const first = points[0];
  const last = points[points.length - 1];
  return `${line}L${x(last.t).toFixed(1)} ${bottom}L${x(first.t).toFixed(1)} ${bottom}Z`;
}

export default function MarketChart({ series, formatValue, height = 150, step = false, loading, error, compact, showRange, axisInset = 0 }: Props) {
  const [width, setWidth] = useState(0);
  const [touchX, setTouchX] = useState<number | null>(null);
  const gradientPrefix = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const usable = useMemo(() => series.filter((item) => item.points.length >= 2), [series]);

  const geometry = useMemo(() => {
    if (usable.length === 0) return null;
    const all = usable.flatMap((item) => item.points);
    const tMin = Math.min(...all.map((p) => p.t));
    const tMax = Math.max(...all.map((p) => p.t));
    const vMin = Math.min(...all.map((p) => p.v));
    const vMax = Math.max(...all.map((p) => p.v));
    const pad = (vMax - vMin) * 0.12 || Math.abs(vMax) * 0.01 || 1;
    return { tMin, tMax, vMin, vMax, lo: vMin - pad, hi: vMax + pad };
  }, [usable]);

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  if (!geometry) {
    return (
      <View style={[local.empty, { height }]}>
        {loading ? (
          <ActivityIndicator color={colors.finances.light} />
        ) : (
          <Text style={local.muted}>{error ?? 'Sem dados suficientes para este período.'}</Text>
        )}
      </View>
    );
  }

  const { tMin, tMax, lo, hi, vMin, vMax } = geometry;
  const span = tMax - tMin;
  const x = (t: number) => (span === 0 ? width / 2 : ((t - tMin) / span) * width);
  const y = (v: number) => PAD_TOP + (1 - (v - lo) / (hi - lo)) * (height - PAD_TOP - PAD_BOTTOM);

  const touchT = touchX === null || width === 0 ? null : tMin + Math.min(1, Math.max(0, touchX / width)) * span;
  const marks = usable.map((item) => ({
    item,
    point: touchT === null ? item.points[item.points.length - 1] : nearest(item.points, touchT),
  }));
  const readoutT = marks[0].point.t;

  const single = usable.length === 1 ? usable[0] : null;
  const first = single?.points[0];
  const periodChange = single && first ? ((single.points[single.points.length - 1].v - first.v) / first.v) * 100 : null;

  const dateLabel = (t: number) => (span <= 36 * 3_600_000 ? `${formatDayMonth(t)} ${formatClock(t)}` : formatDateBr(t));

  return (
    <View style={local.wrap}>
      {!compact && (
        <View style={local.readout} accessibilityLiveRegion="polite">
          {single ? (
            <View style={local.singleReadout}>
              <Text style={local.readoutValue}>{formatValue(marks[0].point.v)}</Text>
              {touchT === null
                ? <DeltaValue value={periodChange} size={11} />
                : <Text style={local.muted}>{dateLabel(readoutT)}</Text>}
            </View>
          ) : (
            <>
              <Text style={local.muted}>{touchT === null ? 'Variação desde o início do período' : dateLabel(readoutT)}</Text>
              <View style={local.legend}>
                {marks.map(({ item, point }) => (
                  <View key={item.key} style={local.legendItem}>
                    <View style={[local.dot, { backgroundColor: item.color }]} />
                    <Text style={local.legendText}>
                      {item.label} <Text style={local.legendValue}>{formatValue(point.v)}</Text>
                    </Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </View>
      )}

      <View
        onLayout={onLayout}
        onTouchStart={(e) => setTouchX(e.nativeEvent.locationX)}
        onTouchMove={(e) => setTouchX(e.nativeEvent.locationX)}
        onTouchEnd={() => setTouchX(null)}
        onTouchCancel={() => setTouchX(null)}
        style={{ height, opacity: loading ? 0.5 : 1 }}
        accessible
        accessibilityLabel={`Gráfico: ${usable.map((item) => item.label).join(', ')}`}
      >
        {width > 0 && (
          <Svg width={width} height={height}>
            <Defs>
              {usable.map((item, index) => (
                <LinearGradient
                  key={`${item.key}-gradient`}
                  id={`${gradientPrefix}-${index}`}
                  x1="0%"
                  y1="0%"
                  x2="0%"
                  y2="100%"
                >
                  <Stop offset="0%" stopColor={item.color} stopOpacity={usable.length === 1 ? 0.18 : 0.06} />
                  <Stop offset="100%" stopColor={item.color} stopOpacity={0} />
                </LinearGradient>
              ))}
            </Defs>
            {[vMax, (vMin + vMax) / 2].map((value, index) => (
              <Line
                key={`guide-${index}`}
                x1={0}
                x2={width}
                y1={y(value)}
                y2={y(value)}
                stroke={colors.gray[700]}
                strokeOpacity={0.45}
                strokeWidth={1}
                strokeDasharray="3 5"
              />
            ))}
            {touchT !== null && (
              <Line x1={x(readoutT)} x2={x(readoutT)} y1={PAD_TOP} y2={height - PAD_BOTTOM} stroke={colors.surface.borderStrong} strokeWidth={1} />
            )}
            {usable.map((item, index) => (
              <Path
                key={`${item.key}-area`}
                d={buildAreaPath(item.points, x, y, height - PAD_BOTTOM, step)}
                fill={`url(#${gradientPrefix}-${index})`}
                stroke="none"
              />
            ))}
            {usable.map((item) => (
              <Path
                key={item.key}
                d={buildPath(item.points, x, y, step)}
                stroke={item.color}
                strokeWidth={1.75}
                fill="none"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
            {marks.map(({ item, point }) => (
              <Circle key={item.key} cx={x(point.t)} cy={y(point.v)} r={3.5} fill={item.color} stroke={colors.black} strokeWidth={1.5} />
            ))}
          </Svg>
        )}
      </View>

      <View style={[local.axis, { paddingHorizontal: axisInset }]}>
        <Text style={local.axisText}>{formatAxisDate(tMin, span)}</Text>
        <Text style={local.axisText}>{formatAxisDate(tMax, span)}</Text>
      </View>

      {showRange && single && (
        <Text style={local.range}>
          mín. {formatValue(geometry.vMin)} · máx. {formatValue(geometry.vMax)}
        </Text>
      )}
      {!!error && <Text style={local.error}>{error}</Text>}
    </View>
  );
}

const local = StyleSheet.create({
  wrap: { gap: 8 },
  empty: { alignItems: 'center', justifyContent: 'center' },
  readout: { minHeight: 24, justifyContent: 'center' },
  singleReadout: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  readoutValue: { color: colors.white, fontFamily: fonts.medium, fontSize: 14, fontVariant: ['tabular-nums'] },
  muted: { color: colors.gray[500], fontFamily: fonts.regular, fontSize: 12 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4, marginTop: 2 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  legendText: { color: colors.gray[400], fontFamily: fonts.regular, fontSize: 12 },
  legendValue: { color: colors.white, fontFamily: fonts.medium, fontVariant: ['tabular-nums'] },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  axisText: { color: colors.gray[600], fontFamily: fonts.regular, fontSize: 11 },
  range: { color: colors.gray[600], fontFamily: fonts.regular, fontSize: 11 },
  error: { color: colors.orange[400], fontFamily: fonts.regular, fontSize: 12 },
});
