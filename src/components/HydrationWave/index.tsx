import React, { memo, useCallback, useEffect, useId, useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleProp, View, ViewStyle } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { GLOW_HEIGHT, MAX_AMPLITUDE, WAVE_COLORS, WAVE_DURATION, WAVE_LAYERS, styles } from './style';

type WaveColors = {
  light: string; // crista + brilho
  medium: string; // corpo da onda
  dark: string; // fundo da onda
};

type HydrationWaveProps = {
  percentage?: number; // 0–100: quanto do card a água preenche
  colors?: WaveColors;
  style?: StyleProp<ViewStyle>;
};

// Onda senoidal (curvas Q + T) com crista em `top`, repetida o bastante para
// cobrir `width` + 1 comprimento de onda (necessário para o loop sem emenda).
function buildWavePath(width: number, wavelength: number, amplitude: number, top: number, height: number) {
  const periods = Math.ceil(width / wavelength) + 1;
  const end = periods * wavelength;
  const mid = top + amplitude;

  let d = `M 0 ${mid} Q ${wavelength / 4} ${mid - 2 * amplitude} ${wavelength / 2} ${mid}`;
  for (let x = wavelength; x <= end; x += wavelength / 2) {
    d += ` T ${x} ${mid}`;
  }
  d += ` L ${end} ${height} L 0 ${height} Z`;

  return { d, width: end };
}

/*
 * Notas de desempenho:
 * - O SVG só é recriado quando o tamanho do card ou as cores mudam. A animação
 *   mexe apenas em `transform` (translateX / translateY), que roda na UI thread
 *   e não re-renderiza nada no JS.
 * - Um único relógio (shared value) move as duas camadas.
 * - As camadas são rasterizadas como textura (Android/iOS), então a GPU só
 *   desloca uma imagem pronta a cada frame, em vez de redesenhar o path.
 * - O loop pausa quando a tela perde o foco (a Stack mantém telas montadas por baixo)
 *   e não roda com "reduzir movimento" ativado.
 */
function HydrationWave({ percentage = 50, colors = WAVE_COLORS, style }: HydrationWaveProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const reduceMotion = useReducedMotion();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');

  const clamped = Math.min(100, Math.max(0, percentage)) / 100;
  const fill = useSharedValue(clamped);
  const clock = useSharedValue(0);

  // Quando a porcentagem mudar, a água sobe/desce suavemente
  useEffect(() => {
    fill.value = withTiming(clamped, { duration: 1200, easing: Easing.out(Easing.cubic) });
  }, [clamped, fill]);

  // Loop horizontal: só roda com a tela em foco
  useFocusEffect(
    useCallback(() => {
      if (reduceMotion || !size.width) return;
      clock.value = withRepeat(withTiming(clock.value + 1, { duration: WAVE_DURATION, easing: Easing.linear }), -1, false);
      return () => cancelAnimation(clock);
    }, [reduceMotion, size.width, clock]),
  );

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const width = Math.round(e.nativeEvent.layout.width);
    const height = Math.round(e.nativeEvent.layout.height);
    setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
  }, []);

  const backLen = size.width * WAVE_LAYERS.back.wavelength;
  const frontLen = size.width * WAVE_LAYERS.front.wavelength;
  const span = size.height + 2 * MAX_AMPLITUDE + WAVE_LAYERS.back.raise;
  const layerHeight = GLOW_HEIGHT + span;

  const back = useMemo(
    () => buildWavePath(size.width, backLen, WAVE_LAYERS.back.amplitude, GLOW_HEIGHT - WAVE_LAYERS.back.raise, layerHeight),
    [size.width, backLen, layerHeight],
  );
  const front = useMemo(
    () => buildWavePath(size.width, frontLen, WAVE_LAYERS.front.amplitude, GLOW_HEIGHT, layerHeight),
    [size.width, frontLen, layerHeight],
  );

  // Frente anda para a esquerda, trás para a direita; % 1 mantém o loop sem emenda
  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -frontLen * (clock.value % 1) }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -backLen * (1 - (clock.value % 1)) }],
  }));

  // 0% => crista abaixo do card (escondida) | 100% => vale encosta no topo
  const levelStyle = useAnimatedStyle(() => {
    const crest = (1 - fill.value) * span - 2 * MAX_AMPLITUDE;
    return { transform: [{ translateY: crest - GLOW_HEIGHT }] };
  });

  const glowBottom = GLOW_HEIGHT + 2 * WAVE_LAYERS.front.amplitude;

  return (
    <View
      pointerEvents="none"
      onLayout={onLayout}
      style={[styles.container, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      {size.width > 0 && (
        <Animated.View style={[styles.level, { height: layerHeight }, levelStyle]}>
          {/* Onda de trás: mais clara, translúcida, anda no sentido oposto */}
          <Animated.View
            renderToHardwareTextureAndroid
            shouldRasterizeIOS
            style={[styles.layer, { width: back.width, height: layerHeight }, backStyle]}
          >
            <Svg width={back.width} height={layerHeight}>
              <Path d={back.d} fill={colors.light} opacity={WAVE_LAYERS.back.opacity} />
            </Svg>
          </Animated.View>

          {/* Onda da frente + glow acima da crista */}
          <Animated.View
            renderToHardwareTextureAndroid
            shouldRasterizeIOS
            style={[styles.layer, { width: front.width, height: layerHeight }, frontStyle]}
          >
            <Svg width={front.width} height={layerHeight}>
              <Defs>
                <LinearGradient id={`${id}glow`} x1="0" y1="0" x2="0" y2={glowBottom} gradientUnits="userSpaceOnUse">
                  <Stop offset="0" stopColor={colors.medium} stopOpacity={0} />
                  <Stop offset="0.6" stopColor={colors.medium} stopOpacity={0.18} />
                  <Stop offset="1" stopColor={colors.light} stopOpacity={0.45} />
                </LinearGradient>
                <LinearGradient
                  id={`${id}body`}
                  x1="0"
                  y1={GLOW_HEIGHT}
                  x2="0"
                  y2={GLOW_HEIGHT + size.height}
                  gradientUnits="userSpaceOnUse"
                >
                  <Stop offset="0" stopColor={colors.light} stopOpacity={0.95} />
                  <Stop offset="0.35" stopColor={colors.medium} stopOpacity={0.95} />
                  <Stop offset="1" stopColor={colors.dark} stopOpacity={1} />
                </LinearGradient>
              </Defs>

              <Rect x={0} y={0} width={front.width} height={glowBottom} fill={`url(#${id}glow)`} />
              <Path d={front.d} fill={`url(#${id}body)`} />
            </Svg>
          </Animated.View>
        </Animated.View>
      )}
    </View>
  );
}

// memo: re-renders da tela de saúde não redesenham a onda se as props não mudarem
export default memo(HydrationWave);