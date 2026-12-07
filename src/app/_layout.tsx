import { IBMPlexMono_400Regular, IBMPlexMono_500Medium, IBMPlexMono_600SemiBold } from '@expo-google-fonts/ibm-plex-mono';
import {
  IBMPlexSans_400Regular,
  IBMPlexSans_500Medium,
  IBMPlexSans_600SemiBold,
  useFonts,
} from '@expo-google-fonts/ibm-plex-sans';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Rule, Skeleton } from '@/components/ui';
import { StoreProvider, useStore } from '@/data/store';
import { colors, fonts, gutter, type } from '@/lib/theme';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    ArchivoCondensed_800ExtraBold: require('../../assets/fonts/ArchivoCondensed-ExtraBold.ttf'),
    ArchivoCondensed_900Black: require('../../assets/fonts/ArchivoCondensed-Black.ttf'),
    IBMPlexSans_400Regular,
    IBMPlexSans_500Medium,
    IBMPlexSans_600SemiBold,
    IBMPlexMono_400Regular,
    IBMPlexMono_500Medium,
    IBMPlexMono_600SemiBold,
  });

  return (
    <StoreProvider>
      <StatusBar style="dark" />
      <Gate fontsLoaded={fontsLoaded}>
        <Stack
          screenOptions={{
            headerTintColor: colors.ink,
            headerStyle: { backgroundColor: colors.snow },
            headerShadowVisible: false,
            headerTitleStyle: { fontFamily: fonts.headingBold, fontSize: 17 },
            headerBackButtonDisplayMode: 'minimal',
            contentStyle: { backgroundColor: colors.snow },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="gear/[id]" options={{ title: '' }} />
          <Stack.Screen name="gear/new" options={{ title: 'Add gear', presentation: 'modal' }} />
          <Stack.Screen name="gear/edit" options={{ title: 'Edit gear', presentation: 'modal' }} />
          <Stack.Screen name="replace" options={{ title: 'Find a replacement' }} />
        </Stack>
      </Gate>
    </StoreProvider>
  );
}

function Gate({ fontsLoaded, children }: { fontsLoaded: boolean; children: ReactNode }) {
  const { status, error, retry } = useStore();
  if (status === 'ready' && fontsLoaded) return <>{children}</>;
  if (status === 'error' && fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.snow, padding: gutter, justifyContent: 'center', gap: 16 }}>
        <Text style={type.h2}>Couldn’t load your locker.</Text>
        <Text style={type.body}>
          {error === 'network'
            ? 'No connection, and nothing saved on this phone yet. Check your signal and try again.'
            : `Something went wrong on our end (${error}). Try again in a minute.`}
        </Text>
        <Button label="Try again" onPress={retry} style={{ alignSelf: 'flex-start' }} />
      </View>
    );
  }
  return <LockerSkeleton />;
}

/** Skeleton that matches the Locker layout. */
function LockerSkeleton() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ backgroundColor: colors.snow }} contentContainerStyle={{ padding: gutter, paddingTop: insets.top + 20, gap: 14 }}>
      <Skeleton width={120} height={12} />
      <Skeleton width={180} height={34} />
      <Skeleton width="70%" height={22} style={{ marginTop: 16 }} />
      <Skeleton width={140} height={72} />
      <Skeleton height={60} style={{ marginTop: 8 }} />
      <Rule style={{ marginTop: 16 }} />
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Skeleton width={52} height={52} />
          <View style={{ flex: 1, gap: 6 }}>
            <Skeleton width="60%" />
            <Skeleton width="30%" height={12} />
          </View>
          <Skeleton width={32} height={18} />
        </View>
      ))}
    </ScrollView>
  );
}
