import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";

import CollectionCard from "@/components/Diary/CollectionCard";
import MoodCard from "@/components/Diary/MoodCard";
import NewEntryCard from "@/components/Diary/NewEntryCard";
import RecentEntries from "@/components/Diary/RecentEntries";
import Scroll from "@/components/Scroll";
import { useDiaryDashboard } from "@/hooks/useDiaryDashboard";
import { colors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";

const newEntry = () => router.push("/screens/diary/entry");
const openEntry = (id: string) => router.push({ pathname: "/screens/diary/entry", params: { id } });
const openMedia = () => router.push({ pathname: "/screens/diary/library", params: { group: "media" } });
const openGames = () => router.push({ pathname: "/screens/diary/library", params: { group: "games" } });

export default function DiaryScreen() {
  const { entries, collection, retry } = useDiaryDashboard();
  const today = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <Scroll moduleGradient="diary">
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">Diário</Text>
        <Text style={styles.date}>{today.charAt(0).toUpperCase() + today.slice(1)}</Text>
        <Text style={styles.phrase}>O que você vive hoje vira memória aqui.</Text>
      </View>

      <View style={styles.content}>
        <NewEntryCard onPress={newEntry} />
        <MoodCard />
        <RecentEntries entries={entries.data} error={entries.error} onPressEntry={openEntry} onRetry={retry} />

        <Text style={styles.section} accessibilityRole="header">Minha coleção</Text>
        {collection.error && (
          <Text style={styles.error} accessibilityRole="button" onPress={retry}>
            {collection.error} Toque para tentar de novo.
          </Text>
        )}
        <View style={styles.row}>
          <CollectionCard
            title="Filmes, séries e animes"
            icon="movie-open-outline"
            preview={collection.data?.media}
            failed={!!collection.error}
            onPress={openMedia}
          />
          <CollectionCard
            title="Games"
            icon="gamepad-variant-outline"
            preview={collection.data?.games}
            failed={!!collection.error}
            onPress={openGames}
          />
        </View>
      </View>
    </Scroll>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: 90, marginBottom: 20 },
  title: { fontFamily: fonts.semibold, fontSize: 32, color: colors.white },
  date: { fontFamily: fonts.medium, fontSize: 14, color: colors.diary.light },
  phrase: { marginTop: 4, fontFamily: fonts.regular, fontSize: 13, color: colors.gray[400] },
  content: { gap: 10 },
  section: { marginTop: 10, fontFamily: fonts.semibold, fontSize: 16, color: colors.white },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.red[400] },
  row: { flexDirection: "row", gap: 10 },
});
