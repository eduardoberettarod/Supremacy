import React, { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

const HEIGHT = 62;
const THUMB = 50;
const PADDING = (HEIGHT - THUMB) / 2;
const THRESHOLD = 0.85; // fração do trilho que precisa ser percorrida para confirmar

type Props = {
  label: string;
  onComplete: () => void;
  disabled?: boolean;
};

// Botão "deslize para": a ação só acontece quando o círculo chega ao fim do trilho.
// Ao completar, o trilho se preenche e o rótulo fica centralizado.
export default function SwipeToConfirm({ label, onComplete, disabled = false }: Props) {
  const [width, setWidth] = useState(0);
  const maxX = Math.max(width - THUMB - PADDING * 2, 0);
  const x = useSharedValue(0);
  const done = useSharedValue(0);

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  const complete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    onComplete();
  };

  const pan = Gesture.Pan()
    .enabled(!disabled && maxX > 0)
    .activeOffsetX([-8, 8])
    .failOffsetY([-16, 16])
    .onUpdate((event) => {
      if (done.value === 1) return;
      x.value = Math.min(Math.max(event.translationX, 0), maxX);
    })
    .onEnd(() => {
      if (done.value === 1) return;
      if (x.value >= maxX * THRESHOLD) {
        x.value = withTiming(maxX, { duration: 120 });
        done.value = withTiming(1, { duration: 220 }, (finished) => {
          if (finished) scheduleOnRN(complete);
        });
      } else {
        x.value = withSpring(0, { damping: 18, stiffness: 220 });
      }
    });

  const progress = (value: number) => {
    'worklet';
    return maxX > 0 ? value / maxX : 0;
  };

  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  // O preenchimento acompanha o círculo e, ao completar, cobre o trilho todo.
  const fillStyle = useAnimatedStyle(() => ({
    width: x.value + THUMB + PADDING * 2,
    backgroundColor: interpolateColor(done.value, [0, 1], [colors.finances.dark, colors.finances.light]),
  }));

  const idleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress(x.value), [0, 0.5], [1, 0], Extrapolation.CLAMP),
  }));

  const doneStyle = useAnimatedStyle(() => ({ opacity: done.value }));

  return (
    <View
      onLayout={onLayout}
      style={[styles.track, disabled && styles.disabled]}
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Deslize para a direita para confirmar"
      accessibilityState={{ disabled }}
      accessibilityActions={[{ name: 'activate', label }]}
      onAccessibilityAction={() => !disabled && complete()}
    >
      <Animated.View pointerEvents="none" style={[styles.fill, fillStyle]} />

      <Animated.View pointerEvents="none" style={[styles.idle, idleStyle]}>
        <Text style={styles.label} numberOfLines={1}>{label}</Text>
        <View style={styles.chevrons}>
          <MaterialCommunityIcons name="chevron-right" size={14} color={colors.gray[500]} style={styles.faint} />
          <MaterialCommunityIcons name="chevron-right" size={14} color={colors.gray[400]} style={styles.faint} />
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.finances.light} />
        </View>
      </Animated.View>

      <Animated.View pointerEvents="none" style={[styles.doneLabel, doneStyle]}>
        <Text style={styles.doneText} numberOfLines={1}>{label}</Text>
      </Animated.View>

      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.thumb, thumbStyle]} />
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flex: 1,
    height: HEIGHT,
    borderRadius: HEIGHT / 2,
    overflow: 'hidden',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.surface.borderStrong,
    backgroundColor: colors.surface.raised,
  },
  disabled: { opacity: 0.5 },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: HEIGHT / 2 },
  thumb: {
    position: 'absolute',
    left: PADDING - 1,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: colors.finances.light,
  },
  idle: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: PADDING + THUMB + 10,
    paddingRight: 14,
  },
  label: { flexShrink: 1, color: colors.white, fontFamily: fonts.medium, fontSize: 13 },
  chevrons: { flexDirection: 'row', alignItems: 'center' },
  faint: { marginRight: -6 },
  doneLabel: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  doneText: { color: colors.black, fontFamily: fonts.semibold, fontSize: 14 },
});
