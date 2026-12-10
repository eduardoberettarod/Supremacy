import { StyleSheet } from 'react-native';

const BLOB_CONFIG = [
  {
    id: 'glowA',
    size: 720,
    innerColor: 1,
    outerColor: 0,
    position: { top: -330, left: -300 },
    duration: 16000,
    delay: 0,
    driftX: 70,
    driftY: 40,
    scale: [0.97, 1.1],
    opacity: [0.65, 0.9],
  },
  {
    id: 'glowB',
    size: 600,
    innerColor: 2,
    outerColor: 1,
    position: { top: -260, right: -280 },
    duration: 21000,
    delay: 3000,
    driftX: 60,
    driftY: 50,
    scale: [0.9, 1.12],
    opacity: [0.4, 0.65],
  },
  {
    id: 'glowC',
    size: 460,
    innerColor: 0,
    outerColor: 2,
    position: { top: -120, left: 40 },
    duration: 26000,
    delay: 6000,
    driftX: 90,
    driftY: 30,
    scale: [0.9, 1.08],
    opacity: [0.05, 0.2],
  },
] as const;

export type GradientColors = readonly [string, string, string];

export function getBlobs(colors: GradientColors, origin: 'top' | 'bottom' = 'top') {
  return BLOB_CONFIG.map(({ innerColor, outerColor, ...blob }) => {
    const { top, ...horizontalPosition } = blob.position;

    return {
      ...blob,
      position: origin === 'bottom'
        ? { ...horizontalPosition, bottom: top }
        : blob.position,
      inner: colors[innerColor],
      outer: colors[outerColor],
    };
  });
}

export const styles = StyleSheet.create({
  glow: {
    ...StyleSheet.absoluteFillObject,
  },
});