# Publier Briqo sur l'App Store et Google Play

Tout se fait depuis Windows grâce à **EAS** (les serveurs d'Expo compilent l'app).

---

## 0. Ce qu'il te faut (une seule fois)

| Compte | Prix | Lien |
|---|---|---|
| Expo (EAS) | gratuit (30 builds/mois) | https://expo.dev/signup |
| Apple Developer | 99 $/an | https://developer.apple.com/programs/enroll/ |
| Google Play Console | 25 $ une fois | https://play.google.com/console/signup |
| RevenueCat | gratuit jusqu'à 2 500 $/mois de revenus | https://app.revenuecat.com/signup |

> ⚠️ **Identifiant de l'app** : `com.briqo.app` (dans `app.json`) est peut-être déjà pris.
> Remplace-le par un identifiant à toi, ex. `com.tonpseudo.briqo`, **avant le premier build** :
> il ne peut plus changer ensuite. Vérifie aussi que le nom « Briqo » est libre sur les deux stores.

```powershell
npm install -g eas-cli
eas login
eas init
```

`eas init` relie le projet à ton compte Expo (il ajoute un `projectId` dans `app.json`).

---

## 1. Créer les produits dans les stores

Crée l'app dans **App Store Connect** (Mes apps → +) et dans **Play Console** (Créer une application) avec le même identifiant.

Produits conseillés (mêmes identifiants sur iOS et Android) :

| Identifiant | Type | Prix conseillé |
|---|---|---|
| `briqo_pro_annual` | Abonnement 1 an, **essai gratuit 1 semaine** | 29,99 € |
| `briqo_pro_monthly` | Abonnement 1 mois | 3,99 € |
| `briqo_pro_lifetime` | Achat unique (non consommable / produit intégré) | 59,99 € |

- **iOS** : App Store Connect → ton app → *Abonnements* → crée un groupe « Briqo Pro », ajoute les deux abonnements ; l'achat à vie va dans *Achats intégrés*. Ajoute l'essai gratuit dans *Prix de l'abonnement → Offre de lancement*.
- **Android** : Play Console → *Monétiser → Abonnements* (un abonnement par durée, avec un « forfait de base ») ; l'achat à vie dans *Produits intégrés*.
  Google n'autorise la création de produits qu'après avoir **envoyé un premier build** (étape 4) : reviens ici ensuite.

## 2. Configurer RevenueCat

1. Crée un projet, puis ajoute une app **App Store** et une app **Play Store** (identifiant de l'app + clés de service demandées par l'assistant).
2. **Entitlements** → crée `premium` et attache-lui les 3 produits.
3. **Offerings** → `default` (marqué *Current*) avec les packages **Annual**, **Monthly**, **Lifetime**.
4. **API keys** → copie la clé publique iOS (`appl_…`) et Android (`goog_…`).

Le paywall de l'app lit automatiquement les prix, l'essai gratuit et le % d'économie depuis RevenueCat.

## 3. Renseigner les variables

```powershell
eas env:create --name EXPO_PUBLIC_REBRICKABLE_KEY --value TA_CLE --environment production --environment preview --environment development --visibility sensitive
eas env:create --name EXPO_PUBLIC_RC_IOS_KEY --value appl_xxx --environment production --environment preview --environment development --visibility plaintext
eas env:create --name EXPO_PUBLIC_RC_ANDROID_KEY --value goog_xxx --environment production --environment preview --environment development --visibility plaintext
eas env:create --name EXPO_PUBLIC_PRIVACY_URL --value https://ton-site/confidentialite --environment production --visibility plaintext
eas env:create --name EXPO_PUBLIC_SUPPORT_EMAIL --value support@ton-domaine.fr --environment production --visibility plaintext
```

En local, mets les mêmes lignes dans un fichier `.env` (copie de `.env.example`).

> Les variables `EXPO_PUBLIC_*` sont incluses dans l'app : c'est normal pour les clés **publiques** RevenueCat.
> Pour la clé Rebrickable, l'étape suivante conseillée (v1.1) est un petit serveur proxy qui la garde secrète.
> Vérifie aussi les conditions d'utilisation commerciale de l'API Rebrickable avant de lancer l'abonnement.

## 4. Tester les achats sur ton téléphone

RevenueCat ne fonctionne pas dans Expo Go (l'app y reste en **mode démo**). Il faut un *development build* :

```powershell
eas build --profile development --platform ios
```

EAS te guide pour enregistrer ton iPhone (lien à ouvrir sur le téléphone). Installe le build, puis :

```powershell
npx expo start --dev-client
```

Sur iPhone, teste les achats avec un **compte Sandbox** (App Store Connect → Utilisateurs → Sandbox).
Sur Android : `eas build --profile development --platform android`, et ajoute ton e-mail dans *Testeurs de licence*.

## 5. Build et envoi en production

```powershell
eas build --profile production --platform all
eas submit --platform ios --latest
eas submit --platform android --latest
```

- iOS : le build arrive dans **TestFlight**, puis tu le soumets à la review depuis App Store Connect.
- Android : le premier envoi doit parfois être fait à la main (télécharge le `.aab` depuis expo.dev et glisse-le dans Play Console → Tests internes).

---

## 6. Fiche store (texte prêt à coller)

**Nom** : Briqo : collection de briques
**Sous-titre (iOS, 30 car.)** : Que construire avec tes pièces
**Description courte (Android, 80 car.)** : Gère ta collection de briques et découvre ce que tu peux construire.

**Description**

> Briqo est le compagnon idéal des fans de briques de construction.
>
> • **Toute ta collection dans ta poche** : plus de 20 000 sets et leurs inventaires complets, pièce par pièce, même hors-ligne.
> • **Que peux-tu construire ?** Briqo additionne les pièces de tous tes sets et te dit quel pourcentage de chaque nouveau set tu peux déjà monter.
> • **Vérifie un set d'occasion** : coche les pièces pendant le tri, Briqo te dit exactement ce qui manque.
> • **Commande juste ce qui manque** : exporte la liste des pièces manquantes en un geste.
> • **Mode MOC** : ignore les couleurs pour tes créations perso.
>
> Briqo Pro débloque la collection illimitée, le classement « Que construire ? », les vérifications illimitées et l'export.
>
> Données de sets et de pièces fournies par Rebrickable.com. Briqo n'est ni affilié ni approuvé par le groupe LEGO. LEGO® est une marque du groupe LEGO.

**Mots-clés (iOS, 100 car.)** : briques,collection,inventaire,pièces,set,minifig,MOC,construction,rebrickable,afol

> ⚠️ N'utilise pas « LEGO » dans le **nom** ni dans les **mots-clés** : Apple et Google refusent les marques
> de tiers à ces endroits. La mention dans la description (avec l'avertissement ci-dessus) est acceptée.

**Catégorie** : Style de vie (secondaire : Divertissement) · **Âge** : 4+ / PEGI 3

**Captures d'écran** : iPhone 6,9" (1320 × 2868) et Android téléphone. Montre dans l'ordre :
1. l'écran « Construire » avec des % ; 2. une fiche set avec « Avec tes pièces » ; 3. la vérification ;
4. la collection ; 5. le paywall n'est **pas** nécessaire.

## 7. Confidentialité (questionnaires des stores)

- **Données collectées par Briqo** : aucune (tout est stocké sur le téléphone).
- **RevenueCat** : historique d'achats + identifiant anonyme de l'app → à déclarer comme
  *Achats* / *Identifiants*, « non lié à l'identité », « non utilisé pour le suivi ».
- **Politique de confidentialité** : obligatoire. Un modèle est dans `CONFIDENTIALITE.md` ; publie-le sur une page web
  et mets son adresse dans `EXPO_PUBLIC_PRIVACY_URL` et dans les fiches store.

## 8. Notes pour la review Apple

> L'app fonctionne sans compte. Pour tester : onglet Explorer → cherche « 60337 » → « Je l'ai », puis ouvre un autre set
> (ex. « 60509 ») pour voir le % constructible. Les fonctions Pro sont accessibles via Réglages → « Passe à Briqo Pro »
> (compte Sandbox). Le bouton « Restaurer » est présent sur le paywall et dans les Réglages.

## Checklist avant d'envoyer

- [ ] Identifiant de l'app personnalisé dans `app.json`
- [ ] Variables EAS créées (Rebrickable, RevenueCat, confidentialité, support)
- [ ] Produits créés dans les stores **et** attachés à l'entitlement `premium` dans RevenueCat
- [ ] Achat + restauration testés en Sandbox
- [ ] Politique de confidentialité en ligne
- [ ] Captures d'écran et textes de la fiche
- [ ] Contrats « Applications payantes » signés dans App Store Connect (sinon les produits restent invisibles)
