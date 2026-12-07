import { Stack } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { StoreProvider, useStore } from '@/data/store';
import { colors } from '@/lib/theme';

export default function RootLayout() {
  return (
    <StoreProvider>
      <StatusBar style="dark" />
      <Gate>
      <Stack
        screenOptions={{
          headerTintColor: colors.text,
          headerStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="gear/[id]" options={{ title: '' }} />
        <Stack.Screen name="gear/new" options={{ title: 'Add gear', presentation: 'modal' }} />
      </Stack>
      </Gate>
    </StoreProvider>
  );
}

function Gate({ children }: { children: React.ReactNode }) {
  const { status, error, retry } = useStore();
  if (status === 'ready') return <>{children}</>;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24, backgroundColor: colors.bg }}>
      {status === 'loading' ? (
        <ActivityIndicator color={colors.text} />
      ) : (
        <>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>Couldn't load your quiver</Text>
          <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>{error}</Text>
          <Pressable onPress={retry} style={{ paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1, borderColor: colors.border }}>
            <Text style={{ color: colors.text }}>Try again</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}
