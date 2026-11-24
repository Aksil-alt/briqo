import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchAllSetParts } from './api';
import type { InvPart, RBSetPart } from './types';

/**
 * Inventaires de pièces mis en cache hors-ligne (AsyncStorage) :
 * une fois un set consulté, sa liste de pièces reste disponible sans réseau.
 */
const PREFIX = 'inv:v1:';
const mem = new Map<string, InvPart[]>();
const inflight = new Map<string, Promise<InvPart[]>>();

function normalize(parts: RBSetPart[]): InvPart[] {
  const byKey = new Map<string, InvPart>();
  for (const p of parts) {
    const key = `${p.part.part_num}|${p.color.id}|${p.is_spare ? 1 : 0}`;
    const cur = byKey.get(key);
    if (cur) cur.qty += p.quantity;
    else
      byKey.set(key, {
        key,
        partNum: p.part.part_num,
        name: p.part.name,
        img: p.part.part_img_url,
        colorId: p.color.id,
        colorName: p.color.name,
        rgb: p.color.rgb,
        qty: p.quantity,
        spare: p.is_spare,
      });
  }
  return [...byKey.values()].sort(
    (a, b) => a.colorName.localeCompare(b.colorName) || a.name.localeCompare(b.name)
  );
}

export function peekInventory(setNum: string) {
  return mem.get(setNum) ?? null;
}

export async function getInventory(
  setNum: string,
  opts: { fetch?: boolean } = { fetch: true }
): Promise<InvPart[] | null> {
  const hit = mem.get(setNum);
  if (hit) return hit;
  const raw = await AsyncStorage.getItem(PREFIX + setNum);
  if (raw) {
    const inv = JSON.parse(raw) as InvPart[];
    mem.set(setNum, inv);
    return inv;
  }
  if (opts.fetch === false) return null;
  const pending = inflight.get(setNum);
  if (pending) return pending;
  const p = (async () => {
    const inv = normalize(await fetchAllSetParts(setNum));
    mem.set(setNum, inv);
    await AsyncStorage.setItem(PREFIX + setNum, JSON.stringify(inv));
    return inv;
  })();
  inflight.set(setNum, p);
  try {
    return await p;
  } finally {
    inflight.delete(setNum);
  }
}

export async function cachedInventoryCount() {
  const keys = await AsyncStorage.getAllKeys();
  return keys.filter((k) => k.startsWith(PREFIX)).length;
}

export async function clearInventories() {
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith(PREFIX)));
  mem.clear();
}
