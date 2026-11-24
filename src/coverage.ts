import type { InvPart } from './types';

/** Stock de pièces : clé (pièce[+couleur]) -> quantité disponible. */
export type Pool = Map<string, number>;

const poolKey = (p: InvPart, ignoreColor: boolean) =>
  ignoreColor ? p.partNum : `${p.partNum}|${p.colorId}`;

export function buildPool(sources: { inv: InvPart[]; copies: number }[], ignoreColor: boolean): Pool {
  const pool: Pool = new Map();
  for (const { inv, copies } of sources) {
    for (const p of inv) {
      if (p.spare) continue;
      const k = poolKey(p, ignoreColor);
      pool.set(k, (pool.get(k) ?? 0) + p.qty * copies);
    }
  }
  return pool;
}

export function poolStats(pool: Pool) {
  let pieces = 0;
  for (const v of pool.values()) pieces += v;
  return { pieces, kinds: pool.size };
}

export type Coverage = { total: number; have: number; ratio: number; missing: InvPart[] };

/** Combien de pièces d'un set peut-on fournir avec son stock ? */
export function coverage(target: InvPart[], pool: Pool, ignoreColor: boolean): Coverage {
  const need = new Map<string, { part: InvPart; qty: number }>();
  for (const p of target) {
    if (p.spare) continue;
    const k = poolKey(p, ignoreColor);
    const cur = need.get(k);
    if (cur) cur.qty += p.qty;
    else need.set(k, { part: p, qty: p.qty });
  }
  let total = 0;
  let have = 0;
  const missing: InvPart[] = [];
  for (const [k, { part, qty }] of need) {
    total += qty;
    const h = Math.min(qty, pool.get(k) ?? 0);
    have += h;
    if (h < qty) missing.push({ ...part, qty: qty - h });
  }
  return { total, have, ratio: total ? have / total : 0, missing };
}

/** Format CSV importable dans Rebrickable (Part,Color,Quantity). */
export function toRebrickableCsv(parts: InvPart[]) {
  return ['Part,Color,Quantity', ...parts.map((p) => `${p.partNum},${p.colorId},${p.qty}`)].join('\n');
}

export function toReadableList(title: string, parts: InvPart[]) {
  const total = parts.reduce((a, p) => a + p.qty, 0);
  return [
    `${title} — ${total} pièce${total > 1 ? 's' : ''}`,
    '',
    ...parts.map((p) => `${p.qty}× ${p.name} (${p.colorName}) [${p.partNum}]`),
  ].join('\n');
}
