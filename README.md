# Briqo — l'appli compagnon pour Rebrickable

App iOS (et Android plus tard) en **React Native + Expo**, développable entièrement depuis Windows.

## Ce que fait la v0.1

| Onglet / écran | Valeur ajoutée |
|---|---|
| **Explorer** | Recherche par nom ou numéro de set, nouveautés, historique des sets consultés. |
| **Fiche set** | Photo, thème, pièces (grille), minifigs, « Je l'ai » (avec quantité), liste de souhaits. **Calcule le % du set que tu peux monter avec tes pièces** et exporte les manquantes. |
| **Vérification** | Pour un set d'occasion ou démonté : on coche les pièces une à une (tap = +1, appui long = complète), progression en %, filtre par nom/couleur, **export des manquantes** (liste lisible ou CSV importable dans Rebrickable). |
| **Collection** | Sets possédés, souhaits, vérifications en cours, total de pièces. |
| **Construire** | Additionne les pièces de tous tes sets et **classe tes souhaits par % constructible** (option « ignorer les couleurs » pour les MOCs). |
| **Hors-ligne** | Chaque inventaire téléchargé reste sur le téléphone. |

## Lancer l'app (Windows → iPhone)

1. Installe **Node.js LTS** : <https://nodejs.org> (ou `winget install OpenJS.NodeJS.LTS`).
2. Installe **Expo Go** sur ton iPhone (App Store).
3. Dans ce dossier :

```powershell
npm install
npx expo install --fix
npx expo start
```

4. Scanne le QR code avec l'appareil photo de l'iPhone → l'app s'ouvre dans Expo Go.
5. Onglet **Réglages** → colle ta clé API Rebrickable (gratuite sur <https://rebrickable.com/api/>).

> Si Expo Go dit que le SDK est trop ancien : `npm install expo@latest` puis `npx expo install --fix`.

## Publier sur l'App Store sans Mac

```powershell
npm install -g eas-cli
eas build -p ios
eas submit -p ios
```

Il faut un compte Apple Developer (99 $/an). EAS compile l'app dans le cloud.

## Avant la version payante

- **Clé API** : en production, ne pas demander de clé à l'utilisateur ; passer par un petit serveur proxy qui détient ta clé (et met en cache), et vérifier les conditions d'usage commercial de Rebrickable.
- **Abonnement** : RevenueCat (`react-native-purchases`) gère les abonnements iOS + Android.
- Idées premium : scan de boîte (code-barres → set), suivi de valeur de la collection, synchro avec le compte Rebrickable, pièces en vrac.

## Structure

```
app/            écrans (expo-router)
  (tabs)/       Explorer, Collection, Construire, Réglages
  set/[setNum]  fiche d'un set
  check/[setNum] vérification pièce par pièce
src/
  api.ts        client Rebrickable v3 (file d'attente 1 req/s)
  inventory.ts  inventaires + cache hors-ligne
  coverage.ts   calcul « que puis-je construire »
  store.ts      collection, souhaits, vérifs (persistés)
```
