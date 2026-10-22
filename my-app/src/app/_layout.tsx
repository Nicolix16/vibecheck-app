// Import por peso: solo se empaquetan los archivos de fuente que se usan.
import { Fredoka_500Medium } from '@expo-google-fonts/fredoka/500Medium';
import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka/600SemiBold';
import { Quicksand_500Medium } from '@expo-google-fonts/quicksand/500Medium';
import { Quicksand_600SemiBold } from '@expo-google-fonts/quicksand/600SemiBold';
import { Quicksand_700Bold } from '@expo-google-fonts/quicksand/700Bold';
import { useFonts } from 'expo-font';
import { DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppShell from '@/components/app-shell';
import { EspacioProvider } from '@/context/espacio';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Tipografías: Fredoka (títulos) y Quicksand (texto). El splash sigue visible mientras cargan.
  const [fuentesListas, errorFuentes] = useFonts({
    Fredoka_500Medium,
    Fredoka_600SemiBold,
    Quicksand_500Medium,
    Quicksand_600SemiBold,
    Quicksand_700Bold,
  });

  if (!fuentesListas && !errorFuentes) return null;

  return (
    <ThemeProvider value={DefaultTheme}>
      <AnimatedSplashOverlay />
      <EspacioProvider>
        <AppShell />
      </EspacioProvider>
    </ThemeProvider>
  );
}
