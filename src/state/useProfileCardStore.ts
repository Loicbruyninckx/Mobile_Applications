import { create } from 'zustand';

/** De kaarten op Profiel die je vanuit Instellingen kan openen (Story_027, AC4). */
export type ProfileCard = 'username' | 'photo';

interface ProfileCardState {
  requested?: ProfileCard;
  /** Vraagt Profiel om bij het volgende bezoek deze kaart te openen. */
  request: (card: ProfileCard) => void;
  /** Geeft de gevraagde kaart één keer. Een later bezoek opent dus niets. */
  take: () => ProfileCard | undefined;
}

/** Alleen in het geheugen en niet in de URL, anders gaat de kaart na het herladen van de pagina weer open. */
export const useProfileCardStore = create<ProfileCardState>((set, get) => ({
  request: (card) => set({ requested: card }),
  take: () => {
    const { requested } = get();
    set({ requested: undefined });
    return requested;
  },
}));
