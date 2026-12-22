import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { buildSkullLayers, SKULL_VIEWBOX } from '@/components/Diary/skullParticles';
import { colors } from '@/theme/colors';

const LAYERS = buildSkullLayers();
const VIEWBOX = `0 0 ${SKULL_VIEWBOX.width} ${SKULL_VIEWBOX.height}`;

// cada camada flutua em uma direção, dando a sensação de partículas vivas
const DRIFT = [
  { x: 0, y: -1.2 },
  { x: 1.8, y: 1 },
  { x: -1.4, y: 1.2 },
  { x: 3, y: -4 },
];

function Layer({ index, size }: { index: number; size: number }) {
  const reduced = useReducedMotion();
  const phase = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    phase.value = withRepeat(withTiming(1, { duration: 2200 + index * 500, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [index, phase, reduced]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: DRIFT[index].x * phase.value }, { translateY: DRIFT[index].y * phase.value }],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Svg width={size} height={size * 1.1} viewBox={VIEWBOX}>
        <Defs>
          <LinearGradient id="skull" x1="0" y1="0" x2="200" y2="220" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={colors.orange[300]} />
            <Stop offset="0.45" stopColor={colors.diary.medium} />
            <Stop offset="1" stopColor={colors.purple[500]} />
          </LinearGradient>
        </Defs>
        <Path d={LAYERS[index]} fill="url(#skull)" opacity={index === 2 ? 0.5 : 1} />
      </Svg>
    </Animated.View>
  );
}

export default function SkullParticles({ size }: { size: number }) {
  return (
    <View style={{ width: size, height: size * 1.1 }} accessible={false}>
      {LAYERS.map((_, index) => (
        <Layer key={index} index={index} size={size} />
      ))}
    </View>
  );
}
