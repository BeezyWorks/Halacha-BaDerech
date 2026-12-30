import { DesignFonts, SemanticColor, useAppearance, useColorResolver } from '@beezyworks/design'
import { useFonts } from 'expo-font'
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import React, { useEffect } from 'react'
import { Platform } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context'

import { AccountHost } from '@/features/account/components/AccountPrompts'
import { DictionaryRoot } from '@/features/dictionary/DictionaryRoot'
import { SheetRoot } from '@/features/sheet/SheetRoot'
import { ToastRoot } from '@/features/toast/ToastRoot'
import { ThemeRoot } from '@/navigation/ThemeRoot'

function RootNavigator() {
  const resolve = useColorResolver()
  const dark = useAppearance() === 'dark'
  return (
    <ThemeProvider
      value={{
        dark,
        colors: {
          background: resolve(SemanticColor.SurfaceBackground),
          border: resolve(SemanticColor.BorderDefault),
          primary: resolve(SemanticColor.AccentPrimary),
          text: resolve(SemanticColor.TextPrimary),
          card: resolve(SemanticColor.SurfaceCard),
          notification: resolve(SemanticColor.AccentPrimary),
        },
        fonts: DefaultTheme.fonts,
      }}
    >
      <StatusBar style={dark ? 'light' : 'dark'} />
      <SheetRoot Wrapper={DictionaryRoot}>
        <AccountHost />
        <Stack screenOptions={{ headerShown: false }}>
          {/* Plain screens rather than full-screen modals: a native modal gives the safe area no top
              inset, which put their close buttons under the status bar. Search fades in over Home with
              its field where Home's was, so the field seems to stay put while the results arrive. */}
          <Stack.Screen
            name="appearance"
            options={{ animation: 'slide_from_bottom', gestureDirection: 'vertical' }}
          />
          <Stack.Screen name="search" options={{ animation: 'fade', animationDuration: 220 }} />
        </Stack>
      </SheetRoot>
      <ToastRoot />
    </ThemeProvider>
  )
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts(DesignFonts)

  useEffect(() => {
    if (Platform.OS !== 'web') return
    document.title = 'Halacha BaDerech'
    // Same fix as the siddur: keep wheel scrolling inside screens' own ScrollViews.
    document.documentElement.style.overflow = 'hidden'
    document.documentElement.style.height = '100%'
  }, [])

  if (!fontsLoaded) return null

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <ThemeRoot>
          <RootNavigator />
        </ThemeRoot>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
