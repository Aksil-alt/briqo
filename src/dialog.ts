import { Alert, Platform, Share, type AlertButton } from 'react-native';

/** Alert.alert ne fait rien sur le web : on y propose chaque action l'une après l'autre. */
export function showAlert(title: string, message?: string, buttons?: AlertButton[]) {
  if (Platform.OS !== 'web') return Alert.alert(title, message, buttons);
  const text = [title, message].filter(Boolean).join('\n\n');
  const actions = (buttons ?? []).filter((b) => b.style !== 'cancel');
  if (!actions.length) return window.alert(text);
  const chosen = actions.find((b) => window.confirm(actions.length > 1 ? `${text}\n\n→ ${b.text} ?` : text));
  chosen?.onPress?.();
}

/** Partage un texte ; sur un navigateur sans partage natif, le copie. */
export async function shareText(message: string) {
  try {
    if (Platform.OS === 'web' && !navigator.share) {
      await navigator.clipboard.writeText(message);
      showAlert('Liste copiée', 'Tu peux la coller où tu veux.');
    } else await Share.share({ message });
  } catch (e) {
    // Fermer la feuille de partage n'est pas une erreur.
    if ((e as Error).name !== 'AbortError') showAlert('Partage impossible', 'Réessaie dans un instant.');
  }
}
