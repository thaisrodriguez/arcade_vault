/** Skins de los juegos. Cada juego define su paleta en `app/_games/<carpeta>/skins.ts`. */
export const SKIN_IDS = ["neon", "retro", "classic"] as const;

export type SkinId = (typeof SKIN_IDS)[number];

/** Textos del selector del reproductor. */
export const SKIN_LABELS: Record<SkinId, string> = {
  neon: "NEON",
  retro: "RETRO",
  classic: "CLASSIC",
};

export const DEFAULT_SKIN: SkinId = "classic";
