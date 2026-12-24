import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { showAlert, shareText } from '../../src/dialog';
import { getMinifigs, getSet, getTheme } from '../../src/api';
import {
  Button,
  Card,
  EmptyState,
  PartTile,
  ProgressBar,
  Segmented,
} from '../../src/components';
import { isDemo } from '../../src/demo';
import { coverage, toReadableList, toRebrickableCsv } from '../../src/coverage';
import { useOwnedPool } from '../../src/hooks';
import { FREE, useGate } from '../../src/premium';
import { usePremium } from '../../src/purchases';
import { getInventory, peekInventory } from '../../src/inventory';
import { findKnownSet, useStore } from '../../src/store';
import { fmt, haptic, useTheme } from '../../src/theme';
import { errMsg, toSummary, type InvPart, type RBMinifig, type SetSummary } from '../../src/types';

const PAD = 16;
const GAP = 10;
type Tab = 'parts' | 'missing' | 'minifigs';

export default function SetScreen() {
  const { setNum } = useLocalSearchParams<{ setNum: string }>();
  const t = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();

  const [set, setSet] = useState<SetSummary | null>(() => findKnownSet(setNum));
  const [setErr, setSetErr] = useState<string | null>(null);
  const [themeName, setThemeName] = useState<string | null>(null);
  const [inv, setInv] = useState<InvPart[] | null>(() => peekInventory(setNum));
  const [invErr, setInvErr] = useState<string | null>(null);
  const [minifigs, setMinifigs] = useState<RBMinifig[] | null>(null);
  const [tab, setTab] = useState<Tab>('parts');

  const ownedEntry = useStore((s) => s.owned[setNum]);
  const ownedCount = useStore((s) => Object.keys(s.owned).length);
  const wished = useStore((s) => !!s.wishlist[setNum]);
  const { addOwned, setOwnedQty, toggleWish, pushRecent } = useStore.getState();
  const pool = useOwnedPool(false);
  const gate = useGate();
  const premium = usePremium();

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const s = toSummary(await getSet(setNum));
        if (!alive) return;
        setSet(s);
        pushRecent(s);
        getInventory(setNum)
          .then((i) => alive && setInv(i))
          .catch((e) => alive && setInvErr(errMsg(e)));
        getTheme(s.theme_id)
          .then((th) => alive && setThemeName(th.name))
          .catch(() => {});
      } catch (e) {
        if (alive) setSetErr(errMsg(e));
      }
    })();
    return () => {
      alive = false;
    };
  }, [setNum, pushRecent]);

  useEffect(() => {
    if (tab === 'minifigs' && minifigs === null) {
      getMinifigs(setNum).then(setMinifigs).catch(() => setMinifigs([]));
    }
  }, [tab, minifigs, setNum]);

  useEffect(() => {
    if (ownedEntry && tab === 'missing') setTab('parts');
  }, [ownedEntry, tab]);

  const parts = useMemo(() => (inv ? inv.filter((p) => !p.spare) : null), [inv]);
  const cov = useMemo(
    () => (inv && pool.pool && ownedCount > 0 ? coverage(inv, pool.pool, false) : null),
    [inv, pool.pool, ownedCount]
  );

  const cols = Math.max(4, Math.floor((width - PAD * 2 + GAP) / (90 + GAP)));
  const tileW = (width - PAD * 2 - GAP * (cols - 1)) / cols;

  if (!set) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, justifyContent: 'center' }}>
        {setErr ? <EmptyState icon="alert-circle-outline" title="Set introuvable" text={setErr} /> : <ActivityIndicator />}
      </View>
    );
  }

  const shareMissing = () => {
    if (!cov || !gate('export')) return;
    const title = `Pièces manquantes pour ${set.set_num} ${set.name}`;
    showAlert('Exporter les pièces manquantes', undefined, [
      { text: 'Liste lisible', onPress: () => shareText(toReadableList(title, cov.missing)) },
      { text: 'CSV Rebrickable', onPress: () => shareText(toRebrickableCsv(cov.missing)) },
      { text: 'Annuler', style: 'cancel' },
    ]);
  };

  const header = (
    <View style={{ paddingBottom: 12 }}>
      <View style={[styles.hero, { backgroundColor: t.imageBg }]}>
        <Image source={set.set_img_url ?? undefined} style={StyleSheet.absoluteFill} contentFit="contain" transition={200} />
      </View>

      <Text style={{ color: t.text, fontSize: 26, fontWeight: '800', marginTop: 16, letterSpacing: -0.3 }}>{set.name}</Text>
      <View style={styles.pills}>
        {[set.set_num, String(set.year), themeName, `${fmt(set.num_parts)} pièces`]
          .filter(Boolean)
          .map((label) => (
            <View key={label} style={[styles.pill, { backgroundColor: t.muted }]}>
              <Text style={{ color: t.text, fontSize: 12, fontWeight: '600' }}>{label}</Text>
            </View>
          ))}
      </View>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
        {ownedEntry ? (
          <View style={[styles.stepper, { backgroundColor: t.muted }]}>
            <Pressable hitSlop={8} onPress={() => { haptic.tap(); setOwnedQty(setNum, ownedEntry.qty - 1); }}>
              <Ionicons name={ownedEntry.qty === 1 ? 'trash-outline' : 'remove'} size={20} color={t.text} />
            </Pressable>
            <Text style={{ color: t.text, fontWeight: '700' }}>Possédé ×{ownedEntry.qty}</Text>
            <Pressable hitSlop={8} onPress={() => { haptic.tap(); setOwnedQty(setNum, ownedEntry.qty + 1); }}>
              <Ionicons name="add" size={20} color={t.text} />
            </Pressable>
          </View>
        ) : (
          <Button
            label="Je l'ai"
            icon="add-circle"
            style={{ flex: 1 }}
            onPress={() => {
              if (!premium && ownedCount >= FREE.ownedSets && !gate('collection')) return;
              addOwned(set);
              haptic.success();
            }}
          />
        )}
        {!ownedEntry ? (
          <Button
            label={wished ? 'Souhaité' : 'Souhait'}
            icon={wished ? 'heart' : 'heart-outline'}
            variant="secondary"
            style={{ flex: 1 }}
            onPress={() => toggleWish(set)}
          />
        ) : null}
      </View>

      <Button
        label="Vérifier les pièces de ce set"
        icon="checkbox-outline"
        variant="secondary"
        style={{ marginTop: 10 }}
        onPress={() => router.push(`/check/${setNum}`)}
      />

      {!ownedEntry ? (
        <Card style={{ marginTop: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Ionicons name="construct" size={18} color={t.text} />
            <Text style={{ color: t.text, fontWeight: '700', fontSize: 16 }}>Avec tes pièces</Text>
          </View>
          {ownedCount === 0 ? (
            <Text style={{ color: t.sub, lineHeight: 20 }}>
              Ajoute les sets que tu possèdes : Briqo calculera quel pourcentage de celui-ci tu peux déjà monter.
            </Text>
          ) : !cov ? (
            <Text style={{ color: t.sub }}>
              Analyse de tes {ownedCount} sets… {pool.loading ? `${pool.done}/${pool.total}` : ''}
            </Text>
          ) : (
            <>
              <Text style={{ color: t.text, fontSize: 30, fontWeight: '800' }}>{Math.round(cov.ratio * 100)} %</Text>
              <ProgressBar value={cov.ratio} style={{ marginVertical: 8 }} />
              <Text style={{ color: t.sub }}>
                {fmt(cov.have)} pièces sur {fmt(cov.total)} sont déjà dans ta collection
                {cov.missing.length ? ` · ${fmt(cov.total - cov.have)} à trouver` : ' — tu peux le monter !'}
              </Text>
              {cov.missing.length ? (
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                  <Button label="Voir" icon="eye-outline" variant="secondary" style={{ flex: 1 }} onPress={() => setTab('missing')} />
                  <Button label="Exporter" icon={premium ? 'share-outline' : 'lock-closed'} variant="secondary" style={{ flex: 1 }} onPress={shareMissing} />
                </View>
              ) : null}
            </>
          )}
        </Card>
      ) : null}

      {isDemo(setNum) ? null : (
        <Pressable onPress={() => WebBrowser.openBrowserAsync(`https://rebrickable.com/sets/${setNum}/`)} style={styles.link}>
          <Text style={{ color: t.sub, fontSize: 13 }}>Voir sur Rebrickable (MOCs, instructions)</Text>
          <Ionicons name="open-outline" size={14} color={t.sub} />
        </Pressable>
      )}

      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'parts', label: parts ? `Pièces (${parts.length})` : 'Pièces' },
          ...(cov && cov.missing.length && !ownedEntry
            ? [{ value: 'missing' as Tab, label: `Manquantes (${cov.missing.length})` }]
            : []),
          { value: 'minifigs', label: 'Minifigs' },
        ]}
      />
    </View>
  );

  const data: InvPart[] =
    tab === 'parts'
      ? parts ?? []
      : tab === 'missing'
        ? cov?.missing ?? []
        : (minifigs ?? []).map((m) => ({
            key: m.set_num,
            partNum: m.set_num,
            name: m.set_name,
            img: m.set_img_url,
            colorId: 0,
            colorName: m.set_name,
            rgb: 'FFFFFF',
            qty: m.quantity,
            spare: false,
          }));

  const loadingList = (tab === 'parts' && !inv && !invErr) || (tab === 'minifigs' && minifigs === null);

  return (
    <>
      <Stack.Screen options={{ title: set.set_num }} />
      <FlatList
        style={{ backgroundColor: t.bg }}
        contentContainerStyle={{ padding: PAD, paddingBottom: 40 }}
        data={data}
        key={`c-${cols}`}
        numColumns={cols}
        columnWrapperStyle={{ gap: GAP }}
        ItemSeparatorComponent={() => <View style={{ height: GAP }} />}
        keyExtractor={(p) => p.key}
        ListHeaderComponent={header}
        initialNumToRender={24}
        renderItem={({ item }) => <PartTile part={item} width={tileW} />}
        ListEmptyComponent={
          loadingList ? (
            <ActivityIndicator style={{ marginTop: 24 }} />
          ) : invErr && tab === 'parts' ? (
            <EmptyState icon="cloud-offline-outline" title="Inventaire indisponible" text={invErr} />
          ) : (
            <EmptyState icon="file-tray-outline" title="Rien à afficher" />
          )
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  hero: { width: '100%', aspectRatio: 4 / 3, borderRadius: 18, overflow: 'hidden' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  pill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  stepper: { flex: 1, height: 46, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14 },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 16 },
});
