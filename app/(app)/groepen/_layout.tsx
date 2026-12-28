import { Stack } from 'expo-router';
import { JoinResultProvider } from '../../../src/hooks/useJoinResult';
import { useColors } from '../../../src/hooks/useTheme';

export default function GroepenLayout() {
  const colors = useColors();

  return (
    <JoinResultProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
    </JoinResultProvider>
  );
}
