import Ionicons from '@expo/vector-icons/Ionicons';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Banner, GearIcon, Row, SectionLabel, text } from '@/components/ui';
import { useStore } from '@/data/store';
import { daysUsed, evoSearchUrl, GEAR_LABEL, gearName, lifeUsed } from '@/lib/gear';
import { colors } from '@/lib/theme';

export default function ShopScreen() {
  const { gear, rideDays } = useStore();
  const active = gear.filter((g) => !g.retiredAt);
  const ranked = [...active].sort((a, b) => lifeUsed(b, rideDays) - lifeUsed(a, rideDays));
  const replaceSoon = ranked.filter((g) => lifeUsed(g, rideDays) >= 0.9);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {replaceSoon.length === 0 ? (
        <Text style={text.sub}>Nothing needs replacing yet. We'll flag gear as it nears the end of its life.</Text>
      ) : (
        replaceSoon.map((g) => (
          <Banner key={g.id} tone="bad" icon="alert-circle-outline">
            {gearName(g)} is at {daysUsed(g, rideDays)} days. {GEAR_LABEL[g.type]} usually last about{' '}
            {g.estLifespanDays}.
          </Banner>
        ))
      )}

      <SectionLabel>Shop by item</SectionLabel>
      {ranked.map((g) => (
        <Row key={g.id} onPress={() => Linking.openURL(evoSearchUrl(`${g.brand} ${g.model}`))}>
          <GearIcon type={g.type} />
          <View style={{ flex: 1 }}>
            <Text style={text.title}>Replace {gearName(g)}</Text>
            <Text style={text.sub}>{Math.round(lifeUsed(g, rideDays) * 100)}% of its life used</Text>
          </View>
          <Ionicons name="open-outline" size={18} color={colors.accent} />
        </Row>
      ))}

      <Text style={[text.sub, { marginTop: 12 }]}>
        Links go to evo. Worn Sports may earn a commission on purchases.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 10 },
});
