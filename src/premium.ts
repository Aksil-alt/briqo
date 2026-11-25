import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { isPremiumNow } from './purchases';

/** Ce que la version gratuite permet. */
export const FREE = {
  ownedSets: 10,
  activeChecks: 1,
};

export type Feature = 'collection' | 'checks' | 'export' | 'build' | 'colors';

export const FEATURE_PITCH: Record<Feature, string> = {
  collection: `La version gratuite est limitée à ${FREE.ownedSets} sets.`,
  checks: `La version gratuite permet ${FREE.activeChecks} vérification à la fois.`,
  export: "L'export des pièces manquantes fait partie de Briqo Pro.",
  build: 'Le classement « Que construire ? » fait partie de Briqo Pro.',
  colors: 'Le mode « ignorer les couleurs » fait partie de Briqo Pro.',
};

/** Renvoie une fonction : true si l'accès est autorisé, sinon ouvre le paywall et renvoie false. */
export function useGate() {
  const router = useRouter();
  return useCallback(
    (feature: Feature) => {
      if (isPremiumNow()) return true;
      router.push({ pathname: '/paywall', params: { feature } });
      return false;
    },
    [router]
  );
}
