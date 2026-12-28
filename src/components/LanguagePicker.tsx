import { useRef, useState } from 'react';
import { StyleSheet, type View } from 'react-native';
import { LANGUAGE_NAMES, LANGUAGES, type Language } from '../i18n';
import { useLanguage } from '../hooks/useLanguage';
import { moveFocus } from '../hooks/useScreenReaderFocus';
import { createThemedStyles, useColors } from '../hooks/useTheme';
import { Card } from './primitives/Card';
import { FocusPressable } from './primitives/FocusPressable';
import { Icon } from './primitives/Icon';
import { RadioGroup } from './primitives/RadioGroup';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';

/** De drie talen als keuzerondjes, elk in haar eigen naam. */
export const languageOptions = (testIDPrefix: string) =>
  LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value], testID: `${testIDPrefix}-${value}` }));

interface LanguagePickerProps {
  /** Staat links in dezelfde rij, zoals de terugknop. */
  children: React.ReactNode;
}

/**
 * De bovenste rij van login en registreren, met rechts een knop om de taal te kiezen (Story_015, AC2, design hoofdstuk 7).
 * De talen verschijnen pas na een tik, onder de rij. Een tik op een taal sluit ze weer en zet de focus terug op de knop.
 * Met de pijltjestoetsen blijven ze open, zodat de focus niet verdwijnt.
 */
export function LanguagePicker({ children }: LanguagePickerProps) {
  const colors = useColors();
  const styles = useStyles();
  const { language, setLanguage, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  // React verplicht `null` als beginwaarde van een ref naar een element.
  const buttonRef = useRef<View>(null);

  /** Zonder dit verdwijnt de focus samen met de keuzes (review N59). */
  const closeOptions = () => {
    setIsOpen(false);
    moveFocus(buttonRef);
  };

  return (
    <Stack gap="md">
      <Row justify="space-between" align="flex-start" gap="sm" wrap>
        {children}
        <FocusPressable
          onPress={() => setIsOpen((open) => !open)}
          ringRadius={24}
          focusRef={buttonRef}
          style={styles.button}
          accessibilityRole="button"
          accessibilityLabel={t('settings.chooseLanguage', { language: LANGUAGE_NAMES[language] })}
          aria-expanded={isOpen}
          testID="language-button"
        >
          <Icon name="globe-outline" size={20} color={colors.text} />
          <Text weight="medium">{LANGUAGE_NAMES[language]}</Text>
          <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={colors.text} />
        </FocusPressable>
      </Row>
      {isOpen && (
        <Card>
          <Stack padding="md">
            <RadioGroup<Language>
              label={t('settings.language')}
              options={languageOptions('language-option')}
              value={language}
              onChange={setLanguage}
              onPressOption={closeOptions}
            />
          </Stack>
        </Card>
      )}
    </Stack>
  );
}

const useStyles = createThemedStyles(({ colors, isHighContrast }) =>
  StyleSheet.create({
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 48,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 24,
      borderWidth: isHighContrast ? 2 : 1,
      borderColor: colors.textSecondary,
    },
  }),
);
