import { useLocalSearchParams } from "expo-router";

import NewEntryEditor from "@/components/Diary/NewEntryEditor";
import ModulePlaceholder from "@/components/ModulePlaceholder";

// Sem id: criação de nota. Com id: leitura da entrada (ainda provisória).
export default function DiaryEntryScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return id ? <ModulePlaceholder title="Entrada (em breve)" /> : <NewEntryEditor />;
}
