'use client';

import { useActionState, useState, useTransition } from 'react';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { lookupDeviceLogin, startDeviceApproval } from '../data/device-actions';
import { deviceAuthorizeUrl } from '../lib/device-login';

export function DeviceApproval({ account }: { account: string }) {
  const [state, lookup, isLooking] = useActionState(lookupDeviceLogin, null);
  const [error, setError] = useState<string | null>(null);
  const [isApproving, startApproving] = useTransition();
  const login = state && 'login' in state ? state.login : null;

  function approve(userCode: string) {
    startApproving(async () => {
      const result = await startDeviceApproval(userCode);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      // Navigated here, not redirected by the action: the CSP's
      // form-action 'self' blocks a form post that redirects elsewhere.
      window.location.assign(
        deviceAuthorizeUrl(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          window.location.origin,
          result.codeChallenge,
        ),
      );
    });
  }

  if (login) {
    return (
      <div className="flex w-full max-w-sm flex-col gap-4 text-center">
        <p className="text-foreground text-sm">
          A machine named <strong className="font-semibold">{login.hostname}</strong> asked to sign
          in at {new Date(login.createdAt).toLocaleTimeString()}.
        </p>
        <p className="text-destructive text-sm">
          Approving signs that machine in as you ({account}). Only continue if you just ran{' '}
          <code>carryon login --device</code> yourself. If someone sent you this code, close this
          page.
        </p>
        <Button type="button" onClick={() => approve(login.userCode)} disabled={isApproving}>
          {isApproving ? 'Redirecting…' : 'Approve'}
        </Button>
        {error && <p className="text-destructive text-sm">{error}</p>}
      </div>
    );
  }

  return (
    <form action={lookup} className="flex w-full max-w-sm flex-col gap-3 text-left">
      <Label htmlFor="userCode">Code shown in your terminal</Label>
      <Input
        id="userCode"
        name="userCode"
        placeholder="XXXX-XXXX"
        autoComplete="off"
        maxLength={20}
        required
        className="h-12 text-center font-mono text-lg tracking-widest uppercase md:text-lg"
      />
      <Button type="submit" disabled={isLooking}>
        {isLooking ? 'Checking…' : 'Continue'}
      </Button>
      {state && 'error' in state && <p className="text-destructive text-sm">{state.error}</p>}
    </form>
  );
}
