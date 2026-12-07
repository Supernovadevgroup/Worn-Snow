import { router } from 'expo-router';
import { WifiOff } from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Label, Notice, Rule, SpecRow, TextLink } from '@/components/ui';
import { useStore } from '@/data/store';
import { CARE_INTERVALS, money, plural } from '@/lib/gear';
import { colors, column, gutter, type } from '@/lib/theme';

export default function ProfileScreen() {
  const { gear, rideDays, offline, pendingCount } = useStore();
  const insets = useSafeAreaInsets();
  const activeCount = gear.filter((g) => !g.retiredAt).length;
  const retiredCount = gear.length - activeCount;
  const spent = gear.reduce((sum, g) => sum + (g.price ?? 0), 0);

  return (
    <ScrollView contentContainerStyle={[styles.page, { paddingTop: insets.top + 20 }]}>
      <Text style={type.title}>Profile</Text>

      <Section label="Account">
        <Text style={type.body}>
          You’re using Worn Sports as a guest. Your locker is saved to your account, but only on this phone.
        </Text>
        <Text style={[type.small, { marginTop: 8 }]}>
          Signing in with Apple or Google, so you keep your locker on a new phone, is coming soon.
        </Text>
      </Section>

      <Section label="Maintenance reminders">
        <SpecRow k="Wax the board every" v={plural(CARE_INTERVALS.board?.wax ?? 0, 'day') + ' ridden'} />
        <SpecRow k="Tune edges every" v={plural(CARE_INTERVALS.board?.tune ?? 0, 'day') + ' ridden'} />
        <Text style={[type.small, { marginTop: 8 }]}>Custom intervals are coming. These follow common shop advice.</Text>
      </Section>

      <Section label="Your locker">
        <SpecRow k="Gear in use" v={String(activeCount)} />
        <SpecRow k="Retired" v={String(retiredCount)} />
        <SpecRow k="Days logged in the app" v={String(rideDays.length)} />
        <SpecRow k="Paid for gear" v={money(spent)} />
        <TextLink label="See season stats" onPress={() => router.navigate('/stats')} />
      </Section>

      <Section label="Sync">
        {offline || pendingCount > 0 ? (
          <Notice icon={WifiOff}>
            {pendingCount > 0
              ? `${plural(pendingCount, 'day')} saved on this phone, will sync when you're back online.`
              : "You're offline. Changes to gear need a connection; logged days save on this phone."}
          </Notice>
        ) : (
          <Text style={type.body}>Everything’s synced.</Text>
        )}
      </Section>

      <Text style={[type.monoSmall, { marginTop: 40 }]}>Worn Sports 0.1 · Supernova Development</Text>
    </ScrollView>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 32 }}>
      <Label>{label}</Label>
      <Rule style={{ marginTop: 8, marginBottom: 8, backgroundColor: colors.ink, height: 1.5 }} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { ...column, padding: gutter, paddingBottom: 48 },
});
