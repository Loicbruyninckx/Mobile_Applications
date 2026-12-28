import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet } from 'react-native';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

export type IconName = IoniconsName;

interface IconProps {
  name: IoniconsName;
  size?: number;
  color?: string;
}

/** Een icoon ter ondersteuning van een tekst of label. De schermlezer slaat het over, want het is maar één teken uit een lettertype (Story_014, AC8). */
export function Icon({ name, size = 24, color }: IconProps) {
  return (
    <Ionicons
      name={name}
      size={size}
      color={color}
      style={styles.base}
      allowFontScaling={false}
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    />
  );
}

const styles = StyleSheet.create({
  base: {},
});
