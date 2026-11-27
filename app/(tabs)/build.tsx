import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, EmptyState, ProgressBar, ScreenTitle, Stat } from '../../src/components';
import { coverage, poolStats } from '../../src/coverage';
import { useOwnedPool } from '../../src/hooks';
import { useGate } from '../../src/premium';
import { usePremium } from '../../src/purchases';
import { Ionicons } from '@expo/vector-icons';
import { getInventory } from '../../src/inventory';
import { useStore } from '../../src/store';
import { fmt, useTheme } from '../../src/theme';
import { errMsg, type InvPart, type SetSummary } from '../../src/types';

/**
 * « Que puis-je construire ? » : classe les sets souhaités / consultés selon
 * le pourcentage de pièces déjà présentes dans les sets possédés.
 */
export default function BuildScreen() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const owned = useStore((s) => s.owned);
  const wishlist = useStore((s) => s.wishlist);
  const recent = useStore((s) => s.recent);
  const [ignoreColor, setIgnoreColor] = useState(false);
  const premium = usePremium();
  const gate = useGate();
  const pool = useOwnedPool(ignoreColor && premium);
  const [invs, setInvs] = useState<Record<string, InvPart[]>>({});
  const [analyzing, setAnalyzing] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const candidates: SetSummary[] = useMemo(() => {
    const seen = new Set<string>();
    const out: SetSummary[] = [];
    for (const s of [...Object.values(wishlist).map((w) => w.set), ...recent]) {
      if (owned[s.set_num] || seen.has(s.set_num)) continue;
      seen.add(s.set_num);
      out.push(s);
    }
    return out;
  }, [wishlist, recent, owned]);

  // Charge ce qui est déjà en cache (sans réseau).
  useEffect(() => {
    let alive = true;
    (async () => {
      const next: Record<string, InvPart[]> = {};
      for (const c of candidates) {
        const inv = await getInventory(c.set_num, { fetch: false });
        if (inv) next[c.set_num] = inv;
      }
      if (alive) setInvs(next);
    })();
    return () => {
      alive = false;
    };
  }, [candidates]);

  const pending = candidates.filter((c) => !invs[c.set_num]);

  const analyze = async () => {
    setError(null);
    setAnalyzing({ done: 0, total: pending.length });
    let done = 0;
    for (const c of pending) {
      try {
        const inv = await getInventory(c.set_num);
        if (inv) setInvs((prev) => ({ ...prev, [c.set_num]: inv }));
      } catch (e) {
        setError(errMsg(e));
        break;
      }
      done++;
      setAnalyzing({ done, total: pending.length });
    }
    setAnalyzing(null);
  };

  const ranked = useMemo(() => {
    if (!pool.pool) return [];
    return candidates
      .filter((c) => invs[c.set_num])
      .map((c) => ({ set: c, cov: coverage(invs[c.set_num], pool.pool!, ignoreColor && premium), wished: !!wishlist[c.set_num] }))
      .sort((a, b) => b.cov.ratio - a.cov.ratio);
  }, [candidates, invs, pool.pool, ignoreColor, premium, wishlist]);

  const stats = pool.pool ? poolStats(pool.pool) : null;
  const ownedCount = Object.keys(owned).length;

  if (ownedCount === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 12, paddingHorizontal: 16 }}>
        <ScreenTitle title="Construire" />
        <EmptyState
          icon="construct-outline"
          title="Que peux-tu construire ?"
          text="Ajoute les sets que tu possèdes. Briqo additionne toutes leurs pièces et te dit quels autres sets tu peux monter avec."
          action={{ label: 'Ajouter mes sets', onPress: () => router.push('/') }}
        />
      </View>
    );
  }

  return (
    <FlatList
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 32 }}
      data={ranked}
      keyExtractor={(r) => r.set.set_num}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      ListHeaderComponent={
        <View style={{ gap: 14, marginBottom: 16 }}>
          <ScreenTitle title="Construire" subtitle={`Avec les pièces de tes ${ownedCount} set${ownedCount > 1 ? 's' : ''}`} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Stat value={stats ? fmt(stats.pieces) : '…'} label="pièces en stock" />
            <Stat value={stats ? fmt(stats.kinds) : '…'} label={ignoreColor ? 'moules' : 'références'} />
          </View>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontWeight: '600' }}>Ignorer les couleurs</Text>
              <Text style={{ color: t.sub, fontSize: 12 }}>Idéal pour un MOC ou une version alternative.</Text>
            </View>
            <Switch
              value={ignoreColor && premium}
              onValueChange={(v) => {
                if (v && !gate('colors')) return;
                setIgnoreColor(v);
              }}
              trackColor={{ true: t.accent }}
            />
          </Card>
          {pool.loading ? (
            <Text style={{ color: t.sub }}>Lecture de ta collection… {pool.done}/{pool.total}</Text>
          ) : null}
          {pending.length > 0 ? (
            <Button
              label={analyzing ? `Analyse… ${analyzing.done}/${analyzing.total}` : `Analyser ${pending.length} set${pending.length > 1 ? 's' : ''} (souhaits + récents)`}
              icon="flash"
              loading={false}
              disabled={!!analyzing}
              onPress={analyze}
            />
          ) : null}
          {error || pool.error ? <Text style={{ color: t.danger }}>{error ?? pool.error}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        <EmptyState
          icon="sparkles-outline"
          title={candidates.length ? 'Lance l\'analyse' : 'Rien à comparer pour l\'instant'}
          text={
            candidates.length
              ? 'Briqo télécharge l\'inventaire de chaque set une seule fois, ensuite tout marche hors-ligne.'
              : 'Ajoute des sets à tes souhaits ou consulte-en dans Explorer.'
          }
        />
      }
      renderItem={({ item, index }) => {
        // Gratuit : seul le meilleur résultat est visible, les autres sont floutés derrière le paywall.
        const hidden = !premium && index > 0;
        const pct = Math.round(item.cov.ratio * 100);
        const missing = item.cov.total - item.cov.have;
        return (
          <Pressable
            onPress={() => (hidden ? gate('build') : router.push(`/set/${item.set.set_num}`))}
            style={({ pressed }) => [styles.row, { backgroundColor: t.card, borderColor: t.border, opacity: pressed ? 0.85 : 1 }]}
          >
            <View style={[styles.thumb, { backgroundColor: t.imageBg }]}>
              <Image source={item.set.set_img_url ?? undefined} style={StyleSheet.absoluteFill} contentFit="contain" />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text numberOfLines={1} style={{ color: t.text, fontWeight: '700' }}>
                {item.wished ? '♥ ' : ''}{item.set.name}
              </Text>
              <Text style={{ color: t.sub, fontSize: 12 }}>
                {item.set.set_num} · {hidden ? 'Briqo Pro' : missing === 0 ? 'Tout est là !' : `${fmt(missing)} pièces manquantes`}
              </Text>
              <ProgressBar value={hidden ? 0 : item.cov.ratio} />
            </View>
            {hidden ? (
              <View style={{ minWidth: 52, alignItems: 'flex-end' }}>
                <Ionicons name="lock-closed" size={20} color={t.sub} />
              </View>
            ) : (
              <Text style={{ color: pct === 100 ? t.success : t.text, fontWeight: '800', fontSize: 18, minWidth: 52, textAlign: 'right' }}>
                {pct} %
              </Text>
            )}
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  thumb: { width: 64, height: 48, borderRadius: 8, overflow: 'hidden' },
});
