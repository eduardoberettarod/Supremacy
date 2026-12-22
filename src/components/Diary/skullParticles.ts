// Geometria da caveira: uma malha de pontos recortada pelo formato (viewBox 200 x 220).
export const SKULL_VIEWBOX = { width: 200, height: 220 };

const ellipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) =>
  ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

function insideSkull(x: number, y: number) {
  const cranium = ellipse(x, y, 100, 88, 82, 80);
  const cheeks = ellipse(x, y, 100, 128, 68, 34);
  // maxilar estreitando para baixo
  const jaw = y >= 135 && y <= 208 && Math.abs(x - 100) <= 46 - (y - 135) * 0.18 - Math.max(0, y - 196) * 0.9;
  if (!cranium && !cheeks && !jaw) return false;

  // órbitas, levemente inclinadas
  const dx = Math.abs(x - 100) - 34;
  const eye = ellipse(dx, y - dx * -0.18, 0, 113, 24, 21);
  // nariz: triângulo invertido dividido ao meio
  const nose = y >= 134 && y <= 156 && Math.abs(x - 100) <= (y - 134) * 0.5 && !(y > 149 && Math.abs(x - 100) < 2);
  // vãos entre os dentes e linha da boca
  const mouth = Math.abs(x - 100) < 34 && Math.abs(y - 184) < 2.6;
  const teeth = y > 170 && y < 199 && Math.abs(x - 100) < 34 && Math.abs(((x - 100 + 110) % 13) - 6.5) > 4.6;
  // recorte lateral entre a maçã do rosto e o maxilar
  const notch = ellipse(Math.abs(x - 100), y, 57, 172, 16, 22);
  return !(eye || nose || mouth || teeth || notch);
}

// ruído determinístico: a caveira é sempre igual entre renderizações
const noise = (a: number, b: number) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

const dot = (x: number, y: number, r: number) =>
  `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;

// 0: contorno claro · 1: meio rosa · 2: interior roxo · 3: poeira solta
export function buildSkullLayers(step = 4) {
  const layers = ['', '', '', ''];
  for (let row = 0, y = 4; y <= 214; y += step, row++) {
    for (let col = 0, x = 8 + (row % 2) * (step / 2); x <= 192; x += step, col++) {
      const px = x + (noise(col, row) - 0.5) * 1.2;
      const py = y + (noise(row, col) - 0.5) * 1.2;
      if (!insideSkull(px, py)) {
        const near = insideSkull(px + 9, py) || insideSkull(px - 9, py) || insideSkull(px, py + 9);
        const outer = !ellipse(px, py, 100, 100, 74, 92);
        if (near && outer && noise(col + 7, row + 3) > 0.82) layers[3] += dot(px, py, 0.7);
        continue;
      }
      const edge = [[6, 0], [-6, 0], [0, 6], [0, -6]].some(([ox, oy]) => !insideSkull(px + ox, py + oy));
      if (edge) layers[0] += dot(px, py, 1.5);
      else if (noise(col + 1, row + 1) > 0.62) layers[1] += dot(px, py, 1.2);
      else layers[2] += dot(px, py, 1);
    }
  }
  return layers;
}
