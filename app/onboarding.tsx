import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../src/components';
import { BrickStack, MockBar, MockCard, MockRow } from '../src/illustrations';
import { useStore } from '../src/store';
import { haptic, useTheme, type Theme } from '../src/theme';

type Slide = { title: string; text: string; visual: (t: Theme) => React.ReactNode };

const SLIDES: Slide[] = [
  {
    title: 'Toute ta collection\ndans ta poche',
    text: 'Plus de 20 000 sets et leurs inventaires complets, pièce par pièce. Disponibles même hors-ligne.',
    visual: () => <BrickStack scale={1.1} />,
  },
  {
    title: 'Que peux-tu\nconstruire ?',
    text: "Briqo additionne les pièces de tous tes sets et te dit quel pourcentage de chaque nouveau set tu peux déjà monter.",
    visual: (t) => (
      <MockCard bg={t.card} border={t.border}>
        <Text style={{ color: t.sub, fontSize: 12, fontWeight: '600' }}>AVEC TES PIÈCES</Text>
        {[
          { n: 'Train de voyageurs', v: 0.87, c: '#2F6FE4' },
          { n: 'Maison modulaire', v: 0.62, c: '#E8432E' },
          { n: 'Vaisseau spatial', v: 0.34, c: '#1F9D55' },
        ].map((r) => (
          <View key={r.n} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: t.text, fontWeight: '600', fontSize: 13 }}>{r.n}</Text>
              <Text style={{ color: t.text, fontWeight: '800', fontSize: 13 }}>{Math.round(r.v * 100)} %</Text>
            </View>
            <MockBar value={r.v} color={r.c} track={t.muted} />
          </View>
        ))}
      </MockCard>
    ),
  },
  {
    title: "Un set d'occasion ?\nVérifie-le",
    text: "Coche les pièces au fur et à mesure du tri. Briqo te dit exactement ce qu'il manque — fini les mauvaises surprises.",
    visual: (t) => (
      <MockCard bg={t.card} border={t.border}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Text style={{ color: t.text, fontSize: 28, fontWeight: '800' }}>94 %</Text>
          <Text style={{ color: t.sub, fontSize: 12 }}>752 / 803 pièces</Text>
        </View>
        <MockBar value={0.94} color={t.accent} track={t.muted} />
        <MockRow label="Brique 2 × 4" sub="Rouge · 3001" right="" done text={t.text} subColor={t.sub} success={t.success} swatch="#C91A09" />
        <MockRow label="Plaque 1 × 6" sub="Noir · 3666" right="1/2" text={t.text} subColor={t.sub} success={t.success} swatch="#1B2A34" />
        <MockRow label="Tuile 2 × 2" sub="Bleu · 3068" right="0/3" text={t.text} subColor={t.sub} success={t.success} swatch="#0055BF" />
      </MockCard>
    ),
  },
  {
    title: 'Commande juste\nce qui manque',
    text: "Exporte la liste des pièces manquantes en un geste, prête à importer sur Rebrickable pour la commander.",
    visual: (t) => (
      <MockCard bg={t.card} border={t.border}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="share-outline" size={22} color={t.accentInk} />
          </View>
          <View>
            <Text style={{ color: t.text, fontWeight: '700' }}>manquantes.csv</Text>
            <Text style={{ color: t.sub, fontSize: 12 }}>51 pièces · 18 références</Text>
          </View>
        </View>
        <View style={{ backgroundColor: t.muted, borderRadius: 10, padding: 10, gap: 3 }}>
          {['Part,Color,Quantity', '3666,0,1', '3068b,1,3', '3023,15,4'].map((l) => (
            <Text key={l} style={{ color: t.sub, fontSize: 12, fontFamily: 'Courier' }}>{l}</Text>
          ))}
        </View>
      </MockCard>
    ),
  },
];

export default function Onboarding() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scroller = useRef<ScrollViewInstance>(null);
  const [index, setIndex] = useState(0);
  const setOnboarded = useStore((s) => s.setOnboarded);
  const last = index === SLIDES.length - 1;

  const finish = () => {
    setOnboarded(true);
    router.replace({ pathname: '/paywall', params: { from: 'onboarding' } });
  };

  const next = () => {
    haptic.tap();
    if (last) return finish();
    scroller.current?.scrollTo({ x: width * (index + 1), animated: true });
    setIndex(index + 1);
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index) setIndex(i);
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top, paddingBottom: insets.bottom + 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, height: 44 }}>
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 18 }}>Briqo</Text>
        {!last ? (
          <Pressable hitSlop={12} onPress={finish}>
            <Text style={{ color: t.sub, fontWeight: '600' }}>Passer</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScroll}
        onScroll={onScroll}
        scrollEventThrottle={32}
        style={{ flex: 1 }}
      >
        {SLIDES.map((s) => (
          <View key={s.title} style={{ width, paddingHorizontal: 28, justifyContent: 'center' }}>
            <View style={{ alignItems: 'center', justifyContent: 'center', height: 300 }}>{s.visual(t)}</View>
            <Text style={{ color: t.text, fontSize: 32, fontWeight: '800', letterSpacing: -0.6, marginTop: 24, lineHeight: 38 }}>
              {s.title}
            </Text>
            <Text style={{ color: t.sub, fontSize: 16, lineHeight: 23, marginTop: 12 }}>{s.text}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={{ paddingHorizontal: 24, gap: 20 }}>
        <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }}>
          {SLIDES.map((s, i) => (
            <View
              key={s.title}
              style={{ height: 8, width: i === index ? 24 : 8, borderRadius: 4, backgroundColor: i === index ? t.text : t.border }}
            />
          ))}
        </View>
        <Button label={last ? 'Commencer' : 'Continuer'} onPress={next} style={{ height: 54, borderRadius: 16 }} />
      </View>
    </View>
  );
}
