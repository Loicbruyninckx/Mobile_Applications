import { useState } from 'react';
import { TextInput, View, StyleSheet } from 'react-native';
import { useLanguage } from '../../hooks/useLanguage';
import { createThemedStyles, useColors, useIsHighContrast } from '../../hooks/useTheme';
import { fonts } from '../../theme/colors';
import { ErrorText } from './ErrorText';
import { FocusPressable } from './FocusPressable';
import { FocusRing } from './FocusRing';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

interface InputFieldProps {
  label: string;
  showLabel?: boolean;
  required?: boolean;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  error?: string;
  testID?: string;
  variant?: 'default' | 'pill' | 'code';
  icon?: IconName;
  multiline?: boolean;
  maxLength?: number;
  keyboardType?: 'default' | 'email-address' | 'decimal-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}

/** Bolletjes als voorbeeld van een wachtwoord zeggen niets als ze los boven het veld staan. */
const ONLY_DOTS = /^•+$/;

/**
 * Een tekstveld met label, voorbeeldtekst en foutmelding.
 * In zwart-wit staat de voorbeeldtekst boven het veld: zonder grijs lijkt ze op ingevulde tekst (Story_014, design 7C, K8).
 */
export function InputField({
  label,
  showLabel = true,
  required = false,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  error,
  testID,
  variant = 'default',
  icon,
  multiline = false,
  maxLength,
  keyboardType = 'default',
  autoCapitalize = 'none',
}: InputFieldProps) {
  const colors = useColors();
  const styles = useStyles();
  const isHighContrast = useIsHighContrast();
  const { t } = useLanguage();
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const showEye = secureTextEntry && value !== '';
  const hasHintAbove = isHighContrast && placeholder !== undefined && !ONLY_DOTS.test(placeholder);

  return (
    <View style={styles.container}>
      {showLabel && (
        <Text weight="medium" color={colors.textSecondary}>
          {label}
          {required && <Text weight="bold" color={colors.accent}> *</Text>}
        </Text>
      )}
      {hasHintAbove && (
        <Text size="sm" color={variant === 'code' ? colors.onAccent : colors.text}>{placeholder}</Text>
      )}
      <View
        style={[
          styles.box,
          styles[variant],
          multiline && styles.multilineBox,
          error !== undefined && styles.boxError,
          isFocused && (variant === 'code' ? styles.codeFocused : styles.boxFocused),
        ]}
      >
        {icon !== undefined && <Icon name={icon} size={22} color={colors.textSecondary} />}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={isHighContrast ? undefined : placeholder}
          placeholderTextColor={variant === 'code' ? colors.textMuted : colors.textSecondary}
          cursorColor={isHighContrast ? colors.text : undefined}
          maxFontSizeMultiplier={variant === 'code' ? 1.6 : undefined}
          secureTextEntry={secureTextEntry && !isPasswordVisible}
          style={[styles.input, variant === 'code' && styles.codeInput, multiline && styles.multiline]}
          testID={testID}
          autoCapitalize={autoCapitalize}
          multiline={multiline}
          maxLength={maxLength}
          keyboardType={keyboardType}
          accessibilityLabel={required ? t('common.required', { label }) : label}
        />
        {showEye && (
          <FocusPressable
            onPress={() => setIsPasswordVisible((visible) => !visible)}
            ringRadius={24}
            style={styles.eyeButton}
            accessibilityRole="button"
            accessibilityLabel={isPasswordVisible ? t('login.hidePassword') : t('login.showPassword')}
            testID={testID !== undefined ? `${testID}-toggle-visibility` : undefined}
          >
            <Icon name={isPasswordVisible ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.textSecondary} />
          </FocusPressable>
        )}
        {isHighContrast && isFocused && <FocusRing borderRadius={multiline ? 22 : variant === 'code' ? 16 : 999} />}
      </View>
      {error !== undefined && <ErrorText size="sm">{error}</ErrorText>}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, isHighContrast }) =>
  StyleSheet.create({
    container: { gap: 8 },
    box: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minHeight: 56,
      paddingHorizontal: 18,
      paddingVertical: isHighContrast ? 8 : 3,
      borderWidth: isHighContrast ? 2 : 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    default: { borderRadius: 999 },
    pill: { borderRadius: 999 },
    code: { borderRadius: 18, backgroundColor: colors.background, borderColor: colors.background },
    multilineBox: { alignItems: 'flex-start', borderRadius: 24, paddingVertical: 14 },
    boxError: { borderColor: colors.error, ...(isHighContrast ? { borderWidth: 4 } : {}) },
    boxFocused: { borderColor: colors.accent },
    codeFocused: { borderColor: colors.text },
    input: {
      flex: 1,
      // Zonder deze grens is een veld in de browser minstens 224 breed en schuift een smal vak opzij (review N52).
      minWidth: 0,
      minHeight: 48,
      fontSize: 16,
      fontFamily: fonts.body,
      color: colors.text,
    },
    eyeButton: { width: 48, height: 48, marginRight: -12, alignItems: 'center', justifyContent: 'center' },
    codeInput: { fontFamily: fonts.display, fontSize: 22, letterSpacing: 6 },
    multiline: { minHeight: 80, textAlignVertical: 'top' },
  }),
);
