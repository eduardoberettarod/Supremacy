import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/theme/colors';

const SKULL = require('@/assets/image/skull.png');

// poeira que se solta das bordas; posições em fração do tamanho (0 a 1)
const PARTICLES = Array.from({ length: 18 }, (_, index) => {
  const side = index % 2 === 0 ? -1 : 1;
  return {
    x: 0.5 + side * (0.2 + ((index * 7) % 9) * 0.018),
    y: 0.2 + ((index * 11) % 18) * 0.033,
    dx: side * (0.08 + ((index * 5) % 7) * 0.015),
    dy: -0.04 - ((index * 3) % 5) * 0.025,
    dot: 2 + (index % 3),
    duration: 2400 + ((index * 13) % 7) * 320,
    delay: (index * 370) % 2600,
  };
});

// valor que vai de 0 a 1 em repetição; fica em 0 com redução de movimento
function useLoop(duration: number, { reverse = false, delay = 0 } = {}) {
  const reducedMotion = useReducedMotion();
  const value = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    const easing = reverse ? Easing.inOut(Easing.sin) : Easing.out(Easing.quad);
    value.value = withDelay(delay, withRepeat(withTiming(1, { duration, easing }), -1, reverse));
  }, [delay, duration, reducedMotion, reverse, value]);

  return value;
}

function Particle({ x, y, dx, dy, dot, duration, delay, size }: (typeof PARTICLES)[number] & { size: number }) {
  const progress = useLoop(duration, { delay });
  const style = useAnimatedStyle(() => ({
    // aparece rápido e se apaga enquanto se afasta
    opacity: Math.min(progress.value * 5, 1) * (1 - progress.value),
    transform: [{ translateX: dx * size * progress.value }, { translateY: dy * size * progress.value }],
  }));

  return (
    <Animated.View
      style={[styles.particle, { left: x * size, top: y * size, width: dot, height: dot, borderRadius: dot / 2 }, style]}
    />
  );
}

export default function DiarySkull({ size }: { size: number }) {
  const float = useLoop(3200, { reverse: true });
  const pulse = useLoop(3600);

  const floating = useAnimatedStyle(() => ({
    transform: [{ translateY: -8 * float.value }, { scale: 1 + 0.025 * float.value }],
  }));
  // cópia que cresce e some, como se a caveira estivesse se desfazendo
  const echo = useAnimatedStyle(() => ({
    opacity: 0.35 * Math.min(pulse.value * 4, 1) * (1 - pulse.value),
    transform: [{ scale: 1 + 0.14 * pulse.value }],
  }));

  return (
    <View style={{ width: size, height: size }} accessible={false} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, floating]}>
        <Animated.View style={[StyleSheet.absoluteFill, echo]}>
          <Image source={SKULL} contentFit="contain" style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Image source={SKULL} contentFit="contain" style={StyleSheet.absoluteFill} />
      </Animated.View>
      {PARTICLES.map((particle, index) => (
        <Particle key={index} {...particle} size={size} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  particle: { position: 'absolute', backgroundColor: colors.diary.light },
});
