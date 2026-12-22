import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '@/theme/colors';

// o GIF é 640x360 com a esfera no centro
const RATIO = 16 / 9;

export default function DiaryOrb({ size }: { size: number }) {
  const reducedMotion = useReducedMotion();

  return (
    <View style={[styles.frame, { width: size, height: size }]} accessible={false}>
      <Image
        source={require('@/assets/image/circle.gif')}
        autoplay={!reducedMotion}
        contentFit="cover"
        style={{ width: size * RATIO, height: size }}
      />
      {/* dissolve o fundo do GIF no fundo da tela, sem borda aparente */}
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="fade" cx="50%" cy="50%" r="50%">
            <Stop offset="0.86" stopColor={colors.black} stopOpacity="0" />
            <Stop offset="1" stopColor={colors.black} stopOpacity="1" />
          </RadialGradient>
        </Defs>
        <Rect width={size} height={size} fill="url(#fade)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', alignItems: 'center' },
});
