import React, { memo, useMemo } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import GlowBlob from '@/components/GlowBlob';
import { getBlobs, GradientColors, styles } from './styles';

type HeaderGradientProps = {
  colors: GradientColors;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  origin?: 'top' | 'bottom';
};

function Gradient({ colors, style, children, origin = 'top' }: HeaderGradientProps) {
  // Dependências por valor (e não pela referência do array), para que um array
  // novo com as mesmas cores não recalcule os blobs nem re-renderize o glow.
  const [c0, c1, c2] = colors;
  const blobs = useMemo(() => getBlobs([c0, c1, c2], origin), [c0, c1, c2, origin]);

  return (
    <View style={style}>
      {/* Glow animado: atrás do conteúdo, não captura toques */}
      <View pointerEvents="none" style={styles.glow}>
        {blobs.map((blob) => (
          <GlowBlob key={blob.id} {...blob} />
        ))}
      </View>

      {children}
    </View>
  );
}

export default memo(Gradient);
