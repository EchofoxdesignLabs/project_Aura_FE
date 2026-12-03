import type { CSSProperties } from 'react';
import { assetUrl } from '@core/utils/asset-url';
import { cn } from '@core/utils/cn';
import type { AvatarPreset } from '@spatial/utils/avatar-presets';
import {
  CHARACTER_FRAME,
  CHARACTER_SHEET_WIDTH,
  FULL_FRAME_CROP,
  PORTRAIT_CROP,
  resolveCharacterTag,
  type CharacterAction,
  type CharacterFacing,
  type FrameCrop,
} from '@spatial/utils/character-sheet';

interface CharacterSpriteProps {
  preset: AvatarPreset;
  action?: CharacterAction;
  facing?: CharacterFacing;
  /** Region of the frame to show. Defaults to the whole frame. */
  crop?: FrameCrop;
  /** Art-pixel scale. Whole numbers stay pixel-perfect. */
  scale?: number;
  /** Hold the first frame instead of animating. */
  still?: boolean;
  /** Fires when a non-looping action (wave) finishes. */
  onActionEnd?: () => void;
  className?: string;
}

/**
 * Draws one character pose straight from its Aseprite sheet, for React UI (pickers, pills, profile).
 * Animation is a CSS `steps()` slide along the tag's row (`aura-sprite-strip` in index.css), so it costs no JS per frame.
 */
export function CharacterSprite({
  preset,
  action = 'idle',
  facing = 's',
  crop = FULL_FRAME_CROP,
  scale = 1,
  still = false,
  onActionEnd,
  className,
}: CharacterSpriteProps) {
  const { tag, flip } = resolveCharacterTag(action, facing);
  const animate = !still && tag.frames > 1;
  const { width: frameW, height: frameH } = CHARACTER_FRAME;

  // The full frame is shifted inside the crop window. When mirrored, the crop comes from the mirrored frame so the
  // figure stays in the same place.
  const cropX = flip ? frameW - crop.x - crop.w : crop.x;

  const frameStyle: CSSProperties & Record<'--strip', string> = {
    width: frameW * scale,
    height: frameH * scale,
    marginLeft: -cropX * scale,
    marginTop: -crop.y * scale,
    backgroundImage: `url(${assetUrl(`assets/characters/${preset.sheet}.png`)})`,
    // Height is `auto` so sheets with extra rows keep their aspect ratio.
    backgroundSize: `${CHARACTER_SHEET_WIDTH * scale}px auto`,
    backgroundPosition: `0px ${-tag.row * frameH * scale}px`,
    backgroundRepeat: 'no-repeat',
    imageRendering: 'pixelated',
    transform: flip ? 'scaleX(-1)' : undefined,
    '--strip': `${-tag.frames * frameW * scale}px`,
    animation: animate
      ? `aura-sprite-strip ${tag.frames * tag.frameMs}ms steps(${tag.frames}) ${tag.loop ? 'infinite' : '1'}`
      : undefined,
  };

  return (
    <div
      className={cn('relative shrink-0 overflow-hidden', className)}
      style={{ width: crop.w * scale, height: crop.h * scale }}
      role="img"
      aria-label={preset.label}
    >
      <div
        // Remount when the sheet or tag changes so a one-shot action always starts from its first frame.
        key={`${preset.sheet}:${tag.row}`}
        style={frameStyle}
        onAnimationEnd={tag.loop ? undefined : onActionEnd}
      />
    </div>
  );
}

interface CharacterPortraitProps {
  preset: AvatarPreset;
  /** Outer diameter in CSS px. */
  size: number;
  /** Draw the accent ring. */
  ring?: boolean;
  className?: string;
}

/** Round head-and-shoulders portrait of a character, facing the viewer. */
export function CharacterPortrait({ preset, size, ring = true, className }: CharacterPortraitProps) {
  return (
    <div
      className={cn('relative flex shrink-0 items-end justify-center overflow-hidden rounded-full', className)}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 50% 35%, ${preset.accentColorCss}55, #0f172a 75%)`,
      }}
    >
      <CharacterSprite preset={preset} crop={PORTRAIT_CROP} scale={size / PORTRAIT_CROP.w} still />
      {ring && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{ boxShadow: `inset 0 0 0 2px ${preset.accentColorCss}` }}
        />
      )}
    </div>
  );
}
