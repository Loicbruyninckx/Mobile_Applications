import { Image, StyleSheet, View } from 'react-native';
import { usePhotoFallback } from '../hooks/usePhotoFallback';
import { createThemedStyles, useColors } from '../hooks/useTheme';
import { Icon } from './primitives/Icon';
import { BackButton } from './BackButton';

interface GroupBannerProps {
  onBack: () => void;
  backTestID?: string;
  /** Zonder deze functie is er geen potlood. Alleen de maker krijgt het (Story_017, AC2). */
  onEdit?: () => void;
  editLabel?: string;
  uri?: string;
  /** Beschrijft de foto voor de schermlezer. Het icoon zonder foto slaat hij over. */
  accessibilityLabel?: string;
  /** Krijgt `-image` achteraan bij een foto, `-icon` zonder foto en `-edit` bij het potlood. */
  testID: string;
}

/**
 * De banner van een groep met de terugknop en het potlood erop (Story_017, AC1 en AC2). Zonder foto, of als ze niet laadt, staat er
 * een icoon (AC7). De knoppen hebben een eigen vol vlak en zijn dus op elke foto te lezen (design, K19).
 */
export function GroupBanner({ onBack, backTestID, onEdit, editLabel, uri, accessibilityLabel, testID }: GroupBannerProps) {
  const colors = useColors();
  const styles = useStyles();
  const photo = usePhotoFallback(uri);

  return (
    <View style={styles.banner}>
      {/* De terugknop staat eerst, zodat de schermlezer daar begint. `zIndex` houdt hem boven de foto. */}
      <View style={styles.back}>
        <BackButton onPress={onBack} testID={backTestID} />
      </View>
      {onEdit !== undefined && (
        <View style={styles.edit}>
          <BackButton onPress={onEdit} icon="pencil" label={editLabel} testID={`${testID}-edit`} />
        </View>
      )}
      {photo.uri !== undefined ? (
        <Image
          source={{ uri: photo.uri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          onError={photo.onError}
          accessible
          accessibilityRole="image"
          accessibilityLabel={accessibilityLabel}
          testID={`${testID}-image`}
        />
      ) : (
        <View testID={`${testID}-icon`}>
          <Icon name="people-outline" size={56} color={colors.textMuted} />
        </View>
      )}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, outline }) =>
  StyleSheet.create({
    banner: {
      height: 170,
      borderRadius: 28,
      backgroundColor: colors.surfaceRaised,
      overflow: 'hidden',
      ...outline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    back: { position: 'absolute', top: 14, left: 14, zIndex: 1 },
    edit: { position: 'absolute', top: 14, right: 14, zIndex: 1 },
  }),
);
