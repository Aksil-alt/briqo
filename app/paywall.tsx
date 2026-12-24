import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showAlert } from '../src/dialog';
import { BrickStack } from '../src/illustrations';
import { FEATURE_PITCH, type Feature } from '../src/premium';
import { DEMO_MODE, annualSavings, getPlans, purchase, restore, type Plan } from '../src/purchases';
import { haptic } from '../src/theme';
import { errMsg } from '../src/types';

/** Le paywall est toujours sombre et doré, quel que soit le thème du téléphone. */
const C = {
  bg: '#0B0B0D',
  glow: '#3A2C00',
  text: '#FFFFFF',
  sub: 'rgba(255,255,255,0.62)',
  faint: 'rgba(255,255,255,0.38)',
  card: 'rgba(255,255,255,0.06)',
  cardOn: 'rgba(255,198,41,0.10)',
  border: 'rgba(255,255,255,0.12)',
  gold: '#FFC629',
  ink: '#1E1700',
};

const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL || 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
/** À renseigner avant publication (obligatoire pour Apple et Google). */
const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL || '';

const FEATURES: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; text: string }[] = [
  { icon: 'construct', title: 'Que construire ?', text: 'Classe tous tes sets souhaités selon les pièces que tu as déjà.' },
  { icon: 'infinite', title: 'Collection illimitée', text: 'Ajoute autant de sets que tu veux, disponibles hors-ligne.' },
  { icon: 'checkbox', title: 'Vérifications illimitées', text: "Contrôle tous tes sets d'occasion en parallèle." },
  { icon: 'share', title: 'Export des manquantes', text: 'Liste lisible ou CSV prêt pour Rebrickable.' },
  { icon: 'color-palette', title: 'Mode MOC', text: 'Ignore les couleurs pour tes créations perso.' },
];

const PERIOD: Record<Plan['kind'], string> = { annual: '/an', monthly: '/mois', lifetime: '', other: '' };

export default function Paywall() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { feature, from } = useLocalSearchParams<{ feature?: Feature; from?: string }>();
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);

  const load = useCallback(() => {
    setError(null);
    getPlans()
      .then((p) => {
        setPlans(p);
        setSelected((cur) => cur ?? (p.find((x) => x.kind === 'annual') ?? p[0])?.id ?? null);
      })
      .catch((e) => setError(errMsg(e)));
  }, []);

  useEffect(load, [load]);

  const close = () => {
    if (from === 'onboarding' || !router.canGoBack()) router.replace('/');
    else router.back();
  };

  const plan = plans?.find((p) => p.id === selected) ?? null;
  const savings = plans ? annualSavings(plans) : null;

  const buy = async () => {
    if (!plan) return;
    setBusy('buy');
    try {
      const ok = await purchase(plan);
      if (ok) {
        haptic.success();
        showAlert('Bienvenue dans Briqo Pro 🎉', 'Toutes les fonctions sont débloquées.');
        close();
      }
    } catch (e) {
      showAlert('Achat impossible', errMsg(e));
    } finally {
      setBusy(null);
    }
  };

  const doRestore = async () => {
    setBusy('restore');
    try {
      const ok = await restore();
      showAlert(ok ? 'Achats restaurés' : 'Aucun achat trouvé', ok ? 'Briqo Pro est actif.' : "Aucun abonnement actif n'est associé à ce compte.");
      if (ok) close();
    } catch (e) {
      showAlert('Restauration impossible', errMsg(e));
    } finally {
      setBusy(null);
    }
  };

  const cta = !plan ? 'Continuer' : plan.trial ? "Commencer l'essai gratuit" : plan.kind === 'lifetime' ? 'Acheter Briqo Pro' : "S'abonner";
  const fine = !plan
    ? ''
    : plan.kind === 'lifetime'
      ? 'Paiement unique, à vie. Pas de renouvellement.'
      : `${plan.trial ? `${plan.trial}, puis ` : ''}${plan.price}${PERIOD[plan.kind]}. Renouvellement automatique, annulable à tout moment dans les réglages de ton compte.`;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <LinearGradient colors={[C.glow, C.bg]} locations={[0, 0.55]} style={StyleSheet.absoluteFill} />

      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 22, paddingBottom: 24 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          {DEMO_MODE ? (
            <View style={styles.demo}>
              <Text style={{ color: C.sub, fontSize: 11, fontWeight: '700' }}>MODE DÉMO · aucun paiement réel</Text>
            </View>
          ) : (
            <View />
          )}
          <Pressable hitSlop={14} onPress={close} style={styles.close} accessibilityLabel="Fermer">
            <Ionicons name="close" size={20} color={C.sub} />
          </Pressable>
        </View>

        <View style={{ alignItems: 'center', marginTop: 4 }}>
          <BrickStack scale={0.85} />
          <View style={styles.proPill}>
            <Text style={{ color: C.ink, fontWeight: '900', fontSize: 12, letterSpacing: 1.5 }}>PRO</Text>
          </View>
        </View>

        <Text style={styles.title}>Briqo Pro</Text>
        <Text style={styles.subtitle}>Tire le meilleur de chaque brique que tu possèdes.</Text>

        {feature && FEATURE_PITCH[feature] ? (
          <View style={styles.pitch}>
            <Ionicons name="lock-closed" size={14} color={C.gold} />
            <Text style={{ color: C.text, fontSize: 13, flex: 1 }}>{FEATURE_PITCH[feature]}</Text>
          </View>
        ) : null}

        <View style={{ gap: 14, marginTop: 22 }}>
          {FEATURES.map((f) => (
            <View key={f.title} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
              <View style={styles.featIcon}>
                <Ionicons name={f.icon} size={18} color={C.gold} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.text, fontWeight: '700', fontSize: 15 }}>{f.title}</Text>
                <Text style={{ color: C.sub, fontSize: 13, marginTop: 1 }}>{f.text}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={{ gap: 10, marginTop: 26 }}>
          {error ? (
            <Pressable onPress={load} style={[styles.plan, { justifyContent: 'center' }]}>
              <Text style={{ color: C.sub }}>Offres indisponibles. Toucher pour réessayer.</Text>
            </Pressable>
          ) : !plans ? (
            <ActivityIndicator color={C.gold} style={{ marginVertical: 30 }} />
          ) : (
            plans.map((p) => {
              const on = p.id === selected;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => {
                    haptic.tap();
                    setSelected(p.id);
                  }}
                  style={[styles.plan, on && { borderColor: C.gold, backgroundColor: C.cardOn }]}
                >
                  <View style={[styles.radio, on && { borderColor: C.gold }]}>
                    {on ? <View style={styles.radioDot} /> : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={{ color: C.text, fontWeight: '700', fontSize: 16 }}>{p.title}</Text>
                      {p.kind === 'annual' && savings ? (
                        <View style={styles.save}>
                          <Text style={{ color: C.ink, fontWeight: '800', fontSize: 11 }}>-{savings} %</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={{ color: C.sub, fontSize: 13, marginTop: 2 }}>
                      {p.trial ? `${p.trial} · ` : ''}
                      {p.perMonth ? `soit ${p.perMonth}/mois` : p.kind === 'lifetime' ? 'Paiement unique' : 'Sans engagement'}
                    </Text>
                  </View>
                  <Text style={{ color: C.text, fontWeight: '800', fontSize: 16 }}>
                    {p.price}
                    <Text style={{ color: C.sub, fontWeight: '500', fontSize: 13 }}>{PERIOD[p.kind]}</Text>
                  </Text>
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>

      <View style={{ paddingHorizontal: 22, paddingBottom: insets.bottom + 10, paddingTop: 10, gap: 10 }}>
        <Pressable
          disabled={!plan || !!busy}
          onPress={buy}
          style={({ pressed }) => [styles.cta, { opacity: !plan ? 0.5 : pressed ? 0.85 : 1 }]}
        >
          {busy === 'buy' ? <ActivityIndicator color={C.ink} /> : <Text style={styles.ctaText}>{cta}</Text>}
        </Pressable>
        <Text style={{ color: C.faint, fontSize: 11, textAlign: 'center', lineHeight: 15 }}>{fine}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 18 }}>
          <Pressable onPress={doRestore} disabled={!!busy}>
            <Text style={styles.link}>{busy === 'restore' ? 'Restauration…' : 'Restaurer'}</Text>
          </Pressable>
          <Pressable onPress={() => WebBrowser.openBrowserAsync(TERMS_URL)}>
            <Text style={styles.link}>Conditions</Text>
          </Pressable>
          {PRIVACY_URL ? (
            <Pressable onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL)}>
              <Text style={styles.link}>Confidentialité</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  close: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  demo: { backgroundColor: C.card, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  proPill: { position: 'absolute', bottom: 6, right: '26%', backgroundColor: C.gold, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, transform: [{ rotate: '-8deg' }] },
  title: { color: C.text, fontSize: 36, fontWeight: '900', letterSpacing: -0.8, textAlign: 'center', marginTop: 14 },
  subtitle: { color: C.sub, fontSize: 16, textAlign: 'center', marginTop: 6, lineHeight: 22 },
  pitch: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, padding: 12, borderRadius: 12, backgroundColor: C.cardOn, borderWidth: 1, borderColor: 'rgba(255,198,41,0.3)' },
  featIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(255,198,41,0.12)', alignItems: 'center', justifyContent: 'center' },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.card },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: C.faint, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: C.gold },
  save: { backgroundColor: C.gold, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  cta: { height: 56, borderRadius: 16, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  ctaText: { color: C.ink, fontWeight: '800', fontSize: 17 },
  link: { color: C.sub, fontSize: 12, fontWeight: '600', textDecorationLine: 'underline' },
});
