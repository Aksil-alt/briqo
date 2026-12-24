import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showAlert } from '../../src/dialog';
import { testApiKey } from '../../src/api';
import { Button, Card, ScreenTitle } from '../../src/components';
import { cachedInventoryCount, clearInventories } from '../../src/inventory';
import { DEMO_MODE, manageSubscription, restore, usePremium } from '../../src/purchases';
import { useStore } from '../../src/store';
import { useTheme } from '../../src/theme';
import { errMsg } from '../../src/types';

const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL || '';
const SUPPORT_EMAIL = process.env.EXPO_PUBLIC_SUPPORT_EMAIL || '';
const BUILT_IN_KEY = !!process.env.EXPO_PUBLIC_REBRICKABLE_KEY;

export default function SettingsScreen() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const premium = usePremium();
  const apiKey = useStore((s) => s.apiKey);
  const setApiKey = useStore((s) => s.setApiKey);
  const setOnboarded = useStore((s) => s.setOnboarded);
  const [draft, setDraft] = useState(apiKey);
  const [status, setStatus] = useState<'idle' | 'testing' | 'ok' | 'bad'>('idle');
  const [cached, setCached] = useState<number | null>(null);
  const [advanced, setAdvanced] = useState(!BUILT_IN_KEY && !apiKey);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    cachedInventoryCount().then(setCached);
  }, []);

  const save = async () => {
    setStatus('testing');
    const ok = await testApiKey(draft).catch(() => false);
    setStatus(ok ? 'ok' : 'bad');
    if (ok) setApiKey(draft.trim());
  };

  const doRestore = async () => {
    setRestoring(true);
    try {
      const ok = await restore();
      showAlert(ok ? 'Achats restaurés' : 'Aucun achat trouvé', ok ? 'Briqo Pro est actif.' : "Aucun abonnement actif n'est associé à ce compte.");
    } catch (e) {
      showAlert('Restauration impossible', errMsg(e));
    } finally {
      setRestoring(false);
    }
  };

  const label = { idle: '', testing: 'Vérification…', ok: '✓ Clé valide et enregistrée', bad: '✗ Clé refusée, vérifie-la' }[status];

  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 40, gap: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenTitle title="Réglages" />

      {premium ? (
        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name="sparkles" size={20} color={t.accent} />
            <Text style={{ color: t.text, fontWeight: '800', fontSize: 17 }}>Briqo Pro est actif</Text>
          </View>
          <Text style={{ color: t.sub }}>Merci de soutenir Briqo ! Toutes les fonctions sont débloquées.</Text>
          <Button
            label={DEMO_MODE ? 'Désactiver (mode démo)' : "Gérer l'abonnement"}
            variant="secondary"
            onPress={() => manageSubscription()}
          />
        </Card>
      ) : (
        <Pressable onPress={() => router.push('/paywall')}>
          <LinearGradient colors={['#3A2C00', '#141210']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 18, padding: 18, gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="sparkles" size={18} color="#FFC629" />
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 18 }}>Passe à Briqo Pro</Text>
            </View>
            <Text style={{ color: 'rgba(255,255,255,0.7)', lineHeight: 20 }}>
              « Que construire ? », collection illimitée, vérifications illimitées et export des pièces manquantes.
            </Text>
            <Text style={{ color: '#FFC629', fontWeight: '700', marginTop: 4 }}>Voir les offres →</Text>
          </LinearGradient>
        </Pressable>
      )}

      <Card style={{ gap: 4, paddingVertical: 6 }}>
        <Row icon="refresh" label={restoring ? 'Restauration…' : 'Restaurer mes achats'} onPress={doRestore} />
        <Row icon="play-circle-outline" label="Revoir la présentation" onPress={() => { setOnboarded(false); router.replace('/onboarding'); }} />
        {PRIVACY_URL ? <Row icon="shield-checkmark-outline" label="Confidentialité" onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL)} /> : null}
        {SUPPORT_EMAIL ? <Row icon="mail-outline" label="Contacter le support" onPress={() => WebBrowser.openBrowserAsync(`mailto:${SUPPORT_EMAIL}`)} /> : null}
      </Card>

      <Card style={{ gap: 10 }}>
        <Text style={{ color: t.text, fontWeight: '700', fontSize: 16 }}>Hors-ligne</Text>
        <Text style={{ color: t.sub }}>
          {cached === null ? '…' : `${cached} inventaire${cached > 1 ? 's' : ''} de set enregistré${cached > 1 ? 's' : ''} sur l'appareil.`}
        </Text>
        <Button
          label="Vider le cache"
          variant="secondary"
          icon="trash-outline"
          onPress={() =>
            showAlert('Vider le cache ?', 'Ta collection est conservée, seuls les inventaires seront retéléchargés.', [
              { text: 'Annuler', style: 'cancel' },
              { text: 'Vider', style: 'destructive', onPress: () => clearInventories().then(() => setCached(0)) },
            ])
          }
        />
      </Card>

      <Pressable onPress={() => setAdvanced(!advanced)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
        <Ionicons name={advanced ? 'chevron-down' : 'chevron-forward'} size={16} color={t.sub} />
        <Text style={{ color: t.sub, fontWeight: '600' }}>Avancé</Text>
      </Pressable>

      {advanced ? (
        <Card style={{ gap: 10 }}>
          <Text style={{ color: t.text, fontWeight: '700', fontSize: 16 }}>Clé API Rebrickable personnelle</Text>
          <Text style={{ color: t.sub, lineHeight: 20 }}>
            {BUILT_IN_KEY
              ? "Facultatif : Briqo fonctionne déjà sans. Utilise ta propre clé si tu veux."
              : 'Crée un compte gratuit sur rebrickable.com, puis Settings → API → « Generate new API key ».'}
          </Text>
          <TextInput
            value={draft}
            onChangeText={(v) => {
              setDraft(v);
              setStatus('idle');
            }}
            placeholder="Colle ta clé ici"
            placeholderTextColor={t.sub}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
            style={{ backgroundColor: t.muted, color: t.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 15 }}
          />
          {label ? <Text style={{ color: status === 'bad' ? t.danger : status === 'ok' ? t.success : t.sub }}>{label}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Enregistrer" style={{ flex: 1 }} disabled={!draft.trim()} loading={status === 'testing'} onPress={save} />
            <Button label="Obtenir une clé" variant="secondary" style={{ flex: 1 }} onPress={() => WebBrowser.openBrowserAsync('https://rebrickable.com/api/')} />
          </View>
        </Card>
      ) : null}

      <Text style={{ color: t.sub, fontSize: 12, textAlign: 'center', lineHeight: 18 }}>
        Briqo {Constants.expoConfig?.version ?? ''} · Données de sets et de pièces fournies par Rebrickable.com.{'\n'}
        Briqo n'est ni affilié ni approuvé par le groupe LEGO. LEGO® est une marque du groupe LEGO.
      </Text>
    </ScrollView>
  );
}

function Row({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, opacity: pressed ? 0.6 : 1 })}>
      <Ionicons name={icon} size={20} color={t.text} />
      <Text style={{ color: t.text, fontSize: 15, flex: 1 }}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={t.sub} />
    </Pressable>
  );
}
