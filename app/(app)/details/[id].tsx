import { Redirect } from 'expo-router';

/**
 * Restant van de starter: de app heeft geen detailscherm. De map blijft staan volgens de schoolregels.
 * Wie `/details/<id>` opent, komt op Home. Wie uitgelogd is, stuurt `app/(app)/_layout.tsx` naar login (Story_011, AC1).
 */
export default function DetailScreen() {
  return <Redirect href="/" />;
}
