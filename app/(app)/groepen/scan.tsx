import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CameraView } from 'expo-camera';
import { Redirect, router, useFocusEffect } from 'expo-router';
import type { Message } from '../../../src/i18n';
import { toMessage } from '../../../src/i18n/AppError';
import { useGoBack } from '../../../src/hooks/useGoBack';
import { useLanguage } from '../../../src/hooks/useLanguage';
import { canScanQrCode, requestCameraAccess } from '../../../src/services/cameraService';
import { joinGroupByCode, parseGroupQrText } from '../../../src/services/groupService';
import { Card } from '../../../src/components/primitives/Card';
import { EmptyState } from '../../../src/components/primitives/EmptyState';
import { ErrorText } from '../../../src/components/primitives/ErrorText';
import { Screen } from '../../../src/components/primitives/Screen';
import { Spinner } from '../../../src/components/primitives/Spinner';
import { Stack } from '../../../src/components/primitives/Stack';
import { Text } from '../../../src/components/primitives/Text';
import { useJoinResult } from '../../../src/hooks/useJoinResult';
import { ScreenHeader } from '../../../src/components/ScreenHeader';
import { StyledButton } from '../../../src/components/StyledButton';
import { createThemedStyles, useColors } from '../../../src/hooks/useTheme';
import type { CameraAccess } from '../../../src/types/Camera';
import type { JoinGroupResult } from '../../../src/types/Group';

/** Waar de gebruiker zit in het scannen. Alleen bij 'scanning' staat de camera aan. */
type ScanPhase =
  | { kind: 'scanning' }
  | { kind: 'cameraFailed' }
  | { kind: 'foreign' }
  | { kind: 'confirm'; code: string }
  | { kind: 'joining'; code: string }
  | { kind: 'joined'; result: JoinGroupResult }
  | { kind: 'failed'; message: Message };

/** Opent Groepen, waar je de code kan intypen of het resultaat ziet (Story_006, AC3, AC4 en BR-21). Sluiten gebruikt `useGoBack`. */
function goToGroepen() {
  router.dismissTo('/groepen');
}

/** Zegt of dit scherm zichtbaar is. Een scherm onder een andere tab blijft bestaan, dus de camera moet dan zelf uit (AC9). */
function useIsScreenVisible(): boolean {
  const [isVisible, setIsVisible] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setIsVisible(true);
      return () => setIsVisible(false);
    }, []),
  );
  return isVisible;
}

/** Scant de QR-code van een groep en maakt je lid na bevestiging (Story_006, design hoofdstuk 4C). */
function GroupScanner() {
  const { t } = useLanguage();
  const goBack = useGoBack('/groepen');
  const colors = useColors();
  const styles = useStyles();
  const [access, setAccess] = useState<CameraAccess | undefined>();
  const [phase, setPhase] = useState<ScanPhase>({ kind: 'scanning' });
  const { setJoinResult } = useJoinResult();
  const isVisible = useIsScreenVisible();
  // Refs, want de camera meldt een code sneller dan React opnieuw tekent (AC7, BR-20).
  const hasScanned = useRef(false);
  const hasJoined = useRef(false);

  /** Vraagt de camera, bij het openen of na "Camera toestaan" (AC8). */
  const askAccess = useCallback(() => {
    requestCameraAccess().then(setAccess);
  }, []);

  useEffect(askAccess, [askAccess]);

  // Gaat pas terug als dit scherm zichtbaar is. Zo springt de app niet weg uit een andere tab (AC3).
  useFocusEffect(
    useCallback(() => {
      if (phase.kind !== 'joined') return;
      setJoinResult(phase.result);
      goToGroepen();
    }, [phase, setJoinResult]),
  );

  /** Verwerkt alleen de eerste melding van de camera. Vreemde tekst leidt nooit tot een poging (AC5, AC7, BR-19). */
  const handleScan = (text: string) => {
    if (hasScanned.current) return;
    hasScanned.current = true;
    const code = parseGroupQrText(text);
    setPhase(code === undefined ? { kind: 'foreign' } : { kind: 'confirm', code });
  };

  /** Joint na bevestiging, hoogstens één keer per scan (AC2, AC6, BR-20). */
  const handleConfirm = async (code: string) => {
    if (hasJoined.current) return;
    hasJoined.current = true;
    setPhase({ kind: 'joining', code });
    try {
      setPhase({ kind: 'joined', result: await joinGroupByCode(code) });
    } catch (e) {
      setPhase({ kind: 'failed', message: toMessage(e, 'errors.tryAgain') });
    }
  };

  const scanAgain = () => {
    hasScanned.current = false;
    hasJoined.current = false;
    setPhase({ kind: 'scanning' });
  };

  const typeCodeButton = (variant: 'primary' | 'secondary') => (
    <StyledButton label={t('scan.typeCode')} variant={variant} onPress={goToGroepen} testID="scan-type-code" />
  );

  const retryButtons = (
    <>
      <StyledButton label={t('scan.again')} onPress={scanAgain} testID="scan-again" />
      {typeCodeButton('secondary')}
    </>
  );

  const renderDenied = (canAskAgain: boolean) => (
    <Stack testID="scan-denied">
      <EmptyState
        title={t('scan.deniedTitle')}
        description={canAskAgain ? t('scan.deniedText') : t('scan.deniedSettings')}
        action={
          <Stack gap="md">
            {typeCodeButton('primary')}
            {canAskAgain && (
              <StyledButton label={t('scan.allowCamera')} variant="secondary" onPress={askAccess} testID="scan-allow-camera" />
            )}
          </Stack>
        }
      />
    </Stack>
  );

  const renderCamera = () => (
    <>
      <Text color={colors.textSecondary}>{t('scan.aim')}</Text>
      <View style={styles.camera} accessible accessibilityLabel={t('scan.cameraLabel')} testID="scan-camera">
        {isVisible && (
          <CameraView
            style={StyleSheet.absoluteFill}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={({ data }) => handleScan(data)}
            onMountError={() => setPhase({ kind: 'cameraFailed' })}
          />
        )}
      </View>
      {typeCodeButton('secondary')}
    </>
  );

  const renderConfirm = (code: string, isJoining: boolean) => (
    <Card highlighted>
      <Stack gap="md" padding="lg">
        <Text size="lg" weight="bold" font="display" announce>{t('scan.found')}</Text>
        <Text size="xl" weight="bold" color={colors.accent} announce testID="scan-code">
          {code.split('').join(' ')}
        </Text>
        <Text announce>{t('scan.question')}</Text>
        <StyledButton label={t('scan.join')} onPress={() => handleConfirm(code)} isLoading={isJoining} testID="scan-confirm" />
        {!isJoining && (
          <StyledButton label={t('common.cancel')} variant="secondary" onPress={goBack} testID="scan-cancel" />
        )}
      </Stack>
    </Card>
  );

  const renderProblem = (title: string, message: React.ReactNode) => (
    <Card highlighted>
      <Stack gap="md" padding="lg">
        <Text size="lg" weight="bold" font="display" announce>{title}</Text>
        {message}
        {retryButtons}
      </Stack>
    </Card>
  );

  const renderContent = () => {
    if (access === undefined) return <Spinner color={colors.accent} />;
    if (access.kind === 'denied') return renderDenied(access.canAskAgain);

    switch (phase.kind) {
      case 'scanning':
        return renderCamera();
      case 'cameraFailed':
        return (
          <EmptyState
            title={t('scan.cameraFailedTitle')}
            description={t('scan.cameraFailedText')}
            action={typeCodeButton('primary')}
          />
        );
      case 'foreign':
        return renderProblem(
          t('scan.foreignTitle'),
          <Text announce testID="scan-error">{t('scan.foreignText')}</Text>,
        );
      case 'confirm':
        return renderConfirm(phase.code, false);
      case 'joining':
        return renderConfirm(phase.code, true);
      case 'joined':
        return <Spinner color={colors.accent} />;
      case 'failed':
        return renderProblem(t('scan.failedTitle'), <ErrorText testID="scan-error">{t(phase.message)}</ErrorText>);
    }
  };

  const showsCamera = access?.kind === 'granted' && phase.kind === 'scanning';

  return (
    <Screen padding="lg" scrollable={!showsCamera}>
      <Stack gap="lg" flex={showsCamera ? 1 : undefined}>
        <ScreenHeader
          title={t('scan.title')}
          buttonLabel={t('common.close')}
          onButtonPress={goBack}
          buttonDisabled={phase.kind === 'joining'}
          testID="scan-close"
        />
        {renderContent()}
      </Stack>
    </Screen>
  );
}

/** Het scanscherm. Op web bestaat het niet en kom je op Groepen (Story_006, BR-22). */
export default function ScanScreen() {
  return canScanQrCode ? <GroupScanner /> : <Redirect href="/groepen" />;
}

const useStyles = createThemedStyles(({ colors, outline }) =>
  StyleSheet.create({
    camera: { flex: 1, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.surface, ...outline },
  }),
);
