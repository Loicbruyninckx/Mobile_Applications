import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CameraView } from 'expo-camera';
import { Redirect, router, useFocusEffect } from 'expo-router';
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
  | { kind: 'failed'; message: string };

/** Terug naar Groepen, waar je de code kan intypen (Story_006, AC4 en BR-21). */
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
      setPhase({ kind: 'failed', message: e instanceof Error ? e.message : 'Probeer opnieuw.' });
    }
  };

  const scanAgain = () => {
    hasScanned.current = false;
    hasJoined.current = false;
    setPhase({ kind: 'scanning' });
  };

  const typeCodeButton = (variant: 'primary' | 'secondary') => (
    <StyledButton label="Code intypen" variant={variant} onPress={goToGroepen} testID="scan-type-code" />
  );

  const retryButtons = (
    <>
      <StyledButton label="Opnieuw scannen" onPress={scanAgain} testID="scan-again" />
      {typeCodeButton('secondary')}
    </>
  );

  const renderDenied = (canAskAgain: boolean) => (
    <Stack testID="scan-denied">
      <EmptyState
        title="Geen toegang tot je camera"
        description={`Zonder camera kan je geen QR-code scannen. Je kan de code van 6 tekens wel intypen.${
          canAskAgain ? '' : ' Toch scannen? Sta de camera toe in je instellingen.'
        }`}
        action={
          <Stack gap="md">
            {typeCodeButton('primary')}
            {canAskAgain && (
              <StyledButton label="Camera toestaan" variant="secondary" onPress={askAccess} testID="scan-allow-camera" />
            )}
          </Stack>
        }
      />
    </Stack>
  );

  const renderCamera = () => (
    <>
      <Text color={colors.textSecondary}>Richt je camera op de QR-code van je vriend.</Text>
      <View style={styles.camera} accessible accessibilityLabel="Camerabeeld, zoekt een QR-code" testID="scan-camera">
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
        <Text size="lg" weight="bold" font="display" announce>Code herkend</Text>
        <Text size="xl" weight="bold" color={colors.accent} announce testID="scan-code">
          {code.split('').join(' ')}
        </Text>
        <Text announce>Wil je lid worden van deze groep?</Text>
        <StyledButton label="Join groep" onPress={() => handleConfirm(code)} isLoading={isJoining} testID="scan-confirm" />
        {!isJoining && (
          <StyledButton label="Annuleren" variant="secondary" onPress={goToGroepen} testID="scan-cancel" />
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
            title="De camera start niet"
            description="Sluit andere apps die de camera gebruiken, of typ de code in."
            action={typeCodeButton('primary')}
          />
        );
      case 'foreign':
        return renderProblem(
          'Geen QR-code van Bierapp',
          <Text announce testID="scan-error">Scan de QR-code die je vriend bij zijn groep ziet.</Text>,
        );
      case 'confirm':
        return renderConfirm(phase.code, false);
      case 'joining':
        return renderConfirm(phase.code, true);
      case 'joined':
        return <Spinner color={colors.accent} />;
      case 'failed':
        return renderProblem('Joinen mislukt', <ErrorText testID="scan-error">{phase.message}</ErrorText>);
    }
  };

  const showsCamera = access?.kind === 'granted' && phase.kind === 'scanning';

  return (
    <Screen padding="lg" scrollable={!showsCamera}>
      <Stack gap="lg" flex={showsCamera ? 1 : undefined}>
        <ScreenHeader
          title="QR-code scannen"
          buttonLabel="Sluiten"
          onButtonPress={goToGroepen}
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
