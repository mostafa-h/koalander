import { Tabs } from 'expo-router/js-tabs';

import { MainNav } from '@/components/navigation/MainNav';
import { useIsWide, useTheme } from '@/theme/ThemeProvider';

export default function MainLayout() {
  const isWide = useIsWide();
  const { colors } = useTheme();
  return (
    <Tabs
      tabBar={(props) => <MainNav current={props.state.routes[props.state.index]?.name ?? 'index'} isWide={isWide} />}
      screenOptions={{ headerShown: false, title: 'Koalander', tabBarPosition: isWide ? 'left' : 'bottom', sceneStyle: { backgroundColor: colors.background } }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
