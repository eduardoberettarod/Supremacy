import { useLocalSearchParams } from "expo-router";

import ModulePlaceholder from "@/components/ModulePlaceholder";

// Provisória: biblioteca da coleção, filtrada por grupo.
export default function DiaryLibraryScreen() {
  const { group } = useLocalSearchParams<{ group?: "media" | "games" }>();
  return <ModulePlaceholder title={group === "games" ? "Games (em breve)" : "Filmes, séries e animes (em breve)"} />;
}
