import React from 'react';
import type { Preview } from '@storybook/react';
import { View } from 'react-native';
import { changeLanguage, LANGUAGE_NAMES, LANGUAGES, type Language } from '../src/i18n';
import { DisplayModeContext, useColors } from '../src/hooks/useTheme';

/** De achtergrond van de gekozen weergave, zodat elke story leesbaar is. */
function StoryBackground({ children }: { children: React.ReactNode }) {
  const colors = useColors();
  return <View style={{ padding: 16, backgroundColor: colors.background }}>{children}</View>;
}

/** Zet de taal vóór de story tekent. Een andere taal bouwt de story opnieuw op. */
function StoryLanguage({ language, children }: { language: Language; children: React.ReactNode }) {
  React.useMemo(() => changeLanguage(language), [language]);
  return <React.Fragment key={language}>{children}</React.Fragment>;
}

const preview: Preview = {
  // Bovenaan kies je de weergave (Story_014) en de taal (Story_015) van een component.
  globalTypes: {
    displayMode: {
      toolbar: {
        title: 'Weergave',
        items: [
          { value: 'normal', title: 'Normaal' },
          { value: 'black-on-white', title: 'Zwart op wit' },
          { value: 'white-on-black', title: 'Wit op zwart' },
        ],
      },
    },
    language: {
      toolbar: {
        title: 'Taal',
        items: LANGUAGES.map((value) => ({ value, title: LANGUAGE_NAMES[value] })),
      },
    },
  },
  initialGlobals: { displayMode: 'normal', language: 'nl' },
  decorators: [
    (Story, { globals }) => (
      <DisplayModeContext.Provider value={{ mode: globals.displayMode, setMode: () => {} }}>
        <StoryLanguage language={globals.language}>
          <StoryBackground>
            <Story />
          </StoryBackground>
        </StoryLanguage>
      </DisplayModeContext.Provider>
    ),
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;
