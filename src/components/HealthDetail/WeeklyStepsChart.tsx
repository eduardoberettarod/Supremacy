import React, { useCallback, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import type { StepDay } from '@/services/stepsService';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';
import { formatNumber } from '@/utils/formatNumber';
import { localDateKey } from '@/utils/localDate';

const PLOT_HEIGHT = 104;
const TOP_PADDING = 16;
const BOTTOM = 92;
const PANEL_HORIZONTAL_PADDING = 10;

export default function WeeklyStepsChart({ days }: { days: StepDay[] }) {
  const [width, setWidth] = useState(0);
  const today = localDateKey(new Date());
  const maxSteps = Math.max(1000, ...days.map((day) => day.steps));
  const plotWidth = Math.max(0, width - PANEL_HORIZONTAL_PADDING * 2);
  const points = days.map((day, index) => {
    const ratio = days.length > 0 ? (index + 0.5) / days.length : 0.5;
    return {
      day,
      x: ratio * plotWidth,
      y: BOTTOM - (day.steps / maxSteps) * (BOTTOM - TOP_PADDING),
    };
  });

  let linePath = '';
  if (points.length > 0) {
    linePath = `M ${points[0].x} ${points[0].y}`;
    for (let index = 1; index < points.length; index += 1) {
      const previous = points[index - 1];
      const current = points[index];
      const controlX = (previous.x + current.x) / 2;
      linePath += ` C ${controlX} ${previous.y}, ${controlX} ${current.y}, ${current.x} ${current.y}`;
    }
  }
  const areaPath = points.length > 0
    ? `${linePath} L ${points[points.length - 1].x} ${BOTTOM} L ${points[0].x} ${BOTTOM} Z`
    : '';

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    setWidth((current) => current === nextWidth ? current : nextWidth);
  }, []);

  return (
    <View style={styles.panel} onLayout={onLayout} accessibilityLabel="Histórico de passos dos últimos sete dias">
      <View style={styles.labels}>
        {days.map((day) => {
          const isToday = day.date === today;
          const weekday = new Date(`${day.date}T12:00:00`)
            .toLocaleDateString('pt-BR', { weekday: 'short' })
            .replace('.', '')
            .toUpperCase();
          return (
            <View key={day.date} style={styles.dayCell}>
              <Text style={[styles.dayLabel, isToday && styles.todayLabel]}>{weekday}</Text>
            </View>
          );
        })}
      </View>

      <Svg width="100%" height={PLOT_HEIGHT}>
        <Defs>
          <LinearGradient id="stepsAreaGradient" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.health.light} stopOpacity={0.44} />
            <Stop offset="1" stopColor={colors.health.dark} stopOpacity={0.04} />
          </LinearGradient>
        </Defs>
        <Path
          d={`M 0 ${BOTTOM} L ${plotWidth} ${BOTTOM}`}
          stroke={colors.gray[700]}
          strokeDasharray="2 4"
          strokeWidth={1}
        />
        {areaPath ? <Path d={areaPath} fill="url(#stepsAreaGradient)" /> : null}
        {linePath ? (
          <Path
            d={linePath}
            fill="none"
            stroke={colors.health.light}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
        {points.map(({ day, x, y }) => (
          <React.Fragment key={day.date}>
            {day.date === today && (
              <Circle cx={x} cy={y} r={8} fill={colors.gray[900]} stroke={colors.white} strokeWidth={2} />
            )}
            <Circle
              cx={x}
              cy={y}
              r={day.date === today ? 3 : 3.5}
              fill={day.date === today ? colors.health.light : colors.white}
            />
          </React.Fragment>
        ))}
      </Svg>

      <View style={styles.counts}>
        {days.map((day) => (
          <Text
            key={day.date}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.65}
            accessibilityLabel={`${day.date}: ${formatNumber(day.steps)} passos`}
            style={[styles.count, day.date === today && styles.countToday]}
          >
            {formatNumber(day.steps)}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    paddingHorizontal: 10,
    paddingTop: 12,
    paddingBottom: 10,
    borderRadius: 22,
    backgroundColor: colors.gray[900],
  },
  labels: {
    flexDirection: 'row',
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 22,
  },
  dayLabel: {
    overflow: 'hidden',
    color: colors.gray[400],
    fontFamily: fonts.medium,
    fontSize: 10,
  },
  todayLabel: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    overflow: 'hidden',
    color: colors.black,
    backgroundColor: colors.white,
  },
  counts: {
    flexDirection: 'row',
  },
  count: {
    flex: 1,
    color: colors.gray[400],
    fontFamily: fonts.regular,
    fontSize: 9,
    textAlign: 'center',
  },
  countToday: {
    color: colors.white,
    fontFamily: fonts.semibold,
  },
});
