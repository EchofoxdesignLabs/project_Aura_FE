import type { AvatarConfig } from '@core/types';

/**
 * Avatar character catalog.
 *
 * Each preset is one playable character: a stable `id` stored as `AvatarConfig.presetId`, and the Aseprite sheet
 * that draws it (`public/assets/characters/<sheet>.png|json`, copied by `npm run assets:sync`). The id is decoupled
 * from the sheet so art can be replaced without migrating stored configs.
 *
 * The ids must match the backend `SUPPORTED_AVATAR_PRESET_IDS` in `libs/common/src/avatar/avatar-config.ts`; the API
 * rejects anything else. Unknown or retired ids (aura-06 … aura-10, the old colour tokens) render as the default.
 *
 * `paletteId` is kept on the wire for key-ramp recolouring (R-39 to R-43), which is not built yet. Pickers pass the
 * stored value through unchanged.
 */

export interface AvatarPreset {
  /** Stable identifier stored in the DB. */
  id: string;
  /** Aseprite sheet key; also the file name under public/assets/characters. */
  sheet: string;
  /** Character name shown in the picker. */
  label: string;
  /** One-line look description. */
  description: string;
  /** UI accent (selection ring, in-world shadow ring). */
  accentColor: number;
  accentColorCss: string;
}

export const AVATAR_PRESETS: readonly AvatarPreset[] = [
  { id: 'aura-01', sheet: 'avatar-placeholder-01', label: 'Sam',    description: 'Shirt and tie',      accentColor: 0x38bdf8, accentColorCss: '#38bdf8' },
  { id: 'aura-02', sheet: 'avatar-placeholder-02', label: 'Kofi',   description: 'Hoodie developer',   accentColor: 0xf97316, accentColorCss: '#f97316' },
  { id: 'aura-03', sheet: 'avatar-placeholder-03', label: 'Daniel', description: 'Suit and beard',     accentColor: 0xf43f5e, accentColorCss: '#f43f5e' },
  { id: 'aura-04', sheet: 'avatar-placeholder-04', label: 'Priya',  description: 'Sweater and skirt',  accentColor: 0xeab308, accentColorCss: '#eab308' },
  { id: 'aura-05', sheet: 'avatar-placeholder-05', label: 'Erin',   description: 'Blazer and bun',     accentColor: 0x10b981, accentColorCss: '#10b981' },
  // aura-06 … aura-10 are retired (old colour tokens still in stored configs), so new characters continue at aura-11.
  { id: 'aura-11', sheet: 'avatar-isos-base-01',   label: 'Isos',   description: 'Base body',          accentColor: 0xa855f7, accentColorCss: '#a855f7' },
];

/** Every sheet the world needs to preload. */
export const AVATAR_SHEETS: readonly string[] = [...new Set(AVATAR_PRESETS.map((p) => p.sheet))];

const PRESET_MAP = new Map(AVATAR_PRESETS.map((p) => [p.id, p]));

export const DEFAULT_PRESET = AVATAR_PRESETS[0];
/** Must be one of the backend `SUPPORTED_AVATAR_PALETTE_IDS`. */
export const DEFAULT_PALETTE_ID = 'ocean';

export function getPreset(presetId: string | undefined | null): AvatarPreset {
  return (presetId && PRESET_MAP.get(presetId)) || DEFAULT_PRESET;
}

export function getPresetFromConfig(config: AvatarConfig | undefined | null): AvatarPreset {
  return getPreset(config?.presetId);
}

/** A config that selects `preset`, keeping the stored palette (or the default one). */
export function withPreset(config: AvatarConfig | undefined | null, preset: AvatarPreset): AvatarConfig {
  return { version: 1, presetId: preset.id, paletteId: config?.paletteId ?? DEFAULT_PALETTE_ID };
}

export function buildDefaultAvatarConfig(): AvatarConfig {
  return { version: 1, presetId: DEFAULT_PRESET.id, paletteId: DEFAULT_PALETTE_ID };
}
