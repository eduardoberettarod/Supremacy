import React, { memo } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { styles } from './style';

type Props = {
  progress: number; // 0–1 (valores fora do intervalo são limitados)
  style?: StyleProp<ViewStyle>;
  color?: string; // padrão: verde do módulo Saúde
};

// Barra fina e estática: uma única linha de progresso, sem animação.
function ProgressBar({ progress, style, color }: Props) {
  const clamped = Math.min(1, Math.max(0, progress));

  return (
    <View
      style={[styles.track, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      <View style={[styles.fill, { width: `${clamped * 100}%` }, color ? { backgroundColor: color } : null]} />
    </View>
  );
}

export default memo(ProgressBar);
