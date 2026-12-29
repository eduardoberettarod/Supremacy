// Texto formatado por trechos, sem dependência de React.
export type NoteStyle = { size: number; color: string; bold: boolean };
export type Run = NoteStyle & { length: number };
export type RichText = { text: string; runs: Run[] };
export type Range = { start: number; end: number };

// um estilo por caractere simplifica recortar e juntar
const expand = (runs: Run[]): NoteStyle[] =>
  runs.flatMap(({ length, ...style }) => Array<NoteStyle>(length).fill(style));

function compress(styles: NoteStyle[]): Run[] {
  const runs: Run[] = [];
  for (const { size, color, bold } of styles) {
    const last = runs[runs.length - 1];
    if (last && last.size === size && last.color === color && last.bold === bold) last.length += 1;
    else runs.push({ size, color, bold, length: 1 });
  }
  return runs;
}

// Mantém a formatação quando o texto muda. A seleção ajuda a localizar a edição em letras repetidas.
export function editText(doc: RichText, text: string, selection: Range, fallback: NoteStyle): RichText {
  const old = doc.text;
  const max = Math.min(old.length, text.length);
  const same = (offset: number) => old[old.length - 1 - offset] === text[text.length - 1 - offset];

  let suffix = 0;
  while (suffix < Math.min(max, old.length - selection.end) && same(suffix)) suffix += 1;
  let prefix = 0;
  while (prefix < max - suffix && old[prefix] === text[prefix]) prefix += 1;
  while (suffix < max - prefix && same(suffix)) suffix += 1;

  const styles = expand(doc.runs);
  const removedEnd = old.length - suffix;
  // o texto novo herda o trecho substituído ou o caractere anterior
  const inherited = (removedEnd > prefix ? styles[prefix] : styles[prefix - 1] ?? styles[prefix]) ?? fallback;
  const added = Array<NoteStyle>(text.length - prefix - suffix).fill(inherited);

  return { text, runs: compress([...styles.slice(0, prefix), ...added, ...styles.slice(removedEnd)]) };
}

export function formatRange(doc: RichText, { start, end }: Range, patch: Partial<NoteStyle>): RichText {
  const styles = expand(doc.runs).map((style, index) => (index >= start && index < end ? { ...style, ...patch } : style));
  return { text: doc.text, runs: compress(styles) };
}

// estilo mostrado na caixa: o do início da seleção; negrito só se tudo estiver em negrito
export function styleOfRange(doc: RichText, { start, end }: Range, fallback: NoteStyle): NoteStyle {
  const styles = expand(doc.runs).slice(start, end);
  if (!styles.length) return fallback;
  return { ...styles[0], bold: styles.every((style) => style.bold) };
}

export function sliceRuns(runs: Run[], start: number, end: number): Run[] {
  return compress(expand(runs).slice(start, end));
}
