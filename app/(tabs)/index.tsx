import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hasApiKey, latestSets, searchSets } from '../../src/api';
import { EmptyState, ScreenTitle, SectionTitle, SetCard } from '../../src/components';
import { useDebounced } from '../../src/hooks';
import { useStore } from '../../src/store';
import { useTheme } from '../../src/theme';
import { errMsg, type RBSet } from '../../src/types';

const PAD = 16;
const GAP = 12;

export default function ExploreScreen() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const apiKey = useStore((s) => s.apiKey);
  const recent = useStore((s) => s.recent);
  const owned = useStore((s) => s.owned);
  const keyOk = hasApiKey(apiKey);

  const [q, setQ] = useState('');
  const dq = useDebounced(q.trim(), 400);
  const [items, setItems] = useState<RBSet[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);

  const cols = Math.max(2, Math.floor((width - PAD * 2 + GAP) / (180 + GAP)));
  const cardW = (width - PAD * 2 - GAP * (cols - 1)) / cols;

  const load = useCallback(
    async (p: number) => {
      const id = ++reqId.current;
      setLoading(true);
      setError(null);
      try {
        const res = dq ? await searchSets(dq, p) : await latestSets(p);
        if (id !== reqId.current) return;
        setItems((prev) => (p === 1 ? res.results : [...prev, ...res.results]));
        setHasMore(!!res.next);
        setPage(p);
      } catch (e) {
        if (id === reqId.current) setError(errMsg(e));
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    },
    [dq, keyOk]
  );

  useEffect(() => {
    setItems([]);
    load(1);
  }, [load]);

  const open = (setNum: string) => router.push(`/set/${setNum}`);

  const header = (
    <View>
      <ScreenTitle title="Explorer" subtitle="Tous les sets, toutes les pièces." />
      {keyOk ? null : (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/settings')}
          style={{ backgroundColor: t.card, borderColor: t.accent, borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 12 }}
        >
          <Text style={{ color: t.text, fontWeight: '700' }}>Mode démo</Text>
          <Text style={{ color: t.sub, fontSize: 13, lineHeight: 18, marginTop: 2 }}>
            Ces sets sont inventés, pour essayer l'app. Ajoute ta clé Rebrickable gratuite pour voir les vrais →
          </Text>
        </Pressable>
      )}
      <View style={[styles.search, { backgroundColor: t.muted }]}>
        <Ionicons name="search" size={18} color={t.sub} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={keyOk ? 'Nom ou numéro de set (ex. 10497)' : 'Nom du set (ex. phare)'}
          placeholderTextColor={t.sub}
          style={{ flex: 1, color: t.text, fontSize: 16, paddingVertical: 10 }}
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>

      {!dq && recent.length > 0 ? (
        <>
          <SectionTitle>Consultés récemment</SectionTitle>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: GAP }}>
            {recent.slice(0, 12).map((s) => (
              <SetCard key={s.set_num} set={s} width={150} onPress={() => open(s.set_num)} />
            ))}
          </ScrollView>
        </>
      ) : null}

      <SectionTitle>{dq ? 'Résultats' : keyOk ? 'Nouveautés' : 'Sets de démonstration'}</SectionTitle>
    </View>
  );

  return (
    <FlatList
      key={`cols-${cols}`}
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: PAD, paddingBottom: 32 }}
      data={items}
      numColumns={cols}
      columnWrapperStyle={{ gap: GAP }}
      ItemSeparatorComponent={() => <View style={{ height: GAP }} />}
      keyExtractor={(s) => s.set_num}
      keyboardDismissMode="on-drag"
      ListHeaderComponent={header}
      renderItem={({ item }) => (
        <SetCard
          set={item}
          width={cardW}
          badge={owned[item.set_num] ? '✓ Possédé' : undefined}
          onPress={() => open(item.set_num)}
        />
      )}
      onEndReachedThreshold={0.5}
      onEndReached={() => {
        if (hasMore && !loading) load(page + 1);
      }}
      ListEmptyComponent={
        loading ? undefined : error ? (
          <EmptyState icon="cloud-offline-outline" title="Oups" text={error} action={{ label: 'Réessayer', onPress: () => load(1) }} />
        ) : (
          <EmptyState icon="search-outline" title="Aucun set trouvé" text="Essaie avec le numéro du set, imprimé sur la boîte." />
        )
      }
      ListFooterComponent={
        loading ? (
          <ActivityIndicator style={{ marginTop: 24 }} />
        ) : (
          <Pressable onPress={() => router.push('/settings')}>
            <Text style={{ color: t.sub, fontSize: 11, textAlign: 'center', marginTop: 24 }}>
              {keyOk ? 'Données fournies par Rebrickable.com' : 'Sets de démonstration, dessinés pour Briqo'}
            </Text>
          </Pressable>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, paddingHorizontal: 12 },
});
