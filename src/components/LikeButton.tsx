import { StyleSheet, View } from 'react-native';
import { countKey } from '../i18n';
import { useLanguage } from '../hooks/useLanguage';
import { useColors } from '../hooks/useTheme';
import { useLikeStore } from '../state/useLikeStore';
import type { FeedRating } from '../types/Rating';
import { ErrorText } from './primitives/ErrorText';
import { FocusPressable } from './primitives/FocusPressable';
import { Icon } from './primitives/Icon';
import { Row } from './primitives/Row';
import { Text } from './primitives/Text';

interface LikeButtonProps {
  rating: FeedRating;
  /** Toont wie dit leuk vindt. */
  onCountPress: () => void;
  /** Alleen als het aantal een lijst op hetzelfde scherm opent en sluit. */
  isExpanded?: boolean;
  /** Staat op het hartje. Het aantal heet `<testID>-count` en de fout `<testID>-error`. */
  testID?: string;
}

/**
 * Het hartje met het aantal likes (Story_025, AC1 tot AC4). Zijn de likes niet gekend, dan staat er niets (BR-87).
 * Vol of leeg toont of je de rating zelf leuk vindt, dus niet alleen de kleur.
 */
export function LikeButton({ rating, onCountPress, isExpanded, testID }: LikeButtonProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const likes = useLikeStore((state) => state.likes[rating.id]);
  const toggle = useLikeStore((state) => state.toggle);
  if (likes === undefined) return undefined;

  const { count, isMine, error } = likes;
  const id = (suffix: string) => (testID !== undefined ? `${testID}-${suffix}` : undefined);
  const values = { name: rating.authorName ?? t('common.unknown'), beer: rating.beer.name };

  return (
    <View>
      <Row>
        <FocusPressable
          onPress={() => void toggle(rating.id)}
          ringRadius={24}
          style={styles.heart}
          accessibilityRole="button"
          accessibilityLabel={isMine ? t('likes.remove', values) : t('likes.add', values)}
          testID={testID}
        >
          <Icon name={isMine ? 'heart' : 'heart-outline'} size={24} color={isMine ? colors.accent : colors.textSecondary} />
        </FocusPressable>
        {count === 0 ? (
          <View style={styles.count}>
            <Text color={colors.textSecondary} testID={id('count')}>0</Text>
          </View>
        ) : (
          <FocusPressable
            onPress={onCountPress}
            ringRadius={12}
            style={styles.count}
            accessibilityRole="button"
            accessibilityLabel={t(countKey('likesShow', count), { number: count })}
            aria-expanded={isExpanded}
            testID={id('count')}
          >
            <Text weight="bold">{count}</Text>
          </FocusPressable>
        )}
      </Row>
      {error !== undefined && <ErrorText testID={id('error')}>{t(error)}</ErrorText>}
    </View>
  );
}

const styles = StyleSheet.create({
  heart: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  count: { minWidth: 48, minHeight: 48, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
});
