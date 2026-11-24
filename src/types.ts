export type RBSet = {
  set_num: string;
  name: string;
  year: number;
  theme_id: number;
  num_parts: number;
  set_img_url: string | null;
  set_url: string;
};

export type SetSummary = {
  set_num: string;
  name: string;
  year: number;
  theme_id: number;
  num_parts: number;
  set_img_url: string | null;
};

export type RBSetPart = {
  id: number;
  part: { part_num: string; name: string; part_img_url: string | null };
  color: { id: number; name: string; rgb: string };
  quantity: number;
  is_spare: boolean;
};

export type RBMinifig = {
  id: number;
  set_num: string;
  set_name: string;
  quantity: number;
  set_img_url: string | null;
};

export type RBTheme = { id: number; name: string; parent_id: number | null };

/** Pièce normalisée d'un inventaire (agrégée par pièce + couleur + spare). */
export type InvPart = {
  key: string;
  partNum: string;
  name: string;
  img: string | null;
  colorId: number;
  colorName: string;
  rgb: string;
  qty: number;
  spare: boolean;
};

export const toSummary = (s: RBSet | SetSummary): SetSummary => ({
  set_num: s.set_num,
  name: s.name,
  year: s.year,
  theme_id: s.theme_id,
  num_parts: s.num_parts,
  set_img_url: s.set_img_url,
});

export const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));
