import { useState, type ReactNode } from 'react';
import { RotateCcw, RotateCw } from 'lucide-react';
import type { AvatarConfig } from '@core/types';
import { cn } from '@core/utils/cn';
import { AVATAR_PRESETS, getPreset, withPreset, type AvatarPreset } from '@spatial/utils/avatar-presets';
import {
  BODY_CROP,
  CHARACTER_FACINGS,
  CHARACTER_FEET_Y,
  type CharacterAction,
  type CharacterFacing,
  type FrameCrop,
} from '@spatial/utils/character-sheet';
import { CharacterPortrait, CharacterSprite } from './CharacterSprite';

/** Card crop: idle-se fits in 56 px, so five cards fit the sidebar. */
const CARD_CROP: FrameCrop = { x: 4, y: 8, w: 56, h: 118 };

interface AvatarPickerProps {
  /** Currently selected config. Omit for defaults. */
  value?: AvatarConfig;
  /** Called with the full config when the user picks a character (the palette is kept). */
  onChange: (next: AvatarConfig) => void;
  /** Preset the user has saved, marked "Current" (profile only). */
  savedPresetId?: string;
  /** Small layout for the auth forms. */
  compact?: boolean;
}

export function AvatarPicker({ value, onChange, savedPresetId, compact = false }: AvatarPickerProps) {
  const selected = getPreset(value?.presetId);
  // A pick plays a wave on the stage, then settles to idle.
  const [stageAction, setStageAction] = useState<CharacterAction>('idle');
  const [stageFacing, setStageFacing] = useState<CharacterFacing>('s');

  function select(preset: AvatarPreset) {
    if (preset.id === selected.id) return;
    onChange(withPreset(value, preset));
    setStageFacing('s');
    setStageAction('wave');
  }

  if (compact) {
    return (
      <div className="flex items-center gap-4">
        <StageFigure preset={selected} action={stageAction} facing="s" scale={1} onActionEnd={() => setStageAction('idle')} />
        <div className="flex min-w-0 flex-col gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-100">{selected.label}</p>
            <p className="text-xs text-slate-400">{selected.description}</p>
          </div>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Character">
            {AVATAR_PRESETS.map((preset) => {
              const isSelected = preset.id === selected.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  title={`${preset.label}: ${preset.description}`}
                  onClick={() => select(preset)}
                  className={cn(
                    'rounded-full transition-transform duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60',
                    isSelected ? 'scale-110' : 'opacity-70 hover:scale-105 hover:opacity-100',
                  )}
                >
                  <CharacterPortrait preset={preset} size={40} ring={isSelected} />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const facingIndex = CHARACTER_FACINGS.indexOf(stageFacing);
  function turn(step: 1 | -1) {
    setStageAction('idle');
    setStageFacing(CHARACTER_FACINGS[(facingIndex + step + CHARACTER_FACINGS.length) % CHARACTER_FACINGS.length]);
  }

  return (
    <div className="flex flex-col gap-4">
      {/* ── Stage ── */}
      <div
        className="relative flex flex-col items-center overflow-hidden rounded-2xl border border-white/8 px-4 pb-4 pt-5 transition-colors duration-300"
        style={{ background: `radial-gradient(120% 80% at 50% 85%, ${selected.accentColorCss}2e, transparent 70%), #0b1222` }}
      >
        {savedPresetId && (
          <span
            className={cn(
              'absolute left-3 top-3 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
              savedPresetId === selected.id ? 'bg-white/8 text-slate-300' : 'bg-cyan-400/15 text-cyan-200',
            )}
          >
            {savedPresetId === selected.id ? 'Current' : 'Preview'}
          </span>
        )}

        <div className="flex w-full items-center justify-between">
          <TurnButton label="Turn left" onClick={() => turn(-1)}>
            <RotateCcw className="h-4 w-4" />
          </TurnButton>
          <StageFigure
            preset={selected}
            action={stageAction}
            facing={stageFacing}
            scale={2}
            onActionEnd={() => setStageAction('idle')}
          />
          <TurnButton label="Turn right" onClick={() => turn(1)}>
            <RotateCw className="h-4 w-4" />
          </TurnButton>
        </div>

        <p className="mt-3 text-base font-semibold text-white">{selected.label}</p>
        <p className="text-xs text-slate-400">{selected.description}</p>
      </div>

      {/* ── Characters ── */}
      <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Character</p>
      <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Character">
        {AVATAR_PRESETS.map((preset) => (
          <CharacterCard
            key={preset.id}
            preset={preset}
            isSelected={preset.id === selected.id}
            isSaved={preset.id === savedPresetId}
            onSelect={() => select(preset)}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Parts ───

function StageFigure({
  preset,
  action,
  facing,
  scale,
  onActionEnd,
}: {
  preset: AvatarPreset;
  action: CharacterAction;
  facing: CharacterFacing;
  scale: number;
  onActionEnd: () => void;
}) {
  const feetTop = (CHARACTER_FEET_Y - BODY_CROP.y) * scale;
  return (
    <div className="relative">
      {/* Ground shadow under the feet, like the engine-drawn one in the world (R-42). */}
      <span
        aria-hidden
        className="absolute left-1/2 -translate-x-1/2 rounded-[50%] bg-black/35"
        style={{
          top: feetTop - 5 * scale,
          width: 28 * scale,
          height: 10 * scale,
          boxShadow: `0 0 0 ${scale}px ${preset.accentColorCss}cc`,
        }}
      />
      <CharacterSprite
        preset={preset}
        action={action}
        facing={facing}
        crop={BODY_CROP}
        scale={scale}
        onActionEnd={onActionEnd}
      />
    </div>
  );
}

function CharacterCard({
  preset,
  isSelected,
  isSaved,
  onSelect,
}: {
  preset: AvatarPreset;
  isSelected: boolean;
  isSaved: boolean;
  onSelect: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      title={`${preset.label}: ${preset.description}`}
      onClick={onSelect}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className={cn(
        'group flex flex-col items-center gap-1 rounded-xl border pb-1.5 pt-1 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60',
        isSelected ? 'border-transparent bg-white/[0.06]' : 'border-white/6 bg-white/[0.02] hover:bg-white/[0.05]',
      )}
      style={isSelected ? { boxShadow: `inset 0 0 0 2px ${preset.accentColorCss}` } : undefined}
    >
      <CharacterSprite
        preset={preset}
        action={hovered ? 'walk' : 'idle'}
        facing="se"
        crop={CARD_CROP}
        still={!hovered && !isSelected}
      />
      <span className={cn('text-[11px] font-medium', isSelected ? 'text-white' : 'text-slate-400')}>
        {preset.label}
      </span>
      <span
        className={cn('h-1 w-1 rounded-full', isSaved ? 'opacity-100' : 'opacity-0')}
        style={{ backgroundColor: preset.accentColorCss }}
        title={isSaved ? 'Current' : undefined}
      />
    </button>
  );
}

function TurnButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-white/8 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
    >
      {children}
    </button>
  );
}
