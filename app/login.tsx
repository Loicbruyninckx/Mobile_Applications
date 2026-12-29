import { useState } from 'react';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import type { Message } from '../src/i18n';
import { toMessage } from '../src/i18n/AppError';
import { useLanguage } from '../src/hooks/useLanguage';
import { useAuthStore } from '../src/state/useAuthStore';
import { useRegisterFormStore } from '../src/state/useRegisterFormStore';
import { Badge } from '../src/components/primitives/Badge';
import { Checkbox } from '../src/components/primitives/Checkbox';
import { ErrorText } from '../src/components/primitives/ErrorText';
import { InputField } from '../src/components/primitives/InputField';
import { Row } from '../src/components/primitives/Row';
import { Screen } from '../src/components/primitives/Screen';
import { Stack } from '../src/components/primitives/Stack';
import { Text } from '../src/components/primitives/Text';
import { BackButton } from '../src/components/BackButton';
import { LanguagePicker } from '../src/components/LanguagePicker';
import { LoginHero } from '../src/components/LoginHero';
import { StyledButton } from '../src/components/StyledButton';
import { TextLink } from '../src/components/TextLink';
import { useColors } from '../src/hooks/useTheme';

type Mode = 'login' | 'register';

/**
 * Inloggen en registreren. Met `?mode=register` begint het scherm bij registreren (Story_010, AC1).
 * Registreren kan alleen met een vinkje bij de privacyverklaring (Story_012, BR-41).
 */
export default function LoginScreen() {
  const { t } = useLanguage();
  const colors = useColors();
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<Mode>(params.mode === 'register' ? 'register' : 'login');
  const { email, password, username, hasConsent, setValues, clear } = useRegisterFormStore();
  const [error, setError] = useState<Message | undefined>();
  const [isConsentMissing, setIsConsentMissing] = useState(false);
  const { login, register, isLoading, isAuthenticated } = useAuthStore();

  if (isAuthenticated) return <Redirect href="/" />;

  const isRegister = mode === 'register';

  const clearErrors = () => {
    setError(undefined);
    setIsConsentMissing(false);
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
    setIsConsentMissing(false);
    setValues({ hasConsent: checked });
  };

  /** Controleert het formulier en logt in of registreert. Zonder vinkje vertrekt er geen aanvraag (Story_012, AC2 en AC3). */
  const handleSubmit = async () => {
    clearErrors();
    if (email.trim() === '' || password === '' || (isRegister && username.trim() === '')) {
      setError({ key: 'errors.fieldsMissing' });
      return;
    }
    if (isRegister && !hasConsent) {
      setIsConsentMissing(true);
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
      setError(toMessage(e, 'errors.general'));
    }
  };

  return (
    <Screen padding="lg" safeAreaBottom>
      <Stack flex={1} gap="lg" justify="space-between">
        <Stack gap="lg">
          {/* Eén vaste plaats voor beide schermen. Zo blijft de taalknop dezelfde knop (Story_015, AC2). */}
          <LanguagePicker>
            {isRegister ? (
              <BackButton onPress={switchMode} label={t('login.backToLogin')} />
            ) : (
              <Row gap="sm">
                <Badge label="BIERAPP" />
                <Text color={colors.textSecondary}>18+</Text>
              </Row>
            )}
          </LanguagePicker>
          {isRegister ? (
            <>
              <Text size="xxl" weight="bold" accessibilityRole="header">
                {t('login.registerTitleStart')} <Text size="xxl" weight="bold" color={colors.accent}>{t('login.registerTitleAccent')}</Text>
              </Text>
            </>
          ) : (
            <>
              <LoginHero />
              <Text size="xxl" weight="bold" accessibilityRole="header">
                {t('login.titleStart')}{'\n'}
                <Text size="xxl" weight="bold" color={colors.accent}>{t('login.titleAccent')}</Text>
              </Text>
            </>
          )}

          {isRegister && (
            <InputField
              label={t('login.username')}
              value={username}
              onChangeText={(text) => setValues({ username: text })}
              placeholder={t('login.usernameExample')}
              testID="username-input"
            />
          )}
          <InputField
            label={t('login.email')}
            value={email}
            onChangeText={(text) => setValues({ email: text })}
            placeholder={t('login.emailExample')}
            keyboardType="email-address"
            testID="email-input"
          />
          <InputField
            label={t('login.password')}
            value={password}
            onChangeText={(text) => setValues({ password: text })}
            placeholder={isRegister ? t('login.passwordHint') : '••••••••'}
            secureTextEntry
            testID="password-input"
          />
          {isRegister && (
            <Stack>
              <Checkbox
                label={t('login.consent')}
                checked={hasConsent}
                onChange={handleConsent}
                testID="consent-checkbox"
              />
              {isConsentMissing && (
                <ErrorText testID="consent-error">{t('login.consentMissing')}</ErrorText>
              )}
              <TextLink prefix={t('login.readOur')} label={t('login.privacyLink')} onPress={openPrivacy} testID="privacy-link" />
            </Stack>
          )}
          {error !== undefined && <ErrorText testID="login-error">{t(error)}</ErrorText>}
        </Stack>

        <Stack gap="sm">
          <StyledButton
            label={isRegister ? t('login.createAccount') : t('login.login')}
            onPress={handleSubmit}
            isLoading={isLoading}
            size="lg"
            testID={isRegister ? 'register-button' : 'login-button'}
          />
          <TextLink
            prefix={isRegister ? t('login.haveAccount') : t('login.newHere')}
            label={isRegister ? t('login.login') : t('login.makeAccount')}
            onPress={switchMode}
            testID="switch-mode-button"
          />
        </Stack>
      </Stack>
    </Screen>
  );
}
