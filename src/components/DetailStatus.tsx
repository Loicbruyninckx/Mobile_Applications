import { router } from 'expo-router';
import { useLanguage } from '../hooks/useLanguage';
import type { Message } from '../i18n';
import { EmptyState } from './primitives/EmptyState';
import { Stack } from './primitives/Stack';
import { CardSkeleton } from './CardSkeleton';
import { StyledButton } from './StyledButton';

interface DetailStatusProps {
  isMissing: boolean;
  missingTitle: string;
  missingText: string;
  error?: Message;
  onRetry: () => void;
  /** Begin van de testID's: `<testID>-missing`, `-home`, `-retry` en `-skeleton`. */
  testID: string;
}

/** Wat er staat zolang een detailscherm niets kan tonen: niet gevonden, een fout of een skelet (Story_021, Story_023 en Story_024). */
export function DetailStatus({ isMissing, missingTitle, missingText, error, onRetry, testID }: DetailStatusProps) {
  const { t } = useLanguage();

  if (isMissing) {
    return (
      <Stack testID={`${testID}-missing`}>
        <EmptyState
          title={missingTitle}
          description={missingText}
          action={<StyledButton label={t('common.toHome')} onPress={() => router.navigate('/')} testID={`${testID}-home`} />}
        />
      </Stack>
    );
  }
  if (error !== undefined) {
    return (
      <EmptyState
        title={t('common.somethingWrong')}
        description={t(error)}
        action={<StyledButton label={t('common.retry')} onPress={onRetry} testID={`${testID}-retry`} />}
      />
    );
  }
  return (
    <Stack gap="md" testID={`${testID}-skeleton`}>
      <CardSkeleton />
      <CardSkeleton />
      <CardSkeleton />
    </Stack>
  );
}
