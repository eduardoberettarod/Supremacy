import { StyleSheet } from 'react-native';

// Tons derivados da cor base #526dd6.
export const WAVE_COLORS = {
  light: '#A8B6EE',
  medium: '#526dd6',
  dark: '#31459E',
};

// Altura do brilho (glow) que fica acima da superfície da água
export const GLOW_HEIGHT = 46;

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
});