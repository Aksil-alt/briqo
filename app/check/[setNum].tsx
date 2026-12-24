import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { showAlert, shareText } from '../../src/dialog';
import { getSet } from '../../src/api';
import { Button, ColorDot, EmptyState, ProgressBar, Segmented } from '../../src/components';
import { toReadableList, toRebrickableCsv } from '../../src/coverage';
import { getInventory, peekInventory } from '../../src/inventory';
import { FREE, useGate } from '../../src/premium';
import { usePremium } from '../../src/purchases';
import { findKnownSet, useStore } from '../../src/store';
import { fmt, haptic, useTheme } from '../../src/theme';
import { errMsg, toSummary, type InvPart, type SetSummary } from '../../src/types';

type Filter = 'todo' | 'done' | 'all';

/**
 * Mode « Vérification » : on coche les pièces d'un set au fur et à mesure (set d'occasion,
 * set démonté, tri d'un vrac) et on obtient la liste exacte de ce qui manque.
 */
export default function CheckScreen() {
  const { setNum } = useLocalSearchParams<{ setNum: string }>();
  const t = useTheme();
  const [set, setSet] = useState<SetSummary | null>(() => findKnownSet(setNum));
  const [inv, setInv] = useState<InvPart[] | null>(() => peekInventory(setNum));
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('todo');
  const [q, setQ] = useState('');

  const entry = useStore((s) => s.checks[setNum]);
  const checkCount = useStore((s) => Object.keys(s.checks).length);
  const premium = usePremium();
  const gate = useGate();
  // Gratuit : une seule vérification à la fois.
  const locked = !premium && !entry && checkCount >= FREE.activeChecks;
  const { ensureCheck, setFound, resetCheck, removeCheck } = useStore.getState();
  const router = useRouter();

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const s = set ?? toSummary(await getSet(setNum));
        const i = await getInventory(setNum);
        if (!alive || !i) return;
        setSet(s);
        setInv(i);
      } catch (e) {
        if (alive) setError(errMsg(e));
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setNum]);

  const parts = useMemo(() => (inv ? inv.filter((p) => !p.spare) : []), [inv]);
  const total = useMemo(() => parts.reduce((a, p) => a + p.qty, 0), [parts]);

  useEffect(() => {
    if (set && inv && !locked) ensureCheck(set, total);
  }, [set, inv, total, ensureCheck, locked]);

  const found = entry?.found ?? {};
  const foundTotal = parts.reduce((a, p) => a + Math.min(found[p.key] ?? 0, p.qty), 0);
  const ratio = total ? foundTotal / total : 0;

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return parts.filter((p) => {
      const f = found[p.key] ?? 0;
      if (filter === 'todo' && f >= p.qty) return false;
      if (filter === 'done' && f < p.qty) return false;
      if (!needle) return true;
      return (
        p.name.toLowerCase().includes(needle) ||
        p.partNum.toLowerCase().includes(needle) ||
        p.colorName.toLowerCase().includes(needle)
      );
    });
  }, [parts, found, filter, q]);

  const change = (p: InvPart, next: number) => {
    const n = Math.max(0, Math.min(p.qty, next));
    const cur = found[p.key] ?? 0;
    if (n === cur) return;
    setFound(setNum, p.key, n);
    if (n === p.qty) haptic.success();
    else haptic.tap();
  };

  const missing = (): InvPart[] =>
    parts
      .map((p) => ({ ...p, qty: p.qty - Math.min(found[p.key] ?? 0, p.qty) }))
      .filter((p) => p.qty > 0);

  const share = () => {
    if (!set || !gate('export')) return;
    const m = missing();
    if (!m.length) {
      showAlert('Set complet 🎉', 'Toutes les pièces ont été trouvées.');
      return;
    }
    showAlert('Exporter les pièces manquantes', `${fmt(total - foundTotal)} pièces`, [
      { text: 'Liste lisible', onPress: () => shareText(toReadableList(`Manquant — ${set.set_num} ${set.name}`, m)) },
      { text: 'CSV Rebrickable', onPress: () => shareText(toRebrickableCsv(m)) },
      { text: 'Annuler', style: 'cancel' },
    ]);
  };

  const reset = () =>
    showAlert('Cette vérification', 'Que veux-tu faire du décompte de ce set ?', [
      { text: 'Remettre à zéro', style: 'destructive', onPress: () => resetCheck(setNum) },
      {
        text: 'Supprimer la vérification',
        style: 'destructive',
        onPress: () => {
          removeCheck(setNum);
          router.back();
        },
      },
      { text: 'Annuler', style: 'cancel' },
    ]);

  if (locked)
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, justifyContent: 'center', padding: 16 }}>
        <EmptyState
          icon="lock-closed-outline"
          title="Une vérification à la fois"
          text="La version gratuite permet de vérifier un set à la fois. Termine ou supprime ta vérification en cours depuis Collection → Vérifs, ou passe à Briqo Pro."
        />
        <Button label="Découvrir Briqo Pro" icon="sparkles" onPress={() => gate('checks')} />
      </View>
    );
  if (error) return <View style={{ flex: 1, backgroundColor: t.bg }}><EmptyState icon="cloud-offline-outline" title="Impossible de charger" text={error} /></View>;
  if (!inv || !set) return <View style={{ flex: 1, backgroundColor: t.bg, justifyContent: 'center' }}><ActivityIndicator /></View>;

  return (
    <>
      <Stack.Screen
        options={{
          title: set.set_num,
          headerRight: () => (
            <View style={{ flexDirection: 'row', gap: 18, paddingRight: 12 }}>
              <Pressable hitSlop={10} onPress={reset}><Ionicons name="refresh" size={22} color={t.text} /></Pressable>
              <Pressable hitSlop={10} onPress={share}><Ionicons name="share-outline" size={22} color={t.text} /></Pressable>
            </View>
          ),
        }}
      />
      <FlatList
        style={{ backgroundColor: t.bg }}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        data={visible}
        keyExtractor={(p) => p.key}
        keyboardDismissMode="on-drag"
        initialNumToRender={20}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 14 }}>
            <View>
              <Text numberOfLines={1} style={{ color: t.sub, fontSize: 14 }}>{set.name}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                <Text style={{ color: t.text, fontSize: 34, fontWeight: '800' }}>{Math.round(ratio * 100)} %</Text>
                <Text style={{ color: t.sub }}>{fmt(foundTotal)} / {fmt(total)} pièces</Text>
              </View>
              <ProgressBar value={ratio} style={{ height: 8, marginTop: 6 }} />
            </View>
            <Text style={{ color: t.sub, fontSize: 12 }}>
              Touche une pièce pour +1, appui long pour la marquer complète. Les pièces de rechange sont ignorées.
            </Text>
            <View style={[styles.search, { backgroundColor: t.muted }]}>
              <Ionicons name="search" size={16} color={t.sub} />
              <TextInput
                value={q}
                onChangeText={setQ}
                placeholder="Filtrer : nom, couleur, référence"
                placeholderTextColor={t.sub}
                style={{ flex: 1, color: t.text, paddingVertical: 9 }}
                autoCorrect={false}
              />
            </View>
            <Segmented<Filter>
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'todo', label: 'À trouver' },
                { value: 'done', label: 'Trouvées' },
                { value: 'all', label: 'Tout' },
              ]}
            />
          </View>
        }
        ListEmptyComponent={
          filter === 'todo' && !q ? (
            <EmptyState icon="trophy-outline" title="Set complet !" text="Toutes les pièces sont là." />
          ) : (
            <EmptyState icon="file-tray-outline" title="Aucune pièce" />
          )
        }
        renderItem={({ item: p }) => {
          const f = Math.min(found[p.key] ?? 0, p.qty);
          const done = f >= p.qty;
          return (
            <Pressable
              onPress={() => change(p, f + 1)}
              onLongPress={() => change(p, done ? 0 : p.qty)}
              style={({ pressed }) => [
                styles.row,
                { backgroundColor: t.card, borderColor: done ? t.success : t.border, opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <View style={[styles.thumb, { backgroundColor: t.imageBg }]}>
                <Image source={p.img ?? undefined} style={StyleSheet.absoluteFill} contentFit="contain" />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text numberOfLines={2} style={{ color: t.text, fontWeight: '600', fontSize: 14 }}>{p.name}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <ColorDot rgb={p.rgb} />
                  <Text numberOfLines={1} style={{ color: t.sub, fontSize: 12, flexShrink: 1 }}>
                    {p.colorName} · {p.partNum}
                  </Text>
                </View>
              </View>
              <View style={styles.counter}>
                <Pressable hitSlop={8} onPress={() => change(p, f - 1)} disabled={f === 0}>
                  <Ionicons name="remove-circle-outline" size={26} color={f === 0 ? t.border : t.sub} />
                </Pressable>
                <Text style={{ color: done ? t.success : t.text, fontWeight: '800', fontSize: 15, minWidth: 44, textAlign: 'center' }}>
                  {done ? '✓' : `${f}/${p.qty}`}
                </Text>
                <Pressable hitSlop={8} onPress={() => change(p, f + 1)} disabled={done}>
                  <Ionicons name="add-circle" size={26} color={done ? t.border : t.text} />
                </Pressable>
              </View>
            </Pressable>
          );
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 10, paddingHorizontal: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14, borderWidth: 1 },
  thumb: { width: 56, height: 56, borderRadius: 10, overflow: 'hidden' },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 2 },
});
