import { useLocalSearchParams } from "expo-router";

import ModulePlaceholder from "@/components/ModulePlaceholder";

// Provisória: editor (sem id) e leitura da entrada (com id).
export default function DiaryEntryScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <ModulePlaceholder title={id ? "Entrada (em breve)" : "Nova entrada (em breve)"} />;
}
