import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { Label, Rule, SpecRow, TextLink } from '@/components/ui';
import { useStore } from '@/data/store';
import { daysUsed, GEAR_LABEL, gearName, plural } from '@/lib/gear';
import { column, gutter, type } from '@/lib/theme';

/** Placeholder for the planned Evo partnership. Understated on purpose: no Evo branding. */
export default function ReplaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { gear, rideDays } = useStore();
  const g = gear.find((x) => x.id === id);

  return (
    <ScrollView contentContainerStyle={{ ...column, padding: gutter, gap: 16 }}>
      <Text style={type.body}>
        Ordering replacement gear through Evo is coming soon. When it’s ready, this page will show options that
        match what you ride now.
      </Text>

      {g && (
        <View style={{ marginTop: 16 }}>
          <Label>What you’d be replacing</Label>
          <Rule style={{ marginTop: 8 }} />
          <SpecRow k={GEAR_LABEL[g.type]} v={gearName(g)} />
          {g.size && <SpecRow k="Size" v={g.size} />}
          {g.flex && <SpecRow k="Flex" v={`${g.flex}/10`} />}
          {g.profile && <SpecRow k="Profile" v={g.profile} />}
          <SpecRow k="Days on it" v={plural(daysUsed(g, rideDays), 'day')} />
        </View>
      )}

      <TextLink label="Back to gear" onPress={() => router.back()} />
    </ScrollView>
  );
}
