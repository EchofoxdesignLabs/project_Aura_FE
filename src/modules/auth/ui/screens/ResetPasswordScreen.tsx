import { useState } from 'react';
import { useAuthStore } from '@core/store/auth.store';
import { Button } from '@core/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@core/ui/Card';
import { Input } from '@core/ui/Input';

/** `/reset-password#<token>`, from the link an admin creates in the Team window. */
export function ResetPasswordScreen() {
  const resetPassword = useAuthStore((s) => s.resetPassword);
  const isLoading = useAuthStore((s) => s.isLoading);
  const storeError = useAuthStore((s) => s.error);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const error = validationError ?? storeError;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirmPassword) {
      setValidationError('Passwords do not match.');
      return;
    }
    setValidationError(null);

    await resetPassword(window.location.hash.slice(1), password);
    // resetPassword reports failures through the store instead of throwing.
    if (!useAuthStore.getState().error) window.location.replace('/');
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4 text-white">
      <Card className="w-full max-w-md border-white/12 bg-slate-950/72">
        <CardHeader>
          <CardTitle>Choose a new password</CardTitle>
          <CardDescription>You'll be signed in right after.</CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="mb-6 rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="New Password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              hint="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Input
              label="Confirm Password"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <Button type="submit" className="w-full" isLoading={isLoading}>
              Save and sign in
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
