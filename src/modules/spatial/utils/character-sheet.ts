/**
 * Character sheet geometry for React previews (`CharacterSprite`). Phaser reads the Aseprite JSON instead.
 *
 * Every character sheet shares one layout (R-36, R-62): 64×128 frames, one row per tag in the order below, frames
 * left to right, feet pivot at (32, 120). Directions e, sw and ne are not drawn; they play w, se and nw mirrored
 * (R-14). If the export layout changes, update `CHARACTER_TAGS` from `public/assets/characters/*.json`
 * (`meta.frameTags`).
 */

export const CHARACTER_FRAME = { width: 64, height: 128 } as const;
/** Every sheet is 6 frames wide. Height varies (newer sheets add rows after wave-se), so it is never assumed. */
export const CHARACTER_SHEET_WIDTH = 384;
export const CHARACTER_FEET_Y = 120;

export interface CharacterTag {
  row: number;
  frames: number;
  frameMs: number;
  loop: boolean;
}

const CHARACTER_TAGS = {
  'idle-s': { row: 0, frames: 2, frameMs: 500, loop: true },
  'idle-se': { row: 1, frames: 2, frameMs: 500, loop: true },
  'idle-w': { row: 2, frames: 2, frameMs: 500, loop: true },
  'idle-nw': { row: 3, frames: 2, frameMs: 500, loop: true },
  'idle-n': { row: 4, frames: 2, frameMs: 500, loop: true },
  'walk-s': { row: 5, frames: 6, frameMs: 100, loop: true },
  'walk-se': { row: 6, frames: 6, frameMs: 100, loop: true },
  'walk-w': { row: 7, frames: 6, frameMs: 100, loop: true },
  'walk-nw': { row: 8, frames: 6, frameMs: 100, loop: true },
  'walk-n': { row: 9, frames: 6, frameMs: 100, loop: true },
  'wave-s': { row: 14, frames: 6, frameMs: 100, loop: false },
  'wave-se': { row: 15, frames: 6, frameMs: 100, loop: false },
} satisfies Record<string, CharacterTag>;

type DrawnTag = keyof typeof CHARACTER_TAGS;
export type CharacterAction = 'idle' | 'walk' | 'wave';
export type CharacterFacing = 's' | 'se' | 'e' | 'ne' | 'n' | 'nw' | 'w' | 'sw';

/** Clockwise as seen on screen, for turntable controls. */
export const CHARACTER_FACINGS: readonly CharacterFacing[] = ['s', 'sw', 'w', 'nw', 'n', 'ne', 'e', 'se'];

const MIRRORED: Partial<Record<CharacterFacing, CharacterFacing>> = { e: 'w', sw: 'se', ne: 'nw' };

/** Region of the 64×128 frame to show, in art pixels. */
export interface FrameCrop {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const FULL_FRAME_CROP: FrameCrop = { x: 0, y: 0, w: CHARACTER_FRAME.width, h: CHARACTER_FRAME.height };
/** Head and a little shoulder, for round portraits. */
export const PORTRAIT_CROP: FrameCrop = { x: 8, y: 8, w: 48, h: 48 };
/** The whole figure with the empty frame margins trimmed. */
export const BODY_CROP: FrameCrop = { x: 0, y: 8, w: 64, h: 118 };

/** The drawn tag and mirroring for an action facing a direction, e.g. walk + e → walk-w mirrored. */
export function resolveCharacterTag(
  action: CharacterAction,
  facing: CharacterFacing,
): { tag: CharacterTag; flip: boolean } {
  const mirror = MIRRORED[facing];
  const drawn = mirror ?? facing;
  const key = `${action}-${drawn}`;
  if (key in CHARACTER_TAGS) return { tag: CHARACTER_TAGS[key as DrawnTag], flip: mirror !== undefined };
  // Wave is only drawn facing s and se; any other facing waves facing se.
  if (action === 'wave') return { tag: CHARACTER_TAGS['wave-se'], flip: false };
  return { tag: CHARACTER_TAGS[`idle-${drawn}` as DrawnTag] ?? CHARACTER_TAGS['idle-s'], flip: mirror !== undefined };
}
