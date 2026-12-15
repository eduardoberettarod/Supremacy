import { memo, useCallback } from 'react';
import { Image, ImageSourcePropType, StyleSheet, useWindowDimensions } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

type Props = {
  source: ImageSourcePropType; // PNG com transparência
  aspectRatio: number; // largura / altura do PNG
  origin?: 'top' | 'bottom';
  rotation?: number;
};

// Intensidade do movimento: aumente para mais, diminua para menos
const STRETCH_X = 0.18; // quanto alarga (0.18 = 18%)
const STRETCH_Y = 0.12; // quanto desce
const SWAY_MS = 5000; // ida de um lado ao outro
const BREATHE_MS = 3600; // ida do tamanho original ao máximo

// O movimento é só de transformação, então as bordas não aparecem.
function HeaderGradientImage({
  source,
  aspectRatio,
  origin = 'top',
  rotation = 0,
}: Props) {
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const sway = useSharedValue(0);
  const breathe = useSharedValue(0);

  // Só anima com a tela em foco; respeita "reduzir movimento" do sistema
  useFocusEffect(
    useCallback(() => {
      if (reducedMotion) return;

      const loop = (duration: number) =>
        withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), -1, true);

      sway.value = loop(SWAY_MS);
      breathe.value = loop(BREATHE_MS);

      return () => {
        cancelAnimation(sway);
        cancelAnimation(breathe);
        sway.value = 0;
        breathe.value = 0;
      };
    }, [reducedMotion, sway, breathe]),
  );

  const animatedStyle = useAnimatedStyle(() => {
    const scaleX = 1 + breathe.value * STRETCH_X;
    // desliza apenas dentro da sobra criada pelo alargamento
    const slack = ((scaleX - 1) * width) / 2;

    return {
      transform: [
        { translateX: interpolate(sway.value, [0, 1], [-slack, slack]) },
        { scaleX },
        { scaleY: 1 + breathe.value * STRETCH_Y },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.container,
        origin === 'bottom' ? styles.bottom : styles.top,
        animatedStyle,
      ]}
    >
      <Image
        source={source}
        resizeMode="stretch"
        fadeDuration={0}
        accessible={false}
        style={{
          width,
          height: width / aspectRatio,
          transform: [{ rotate: `${rotation}deg` }],
        }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    pointerEvents: 'none',
  },
  top: {
    top: 0,
    transformOrigin: 'top',
  },
  bottom: {
    bottom: 0,
    transformOrigin: 'bottom',
  },
});

export default memo(HeaderGradientImage);
