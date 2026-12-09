import Svg, { Circle, Path, Rect } from "react-native-svg";

import type { PageId } from "@/navigation/pages";

type Props = {
  id: PageId;
  color: string;
  size?: number;
};

// Ícones em traço (viewBox 24x24, stroke 2, pontas arredondadas), no estilo da referência.
export function PageIcon({ id, color, size = 28 }: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {renderShapes(id)}
    </Svg>
  );
}

function renderShapes(id: PageId) {
  switch (id) {
    case "dashboard":
      return (
        <>
          <Rect x={3} y={3} width={7} height={7} rx={1} />
          <Rect x={14} y={3} width={7} height={7} rx={1} />
          <Rect x={14} y={14} width={7} height={7} rx={1} />
          <Rect x={3} y={14} width={7} height={7} rx={1} />
        </>
      );
    case "diario":
      return (
        <>
          <Path d="M12 7v14" />
          <Path d="M16 8h2" />
          <Path d="M16 12h2" />
          <Path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
        </>
      );
    case "estudos":
      return (
        <>
          <Path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
          <Path d="M22 10v6" />
          <Path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
        </>
      );
    case "projetos":
      return (
        <>
          <Path d="M13 13.74a2 2 0 0 1-2 0L2.5 8.87a1 1 0 0 1 0-1.74L11 2.26a2 2 0 0 1 2 0l8.5 4.87a1 1 0 0 1 0 1.74z" />
          <Path d="m20 14.285 1.5.845a1 1 0 0 1 0 1.74L13 21.74a2 2 0 0 1-2 0l-8.5-4.87a1 1 0 0 1 0-1.74l1.5-.845" />
        </>
      );
    case "documentos":
      return (
        <Path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
      );
    case "produtividade":
      return (
        <>
          <Circle cx={12} cy={12} r={10} />
          <Path d="m9 12 2 2 4-4" />
        </>
      );
    case "financas":
      return (
        <>
          <Path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
          <Path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
        </>
      );
    case "saude":
      return (
        <Path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      );
  }
}
