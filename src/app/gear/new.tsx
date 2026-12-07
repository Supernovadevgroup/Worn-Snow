import { router, useLocalSearchParams } from 'expo-router';

import { GearForm } from '@/components/GearForm';
import { useStore } from '@/data/store';
import type { GearType } from '@/data/types';
import { GEAR_TYPES } from '@/lib/gear';

export default function AddGearScreen() {
  const { type: t } = useLocalSearchParams<{ type?: string }>();
  const { addGear } = useStore();
  const initialType = GEAR_TYPES.includes(t as GearType) ? (t as GearType) : undefined;

  return (
    <GearForm
      initialType={initialType}
      submitLabel="Add gear"
      onSubmit={async (g, photo) => {
        const created = await addGear(g, photo);
        router.replace(`/gear/${created.id}`);
      }}
    />
  );
}
