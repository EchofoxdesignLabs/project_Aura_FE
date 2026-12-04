import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { apiClient } from '@core/api/api.client';
import { socketService } from '@core/services/socket.service';
import { useAuthStore } from '@core/store/auth.store';
import { useGameStore } from '@core/store/game.store';
import type { CompanyUser } from '@core/types';
import { Button } from '@core/ui/Button';

const ROLES = [
  { value: 'EMPLOYEE', label: 'Employee' },
  { value: 'ORG_ADMIN', label: 'Admin' },
];

/** ORG_ADMIN only: everyone in the company, with role changes, password reset links and removal. */
export function TeamModal({ onClose }: { onClose: () => void }) {
  const myId = useAuthStore((s) => s.user?.id);
  const [members, setMembers] = useState<CompanyUser[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resetLink, setResetLink] = useState<{ userId: string; url: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    apiClient
      .get<CompanyUser[]>('/users')
      .then(setMembers)
      .catch((loadError: Error) => setError(loadError.message));
  }, []);

  async function run(userId: string, action: () => Promise<void>) {
    setBusyId(userId);
    setError(null);
    try {
      await action();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Something went wrong.');
    } finally {
      setBusyId(null);
    }
  }

  function changeRole(member: CompanyUser, role: string) {
    return run(member.id, async () => {
      const updated = await apiClient.patch<CompanyUser>(`/users/${member.id}/role`, { role });
      setMembers((list) => list?.map((m) => (m.id === updated.id ? updated : m)) ?? null);
    });
  }

  function createResetLink(member: CompanyUser) {
    return run(member.id, async () => {
      const { resetUrl } = await apiClient.post<{ resetUrl: string }>(`/users/${member.id}/password-reset`);
      setResetLink({ userId: member.id, url: resetUrl });
      setCopied(false);
    });
  }

  function remove(member: CompanyUser) {
    if (!window.confirm(`Remove ${member.name}? Their account is deleted and they are signed out.`)) return;
    void run(member.id, async () => {
      await apiClient.delete(`/users/${member.id}`);
      setMembers((list) => list?.filter((m) => m.id !== member.id) ?? null);

      // The server has already freed their desk. This tells everyone in the office.
      if (!socketService.isConnected()) return;
      for (const zone of useGameStore.getState().zones) {
        if (zone.assignedUserId === member.id) {
          await socketService.request('desk:unassign', { zoneId: zone.id }).catch(() => undefined);
        }
      }
    });
  }

  async function copyLink(url: string) {
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      // Phaser listens on window and would walk the avatar while you use the keyboard here.
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />

      <div
        role="dialog"
        aria-label="Team"
        className="relative flex max-h-[85vh] w-full max-w-2xl flex-col rounded-3xl border border-white/10 bg-slate-900/90 p-8 text-white shadow-2xl backdrop-blur-xl animate-scaleIn"
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-6 top-6 text-slate-400 transition-colors hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="mb-6 text-2xl font-semibold tracking-tight">Team</h2>

        {error ? (
          <div className="mb-4 rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
            {error}
          </div>
        ) : null}

        {!members && !error ? <p className="text-sm text-slate-400">Loading...</p> : null}

        <ul className="-mr-4 divide-y divide-white/8 overflow-y-auto pr-4">
          {members?.map((member) => {
            const isMe = member.id === myId;
            const isBusy = busyId === member.id;
            return (
              <li key={member.id} className="py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="min-w-40 flex-1">
                    <p className="truncate text-sm font-medium">
                      {member.name}
                      {isMe ? <span className="text-slate-400"> (you)</span> : null}
                    </p>
                    <p className="truncate text-xs text-slate-400">{member.email}</p>
                  </div>

                  <select
                    aria-label={`Role of ${member.name}`}
                    value={member.role}
                    disabled={isMe || isBusy}
                    onChange={(e) => void changeRole(member, e.target.value)}
                    className="h-10 rounded-2xl border border-white/10 bg-slate-950 px-3 text-sm outline-none focus:border-cyan-300/45 disabled:opacity-50"
                  >
                    {ROLES.map((role) => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                  <Button size="sm" variant="secondary" disabled={isBusy} onClick={() => void createResetLink(member)}>
                    Reset password
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-rose-300 hover:text-rose-200"
                    disabled={isMe || isBusy}
                    onClick={() => remove(member)}
                  >
                    Remove
                  </Button>
                </div>

                {resetLink?.userId === member.id ? (
                  <div className="mt-3 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-3">
                    <div className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 select-all truncate font-mono text-xs text-slate-300">
                        {resetLink.url}
                      </span>
                      <Button size="sm" onClick={() => void copyLink(resetLink.url)}>
                        {copied ? 'Copied!' : 'Copy link'}
                      </Button>
                    </div>
                    <p className="mt-2 text-xs text-slate-400">
                      Send this only to {isMe ? 'yourself' : member.name}. It works once and expires in 24 hours.
                    </p>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
