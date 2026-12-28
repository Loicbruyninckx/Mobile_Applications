import { router } from 'expo-router';
import { EmptyState } from '../src/components/primitives/EmptyState';
import { Screen } from '../src/components/primitives/Screen';
import { Stack } from '../src/components/primitives/Stack';
import { StyledButton } from '../src/components/StyledButton';
import { useLanguage } from '../src/hooks/useLanguage';

/** Een onbekend adres. Zonder dit scherm toont expo-router een eigen scherm in het Engels (Story_015, BR-56, review N57). */
export default function NotFoundScreen() {
  const { t } = useLanguage();

  return (
    <Screen padding="lg" safeAreaBottom testID="not-found-screen">
      <Stack flex={1} justify="center">
        <EmptyState
          title={t('notFound.title')}
          description={t('notFound.text')}
          action={<StyledButton label={t('notFound.home')} onPress={() => router.replace('/')} testID="not-found-home" />}
        />
      </Stack>
    </Screen>
  );
}
