import type { StoredPhoto } from './Photo';

export interface User {
  id: string;
  email: string;
  username: string;
  /** De eigen profielfoto. Zit bij de gebruiker, zodat ze mee verdwijnt bij het uitloggen (Story_016). */
  avatar: StoredPhoto;
}
