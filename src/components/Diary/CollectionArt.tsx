import React, { memo } from 'react';
import { Image, ImageSourcePropType, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { colors } from '@/theme/colors';

export type CollectionVariant = 'media' | 'games';

type Art = {
  source: ImageSourcePropType;
  accent: string;
  canvas: { width: number; height: number };
  /** Área realmente ocupada pelo aparelho dentro do PNG (o resto é transparente). */
  device: { left: number; top: number; right: number; bottom: number };
  /** Centro da tela do aparelho no PNG: origem da luz e da textura. */
  screen: { x: number; y: number };
  /** Posição do aparelho no card, em pontos. */
  place: { width: number; top: number; right: number };
};

export const COLLECTION_ART: Record<CollectionVariant, Art> = {
  games: {
    source: require('@/assets/image/games.png'),
    accent: '#E11D5B',
    canvas: { width: 832, height: 1239 },
    device: { left: 126, top: 210, right: 705, bottom: 1050 },
    screen: { x: 420, y: 468 },
    place: { width: 128, top: 46, right: 18 },
  },
  media: {
    source: require('@/assets/image/movie.png'),
    accent: colors.diary.medium,
    canvas: { width: 1024, height: 1024 },
    device: { left: 212, top: 201, right: 819, bottom: 867 },
    screen: { x: 515, y: 430 },
    place: { width: 156, top: 46, right: 8 },
  },
};

// Curvas de nível, como as desenhadas na tela do portátil.
function contourPath(index: number, cx: number, cy: number) {
  const baseY = cy - 84 + index * 17;
  let d = '';
  for (let step = 0; step <= 44; step += 1) {
    const x = cx - 180 + step * 7;
    const y = baseY + Math.sin(step / 4.2 + index * 0.55) * 9 + Math.sin(step / 2.1 - index * 0.3) * 3;
    d += `${step ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

type Props = { variant: CollectionVariant; width: number; height: number };

function CollectionArt({ variant, width, height }: Props) {
  const { source, accent, canvas, device, screen, place } = COLLECTION_ART[variant];

  // Em telas estreitas o aparelho encolhe para não invadir o texto.
  const fit = Math.min(1.05, Math.max(0.84, width / 370));
  const scale = (place.width * fit) / (device.right - device.left);
  const right = place.right * fit - (canvas.width - device.right) * scale;
  const top = place.top - device.top * scale;
  const cx = width - right - (canvas.width - screen.x) * scale;
  const cy = top + screen.y * scale;

  const glow = `${variant}-glow`;
  const fade = `${variant}-fade`;

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={width} height={height}>
        <Defs>
          <RadialGradient id={glow} cx={cx} cy={cy} r={150} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={accent} stopOpacity={0.2} />
            <Stop offset="0.55" stopColor={accent} stopOpacity={0.06} />
            <Stop offset="1" stopColor={accent} stopOpacity={0} />
          </RadialGradient>
          {/* a textura desaparece antes de chegar ao texto */}
          <SvgGradient id={fade} x1={width * 0.4} y1="0" x2={width} y2="0" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={accent} stopOpacity={0} />
            <Stop offset="0.7" stopColor={accent} stopOpacity={0.3} />
            <Stop offset="1" stopColor={accent} stopOpacity={0.14} />
          </SvgGradient>
        </Defs>

        <Circle cx={cx} cy={cy} r={150} fill={`url(#${glow})`} />

        {variant === 'games'
          ? Array.from({ length: 12 }, (_, index) => (
              <Path key={index} d={contourPath(index, cx, cy)} stroke={`url(#${fade})`} strokeWidth={1} fill="none" />
            ))
          : // anéis pontilhados, como a grade do alto-falante
            [72, 90, 108, 126, 144].map((radius) => (
              <Circle
                key={radius}
                cx={cx}
                cy={cy}
                r={radius}
                stroke={`url(#${fade})`}
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeDasharray="0.1 8"
                fill="none"
              />
            ))}
      </Svg>

      <Image
        source={source}
        style={{ position: 'absolute', right, top, width: canvas.width * scale, height: canvas.height * scale }}
        resizeMode="contain"
        fadeDuration={0}
      />

      {/* a base do aparelho some na sombra, em vez de ser cortada a seco */}
      <LinearGradient colors={[`${colors.surface.card}00`, colors.surface.card]} style={styles.floor} />
    </View>
  );
}

const styles = StyleSheet.create({
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 36 },
});

export default memo(CollectionArt);
