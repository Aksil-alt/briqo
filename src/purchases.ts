import { Linking, Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';
import { create } from 'zustand';
import { useStore } from './store';

/**
 * Abonnements via RevenueCat.
 * - Identifiant d'entitlement à créer dans RevenueCat : « premium ».
 * - Clés publiques : EXPO_PUBLIC_RC_IOS_KEY / EXPO_PUBLIC_RC_ANDROID_KEY (fichier .env ou variables EAS).
 * Sans clé (aperçu web, Expo Go), l'app passe en MODE DÉMO : prix fictifs, achat simulé.
 */
export const ENTITLEMENT = 'premium';

const RC_KEY =
  Platform.select({
    ios: process.env.EXPO_PUBLIC_RC_IOS_KEY,
    android: process.env.EXPO_PUBLIC_RC_ANDROID_KEY,
  }) ?? '';

export const DEMO_MODE = !RC_KEY || Platform.OS === 'web';

export type PlanKind = 'annual' | 'monthly' | 'lifetime' | 'other';
export type Plan = {
  id: string;
  kind: PlanKind;
  title: string;
  price: string;
  priceNumber: number;
  /** équivalent mensuel affiché pour l'annuel */
  perMonth?: string;
  /** ex. « 7 jours gratuits » */
  trial?: string;
  pkg?: PurchasesPackage;
};

type RCState = { isPremium: boolean; managementURL: string | null; ready: boolean };
const useRC = create<RCState>(() => ({ isPremium: false, managementURL: null, ready: DEMO_MODE }));

const applyInfo = (info: CustomerInfo) =>
  useRC.setState({
    isPremium: !!info.entitlements.active[ENTITLEMENT],
    managementURL: info.managementURL,
    ready: true,
  });

let configured = false;
export function initPurchases() {
  if (DEMO_MODE || configured) return;
  configured = true;
  Purchases.configure({ apiKey: RC_KEY });
  Purchases.addCustomerInfoUpdateListener(applyInfo);
  Purchases.getCustomerInfo()
    .then(applyInfo)
    .catch(() => useRC.setState({ ready: true }));
}

export function usePremium() {
  const real = useRC((s) => s.isPremium);
  const demo = useStore((s) => s.demoPremium);
  return DEMO_MODE ? demo : real;
}

export function isPremiumNow() {
  return DEMO_MODE ? useStore.getState().demoPremium : useRC.getState().isPremium;
}

function money(value: number, currency: string) {
  try {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

const UNIT: Record<string, [string, string]> = {
  DAY: ['jour', 'jours'],
  WEEK: ['semaine', 'semaines'],
  MONTH: ['mois', 'mois'],
  YEAR: ['an', 'ans'],
};

function toPlan(pkg: PurchasesPackage): Plan {
  const p = pkg.product;
  const kind: PlanKind =
    pkg.packageType === 'ANNUAL'
      ? 'annual'
      : pkg.packageType === 'MONTHLY'
        ? 'monthly'
        : pkg.packageType === 'LIFETIME'
          ? 'lifetime'
          : 'other';
  const intro = p.introPrice;
  const trial =
    intro && intro.price === 0
      ? `${intro.periodNumberOfUnits} ${UNIT[intro.periodUnit]?.[intro.periodNumberOfUnits > 1 ? 1 : 0] ?? ''} gratuit${intro.periodNumberOfUnits > 1 ? 's' : ''}`
      : undefined;
  return {
    id: pkg.identifier,
    kind,
    title: kind === 'annual' ? 'Annuel' : kind === 'monthly' ? 'Mensuel' : kind === 'lifetime' ? 'À vie' : p.title,
    price: p.priceString,
    priceNumber: p.price,
    perMonth: kind === 'annual' ? money(p.price / 12, p.currencyCode) : undefined,
    trial,
    pkg,
  };
}

const DEMO_PLANS: Plan[] = [
  { id: 'demo_annual', kind: 'annual', title: 'Annuel', price: '29,99 €', priceNumber: 29.99, perMonth: '2,50 €', trial: '7 jours gratuits' },
  { id: 'demo_monthly', kind: 'monthly', title: 'Mensuel', price: '3,99 €', priceNumber: 3.99 },
  { id: 'demo_lifetime', kind: 'lifetime', title: 'À vie', price: '59,99 €', priceNumber: 59.99 },
];

const ORDER: Record<PlanKind, number> = { annual: 0, monthly: 1, lifetime: 2, other: 3 };

export async function getPlans(): Promise<Plan[]> {
  if (DEMO_MODE) return DEMO_PLANS;
  const offerings = await Purchases.getOfferings();
  const pkgs = offerings.current?.availablePackages ?? [];
  return pkgs.map(toPlan).sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
}

/** Retourne true si l'utilisateur est premium après l'achat, false s'il a annulé. */
export async function purchase(plan: Plan): Promise<boolean> {
  if (DEMO_MODE || !plan.pkg) {
    useStore.getState().setDemoPremium(true);
    return true;
  }
  try {
    const { customerInfo } = await Purchases.purchasePackage(plan.pkg);
    applyInfo(customerInfo);
    return !!customerInfo.entitlements.active[ENTITLEMENT];
  } catch (e) {
    if ((e as { userCancelled?: boolean }).userCancelled) return false;
    throw e;
  }
}

export async function restore(): Promise<boolean> {
  if (DEMO_MODE) return useStore.getState().demoPremium;
  const info = await Purchases.restorePurchases();
  applyInfo(info);
  return !!info.entitlements.active[ENTITLEMENT];
}

export async function manageSubscription() {
  if (DEMO_MODE) {
    useStore.getState().setDemoPremium(false);
    return;
  }
  const url =
    useRC.getState().managementURL ??
    (Platform.OS === 'ios'
      ? 'https://apps.apple.com/account/subscriptions'
      : 'https://play.google.com/store/account/subscriptions');
  await Linking.openURL(url);
}

/** Pourcentage d'économie de l'annuel par rapport à 12 mois. */
export function annualSavings(plans: Plan[]) {
  const a = plans.find((p) => p.kind === 'annual');
  const m = plans.find((p) => p.kind === 'monthly');
  if (!a || !m || !m.priceNumber) return null;
  const pct = Math.round((1 - a.priceNumber / (m.priceNumber * 12)) * 100);
  return pct > 0 ? pct : null;
}
