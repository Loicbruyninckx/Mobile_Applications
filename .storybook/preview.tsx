import React from 'react';
import type { Preview } from '@storybook/react';
import { View } from 'react-native';
import { DisplayModeContext, useColors } from '../src/hooks/useTheme';

/** De achtergrond van de gekozen weergave, zodat elke story leesbaar is. */
function StoryBackground({ children }: { children: React.ReactNode }) {
  const colors = useColors();
  return <View style={{ padding: 16, backgroundColor: colors.background }}>{children}</View>;
}

const preview: Preview = {
  // De knop "Weergave" bovenaan toont een component in de drie weergaven (Story_014).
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
  },
  initialGlobals: { displayMode: 'normal' },
  decorators: [
    (Story, { globals }) => (
      <DisplayModeContext.Provider value={{ mode: globals.displayMode, setMode: () => {} }}>
        <StoryBackground>
          <Story />
        </StoryBackground>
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
