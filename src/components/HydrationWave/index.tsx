import React, { memo, useCallback, useEffect, useId, useState } from 'react';
import { LayoutChangeEvent, StyleProp, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { GLOW_HEIGHT, WAVE_COLORS, styles } from './style';

type WaveColors = {
  light: string; // superfície + brilho
  medium: string; // corpo da água
  dark: string; // fundo da água
};

type HydrationWaveProps = {
  percentage?: number; // 0–100: quanto do card a água preenche
  colors?: WaveColors;
  style?: StyleProp<ViewStyle>;
};

/*
 * Notas de desempenho:
 * - A superfície da água é uma reta: não há mais path de onda, nem loop
 *   infinito, nem duas camadas se movendo. O SVG é desenhado uma única vez
 *   (só muda se o tamanho do card ou as cores mudarem).
 * - A única animação é a subida/descida do nível quando a porcentagem muda
 *   (translateY, na UI thread). Com a porcentagem parada, nada anima.
 * - A camada é rasterizada como textura (Android/iOS), então a GPU apenas
 *   desloca uma imagem pronta.
 */
function HydrationWave({ percentage = 50, colors = WAVE_COLORS, style }: HydrationWaveProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');

  const clamped = Math.min(100, Math.max(0, percentage)) / 100;
  const fill = useSharedValue(clamped);

  // Quando a porcentagem mudar, a água sobe/desce suavemente
  useEffect(() => {
    fill.value = withTiming(clamped, { duration: 1200, easing: Easing.out(Easing.cubic) });
  }, [clamped, fill]);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const width = Math.round(e.nativeEvent.layout.width);
    const height = Math.round(e.nativeEvent.layout.height);
    setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
  }, []);

  // Camada = brilho (GLOW_HEIGHT) + corpo da água (altura do card)
  const layerHeight = GLOW_HEIGHT + size.height;
  const travel = size.height + GLOW_HEIGHT;

  // 0% => superfície abaixo do card (escondida) | 100% => água encosta no topo
  const levelStyle = useAnimatedStyle(() => {
    const surface = (1 - fill.value) * travel;
    return { transform: [{ translateY: surface - GLOW_HEIGHT }] };
  });

  return (
    <View
      pointerEvents="none"
      onLayout={onLayout}
      style={[styles.container, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      {size.width > 0 && (
        <Animated.View
          renderToHardwareTextureAndroid
          shouldRasterizeIOS
          style={[styles.level, { height: layerHeight }, levelStyle]}
        >
          <Svg width={size.width} height={layerHeight}>
            <Defs>
              <LinearGradient id={`${id}glow`} x1="0" y1="0" x2="0" y2={GLOW_HEIGHT} gradientUnits="userSpaceOnUse">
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

            {/* Brilho acima da superfície */}
            <Rect x={0} y={0} width={size.width} height={GLOW_HEIGHT} fill={`url(#${id}glow)`} />
            {/* Corpo da água, com a superfície reta */}
            <Rect x={0} y={GLOW_HEIGHT} width={size.width} height={size.height} fill={`url(#${id}body)`} />
          </Svg>
        </Animated.View>
      )}
    </View>
  );
}

// memo: re-renders da tela de saúde não redesenham a água se as props não mudarem
export default memo(HydrationWave);