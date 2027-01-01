'use client';

import { startTransition, useActionState, useOptimistic } from 'react';
import { renameSessionAction } from '@/modules/sessions/data/actions';
import { useActionToast } from '@/shared/hooks/use-action-toast';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';

// CO-405: renames a session from the viewer's header — shown only when the
// page has already determined the current viewer is the session's
// owner or a project admin (see the page's own canRename computation).
// RLS is still the real enforcement for the write itself, same as
// every other mutation in this codebase.
export function RenameControl({ sessionId, title }: { sessionId: string; title: string | null }) {
  const [state, action, isPending] = useActionState(renameSessionAction, null);
  useActionToast(state, 'Session renamed.');
  // CO-607: the input stays an uncontrolled field (free typing, no
  // fighting React state on every keystroke) — `key` forces it to
  // remount with a fresh defaultValue whenever the optimistic title
  // changes. On success, that's the same text the user already typed
  // (no visible change). On a validation/RLS error, React
  // automatically collapses the optimistic value back to the real
  // `title` prop once the transition settles, remounting the input
  // with the *original* title — visibly discarding the rejected edit
  // rather than leaving it sitting there with only a small error line
  // explaining why it didn't save.
  const [optimisticTitle, setOptimisticTitle] = useOptimistic(title ?? '');

  function handleSubmit(formData: FormData) {
    const newTitle = (formData.get('title') ?? '').toString();
    startTransition(() => {
      setOptimisticTitle(newTitle);
      action(formData);
    });
  }

  return (
    <form action={handleSubmit} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="sessionId" value={sessionId} />
      <Input
        key={optimisticTitle}
        name="title"
        aria-label="Session title"
        defaultValue={optimisticTitle}
        placeholder="(untitled session)"
        maxLength={200}
        disabled={isPending}
        className="hover:border-input -ml-2 field-sizing-content h-9 w-auto max-w-full min-w-0 border-transparent px-2 text-xl font-semibold tracking-tight md:text-xl dark:bg-transparent"
      />
      <Button type="submit" variant="ghost" size="sm" disabled={isPending}>
        {isPending ? 'Saving…' : 'Rename'}
      </Button>
      {state?.error && <p className="text-destructive w-full text-xs">{state.error}</p>}
    </form>
  );
}
