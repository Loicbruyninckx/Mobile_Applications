import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { router } from 'expo-router';
import { addRating, RatingShareError, searchBeers, searchCafes } from '../../src/services/ratingService';
import { getMyGroups } from '../../src/services/groupService';
import { hasLocationPermission, requestLocation } from '../../src/services/locationService';
import { canTakePhoto, openAppSettings, PHOTO_OPEN_ERROR, pickPhotoFromGallery, takePhoto } from '../../src/services/photoService';
import { useLoadOnFocus } from '../../src/hooks/useLoadOnFocus';
import { useSearch } from '../../src/hooks/useSearch';
import { Screen } from '../../src/components/primitives/Screen';
import { Stack } from '../../src/components/primitives/Stack';
import { Row } from '../../src/components/primitives/Row';
import { Spinner } from '../../src/components/primitives/Spinner';
import { Text } from '../../src/components/primitives/Text';
import { Card } from '../../src/components/primitives/Card';
import { InputField } from '../../src/components/primitives/InputField';
import { ErrorText } from '../../src/components/primitives/ErrorText';
import { Toast } from '../../src/components/primitives/Toast';
import { StyledButton } from '../../src/components/StyledButton';
import { SCORE_LABELS, StarRating } from '../../src/components/StarRating';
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
const GROUPS_NOT_LOADED =
  'Je groepen zijn nog niet geladen. Je rating is niet gepost, maar alles staat er nog. Probeer opnieuw als je groepen er staan.';
const CAFE_NOT_CONFIRMED =
  'Je nieuwe café is nog niet toegevoegd. Tik op "Gebruik dit café" of op "Annuleren" en post dan opnieuw.';
const CAFE_NOT_CHOSEN =
  'Je hebt nog geen café gekozen. Kies er een uit de lijst, voeg het toe of maak het zoekveld leeg, en post dan opnieuw.';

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

interface ToastState {
  message: string;
  emoji?: string;
  variant: 'success' | 'error';
}

function beerSubtitle(beer: { brewery?: string; style?: string; abv?: number }): string | undefined {
  const parts = [beer.brewery, beer.style, beer.abv !== undefined ? `${String(beer.abv).replace('.', ',')}%` : undefined];
  const text = parts.filter((part) => part !== undefined && part !== '').join(' · ');
  return text !== '' ? text : undefined;
}

function parseAbv(text: string): { abv?: number; error?: string } {
  const clean = text.trim().replace(',', '.');
  if (clean === '') return {};
  const abv = Number(clean);
  if (!Number.isFinite(abv) || abv < 0 || abv > 100) {
    return { error: 'Alcohol % moet een getal tussen 0 en 100 zijn.' };
  }
  return { abv: Math.round(abv * 10) / 10 };
}

export default function ToevoegenScreen() {
  const colors = useColors();
  const isLargeText = useIsLargeText();
  /** Bij grote letters staan de velden onder elkaar, anders is er geen plaats voor een getal (review N52). */
  const FieldRow = isLargeText ? Stack : Row;
  const [beerQuery, setBeerQuery] = useState('');
  const [beerChoice, setBeerChoice] = useState<BeerChoice | undefined>();
  const [beerForm, setBeerForm] = useState<BeerForm | undefined>();
  const [beerFormError, setBeerFormError] = useState<string | undefined>();
  const beerSearch = useSearch<Beer>(beerQuery, searchBeers);

  const [score, setScore] = useState<Score | undefined>();
  const [review, setReview] = useState('');

  const [photoUri, setPhotoUri] = useState<string | undefined>();
  const [photoDenial, setPhotoDenial] = useState<PhotoDenial | undefined>();
  const [photoError, setPhotoError] = useState<string | undefined>();

  const [locationStatus, setLocationStatus] = useState<LocationStatus | undefined>();
  /** Telt de foto's, zodat een locatie van een vorige foto genegeerd wordt (Story_005, AC4). */
  const photoNumber = useRef(0);

  const [cafeQuery, setCafeQuery] = useState('');
  const [cafeChoice, setCafeChoice] = useState<CafeChoice | undefined>();
  const [cafeForm, setCafeForm] = useState<CafeForm | undefined>();
  const [cafeFormError, setCafeFormError] = useState<string | undefined>();
  const cafeSearch = useSearch<Cafe>(cafeQuery, searchCafes);

  /** Undefined zolang de groepen niet geladen zijn. Dat is iets anders dan "geen groep" (Story_007). */
  const [groups, setGroups] = useState<Group[] | undefined>();
  const [groupsError, setGroupsError] = useState<string | undefined>();
  const [unselectedGroupIds, setUnselectedGroupIds] = useState<string[]>([]);
  /** Telt de laadpogingen, zodat een laat antwoord van een vorige poging genegeerd wordt (Story_007). */
  const groupsAttempt = useRef(0);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [toast, setToast] = useState<ToastState | undefined>();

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
        setGroupsError(e instanceof Error ? e.message : 'Je groepen konden niet geladen worden.');
      });
  }, []);

  // Ook als de verbinding terug is, anders wordt een rating met niemand gedeeld (Story_007).
  useLoadOnFocus(loadGroups);

  useEffect(() => {
    if (toast === undefined) return;
    const timer = setTimeout(() => setToast(undefined), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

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
      setBeerFormError('Geef het bier een naam.');
      return;
    }
    const { abv, error: abvError } = parseAbv(beerForm.abv);
    if (abvError !== undefined) {
      setBeerFormError(abvError);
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
    setError((current) => (current === CAFE_NOT_CONFIRMED || current === CAFE_NOT_CHOSEN ? undefined : current));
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
      setCafeFormError('Vul de naam en de stad van het café in.');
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
        AccessibilityInfo.announceForAccessibility('Foto toegevoegd');
      }
    } catch (e) {
      setPhotoError(e instanceof Error ? e.message : PHOTO_OPEN_ERROR);
    }
  };

  const removePhoto = () => {
    changePhoto(undefined);
    AccessibilityInfo.announceForAccessibility('Foto verwijderd');
  };

  /** Een bestand dat geen leesbare foto is, valt meteen op bij het voorbeeld en niet pas bij het posten (Story_003). */
  const handlePreviewError = () => {
    changePhoto(undefined);
    setPhotoError(PHOTO_OPEN_ERROR);
  };

  const handleOpenSettings = () => {
    openAppSettings().catch((e: unknown) => setPhotoError(e instanceof Error ? e.message : undefined));
  };

  const resetForm = () => {
    setBeerQuery('');
    setBeerChoice(undefined);
    setBeerForm(undefined);
    setScore(undefined);
    setReview('');
    changePhoto(undefined);
    setCafeQuery('');
    setCafeChoice(undefined);
    setCafeForm(undefined);
    setError(undefined);
  };

  const handleClose = () => {
    resetForm();
    router.navigate('/');
  };

  const handleSave = async () => {
    setError(undefined);
    if (beerChoice === undefined) {
      setError('Kies eerst een bier.');
      return;
    }
    if (score === undefined) {
      setError('Geef een score van 1 tot 5 sterren.');
      return;
    }
    // Anders wordt de rating zonder het ingevulde café bewaard, en dat is achteraf niet te herstellen (punt 16 van de volledige test).
    if (cafeForm !== undefined) {
      setError(CAFE_NOT_CONFIRMED);
      return;
    }
    // Hetzelfde verlies: er staat een café in het zoekveld, maar er is er geen gekozen (review N33).
    if (cafeChoice === undefined && cafeQuery.trim() !== '') {
      setError(CAFE_NOT_CHOSEN);
      return;
    }
    // Zonder de groepen zou de rating met niemand gedeeld worden, en dat is achteraf niet te herstellen (Story_007).
    if (groups === undefined) {
      setError(GROUPS_NOT_LOADED);
      return;
    }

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
      resetForm();
      setToast({ message: 'Rating opgeslagen!', emoji: '🍺', variant: 'success' });
    } catch (e) {
      if (e instanceof RatingShareError) {
        resetForm();
        setToast({ message: e.message, variant: 'error' });
      } else {
        setError(e instanceof Error ? e.message : 'Opslaan mislukt. Probeer opnieuw.');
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
          <ErrorText testID="share-groups-error">{groupsError}</ErrorText>
          <StyledButton label="Opnieuw proberen" variant="secondary" onPress={loadGroups} testID="share-groups-retry" />
        </Stack>
      );
    }
    if (groups === undefined) {
      return (
        <Row gap="sm">
          <Spinner color={colors.accent} />
          <Text color={colors.textSecondary} testID="share-groups-loading">Je groepen laden…</Text>
        </Row>
      );
    }
    if (groups.length === 0) {
      return (
        <Text color={colors.textSecondary}>
          Je zit nog in geen groep. Deze rating is alleen voor jou zichtbaar.
        </Text>
      );
    }
    return (
      <Row gap="sm" wrap>
        <Text size="lg" weight="medium" color={colors.textSecondary}>Deel met</Text>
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
      <Screen padding="lg">
        <Stack gap="lg">
          <Stack gap="md">
            <ScreenHeader
              title="Nieuwe rating"
              onButtonPress={handleClose}
              buttonLabel="Sluiten"
              buttonDisabled={isSaving}
              testID="rating-close"
            />
            <Text size="xxl" weight="bold">
              Wat drink <Text size="xxl" weight="bold" color={colors.accent}>je?</Text>
            </Text>
            <Text size="sm" color={colors.textSecondary}>
              Velden met <Text size="sm" weight="bold" color={colors.accent}>*</Text> zijn verplicht.
            </Text>
          </Stack>

          {beerChoice !== undefined ? (
            <ChoiceCard
              title={beerChoice.beer.name}
              subtitle={beerSubtitle(beerChoice.beer) ?? (beerChoice.kind === 'new' ? 'Nieuw bier' : undefined)}
              icon="beer-outline"
              actionLabel="Wijzig"
              selected
              onPress={() => setBeerChoice(undefined)}
              testID="beer-selected"
            />
          ) : beerForm !== undefined ? (
            <Card highlighted>
              <Stack gap="md" padding="md">
                <Text size="lg" weight="bold" font="display">Nieuw bier</Text>
                <InputField
                  label="Naam"
                  required
                  value={beerForm.name}
                  onChangeText={(name) => setBeerForm({ ...beerForm, name })}
                  autoCapitalize="words"
                  testID="new-beer-name"
                />
                <InputField
                  label="Brouwerij (optioneel)"
                  value={beerForm.brewery}
                  onChangeText={(brewery) => setBeerForm({ ...beerForm, brewery })}
                  autoCapitalize="words"
                  testID="new-beer-brewery"
                />
                <FieldRow gap="md">
                  <Stack flex={isLargeText ? undefined : 2}>
                    <InputField
                      label="Stijl (optioneel)"
                      value={beerForm.style}
                      onChangeText={(style) => setBeerForm({ ...beerForm, style })}
                      placeholder="bv. Tripel"
                      autoCapitalize="words"
                      testID="new-beer-style"
                    />
                  </Stack>
                  <Stack flex={isLargeText ? undefined : 1}>
                    <InputField
                      label="Alcohol %"
                      value={beerForm.abv}
                      onChangeText={(abv) => setBeerForm({ ...beerForm, abv })}
                      placeholder="9,5"
                      keyboardType="decimal-pad"
                      testID="new-beer-abv"
                    />
                  </Stack>
                </FieldRow>
                {beerFormError !== undefined && <ErrorText>{beerFormError}</ErrorText>}
                <StyledButton label="Gebruik dit bier" onPress={confirmNewBeer} testID="new-beer-confirm" />
                <StyledButton
                  label="Annuleren"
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
              label="Welk bier?"
              required
              placeholder="Zoek bier of brouwerij…"
              query={beerQuery}
              onQueryChange={setBeerQuery}
              results={beerSearch.results.map((beer) => ({
                id: beer.id,
                title: beer.name,
                subtitle: beerSubtitle(beer),
              }))}
              isSearching={beerSearch.isSearching}
              error={beerSearch.error}
              icon="beer-outline"
              inputIcon="search"
              onSelect={selectBeer}
              addLabel="Nieuw bier toevoegen"
              onAdd={() => setBeerForm({ name: beerQuery.trim(), brewery: '', style: '', abv: '' })}
              testID="beer"
            />
          )}

          <Stack gap="sm">
            <Row justify="space-between" wrap>
              <Text size="lg" weight="medium" color={colors.textSecondary}>
                Jouw score <Text size="lg" weight="bold" color={colors.accent}>*</Text>
              </Text>
              {score !== undefined && (
                <Text size="lg" weight="bold" color={colors.accent}>{score}/5 · {SCORE_LABELS[score]}</Text>
              )}
            </Row>
            <StarRating value={score} onChange={setScore} testID="star" />
          </Stack>

          <PhotoField
            uri={photoUri}
            denial={photoDenial}
            error={photoError}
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
            label="Review (optioneel)"
            showLabel={false}
            value={review}
            onChangeText={setReview}
            placeholder="Hoe smaakt hij? (optioneel)"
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
              actionLabel="Wijzig"
              selected
              onPress={() => setCafeChoice(undefined)}
              testID="cafe-selected"
            />
          ) : cafeForm !== undefined ? (
            <Card highlighted>
              <Stack gap="md" padding="md">
                <Text size="lg" weight="bold" font="display">Nieuw café</Text>
                <InputField
                  label="Naam"
                  required
                  value={cafeForm.name}
                  onChangeText={(name) => setCafeForm({ ...cafeForm, name })}
                  autoCapitalize="words"
                  testID="new-cafe-name"
                />
                <InputField
                  label="Stad"
                  required
                  value={cafeForm.city}
                  onChangeText={(city) => setCafeForm({ ...cafeForm, city })}
                  placeholder="bv. Leuven"
                  autoCapitalize="words"
                  testID="new-cafe-city"
                />
                {cafeFormError !== undefined && <ErrorText>{cafeFormError}</ErrorText>}
                <StyledButton label="Gebruik dit café" onPress={confirmNewCafe} testID="new-cafe-confirm" />
                <StyledButton
                  label="Annuleren"
                  variant="secondary"
                  onPress={cancelNewCafe}
                />
              </Stack>
            </Card>
          ) : (
            <SearchPicker
              label="Café (optioneel)"
              placeholder="In welk café?"
              query={cafeQuery}
              onQueryChange={changeCafeQuery}
              results={cafeSearch.results.map((cafe) => ({
                id: cafe.id,
                title: cafe.name,
                subtitle: cafe.city,
              }))}
              isSearching={cafeSearch.isSearching}
              error={cafeSearch.error}
              icon="location-outline"
              inputIcon="location-outline"
              onSelect={selectCafe}
              addLabel="Nieuw café toevoegen"
              onAdd={openCafeForm}
              testID="cafe"
            />
          )}

          {renderGroups()}
        </Stack>
      </Screen>

      <Stack padding="lg" gap="sm">
        {error !== undefined && (
          <ErrorText weight="medium" align="center" testID="rating-error">{error}</ErrorText>
        )}
        <StyledButton label="Post rating" onPress={handleSave} isLoading={isSaving} size="lg" testID="save-rating-button" />
      </Stack>

      <Toast
        visible={toast !== undefined}
        message={toast?.message ?? ''}
        emoji={toast?.emoji}
        variant={toast?.variant}
        testID="rating-toast"
      />
    </Stack>
  );
}
