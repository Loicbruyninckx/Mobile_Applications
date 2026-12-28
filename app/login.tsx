import { useState } from 'react';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useAuthStore } from '../src/state/useAuthStore';
import { useRegisterFormStore } from '../src/state/useRegisterFormStore';
import { Badge } from '../src/components/primitives/Badge';
import { Checkbox } from '../src/components/primitives/Checkbox';
import { InputField } from '../src/components/primitives/InputField';
import { Row } from '../src/components/primitives/Row';
import { Screen } from '../src/components/primitives/Screen';
import { Stack } from '../src/components/primitives/Stack';
import { Text } from '../src/components/primitives/Text';
import { BackButton } from '../src/components/BackButton';
import { LoginHero } from '../src/components/LoginHero';
import { StyledButton } from '../src/components/StyledButton';
import { TextLink } from '../src/components/TextLink';
import { colors } from '../src/theme/colors';

type Mode = 'login' | 'register';

const CONSENT_ERROR = 'Ga eerst akkoord met de privacyverklaring om een account te maken.';

/**
 * Inloggen en registreren. Met `?mode=register` begint het scherm bij registreren (Story_010, AC1).
 * Registreren kan alleen met een vinkje bij de privacyverklaring (Story_012, BR-41).
 */
export default function LoginScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<Mode>(params.mode === 'register' ? 'register' : 'login');
  const { email, password, username, hasConsent, setValues, clear } = useRegisterFormStore();
  const [error, setError] = useState('');
  const [consentError, setConsentError] = useState('');
  const { login, register, isLoading, isAuthenticated } = useAuthStore();

  if (isAuthenticated) return <Redirect href="/" />;

  const isRegister = mode === 'register';

  const clearErrors = () => {
    setError('');
    setConsentError('');
  };

  /** Wisselt tussen inloggen en registreren, en maakt het formulier leeg (Story_012, AC5). */
  const switchMode = () => {
    clearErrors();
    clear();
    setMode(isRegister ? 'login' : 'register');
  };

  /**
   * Opent de privacyverklaring (Story_010, AC1). Dit scherm wordt daarna opnieuw opgebouwd.
   * Daarom onthoudt de URL dat we bij registreren waren. Zo klopt ook de terugknop van Android.
   * De ingevulde waarden staan nooit in de URL: die blijven in `useRegisterFormStore` (Story_012, AC4, BR-43).
   */
  const openPrivacy = () => {
    router.setParams({ mode: 'register' });
    router.push('/privacy');
  };

  /** Zet het vinkje aan of uit. De melding erover klopt dan niet meer (Story_012). */
  const handleConsent = (checked: boolean) => {
    setConsentError('');
    setValues({ hasConsent: checked });
  };

  /** Controleert het formulier en logt in of registreert. Zonder vinkje vertrekt er geen aanvraag (Story_012, AC2 en AC3). */
  const handleSubmit = async () => {
    clearErrors();
    if (email.trim() === '' || password === '' || (isRegister && username.trim() === '')) {
      setError('Vul alle velden in.');
      return;
    }
    if (isRegister && !hasConsent) {
      setConsentError(CONSENT_ERROR);
      return;
    }
    try {
      if (isRegister) {
        await register(email, password, username);
      } else {
        await login(email, password);
      }
      router.replace('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Er ging iets mis. Probeer opnieuw.');
    }
  };

  return (
    <Screen padding="lg" safeAreaBottom>
      <Stack flex={1} gap="lg" justify="space-between">
        <Stack gap="lg">
          {isRegister ? (
            <>
              <Row>
                <BackButton onPress={switchMode} label="Terug naar inloggen" />
              </Row>
              <Text size="xxl" weight="bold">
                Join de <Text size="xxl" weight="bold" color={colors.accent}>crew.</Text>
              </Text>
            </>
          ) : (
            <>
              <Row justify="space-between">
                <Badge label="BIERAPP" />
                <Text color={colors.textSecondary}>18+</Text>
              </Row>
              <LoginHero />
              <Text size="xxl" weight="bold">
                Wat drink jij{'\n'}
                <Text size="xxl" weight="bold" color={colors.accent}>vanavond?</Text>
              </Text>
            </>
          )}

          {isRegister && (
            <InputField
              label="Gebruikersnaam"
              value={username}
              onChangeText={(text) => setValues({ username: text })}
              placeholder="bv. loic_b"
              testID="username-input"
            />
          )}
          <InputField
            label="E-mailadres"
            value={email}
            onChangeText={(text) => setValues({ email: text })}
            placeholder="naam@voorbeeld.be"
            keyboardType="email-address"
            testID="email-input"
          />
          <InputField
            label="Wachtwoord"
            value={password}
            onChangeText={(text) => setValues({ password: text })}
            placeholder={isRegister ? 'minstens 6 tekens' : '••••••••'}
            secureTextEntry
            testID="password-input"
          />
          {isRegister && (
            <Stack>
              <Checkbox
                label="Ik ga akkoord met de privacyverklaring"
                checked={hasConsent}
                onChange={handleConsent}
                testID="consent-checkbox"
              />
              {consentError !== '' && (
                <Text color={colors.error} announce testID="consent-error">
                  {consentError}
                </Text>
              )}
              <TextLink prefix="Lees onze" label="privacyverklaring" onPress={openPrivacy} testID="privacy-link" />
            </Stack>
          )}
          {error !== '' && (
            <Text color={colors.error} testID="login-error">
              {error}
            </Text>
          )}
        </Stack>

        <Stack gap="sm">
          <StyledButton
            label={isRegister ? 'Account maken' : 'Inloggen'}
            onPress={handleSubmit}
            isLoading={isLoading}
            size="lg"
            testID={isRegister ? 'register-button' : 'login-button'}
          />
          <TextLink
            prefix={isRegister ? 'Al een account?' : 'Nieuw hier?'}
            label={isRegister ? 'Inloggen' : 'Maak een account'}
            onPress={switchMode}
            testID="switch-mode-button"
          />
        </Stack>
      </Stack>
    </Screen>
  );
}
