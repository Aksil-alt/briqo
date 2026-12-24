import type { RBMinifig, RBSet, RBSetPart, RBTheme } from './types';

/**
 * Catalogue de démonstration : utilisé sans clé Rebrickable, pour essayer toute l'app.
 * Les sets sont inventés et les images dessinées ici ; seuls les numéros de pièces et de
 * couleurs sont ceux de Rebrickable, pour que l'export CSV reste importable.
 */
const PREFIX = 'demo-';
export const isDemo = (setNum: string) => setNum.startsWith(PREFIX);

const svg = (w: number, h: number, body: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 4}" height="${h * 4}" viewBox="0 0 ${w} ${h}">${body}</svg>`
  )}`;

/** lettre des dessins -> couleur Rebrickable */
const COLORS: Record<string, { id: number; name: string; rgb: string }> = {
  n: { id: 0, name: 'Noir', rgb: '1B2A34' },
  b: { id: 1, name: 'Bleu', rgb: '0055BF' },
  v: { id: 2, name: 'Vert', rgb: '237841' },
  r: { id: 4, name: 'Rouge', rgb: 'C91A09' },
  j: { id: 14, name: 'Jaune', rgb: 'F2CD37' },
  w: { id: 15, name: 'Blanc', rgb: 'F4F4F4' },
  s: { id: 19, name: 'Beige', rgb: 'E4CD9E' },
  o: { id: 25, name: 'Orange', rgb: 'FE8A18' },
  m: { id: 70, name: 'Brun', rgb: '7A3F1D' },
  g: { id: 71, name: 'Gris clair', rgb: 'A0A5A9' },
  d: { id: 72, name: 'Gris foncé', rgb: '6C6E68' },
};

/** numéro -> nom et taille en tenons (l × L) */
const PARTS: Record<string, [name: string, w: number, l: number]> = {
  '3001': ['Brique 2 × 4', 2, 4],
  '3003': ['Brique 2 × 2', 2, 2],
  '3010': ['Brique 1 × 4', 1, 4],
  '3004': ['Brique 1 × 2', 1, 2],
  '3005': ['Brique 1 × 1', 1, 1],
  '3020': ['Plaque 2 × 4', 2, 4],
  '3022': ['Plaque 2 × 2', 2, 2],
  '3023': ['Plaque 1 × 2', 1, 2],
  '3024': ['Plaque 1 × 1', 1, 1],
  '3034': ['Plaque 2 × 8', 2, 8],
};

const THEMES = ['Ville miniature', 'Espace', 'Nature', 'Mer'];

type Demo = { name: string; year: number; theme: number; art: string[]; parts: string; people: string[] };

/** parts : « pièce couleur quantité », un + final marque une pièce de rechange. */
const SETS: Demo[] = [
  {
    name: 'Phare de la pointe', year: 2026, theme: 3, people: ['Gardienne du phare'],
    art: ['....jj....', '...nnnn...', '....ww....', '....rr....', '....ww....', '...rrrr...', '...wwww...', '...rrrr...', '.gggggggg.', 'bbbbbbbbbb'],
    parts: '3001w24 3001r24 3003w12 3003r12 3010g16 3001g18 3020b20 3034b8 3022n6 3005j4 3023n8 3024j6 3024j2+ 3023n1+',
  },
  {
    name: 'Fusée Horizon', year: 2026, theme: 1, people: ['Pilote', 'Ingénieur'],
    art: ['....rr....', '...rrrr...', '...wwww...', '...wbbw...', '...wbbw...', '...wwww...', '...wwww...', '..rwwwwr..', '.rrddddrr.', '....oo....'],
    parts: '3001w38 3003w14 3010w10 3001r10 3003r8 3004r12 3003b4 3023b6 3020d8 3022d6 3005o8 3024o10 3024o2+',
  },
  {
    name: 'Boulangerie du coin', year: 2026, theme: 0, people: ['Boulangère', 'Client'],
    art: ['..........', '.rrrrrrrr.', 'rrrrrrrrrr', '.ssssssss.', '.sbbssbbs.', '.sbbssbbs.', '.ssssssss.', '.jwjwjwjw.', '.sbbbsmms.', '.sbbbsmms.'],
    parts: '3001s42 3003s18 3010s12 3020r26 3034r6 3004b16 3023b12 3003m6 3010m4 3005j10 3005w10 3020g12 3005w1+',
  },
  {
    name: 'Renard des bois', year: 2025, theme: 2, people: [],
    art: ['.o......o.', '.oo....oo.', '.oooooooo.', '.onoooono.', '.oooooooo.', '.wwonnoww.', '..wwwwww..', '...oooo...', '..oooooo..', '..oowwoo..'],
    parts: '3001o22 3003o16 3004o12 3005o8 3001w6 3003w8 3004w6 3005n4 3024n6 3024n1+',
  },
  {
    name: 'Voilier du matin', year: 2025, theme: 3, people: ['Navigatrice'],
    art: ['....m.....', '...wm.....', '..wwmr....', '.wwwmrr...', 'wwwwmrrr..', '....m.....', 'mmmmmmmmmm', '.mmmmmmmm.', '..mmmmmm..', 'bbbbbbbbbb'],
    parts: '3001m16 3010m12 3003m8 3020w14 3022w10 3020r8 3022r6 3034b6 3020b10 3023m4 3023m1+',
  },
  {
    name: 'Maison du jardinier', year: 2025, theme: 0, people: ['Jardinier'],
    art: ['....rr....', '...rrrr...', '..rrrrrr..', '.rrrrrrrr.', '..wwwwww..', '..wbwwbw..', 'v.wwwwww.v', 'v.wbwmmw.v', 'vvwwwmmwvv', 'vvvvvvvvvv'],
    parts: '3001w20 3003w12 3010w8 3020r18 3022r10 3004b6 3003m2 3010m2 3034v6 3020v10 3005v14 3005v1+',
  },
  {
    name: 'Rover lunaire', year: 2024, theme: 1, people: ['Exploratrice'],
    art: ['..........', '........j.', '........d.', '..wwww..d.', '.wwbbww.d.', '.wwbbwwwd.', 'gggggggggg', 'gggggggggg', '.nn.nn.nn.', '.nn.nn.nn.'],
    parts: '3001g10 3020g12 3034g2 3003w8 3001w4 3003b2 3023b4 3003n6 3022n12 3004d6 3005j2 3024j1+',
  },
  {
    name: 'Petit potager', year: 2024, theme: 2, people: [],
    art: ['..........', '..v....v..', '.vvv..vvv.', '..v....v..', '..v.vv.v..', '.ro.vv.or.', '.ro.vv.or.', 'mmmmmmmmmm', 'mmmmmmmmmm', '..........'],
    parts: '3001m8 3020m10 3034m2 3005v16 3004v8 3024v12 3005r6 3005o6 3024r1+',
  },
];

function drawArt(art: string[]) {
  const cells = art
    .flatMap((row, y) =>
      [...row].map((c, x) => {
        const color = COLORS[c];
        if (!color) return '';
        const px = x * 12 + 20;
        const py = y * 10 + 10;
        const stud = COLORS[art[y - 1]?.[x]] ? '' : `<rect x="${px + 3}" y="${py - 2.5}" width="6" height="3" rx="1" fill="#${color.rgb}"/>`;
        return `${stud}<rect x="${px}" y="${py}" width="12" height="10" fill="#${color.rgb}" stroke="#000" stroke-opacity=".18" stroke-width=".6"/>`;
      })
    )
    .join('');
  return svg(160, 120, cells);
}

function drawPart(w: number, l: number, rgb: string) {
  const size = 80 / Math.max(w, l);
  const x0 = (100 - l * size) / 2;
  const y0 = (100 - w * size) / 2;
  let studs = '';
  for (let y = 0; y < w; y++)
    for (let x = 0; x < l; x++)
      studs += `<circle cx="${x0 + (x + 0.5) * size}" cy="${y0 + (y + 0.5) * size}" r="${size * 0.3}" fill="#fff" fill-opacity=".22" stroke="#000" stroke-opacity=".25"/>`;
  return svg(100, 100, `<rect x="${x0}" y="${y0}" width="${l * size}" height="${w * size}" rx="3" fill="#${rgb}" stroke="#000" stroke-opacity=".3"/>${studs}`);
}

const PERSON = svg(100, 100, '<circle cx="50" cy="32" r="16" fill="#F2CD37"/><path d="M22 88c0-22 12-34 28-34s28 12 28 34z" fill="#0055BF"/>');

const parseParts = (spec: string): RBSetPart[] =>
  spec.split(' ').map((item, id) => {
    const [, num, letter, qty, spare] = /^(\d{4})(\w)(\d+)(\+?)$/.exec(item)!;
    const [name, w, l] = PARTS[num];
    const color = COLORS[letter];
    return {
      id,
      part: { part_num: num, name, part_img_url: drawPart(w, l, color.rgb) },
      color,
      quantity: Number(qty),
      is_spare: !!spare,
    };
  });

const CATALOG = SETS.map((s, i) => {
  const parts = parseParts(s.parts);
  const set: RBSet = {
    set_num: `${PREFIX}${i + 1}`,
    name: s.name,
    year: s.year,
    theme_id: -1 - s.theme,
    num_parts: parts.reduce((n, p) => n + (p.is_spare ? 0 : p.quantity), 0),
    set_img_url: drawArt(s.art),
    set_url: '',
  };
  const minifigs: RBMinifig[] = s.people.map((name, id) => ({
    id,
    set_num: `${set.set_num}-fig-${id + 1}`,
    set_name: name,
    quantity: 1,
    set_img_url: PERSON,
  }));
  return { set, parts, minifigs };
});

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function demoSearch(query = '') {
  const results = CATALOG.map((c) => c.set).filter((s) => plain(`${s.name} ${s.set_num}`).includes(plain(query)));
  return { count: results.length, next: null, results };
}

export function demoSet(setNum: string) {
  const hit = CATALOG.find((c) => c.set.set_num === setNum);
  if (!hit) throw new Error('Set de démonstration introuvable.');
  return hit;
}

export const demoTheme = (id: number): RBTheme => ({ id, name: THEMES[-1 - id] ?? 'Démo', parent_id: null });
