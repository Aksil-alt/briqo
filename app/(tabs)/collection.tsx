import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState, ScreenTitle, Segmented, SetCard, Stat } from '../../src/components';
import { checkFoundTotal, useStore } from '../../src/store';
import { fmt, useTheme } from '../../src/theme';
import type { SetSummary } from '../../src/types';

const PAD = 16;
const GAP = 12;
type Tab = 'owned' | 'wish' | 'checks';
type Row = { set: SetSummary; badge?: string; progress?: number; href: string };

export default function CollectionScreen() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const owned = useStore((s) => s.owned);
  const wishlist = useStore((s) => s.wishlist);
  const checks = useStore((s) => s.checks);
  const [tab, setTab] = useState<Tab>('owned');

  const cols = Math.max(2, Math.floor((width - PAD * 2 + GAP) / (180 + GAP)));
  const cardW = (width - PAD * 2 - GAP * (cols - 1)) / cols;

  const ownedList = Object.values(owned).sort((a, b) => b.addedAt - a.addedAt);
  const totalParts = ownedList.reduce((a, e) => a + e.set.num_parts * e.qty, 0);
  const totalSets = ownedList.reduce((a, e) => a + e.qty, 0);

  const rows: Row[] = useMemo(() => {
    if (tab === 'owned')
      return ownedList.map((e) => ({
        set: e.set,
        badge: e.qty > 1 ? `×${e.qty}` : undefined,
        href: `/set/${e.set.set_num}`,
      }));
    if (tab === 'wish')
      return Object.values(wishlist)
        .sort((a, b) => b.addedAt - a.addedAt)
        .map((e) => ({ set: e.set, href: `/set/${e.set.set_num}` }));
    return Object.values(checks)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((c) => {
        const p = c.total ? checkFoundTotal(c) / c.total : 0;
        return { set: c.set, progress: p, badge: `${Math.round(p * 100)} %`, href: `/check/${c.set.set_num}` };
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, owned, wishlist, checks]);

  const empty = {
    owned: { icon: 'cube-outline' as const, title: 'Ta collection est vide', text: 'Cherche un set dans Explorer et touche « Je l\'ai ».' },
    wish: { icon: 'heart-outline' as const, title: 'Aucun souhait', text: 'Ajoute des sets à ta liste : Briqo te dira lesquels tu peux déjà monter.' },
    checks: { icon: 'checkbox-outline' as const, title: 'Aucune vérification', text: 'Acheté un set d\'occasion ? Ouvre-le et touche « Vérifier les pièces ».' },
  }[tab];

  return (
    <FlatList
      key={`cols-${cols}`}
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: PAD, paddingBottom: 32 }}
      data={rows}
      numColumns={cols}
      columnWrapperStyle={{ gap: GAP }}
      ItemSeparatorComponent={() => <View style={{ height: GAP }} />}
      keyExtractor={(r) => r.set.set_num}
      ListHeaderComponent={
        <View style={{ marginBottom: 16 }}>
          <ScreenTitle title="Collection" />
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
            <Stat value={fmt(totalSets)} label="sets" />
            <Stat value={fmt(totalParts)} label="pièces" />
            <Stat value={fmt(Object.keys(wishlist).length)} label="souhaits" />
          </View>
          <Segmented<Tab>
            value={tab}
            onChange={setTab}
            options={[
              { value: 'owned', label: 'Possédés' },
              { value: 'wish', label: 'Souhaits' },
              { value: 'checks', label: 'Vérifs' },
            ]}
          />
        </View>
      }
      ListEmptyComponent={<EmptyState icon={empty.icon} title={empty.title} text={empty.text} action={{ label: 'Explorer les sets', onPress: () => router.push('/') }} />}
      renderItem={({ item }) => (
        <SetCard set={item.set} width={cardW} badge={item.badge} progress={item.progress} onPress={() => router.push(item.href as never)} />
      )}
    />
  );
}
