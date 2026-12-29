import { useCallback, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { router, useNavigation } from 'expo-router';
import { formatNumber, translate, type Message, type TranslationKey } from '../../src/i18n';
import { toMessage } from '../../src/i18n/AppError';
import { useLanguage } from '../../src/hooks/useLanguage';
import { addRating, RatingShareError, searchBeers, searchCafes } from '../../src/services/ratingService';
import { getMyGroups } from '../../src/services/groupService';
import { hasLocationPermission, requestLocation } from '../../src/services/locationService';
import { canTakePhoto, openAppSettings, pickPhotoFromGallery, takePhoto } from '../../src/services/photoService';
import { useLoadOnFocus } from '../../src/hooks/useLoadOnFocus';
import { useSearch } from '../../src/hooks/useSearch';
import { useAuthStore } from '../../src/state/useAuthStore';
import { useRatingToastStore, type RatingToast } from '../../src/state/useRatingToastStore';
import { Screen } from '../../src/components/primitives/Screen';
import { Stack } from '../../src/components/primitives/Stack';
import { Row } from '../../src/components/primitives/Row';
import { Spinner } from '../../src/components/primitives/Spinner';
import { Text } from '../../src/components/primitives/Text';
import { Card } from '../../src/components/primitives/Card';
import { InputField } from '../../src/components/primitives/InputField';
import { ErrorText } from '../../src/components/primitives/ErrorText';
import { StyledButton } from '../../src/components/StyledButton';
import { StarRating } from '../../src/components/StarRating';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { ChoiceCard } from '../../src/components/ChoiceCard';
import { ChoiceChip } from '../../src/components/ChoiceChip';
import { LocationField } from '../../src/components/LocationField';
import { PhotoField } from '../../src/components/PhotoField';
import { SearchPicker } from '../../src/components/SearchPicker';
import { useColors, useIsLargeText } from '../../src/hooks/useTheme';
import type { Beer, NewBeer } from '../../src/types/Beer';
import type { Cafe } from '../../src/types/Cafe';
import type { Group } from '../../src/types/Group';
import type { LocationStatus } from '../../src/types/Location';
import type { PhotoDenial, PhotoPickResult } from '../../src/types/Photo';
import type { BeerChoice, CafeChoice, Score } from '../../src/types/Rating';

const REVIEW_MAX = 500;

/** De meldingen over een café dat nog niet klopt. Ze verdwijnen zodra dat opgelost is (review N36). */
const CAFE_ERRORS: TranslationKey[] = ['add.cafeNotConfirmed', 'add.cafeNotChosen'];

interface BeerForm {
  name: string;
  brewery: string;
  style: string;
  abv: string;
}

interface CafeForm {
  name: string;
  city: string;
}

function beerSubtitle(beer: { brewery?: string; style?: string; abv?: number }): string | undefined {
  const parts = [beer.brewery, beer.style, beer.abv !== undefined ? translate('common.percent', { number: formatNumber(beer.abv) }) : undefined];
  const text = parts.filter((part) => part !== undefined && part !== '').join(' · ');
  return text !== '' ? text : undefined;
}

function parseAbv(text: string): { abv?: number; error?: TranslationKey } {
  const clean = text.trim().replace(',', '.');
  if (clean === '') return {};
  const abv = Number(clean);
  if (!Number.isFinite(abv) || abv < 0 || abv > 100) {
    return { error: 'add.alcoholInvalid' };
  }
  return { abv: Math.round(abv * 10) / 10 };
}

export default function ToevoegenScreen() {
  const { t } = useLanguage();
  const colors = useColors();
  const isLargeText = useIsLargeText();
  /** Bij grote letters staan de velden onder elkaar, anders is er geen plaats voor een getal (review N52). */
  const FieldRow = isLargeText ? Stack : Row;
  const [beerQuery, setBeerQuery] = useState('');
  const [beerChoice, setBeerChoice] = useState<BeerChoice | undefined>();
  const [beerForm, setBeerForm] = useState<BeerForm | undefined>();
  const [beerFormError, setBeerFormError] = useState<Message | undefined>();
  const beerSearch = useSearch<Beer>(beerQuery, searchBeers);

  const [score, setScore] = useState<Score | undefined>();
  const [review, setReview] = useState('');

  const [photoUri, setPhotoUri] = useState<string | undefined>();
  const [photoDenial, setPhotoDenial] = useState<PhotoDenial | undefined>();
  const [photoError, setPhotoError] = useState<Message | undefined>();

  const [locationStatus, setLocationStatus] = useState<LocationStatus | undefined>();
  /** Telt de foto's, zodat een locatie van een vorige foto genegeerd wordt (Story_005, AC4). */
  const photoNumber = useRef(0);

  const [cafeQuery, setCafeQuery] = useState('');
  const [cafeChoice, setCafeChoice] = useState<CafeChoice | undefined>();
  const [cafeForm, setCafeForm] = useState<CafeForm | undefined>();
  const [cafeFormError, setCafeFormError] = useState<Message | undefined>();
  const cafeSearch = useSearch<Cafe>(cafeQuery, searchCafes);

  /** Undefined zolang de groepen niet geladen zijn. Dat is iets anders dan "geen groep" (Story_007). */
  const [groups, setGroups] = useState<Group[] | undefined>();
  const [groupsError, setGroupsError] = useState<Message | undefined>();
  const [unselectedGroupIds, setUnselectedGroupIds] = useState<string[]>([]);
  /** Telt de laadpogingen, zodat een laat antwoord van een vorige poging genegeerd wordt (Story_007). */
  const groupsAttempt = useRef(0);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<Message | undefined>();
  const showToast = useRatingToastStore((state) => state.show);
  const navigation = useNavigation();
  /** Een nieuw nummer bouwt het scherm opnieuw op, zodat een leeg formulier ook weer bovenaan staat (Story_019, AC3). */
  const [formNumber, setFormNumber] = useState(0);

  /**
   * Laadt de groepen om mee te delen. Mislukt het, dan blijven de groepen die er al stonden staan, zodat de keuze
   * niet verdwijnt zonder internet (Story_007, AC4). Stonden er nog geen, dan toont het scherm de fout.
   * Een lege lijst telt bij elke poging weer als niet geladen: je kan intussen lid geworden zijn van een groep.
   */
  const loadGroups = useCallback(() => {
    groupsAttempt.current += 1;
    const attempt = groupsAttempt.current;
    setGroupsError(undefined);
    setGroups((current) => (current?.length === 0 ? undefined : current));
    getMyGroups()
      .then((loaded) => {
        if (attempt === groupsAttempt.current) setGroups(loaded);
      })
      .catch((e: unknown) => {
        if (attempt !== groupsAttempt.current) return;
        setGroupsError(toMessage(e, 'errors.groupsLoad'));
      });
  }, []);

  // Ook als de verbinding terug is, anders wordt een rating met niemand gedeeld (Story_007).
  useLoadOnFocus(loadGroups);

  const toggleGroup = (groupId: string) => {
    setUnselectedGroupIds((ids) =>
      ids.includes(groupId) ? ids.filter((id) => id !== groupId) : [...ids, groupId],
    );
  };

  const selectBeer = (id: string) => {
    const beer = beerSearch.results.find((b) => b.id === id);
    if (beer !== undefined) setBeerChoice({ kind: 'existing', beer });
  };

  const confirmNewBeer = () => {
    if (beerForm === undefined) return;
    if (beerForm.name.trim() === '') {
      setBeerFormError({ key: 'add.beerNameMissing' });
      return;
    }
    const { abv, error: abvError } = parseAbv(beerForm.abv);
    if (abvError !== undefined) {
      setBeerFormError({ key: abvError });
      return;
    }
    const newBeer: NewBeer = {
      name: beerForm.name.trim(),
      brewery: beerForm.brewery.trim() || undefined,
      style: beerForm.style.trim() || undefined,
      abv,
    };
    setBeerChoice({ kind: 'new', beer: newBeer });
    setBeerForm(undefined);
    setBeerFormError(undefined);
  };

  /** Wist alleen een melding over het café, zodra ze niet meer klopt. Andere meldingen blijven staan (review N36). */
  const clearCafeError = () => {
    setError((current) => (current !== undefined && CAFE_ERRORS.includes(current.key) ? undefined : current));
  };

  /** Een leeg zoekveld betekent bewust geen café, dus dan klopt de melding niet meer (review N33 en N36). */
  const changeCafeQuery = (query: string) => {
    setCafeQuery(query);
    if (query.trim() === '') clearCafeError();
  };

  const selectCafe = (id: string) => {
    const cafe = cafeSearch.results.find((c) => c.id === id);
    if (cafe === undefined) return;
    setCafeChoice({ kind: 'existing', cafe });
    clearCafeError();
  };

  const openCafeForm = () => {
    setCafeForm({ name: cafeQuery.trim(), city: '' });
    clearCafeError();
  };

  const confirmNewCafe = () => {
    if (cafeForm === undefined) return;
    if (cafeForm.name.trim() === '' || cafeForm.city.trim() === '') {
      setCafeFormError({ key: 'add.cafeFieldsMissing' });
      return;
    }
    setCafeChoice({ kind: 'new', cafe: { name: cafeForm.name.trim(), city: cafeForm.city.trim() } });
    setCafeForm(undefined);
    setCafeFormError(undefined);
    clearCafeError();
  };

  /** Sluit "Nieuw café" zonder café. Het zoekveld gaat mee leeg, anders houdt die tekst het posten tegen (review N33). */
  const cancelNewCafe = () => {
    setCafeForm(undefined);
    setCafeFormError(undefined);
    changeCafeQuery('');
  };

  /** Haalt één keer de locatie op bij de huidige foto (Story_005, AC2 en AC5). */
  const addLocation = async () => {
    const photo = photoNumber.current;
    setLocationStatus({ kind: 'loading' });
    const result = await requestLocation();
    if (photo === photoNumber.current) setLocationStatus(result);
  };

  /** Begint het locatieblok bij een nieuwe foto: met de uitleg, of meteen met ophalen als het al mag (Story_005, AC1). */
  const startLocation = async () => {
    const photo = photoNumber.current;
    const isAllowed = await hasLocationPermission();
    if (photo !== photoNumber.current) return;
    if (isAllowed) await addLocation();
    else setLocationStatus({ kind: 'ask' });
  };

  /**
   * Vervangt de foto in het formulier, of haalt ze weg. Oude meldingen over de foto verdwijnen (Story_003 AC2, Story_004 AC2).
   * De locatie hoort bij de foto en verdwijnt dus mee (Story_005, AC4).
   */
  const changePhoto = (uri: string | undefined) => {
    photoNumber.current += 1;
    setLocationStatus(undefined);
    setPhotoUri(uri);
    setPhotoDenial(undefined);
    setPhotoError(undefined);
  };

  /** Kiest of maakt een foto. Bij annuleren blijft het formulier gelijk (Story_003 AC6 en AC7, Story_004 AC1, AC3 en AC4). */
  const addPhoto = async (pick: () => Promise<PhotoPickResult>) => {
    setPhotoDenial(undefined);
    setPhotoError(undefined);
    try {
      const result = await pick();
      if (result.kind === 'denied') setPhotoDenial(result);
      if (result.kind === 'picked') {
        changePhoto(result.uri);
        void startLocation();
        AccessibilityInfo.announceForAccessibility(t('photo.added'));
      }
    } catch (e) {
      setPhotoError(toMessage(e, 'errors.photoOpen'));
    }
  };

  const removePhoto = () => {
    changePhoto(undefined);
    AccessibilityInfo.announceForAccessibility(t('photo.removed'));
  };

  /** Een bestand dat geen leesbare foto is, valt meteen op bij het voorbeeld en niet pas bij het posten (Story_003). */
  const handlePreviewError = () => {
    changePhoto(undefined);
    setPhotoError({ key: 'errors.photoOpen' });
  };

  const handleOpenSettings = () => {
    openAppSettings().catch((e: unknown) => setPhotoError(toMessage(e, 'errors.settingsOpen')));
  };

  /** Maakt het formulier leeg en zet het bovenaan. De keuze van de groepen blijft staan, zoals voorheen (Story_019, AC3). */
  const resetForm = () => {
    setBeerQuery('');
    setBeerChoice(undefined);
    setBeerForm(undefined);
    setBeerFormError(undefined);
    setScore(undefined);
    setReview('');
    changePhoto(undefined);
    setCafeQuery('');
    setCafeChoice(undefined);
    setCafeForm(undefined);
    setCafeFormError(undefined);
    setError(undefined);
    setFormNumber((current) => current + 1);
  };

  /**
   * Na het bewaren: een leeg formulier, en naar Home met de melding. Ook als alleen het delen mislukte (Story_019, BR-71).
   * Ging de gebruiker intussen naar een ander scherm, dan blijft hij daar en wacht de melding op Home.
   * Is hij intussen uitgelogd, dan gebeurt er niets meer (review N70).
   */
  const finish = (toast: RatingToast) => {
    if (useAuthStore.getState().user?.id !== toast.userId) return;
    resetForm();
    showToast(toast);
    if (navigation.isFocused()) router.navigate('/');
  };

  const handleClose = () => {
    resetForm();
    router.navigate('/');
  };

  const handleSave = async () => {
    setError(undefined);
    if (beerChoice === undefined) {
      setError({ key: 'add.beerMissing' });
      return;
    }
    if (score === undefined) {
      setError({ key: 'add.scoreMissing' });
      return;
    }
    // Anders wordt de rating zonder het ingevulde café bewaard, en dat is achteraf niet te herstellen (punt 16 van de volledige test).
    if (cafeForm !== undefined) {
      setError({ key: 'add.cafeNotConfirmed' });
      return;
    }
    // Hetzelfde verlies: er staat een café in het zoekveld, maar er is er geen gekozen (review N33).
    if (cafeChoice === undefined && cafeQuery.trim() !== '') {
      setError({ key: 'add.cafeNotChosen' });
      return;
    }
    // Zonder de groepen zou de rating met niemand gedeeld worden, en dat is achteraf niet te herstellen (Story_007).
    if (groups === undefined) {
      setError({ key: 'add.groupsNotLoaded' });
      return;
    }

    const userId = useAuthStore.getState().user?.id;
    if (userId === undefined) return;

    setIsSaving(true);
    try {
      await addRating({
        beer: beerChoice,
        cafe: cafeChoice,
        score,
        review,
        photoUri,
        // Wordt de locatie nog opgehaald, dan wacht het posten niet en gaat ze niet mee (Story_005, keuze K1).
        location: locationStatus?.kind === 'found' ? locationStatus.location : undefined,
        groupIds: groups.map((g) => g.id).filter((id) => !unselectedGroupIds.includes(id)),
      });
      finish({ userId, message: { key: 'add.saved' }, emoji: '🍺', variant: 'success' });
    } catch (e) {
      if (e instanceof RatingShareError) {
        finish({ userId, message: e.text, variant: 'error' });
      } else {
        setError(toMessage(e, 'errors.saveFailed'));
      }
    } finally {
      setIsSaving(false);
    }
  };

  /** Toont de groepen om mee te delen. "Geen groep" komt alleen als dat zeker is, niet bij het laden of een fout (Story_007). */
  const renderGroups = () => {
    if (groups === undefined && groupsError !== undefined) {
      return (
        <Stack gap="sm">
          <ErrorText testID="share-groups-error">{t(groupsError)}</ErrorText>
          <StyledButton label={t('common.retry')} variant="secondary" onPress={loadGroups} testID="share-groups-retry" />
        </Stack>
      );
    }
    if (groups === undefined) {
      return (
        <Row gap="sm">
          <Spinner color={colors.accent} />
          <Text color={colors.textSecondary} testID="share-groups-loading">{t('add.groupsLoading')}</Text>
        </Row>
      );
    }
    if (groups.length === 0) {
      return (
        <Text color={colors.textSecondary}>
          {t('add.noGroup')}
        </Text>
      );
    }
    return (
      <Row gap="sm" wrap>
        <Text size="lg" weight="medium" color={colors.textSecondary}>{t('add.shareWith')}</Text>
        {groups.map((group) => (
          <ChoiceChip
            key={group.id}
            label={group.name}
            selected={!unselectedGroupIds.includes(group.id)}
            disabled={isSaving}
            onPress={() => toggleGroup(group.id)}
            testID={`group-chip-${group.id}`}
          />
        ))}
      </Row>
    );
  };

  return (
    <Stack flex={1}>
      <Screen key={formNumber} padding="lg">
        <Stack gap="lg">
          <Stack gap="md">
            <ScreenHeader
              title={t('add.header')}
              onButtonPress={handleClose}
              buttonLabel={t('common.close')}
              buttonDisabled={isSaving}
              testID="rating-close"
            />
            <Text size="xxl" weight="bold" accessibilityRole="header">
              {t('add.titleStart')} <Text size="xxl" weight="bold" color={colors.accent}>{t('add.titleAccent')}</Text>
            </Text>
            <Text size="sm" color={colors.textSecondary}>
              {t('add.requiredStart')} <Text size="sm" weight="bold" color={colors.accent}>*</Text> {t('add.requiredEnd')}
            </Text>
          </Stack>

          {beerChoice !== undefined ? (
            <ChoiceCard
              title={beerChoice.beer.name}
              subtitle={beerSubtitle(beerChoice.beer) ?? (beerChoice.kind === 'new' ? t('add.newBeer') : undefined)}
              icon="beer-outline"
              actionLabel={t('common.change')}
              selected
              onPress={() => setBeerChoice(undefined)}
              testID="beer-selected"
            />
          ) : beerForm !== undefined ? (
            <Card highlighted>
              <Stack gap="md" padding="md">
                <Text size="lg" weight="bold" font="display" accessibilityRole="header">{t('add.newBeer')}</Text>
                <InputField
                  label={t('add.name')}
                  required
                  value={beerForm.name}
                  onChangeText={(name) => setBeerForm({ ...beerForm, name })}
                  autoCapitalize="words"
                  testID="new-beer-name"
                />
                <InputField
                  label={t('add.brewery')}
                  value={beerForm.brewery}
                  onChangeText={(brewery) => setBeerForm({ ...beerForm, brewery })}
                  autoCapitalize="words"
                  testID="new-beer-brewery"
                />
                <FieldRow gap="md">
                  <Stack flex={isLargeText ? undefined : 2}>
                    <InputField
                      label={t('add.style')}
                      value={beerForm.style}
                      onChangeText={(style) => setBeerForm({ ...beerForm, style })}
                      placeholder={t('add.styleExample')}
                      autoCapitalize="words"
                      testID="new-beer-style"
                    />
                  </Stack>
                  <Stack flex={isLargeText ? undefined : 1}>
                    <InputField
                      label={t('add.alcohol')}
                      value={beerForm.abv}
                      onChangeText={(abv) => setBeerForm({ ...beerForm, abv })}
                      placeholder={t('add.alcoholExample')}
                      keyboardType="decimal-pad"
                      testID="new-beer-abv"
                    />
                  </Stack>
                </FieldRow>
                {beerFormError !== undefined && <ErrorText>{t(beerFormError)}</ErrorText>}
                <StyledButton label={t('add.useBeer')} onPress={confirmNewBeer} testID="new-beer-confirm" />
                <StyledButton
                  label={t('common.cancel')}
                  variant="secondary"
                  onPress={() => {
                    setBeerForm(undefined);
                    setBeerFormError(undefined);
                  }}
                />
              </Stack>
            </Card>
          ) : (
            <SearchPicker
              label={t('add.whichBeer')}
              required
              placeholder={t('add.beerSearchHint')}
              query={beerQuery}
              onQueryChange={setBeerQuery}
              results={beerSearch.results.map((beer) => ({
                id: beer.id,
                title: beer.name,
                subtitle: beerSubtitle(beer),
              }))}
              isSearching={beerSearch.isSearching}
              error={beerSearch.error && t(beerSearch.error)}
              icon="beer-outline"
              inputIcon="search"
              onSelect={selectBeer}
              addLabel={t('add.addBeer')}
              onAdd={() => setBeerForm({ name: beerQuery.trim(), brewery: '', style: '', abv: '' })}
              testID="beer"
            />
          )}

          <Stack gap="sm">
            <Row justify="space-between" wrap>
              <Text size="lg" weight="medium" color={colors.textSecondary}>
                {t('add.yourScore')} <Text size="lg" weight="bold" color={colors.accent}>*</Text>
              </Text>
              {score !== undefined && (
                <Text size="lg" weight="bold" color={colors.accent}>{score}/5 · {t(`score.${score}`)}</Text>
              )}
            </Row>
            <StarRating value={score} onChange={setScore} testID="star" />
          </Stack>

          <PhotoField
            uri={photoUri}
            denial={photoDenial}
            error={photoError && t(photoError)}
            disabled={isSaving}
            onTakePhoto={canTakePhoto ? () => addPhoto(takePhoto) : undefined}
            onPickPhoto={() => addPhoto(pickPhotoFromGallery)}
            onRemove={removePhoto}
            onPreviewError={handlePreviewError}
            onOpenSettings={handleOpenSettings}
            testID="photo"
          >
            {locationStatus !== undefined && (
              <LocationField
                status={locationStatus}
                disabled={isSaving}
                onAdd={addLocation}
                onRemove={() => setLocationStatus({ kind: 'removed' })}
                testID="location"
              />
            )}
          </PhotoField>

          <InputField
            label={t('add.review')}
            showLabel={false}
            value={review}
            onChangeText={setReview}
            placeholder={t('add.reviewHint')}
            multiline
            maxLength={REVIEW_MAX}
            autoCapitalize="sentences"
            testID="review-input"
          />

          {cafeChoice !== undefined ? (
            <ChoiceCard
              title={cafeChoice.cafe.name}
              subtitle={cafeChoice.cafe.city}
              icon="location-outline"
              actionLabel={t('common.change')}
              selected
              onPress={() => setCafeChoice(undefined)}
              testID="cafe-selected"
            />
          ) : cafeForm !== undefined ? (
            <Card highlighted>
              <Stack gap="md" padding="md">
                <Text size="lg" weight="bold" font="display" accessibilityRole="header">{t('add.newCafe')}</Text>
                <InputField
                  label={t('add.name')}
                  required
                  value={cafeForm.name}
                  onChangeText={(name) => setCafeForm({ ...cafeForm, name })}
                  autoCapitalize="words"
                  testID="new-cafe-name"
                />
                <InputField
                  label={t('add.city')}
                  required
                  value={cafeForm.city}
                  onChangeText={(city) => setCafeForm({ ...cafeForm, city })}
                  placeholder={t('add.cityExample')}
                  autoCapitalize="words"
                  testID="new-cafe-city"
                />
                {cafeFormError !== undefined && <ErrorText>{t(cafeFormError)}</ErrorText>}
                <StyledButton label={t('add.useCafe')} onPress={confirmNewCafe} testID="new-cafe-confirm" />
                <StyledButton
                  label={t('common.cancel')}
                  variant="secondary"
                  onPress={cancelNewCafe}
                />
              </Stack>
            </Card>
          ) : (
            <SearchPicker
              label={t('add.cafe')}
              placeholder={t('add.cafeSearchHint')}
              query={cafeQuery}
              onQueryChange={changeCafeQuery}
              results={cafeSearch.results.map((cafe) => ({
                id: cafe.id,
                title: cafe.name,
                subtitle: cafe.city,
              }))}
              isSearching={cafeSearch.isSearching}
              error={cafeSearch.error && t(cafeSearch.error)}
              icon="location-outline"
              inputIcon="location-outline"
              onSelect={selectCafe}
              addLabel={t('add.addCafe')}
              onAdd={openCafeForm}
              testID="cafe"
            />
          )}

          {renderGroups()}
        </Stack>
      </Screen>

      <Stack padding="lg" gap="sm">
        {error !== undefined && (
          <ErrorText weight="medium" align="center" testID="rating-error">{t(error)}</ErrorText>
        )}
        <StyledButton label={t('add.post')} onPress={handleSave} isLoading={isSaving} size="lg" testID="save-rating-button" />
      </Stack>
    </Stack>
  );
}
