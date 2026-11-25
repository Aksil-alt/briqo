import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { fmt, haptic, useTheme } from './theme';
import type { InvPart, SetSummary } from './types';

type IconName = ComponentProps<typeof Ionicons>['name'];

export function ScreenTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  const t = useTheme();
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ fontSize: 34, fontWeight: '800', color: t.text, letterSpacing: -0.5 }}>{title}</Text>
      {subtitle ? <Text style={{ fontSize: 15, color: t.sub, marginTop: 2 }}>{subtitle}</Text> : null}
    </View>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.sectionRow}>
      <Text style={{ fontSize: 20, fontWeight: '700', color: t.text }}>{children}</Text>
      {right}
    </View>
  );
}

export function SetCard({
  set,
  width,
  badge,
  progress,
  onPress,
}: {
  set: SetSummary;
  width: number;
  badge?: string;
  progress?: number;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { width, backgroundColor: t.card, borderColor: t.border, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <View style={[styles.cardImg, { backgroundColor: t.imageBg }]}>
        <Image source={set.set_img_url ?? undefined} style={StyleSheet.absoluteFill} contentFit="contain" transition={150} />
        {badge ? (
          <View style={[styles.badge, { backgroundColor: t.accent }]}>
            <Text style={{ color: t.accentInk, fontWeight: '800', fontSize: 12 }}>{badge}</Text>
          </View>
        ) : null}
      </View>
      <View style={{ padding: 10, gap: 2 }}>
        <Text numberOfLines={2} style={{ color: t.text, fontWeight: '600', fontSize: 14, minHeight: 36 }}>
          {set.name}
        </Text>
        <Text style={{ color: t.sub, fontSize: 12 }}>
          {set.set_num} · {set.year} · {fmt(set.num_parts)} pcs
        </Text>
        {progress !== undefined ? <ProgressBar value={progress} style={{ marginTop: 6 }} /> : null}
      </View>
    </Pressable>
  );
}

export function PartTile({ part, width, faded }: { part: InvPart; width: number; faded?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ width, opacity: faded ? 0.4 : 1 }}>
      <View style={[styles.partImg, { backgroundColor: t.imageBg, borderColor: t.border }]}>
        <Image source={part.img ?? undefined} style={StyleSheet.absoluteFill} contentFit="contain" />
        <View style={[styles.qty, { backgroundColor: t.text }]}>
          <Text style={{ color: t.bg, fontSize: 11, fontWeight: '800' }}>×{part.qty}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
        <ColorDot rgb={part.rgb} />
        <Text numberOfLines={1} style={{ color: t.sub, fontSize: 10, flex: 1 }}>
          {part.colorName}
        </Text>
      </View>
    </View>
  );
}

export function ColorDot({ rgb, size = 10 }: { rgb: string; size?: number }) {
  const t = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: `#${rgb}`,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: t.sub,
      }}
    />
  );
}

export function ProgressBar({ value, style, color }: { value: number; style?: ViewStyle; color?: string }) {
  const t = useTheme();
  const v = Math.max(0, Math.min(1, value));
  return (
    <View style={[{ height: 6, borderRadius: 3, backgroundColor: t.muted, overflow: 'hidden' }, style]}>
      <View
        style={{
          width: `${v * 100}%` as `${number}%`,
          height: '100%',
          borderRadius: 3,
          backgroundColor: color ?? (v >= 1 ? t.success : t.accent),
        }}
      />
    </View>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const t = useTheme();
  return (
    <View style={[styles.seg, { backgroundColor: t.muted }]}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => {
              haptic.tap();
              onChange(o.value);
            }}
            style={[styles.segItem, active && { backgroundColor: t.card, ...styles.segShadow }]}
          >
            <Text numberOfLines={1} style={{ color: active ? t.text : t.sub, fontWeight: '600', fontSize: 13 }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Button({
  label,
  icon,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  style,
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}) {
  const t = useTheme();
  const bg = variant === 'primary' ? t.accent : variant === 'secondary' ? t.muted : 'transparent';
  const fg = variant === 'primary' ? t.accentInk : t.text;
  return (
    <Pressable
      disabled={disabled || loading}
      onPress={() => {
        haptic.light();
        onPress();
      }}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
          <Text style={{ color: fg, fontWeight: '700', fontSize: 15 }}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: IconName;
  title: string;
  text?: string;
  action?: { label: string; onPress: () => void };
}) {
  const t = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: t.muted }]}>
        <Ionicons name={icon} size={30} color={t.sub} />
      </View>
      <Text style={{ color: t.text, fontSize: 18, fontWeight: '700', textAlign: 'center' }}>{title}</Text>
      {text ? <Text style={{ color: t.sub, fontSize: 14, textAlign: 'center', lineHeight: 20 }}>{text}</Text> : null}
      {action ? <Button label={action.label} onPress={action.onPress} style={{ marginTop: 8 }} /> : null}
    </View>
  );
}

export function Stat({ value, label }: { value: string; label: string }) {
  const t = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: t.card, borderColor: t.border }]}>
      <Text style={{ color: t.text, fontSize: 22, fontWeight: '800' }}>{value}</Text>
      <Text style={{ color: t.sub, fontSize: 12 }}>{label}</Text>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const t = useTheme();
  return <View style={[styles.box, { backgroundColor: t.card, borderColor: t.border }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, marginBottom: 10 },
  card: { borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  cardImg: { aspectRatio: 4 / 3, width: '100%' },
  badge: { position: 'absolute', top: 8, right: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  partImg: { aspectRatio: 1, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  qty: { position: 'absolute', bottom: 4, right: 4, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 },
  seg: { flexDirection: 'row', borderRadius: 10, padding: 3 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: 8 },
  segShadow: { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderRadius: 12, paddingHorizontal: 16 },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 48, paddingHorizontal: 24 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  stat: { flex: 1, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, padding: 12, gap: 2 },
  box: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 16 },
});
