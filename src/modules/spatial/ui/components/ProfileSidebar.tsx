import { useEffect, useState } from 'react';
import { Check, LogOut, X } from 'lucide-react';
import { useAuthStore } from '@core/store/auth.store';
import type { AvatarConfig } from '@core/types';
import { cn } from '@core/utils/cn';
import { getPresetFromConfig } from '@spatial/utils/avatar-presets';
import { AvatarPicker } from './AvatarPicker';
import { CharacterPortrait } from './CharacterSprite';

interface ProfileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Profile drawer: who you are and which character you walk around as. A new character is previewed here and only
 * saved (to `PATCH /users/me/avatar`, then broadcast to the office) on "Save character".
 */
export function ProfileSidebar({ isOpen, onClose }: ProfileSidebarProps) {
  const user = useAuthStore((s) => s.user);
  const updateAvatar = useAuthStore((s) => s.updateAvatar);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const logout = useAuthStore((s) => s.logout);

  const [pendingAvatar, setPendingAvatar] = useState<AvatarConfig | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (!saveSuccess) return;
    const timer = window.setTimeout(() => setSaveSuccess(false), 2000);
    return () => window.clearTimeout(timer);
  }, [saveSuccess]);

  if (!user) return null;

  const savedPreset = getPresetFromConfig(user.avatarConfig);
  const currentConfig = pendingAvatar ?? user.avatarConfig;
  const hasChanges = getPresetFromConfig(currentConfig).id !== savedPreset.id;
  const roleLabel = user.role === 'ORG_ADMIN' ? 'Admin' : 'Member';

  async function handleSave() {
    if (!pendingAvatar || !hasChanges) return;
    setSaveSuccess(false);
    await updateAvatar(pendingAvatar);
    // updateAvatar reports failures through the store instead of throwing.
    if (useAuthStore.getState().error) return;
    setPendingAvatar(null);
    setSaveSuccess(true);
  }

  function handleClose() {
    setPendingAvatar(null);
    setSaveSuccess(false);
    onClose();
  }

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="pointer-events-auto fixed inset-0 z-40 bg-black/40 backdrop-blur-sm animate-fadeIn"
          onClick={handleClose}
        />
      )}

      {/* Drawer */}
      <aside
        aria-label="Profile"
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={cn(
          'pointer-events-auto fixed right-0 top-0 z-50 flex h-full w-96 max-w-full flex-col border-l border-white/8 bg-slate-950/95 shadow-2xl backdrop-blur-xl transition-transform duration-300 ease-out',
          isOpen ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Profile</h2>
          <button
            onClick={handleClose}
            aria-label="Close profile"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/8 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Identity */}
        <div className="flex items-center gap-3 border-b border-white/8 px-5 pb-5 pt-2">
          <CharacterPortrait preset={savedPreset} size={52} />
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-white">{user.name}</p>
            <p className="truncate text-xs text-slate-400">
              {roleLabel}
              {user.company ? ` · ${user.company}` : ''}
            </p>
          </div>
        </div>

        {/* Character */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <AvatarPicker
            value={currentConfig}
            savedPresetId={savedPreset.id}
            onChange={(next) => {
              setPendingAvatar(next);
              setSaveSuccess(false);
            }}
          />

          {error && (
            <div className="mt-4 rounded-xl border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col gap-2 border-t border-white/8 px-5 py-4">
          <div className="flex gap-2">
            {hasChanges && (
              <button
                onClick={() => setPendingAvatar(null)}
                disabled={isLoading}
                className="rounded-xl border border-white/8 px-4 py-2.5 text-sm text-slate-300 transition-colors hover:bg-white/8 hover:text-white disabled:opacity-50"
              >
                Reset
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={!hasChanges || isLoading}
              className={cn(
                'flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all',
                hasChanges
                  ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/25 hover:bg-cyan-400'
                  : 'bg-white/[0.04] text-slate-500',
                isLoading && 'opacity-60',
              )}
            >
              {isLoading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : saveSuccess ? (
                <>
                  <Check className="h-4 w-4 text-emerald-300" />
                  <span className="text-emerald-200">Saved</span>
                </>
              ) : hasChanges ? (
                'Save character'
              ) : (
                'No changes'
              )}
            </button>
          </div>

          <button
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm text-slate-400 transition-colors hover:bg-white/8 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
