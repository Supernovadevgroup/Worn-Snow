import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Metric, Row, SectionLabel, text } from '@/components/ui';
import { useStore } from '@/data/store';
import { CARE_INTERVALS } from '@/lib/gear';

export default function ProfileScreen() {
  const { rideDays, gear, resorts } = useStore();
  const resortCounts = rideDays.reduce<Record<string, number>>((acc, r) => {
    acc[r.resortId] = (acc[r.resortId] ?? 0) + 1;
    return acc;
  }, {});
  const topResortId = Object.entries(resortCounts).sort((a, b) => b[1] - a[1])[0]?.[0];
  const topResort = resorts.find((r) => r.id === topResortId)?.name ?? 'n/a';
  const spent = gear.reduce((sum, g) => sum + (g.price ?? 0), 0);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <SectionLabel>This season</SectionLabel>
      <View style={styles.metrics}>
        <Metric value={String(rideDays.length)} label="days ridden" />
        <Metric value={String(Object.keys(resortCounts).length)} label="resorts" />
      </View>
      <View style={styles.metrics}>
        <Metric value={topResort} label="most ridden" />
        <Metric value={`$${spent.toLocaleString()}`} label="in your quiver" />
      </View>

      <SectionLabel>Care reminders</SectionLabel>
      <Row>
        <View style={{ flex: 1 }}>
          <Text style={text.title}>Wax board every</Text>
          <Text style={text.sub}>{CARE_INTERVALS.board?.wax} ride days</Text>
        </View>
      </Row>
      <Row>
        <View style={{ flex: 1 }}>
          <Text style={text.title}>Tune edges every</Text>
          <Text style={text.sub}>{CARE_INTERVALS.board?.tune} ride days</Text>
        </View>
      </Row>

      <SectionLabel>Account</SectionLabel>
      <Row>
        <View style={{ flex: 1 }}>
          <Text style={text.title}>Save your quiver</Text>
          <Text style={text.sub}>Sign in with Apple or Google (coming with Supabase)</Text>
        </View>
      </Row>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 10 },
  metrics: { flexDirection: 'row', gap: 8 },
});
