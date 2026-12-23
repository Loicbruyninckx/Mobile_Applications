import { Stack } from 'expo-router';
import { JoinResultProvider } from '../../../src/hooks/useJoinResult';
import { colors } from '../../../src/theme/colors';

export default function GroepenLayout() {
  return (
    <JoinResultProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
    </JoinResultProvider>
  );
}
