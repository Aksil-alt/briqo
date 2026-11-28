import { Ionicons } from '@expo/vector-icons';
import { Text, View, type ViewStyle } from 'react-native';

/** Brique dessinée en pur View (pas d'image) : nette à toutes les tailles. */
export function Brick({
  width,
  color,
  studs = 2,
  style,
}: {
  width: number;
  color: string;
  studs?: number;
  style?: ViewStyle;
}) {
  const h = width * (studs === 2 ? 0.58 : 0.4);
  const studW = width / studs * 0.52;
  const studH = width * 0.11;
  return (
    <View style={[{ width, height: h + studH }, style]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around', height: studH, paddingHorizontal: width * 0.02 }}>
        {Array.from({ length: studs }).map((_, i) => (
          <View
            key={i}
            style={{
              width: studW,
              height: studH + 2,
              backgroundColor: color,
              borderTopLeftRadius: studW / 3,
              borderTopRightRadius: studW / 3,
            }}
          />
        ))}
      </View>
      <View style={{ flex: 1, backgroundColor: color, borderRadius: width * 0.06, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '35%', backgroundColor: 'rgba(255,255,255,0.16)' }} />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '22%', backgroundColor: 'rgba(0,0,0,0.14)' }} />
      </View>
    </View>
  );
}

export function BrickStack({ scale = 1 }: { scale?: number }) {
  const s = (n: number) => n * scale;
  return (
    <View style={{ width: s(220), height: s(190), alignItems: 'center', justifyContent: 'flex-end' }}>
      <Brick width={s(96)} color="#2F6FE4" studs={2} style={{ position: 'absolute', top: s(8), left: s(66), transform: [{ rotate: '-6deg' }] }} />
      <Brick width={s(150)} color="#E8432E" studs={3} style={{ position: 'absolute', top: s(70), left: s(18), transform: [{ rotate: '3deg' }] }} />
      <Brick width={s(120)} color="#FFC629" studs={2} style={{ position: 'absolute', top: s(110), left: s(92), transform: [{ rotate: '-2deg' }] }} />
    </View>
  );
}

/** Mini « carte » d'interface utilisée comme illustration dans l'onboarding. */
export function MockCard({ children, bg, border }: { children: React.ReactNode; bg: string; border: string }) {
  return (
    <View
      style={{
        width: 260,
        backgroundColor: bg,
        borderColor: border,
        borderWidth: 1,
        borderRadius: 20,
        padding: 16,
        gap: 10,
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 10 },
        elevation: 6,
      }}
    >
      {children}
    </View>
  );
}

export function MockBar({ value, color, track }: { value: number; color: string; track: string }) {
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: track, overflow: 'hidden' }}>
      <View style={{ width: `${value * 100}%` as `${number}%`, height: '100%', backgroundColor: color, borderRadius: 4 }} />
    </View>
  );
}

export function MockRow({
  label,
  sub,
  right,
  done,
  text,
  subColor,
  success,
  swatch,
}: {
  label: string;
  sub: string;
  right: string;
  done?: boolean;
  text: string;
  subColor: string;
  success: string;
  swatch: string;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: swatch, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 16, height: 10, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)' }} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: text, fontWeight: '600', fontSize: 13 }}>{label}</Text>
        <Text style={{ color: subColor, fontSize: 11 }}>{sub}</Text>
      </View>
      {done ? (
        <Ionicons name="checkmark-circle" size={22} color={success} />
      ) : (
        <Text style={{ color: text, fontWeight: '800', fontSize: 13 }}>{right}</Text>
      )}
    </View>
  );
}
