import { View, StyleSheet } from 'react-native';
import { useColors } from '../../hooks/useTheme';
import { Icon } from './Icon';
import { Text } from './Text';

interface ErrorTextProps {
  children: React.ReactNode;
  size?: 'sm' | 'md';
  weight?: 'normal' | 'medium' | 'bold';
  align?: 'left' | 'center';
  /** Gebruik `onAccent` op een vol vlak, zoals de kaart "Code gekregen?". */
  variant?: 'default' | 'onAccent';
  /** Staat op de tekst zelf, zonder het icoon. */
  testID?: string;
}

/** Een foutmelding met een icoon, zodat ze ook zonder kleur te herkennen is. Wordt vanzelf voorgelezen (Story_014, BR-51). */
export function ErrorText({ children, size = 'md', weight, align = 'left', variant = 'default', testID }: ErrorTextProps) {
  const colors = useColors();
  const color = variant === 'onAccent' ? colors.onAccent : colors.error;

  return (
    <View style={[styles.base, align === 'center' && styles.center]}>
      <Icon name="alert-circle" size={size === 'sm' ? 18 : 22} color={color} />
      <View style={styles.text}>
        <Text size={size} weight={weight} color={color} announce testID={testID}>
          {children}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  center: { justifyContent: 'center' },
  text: { flexShrink: 1 },
});
