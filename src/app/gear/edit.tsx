import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { GearForm } from '@/components/GearForm';
import { TextLink } from '@/components/ui';
import { useStore } from '@/data/store';
import { gutter, type } from '@/lib/theme';

export default function EditGearScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { gear, updateGear } = useStore();
  const g = gear.find((x) => x.id === id);

  if (!g) {
    return (
      <View style={{ padding: gutter }}>
        <Text style={type.body}>This gear isn’t in your locker anymore.</Text>
        <TextLink label="Back to locker" onPress={() => router.navigate('/')} />
      </View>
    );
  }

  return (
    <GearForm
      initial={g}
      submitLabel="Save changes"
      onSubmit={async (patch, photo) => {
        await updateGear(g.id, patch, photo);
        router.back();
      }}
    />
  );
}
