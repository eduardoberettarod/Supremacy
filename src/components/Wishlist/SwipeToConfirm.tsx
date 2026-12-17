import React, { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

const HEIGHT = 68;
const BORDER = 1;
const PADDING = 6; // respiro entre a borda do trilho e o botão
const THUMB = HEIGHT - BORDER * 2 - PADDING * 2;
const THRESHOLD = 0.85; // fração do trilho que precisa ser percorrida para confirmar

type Props = {
  label: string;
  icon: IconName;
  onComplete: () => void;
  disabled?: boolean;
};

// Botão "deslize para": a ação só acontece quando o círculo chega ao fim do trilho.
// O círculo tem uma única cor, com um espaço de respiro em volta. Ao arrastar, o fundo vai
// preenchendo o trilho atrás do círculo; ao completar, o ícone fica centralizado no botão.
export default function SwipeToConfirm({ label, icon, onComplete, disabled = false }: Props) {
  const [width, setWidth] = useState(0);
  const maxX = Math.max(width - BORDER * 2 - THUMB - PADDING * 2, 0);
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
        done.value = withTiming(1, { duration: 260 }, (finished) => {
          if (finished) scheduleOnRN(complete);
        });
      } else {
        x.value = withSpring(0, { damping: 18, stiffness: 220 });
      }
    });

  // O preenchimento tem a mesma cor do círculo: a borda esquerda fica fixa e o lado direito acompanha o dedo.
  const thumbStyle = useAnimatedStyle(() => ({ width: THUMB + x.value }));

  // O ícone fica na ponta do preenchimento e, ao completar, vai para o centro do botão.
  const iconBoxStyle = useAnimatedStyle(() => ({
    left: x.value * (1 - done.value) + (maxX / 2) * done.value,
  }));

  const idleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(maxX > 0 ? x.value / maxX : 0, [0, 0.5], [1, 0], Extrapolation.CLAMP),
  }));

  const iconStyle = useAnimatedStyle(() => ({ opacity: 1 - done.value }));
  const checkStyle = useAnimatedStyle(() => ({ opacity: done.value }));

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
      <Animated.View pointerEvents="none" style={[styles.idle, idleStyle]}>
        <Text style={styles.label} numberOfLines={1}>{label}</Text>
        <View style={styles.chevrons}>
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.gray[700]} style={styles.faint} />
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.gray[700]} />
        </View>
      </Animated.View>

      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.thumb, thumbStyle]}>
          <Animated.View pointerEvents="none" style={[styles.iconBox, iconBoxStyle]}>
            <Animated.View style={[styles.iconLayer, iconStyle]}>
              <MaterialCommunityIcons name={icon} size={26} color={colors.white} />
            </Animated.View>
            <Animated.View style={[styles.iconLayer, checkStyle]}>
              <MaterialCommunityIcons name="check" size={28} color={colors.white} />
            </Animated.View>
          </Animated.View>
        </Animated.View>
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
    borderWidth: BORDER,
    borderColor: colors.finances.dark,
    backgroundColor: colors.surface.card,
  },
  disabled: { opacity: 0.5 },
  thumb: {
    position: 'absolute',
    left: PADDING,
    top: PADDING,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: colors.finances.medium,
  },
  iconBox: { position: 'absolute', top: 0, bottom: 0, width: THUMB },
  iconLayer: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  idle: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    position: 'absolute',
    left: 0,
    right: 0,
    color: colors.white,
    fontFamily: fonts.medium,
    fontSize: 13,
    textAlign: 'center',
  },
  chevrons: {
    position: 'absolute',
    top: 0,
    right: 14,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  faint: { marginRight: -9 },
});
