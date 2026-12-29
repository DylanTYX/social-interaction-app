export type TileColor =
  "blue" | "purple" | "indigo" | "green" | "orange" | "pink" | "teal";

/** Soft background with coloured text, for a round's chip. */
export const TILE_COLORS: Record<TileColor, string> = {
  blue: "bg-blue-100 text-blue-600",
  purple: "bg-purple-100 text-purple-600",
  indigo: "bg-indigo-100 text-indigo-600",
  green: "bg-green-100 text-green-600",
  orange: "bg-orange-100 text-orange-600",
  pink: "bg-pink-100 text-pink-600",
  teal: "bg-teal-100 text-teal-600",
};

/** The full-strength colour, for an avatar or the edge of a round card. */
export const TILE_ACCENT: Record<TileColor, string> = {
  blue: "bg-blue-600",
  purple: "bg-purple-600",
  indigo: "bg-indigo-600",
  green: "bg-green-600",
  orange: "bg-orange-500",
  pink: "bg-pink-600",
  teal: "bg-teal-600",
};

export const TILE_COLOR_NAMES: TileColor[] = [
  "blue",
  "purple",
  "indigo",
  "green",
  "orange",
  "pink",
  "teal",
];

/** The same name always gets the same colour. */
export function tileColorForKey(key: string): TileColor {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  return TILE_COLOR_NAMES[Math.abs(hash) % TILE_COLOR_NAMES.length];
}
