# Briqo — contexte du projet

App mobile compagnon pour **Rebrickable** (base de données de sets/pièces de briques), en **React Native + Expo (SDK 58, expo-router)**,
développée sous **Windows** (pas de Mac : test via Expo Go, builds via EAS). Cible : iOS d'abord, Android ensuite.
Modèle économique : freemium avec abonnement **Briqo Pro** via **RevenueCat**. Toute l'interface est en **français** (tutoiement).

## Fonctionnalités en place
- **Explorer** : recherche de sets, nouveautés, historique (`app/(tabs)/index.tsx`).
- **Fiche set** : inventaire, minifigs, « Je l'ai », souhaits, **% constructible avec les pièces possédées**, export des manquantes (`app/set/[setNum].tsx`).
- **Vérification** pièce par pièce d'un set d'occasion, export des manquantes (`app/check/[setNum].tsx`).
- **Collection** (possédés / souhaits / vérifs) et **Construire** (classement des sets par % constructible, option « ignorer les couleurs »).
- **Onboarding** 4 écrans (`app/onboarding.tsx`) → **paywall** (`app/paywall.tsx`, toujours sombre/doré).
- **Réglages** : statut Pro, restaurer, revoir la présentation, cache, clé API perso dans « Avancé ».

## Architecture
- `src/api.ts` : client Rebrickable v3, file d'attente 1 req/s (limite de l'API), retry sur 429.
- `src/demo.ts` : 8 sets inventés, utilisés par `api.ts` quand il n'y a pas de clé Rebrickable (`demo-*`).
- `src/dialog.ts` : `showAlert` / `shareText`, qui marchent aussi sur le web.
- `src/inventory.ts` : inventaires normalisés + cache hors-ligne AsyncStorage (`inv:v1:<set>`).
- `src/coverage.ts` : calcul « que puis-je construire », export CSV Rebrickable (`Part,Color,Quantity`).
- `src/store.ts` : zustand persisté (collection, souhaits, vérifs, récents, onboarded, demoPremium).
- `src/purchases.ts` : RevenueCat. Entitlement `premium`, offering `default` (Annual/Monthly/Lifetime).
  **Mode démo** automatique sans clés RC ou sur web : prix fictifs, achat simulé (`demoPremium`).
- `src/premium.ts` : limites gratuites (`FREE.ownedSets = 10`, `FREE.activeChecks = 1`) et `useGate(feature)` qui ouvre le paywall.
- `scripts/make-icons.js` : génère les icônes (brique sombre sur jaune #FFC629) sans dépendance.

## Gratuit vs Pro
Gratuit : recherche, fiches, % constructible, 10 sets, 1 vérification. Pro : collection illimitée, classement complet
« Construire » (gratuit = seul le 1er résultat visible), vérifications illimitées, export, mode sans couleurs.

## Variables (`.env` en local, `eas env:create` pour les builds) — voir `.env.example`
`EXPO_PUBLIC_REBRICKABLE_KEY`, `EXPO_PUBLIC_RC_IOS_KEY`, `EXPO_PUBLIC_RC_ANDROID_KEY`,
`EXPO_PUBLIC_PRIVACY_URL`, `EXPO_PUBLIC_TERMS_URL`, `EXPO_PUBLIC_SUPPORT_EMAIL`.

## Commandes
- `npm install` puis `npx expo start --go` (le flag `--go` est nécessaire car `expo-dev-client` est installé).
- Si le réseau bloque le téléphone : `npx expo start --go --tunnel`.
- Vérifs : `npx tsc --noEmit` et `npx expo-doctor` (tous deux OK au 29/11/2026).

## État au 29/11/2026
- Tout testé dans l'aperçu web (mode démo) : onboarding, paywall, limites, achat simulé, déblocage.
- **Pas encore fait** : vrais achats (nécessite clés RevenueCat + development build EAS), test complet sur iPhone.

## Prochaines étapes (seulement en cas de publication, pas prévue pour l'instant)
1. Suivre `PUBLIER.md` : comptes Apple/Google/RevenueCat, produits `briqo_pro_annual|monthly|lifetime`, variables EAS, builds.
2. Mettre en ligne la politique de confidentialité (`CONFIDENTIALITE.md`).
3. v1.1 : proxy serveur pour garder la clé Rebrickable secrète ; vérifier les conditions commerciales de Rebrickable.
4. Idées premium futures : scan de boîte (code-barres), valeur de collection, synchro compte Rebrickable, pièces en vrac.

## Règles
- Ne pas utiliser « LEGO » dans le nom de l'app ni les mots-clés store (marque tierce) ; garder la mention
  « non affilié au groupe LEGO » et l'attribution « Données fournies par Rebrickable ».
