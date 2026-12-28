import { create } from 'zustand';
import { useAuthStore } from './useAuthStore';

interface RegisterFormValues {
  username: string;
  email: string;
  password: string;
  hasConsent: boolean;
}

interface RegisterFormState extends RegisterFormValues {
  /** Past één of meer velden aan. De rest blijft staan. */
  setValues: (values: Partial<RegisterFormValues>) => void;
  /** Maakt alles leeg en zet het vinkje uit (Story_012, BR-44). */
  clear: () => void;
}

const EMPTY_FORM: RegisterFormValues = { username: '', email: '', password: '', hasConsent: false };

/**
 * Wat de bezoeker invulde op inloggen of registreren (Story_012, BR-43).
 * Het loginscherm wordt opnieuw opgebouwd na de privacyverklaring. Daarom staan de waarden hier en niet in het scherm.
 * Ze staan alleen in het geheugen. Voeg hier nooit `persist` toe: het wachtwoord mag niet op schijf komen.
 */
export const useRegisterFormStore = create<RegisterFormState>((set) => ({
  ...EMPTY_FORM,
  setValues: (values) => set(values),
  clear: () => set(EMPTY_FORM),
}));

// Wist het formulier zodra er iemand ingelogd is, ook als dat buiten het loginscherm gebeurt (Story_012, BR-44).
useAuthStore.subscribe(({ isAuthenticated }) => {
  if (isAuthenticated) useRegisterFormStore.getState().clear();
});
