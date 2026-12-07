import { Tabs } from 'expo-router';
import { ChartNoAxesColumn, CirclePlus, Lock, User, type LucideIcon } from 'lucide-react-native';
import type { ColorValue } from 'react-native';

import { Icon } from '@/components/ui';
import { colors, fonts } from '@/lib/theme';

const tab = (title: string, icon: LucideIcon) => ({
  title,
  tabBarIcon: ({ color }: { color: ColorValue }) => (
    <Icon icon={icon} size={24} color={typeof color === 'string' ? color : colors.ink} />
  ),
});

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.orange,
        tabBarInactiveTintColor: colors.ink,
        tabBarStyle: {
          backgroundColor: colors.snow,
          borderTopColor: colors.rule,
          borderTopWidth: 1,
          height: 72,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontFamily: fonts.bodySemi, fontSize: 12 },
        sceneStyle: { backgroundColor: colors.snow },
      }}
    >
      <Tabs.Screen name="index" options={tab('Locker', Lock)} />
      <Tabs.Screen name="log" options={tab('Log', CirclePlus)} />
      <Tabs.Screen name="stats" options={tab('Stats', ChartNoAxesColumn)} />
      <Tabs.Screen name="profile" options={tab('Profile', User)} />
    </Tabs>
  );
}
