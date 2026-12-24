# Briqo

L'appli compagnon des collectionneurs de briques : cherche un set, suis ta collection et découvre ce que tu peux construire avec les pièces que tu as déjà.
Fait avec **React Native + Expo**, entièrement depuis Windows.

| Explorer | Fiche set | Construire | Vérification |
|---|---|---|---|
| ![Explorer](docs/captures/explorer.png) | ![Fiche](docs/captures/fiche.png) | ![Construire](docs/captures/construire.png) | ![Vérification](docs/captures/verification.png) |

Projet personnel : l'app n'est pas publiée sur les stores et l'abonnement Pro est **simulé** (aucun paiement).
Sans clé Rebrickable, elle démarre en **mode démo** avec 8 sets inventés, pour tout essayer.

## Fonctions

| Onglet / écran | Valeur ajoutée |
|---|---|
| **Explorer** | Recherche par nom ou numéro de set, nouveautés, historique des sets consultés. |
| **Fiche set** | Photo, thème, pièces (grille), minifigs, « Je l'ai » (avec quantité), liste de souhaits. **Calcule le % du set que tu peux monter avec tes pièces** et exporte les manquantes. |
| **Vérification** | Pour un set d'occasion ou démonté : on coche les pièces une à une (tap = +1, appui long = complète), progression en %, filtre par nom/couleur, **export des manquantes** (liste lisible ou CSV importable dans Rebrickable). |
| **Collection** | Sets possédés, souhaits, vérifications en cours, total de pièces. |
| **Construire** | Additionne les pièces de tous tes sets et **classe tes souhaits par % constructible** (option « ignorer les couleurs » pour les MOCs). |
| **Hors-ligne** | Chaque inventaire téléchargé reste sur le téléphone. |

## Lancer l'app

Dans le navigateur : `npm install`, puis `npm run web`.

Sur iPhone, depuis Windows :

1. Installe **Node.js LTS** : <https://nodejs.org> (ou `winget install OpenJS.NodeJS.LTS`).
2. Installe **Expo Go** sur ton iPhone (App Store).
3. Dans ce dossier :

```powershell
npm install
npx expo install --fix
npx expo start
```

4. Scanne le QR code avec l'appareil photo de l'iPhone → l'app s'ouvre dans Expo Go.
5. Facultatif, pour les vrais sets : onglet **Réglages** → colle ta clé API Rebrickable (gratuite sur <https://rebrickable.com/api/>).

> Si Expo Go dit que le SDK est trop ancien : `npm install expo@latest` puis `npx expo install --fix`.

## Aller plus loin

La marche à suivre pour une vraie publication (comptes, abonnements RevenueCat, builds EAS) est dans [PUBLIER.md](PUBLIER.md).

## Structure

```
app/            écrans (expo-router)
  (tabs)/       Explorer, Collection, Construire, Réglages
  set/[setNum]  fiche d'un set
  check/[setNum] vérification pièce par pièce
src/
  api.ts        client Rebrickable v3 (file d'attente 1 req/s)
  demo.ts       sets de démonstration (sans clé)
  inventory.ts  inventaires + cache hors-ligne
  coverage.ts   calcul « que puis-je construire »
  store.ts      collection, souhaits, vérifs (persistés)
```

Briqo n'est ni affilié ni approuvé par le groupe LEGO. LEGO® est une marque du groupe LEGO.
Données de sets et de pièces fournies par Rebrickable.com.
