import { StyleSheet } from 'react-native';
import { colors } from '@/theme/colors';

// Paleta padrão da água (sky)
export const WAVE_COLORS = {
  light: colors.sky[400],
  medium: colors.sky[600],
  dark: colors.sky[900],
};

// Altura do brilho (glow) que fica acima da crista da onda
export const GLOW_HEIGHT = 46;

// Tempo (ms) para a onda da frente andar um comprimento de onda inteiro.
// Quanto maior, mais lenta.
export const WAVE_DURATION = 14000;

// wavelength é proporcional à largura do card (1 = um "morro" por card).
// As duas camadas usam o mesmo relógio; como a de trás tem comprimento
// menor, ela naturalmente anda um pouco mais devagar (efeito de profundidade).
export const WAVE_LAYERS = {
  back: { wavelength: 0.75, amplitude: 7, raise: 6, opacity: 0.45 },
  front: { wavelength: 1, amplitude: 10, raise: 0, opacity: 1 },
} as const;

export const MAX_AMPLITUDE = Math.max(WAVE_LAYERS.back.amplitude, WAVE_LAYERS.front.amplitude);

export const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
  },
  level: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});