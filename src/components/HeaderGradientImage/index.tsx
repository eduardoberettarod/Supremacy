import { memo } from 'react';
import { Image, ImageSourcePropType, StyleSheet, useWindowDimensions } from 'react-native';

type Props = {
  source: ImageSourcePropType; // PNG com transparência
  aspectRatio: number; // largura / altura do PNG
};

// Degradê decorativo ancorado no topo da tela: ocupa toda a largura, mantém a
// proporção do arquivo (sem distorcer o formato) e não captura toques.
function HeaderGradientImage({ source, aspectRatio }: Props) {
  const { width } = useWindowDimensions();

  return (
    <Image
      source={source}
      resizeMode="stretch"
      fadeDuration={0}
      accessible={false}
      style={[styles.image, { width, height: width / aspectRatio }]}
    />
  );
}

const styles = StyleSheet.create({
  image: {
    position: 'absolute',
    top: 0,
    left: 0,
    pointerEvents: 'none',
  },
});

export default memo(HeaderGradientImage);
