import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, useRef } from 'react';
import { Platform } from 'react-native';
import 'react-native-reanimated';
import { PaperProvider, MD3DarkTheme, MD3LightTheme } from 'react-native-paper';
import * as Font from 'expo-font';
import { FontAwesome, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';

import { WebAppFrame } from '@/components/web-app-frame';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { AppThemeProvider, useAppTheme } from '@/context/ThemeContext';
import { Provider } from 'react-redux';
import { store } from '@/store';

// unstable_settings removed — anchor is a no-op in Expo Router v3+

function RootLayoutNav() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const { isDark } = useAppTheme();
  const segments = useSegments();
  const router = useRouter();
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [fontError, setFontError] = useState(false);
  // Guard against router firing on every re-render (router reference changes each render)
  const hasRedirected = useRef(false);

  useEffect(() => {
    async function loadFonts() {
      try {
        const fontsToLoad = {
          ...FontAwesome.font,
          ...MaterialCommunityIcons.font,
          ...MaterialIcons.font,
        };

        if (Platform.OS === 'web') {
          Font.loadAsync(fontsToLoad).catch(err => {
            console.warn('Web font loading failed silently:', err);
          });
        } else {
          await Font.loadAsync(fontsToLoad);
        }

        setFontsLoaded(true);
      } catch (e) {
        console.warn('Font loading failed, continuing anyway...', e);
        setFontError(true);
        setFontsLoaded(true);
      }
    }
    loadFonts();
  }, []);

  useEffect(() => {
    if (isAuthLoading || !fontsLoaded) return;

    const inAuthGroup = segments && segments[0] === '(auth)';
    const inTabsGroup = segments && segments[0] === '(tabs)';

    if (!user && !inAuthGroup) {
      hasRedirected.current = true;
      router.replace('/(auth)/login');
    } else if (user && inAuthGroup) {
      hasRedirected.current = true;
      router.replace('/(tabs)');
    }
  }, [user, isAuthLoading, fontsLoaded, segments]); // router intentionally excluded

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <PaperProvider theme={isDark ? MD3DarkTheme : MD3LightTheme}>
      <Stack>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
        <Stack.Screen name="verify-email" options={{ title: 'Verify Email' }} />
        <Stack.Screen name="edit-profile" options={{ headerShown: false }} />
        <Stack.Screen name="select-contact" options={{ title: 'Select Contact' }} />
        <Stack.Screen name="chat/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="user/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="post/[id]" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </PaperProvider>
  );
}

export default function RootLayout() {
  return (
    <Provider store={store}>
      <WebAppFrame>
        <AuthProvider>
          <AppThemeProvider>
            <RootLayoutNav />
          </AppThemeProvider>
        </AuthProvider>
      </WebAppFrame>
    </Provider>
  );
}
