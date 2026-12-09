import { View } from "react-native";
import { Suspense } from "react";

import { Stack } from "expo-router";
import { SQLiteProvider } from 'expo-sqlite'
import { useFonts } from "expo-font";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { colors } from "@/theme/colors";
import { ModuleSwitcher } from "@/components/ModuleSwitcher";

export default function Layout() {


  return (

    <KeyboardProvider>
      <View style={{ flex: 1, backgroundColor: colors.black }}>
        <Stack screenOptions={{
          headerShown: false,
          statusBarHidden: true,
          contentStyle: { backgroundColor: colors.black }
        }} />
        <ModuleSwitcher />
      </View>
    </KeyboardProvider>
  )
}