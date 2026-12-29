'use client';

import { startTransition, useActionState, useMemo, useOptimistic, useState } from 'react';
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table';
import { removeMemberAction, updateMemberRoleAction } from '../data/actions';
import type { MemberWithLogin } from '../types';
import { useActionToast } from '@/shared/hooks/use-action-toast';
import { buildFormData } from '@/shared/lib/form-data';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';
import { TableCard } from '@/shared/ui/table-card';
import { EmptyState } from '@/shared/ui/empty-state';

// CO-705: a member's role/remove state (useActionState + useOptimistic
// for both, two AlertDialogs) needs the whole row — a removed member
// disappears entirely, a role change affects more than one cell — so
// MemberRow stays a row-level component rather than decomposing into
// per-column cell renderers. useReactTable is only here to drive real
// header cells and a stable per-row id (same getRowId lesson CO-704
// learned the hard way); the body still renders through MemberRow
// directly rather than the shared <DataTable>, whose flexRender-per-
// cell body shape doesn't fit a row this interdependent.
const MEMBER_COLUMNS: ColumnDef<MemberWithLogin>[] = [
  { id: 'member', header: 'Member' },
  { id: 'role', header: 'Role' },
  { id: 'source', header: 'Source' },
  { id: 'actions', header: '' },
];

function MemberRow({ member }: { member: MemberWithLogin }) {
  const [roleState, roleAction, roleIsPending] = useActionState(updateMemberRoleAction, null);
  const [removeState, removeAction, removeIsPending] = useActionState(removeMemberAction, null);
  useActionToast(roleState, 'Role updated.');
  useActionToast(removeState, 'Member removed.');
  // CO-606: only the admin→non-admin transition gets a confirming
  // step — every other role change (viewer↔resumer, promoting to
  // admin) keeps its existing no-friction auto-submit. The Select
  // itself never shows the pending value while this dialog is open
  // (it's controlled by member.role, untouched until a real
  // confirmed submission lands and revalidation updates that prop).
  const [pendingDemoteTo, setPendingDemoteTo] = useState<string | null>(null);
  const [removeConfirmOpen, setRemoveConfirmOpen] = useState(false);
  // CO-607: both gated behind CO-606's own confirmation already — the
  // admin has explicitly confirmed a demote or a removal before either
  // of these fires, so showing the result instantly (before the round
  // trip resolves) is honest, not presumptuous. React automatically
  // reverts each back to its real base value (member.role / presence
  // in the list) once the transition settles without a matching real
  // change, i.e. on a server-side failure.
  const [optimisticRole, setOptimisticRole] = useOptimistic(member.role);
  const [optimisticallyRemoved, setOptimisticallyRemoved] = useOptimistic(false);

  // Dispatched directly (not via a real <form action={roleAction}>
  // submission) — confirmed for real that React 19 calls the native
  // HTMLFormElement.reset() after a <form action={...}> submission
  // resolves, and Radix's Select listens for that same 'reset' event
  // (correctly, for native-form-reset accessibility) and reports its
  // own original mount-time value back through onValueChange — which
  // immediately re-triggered a second, reverting submission. Calling
  // the action function directly has no real form submission for
  // either mechanism to react to.
  function submitRoleChange(role: string) {
    startTransition(() => {
      setOptimisticRole(role as typeof member.role);
      roleAction(buildFormData({ projectId: member.project_id, userId: member.user_id, role }));
    });
  }

  function onRoleChange(role: string) {
    if (member.role === 'admin' && role !== 'admin') {
      setPendingDemoteTo(role);
      return;
    }
    submitRoleChange(role);
  }

  function submitRemove() {
    startTransition(() => {
      setOptimisticallyRemoved(true);
      removeAction(buildFormData({ projectId: member.project_id, userId: member.user_id }));
    });
  }

  const name = member.login ?? member.email ?? member.user_id;

  if (optimisticallyRemoved) return null;

  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="bg-muted text-muted-foreground flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-medium uppercase"
          >
            {name.slice(0, 2)}
          </span>
          <div>
            <div className="text-foreground font-medium">{name}</div>
            {member.email && member.email !== name && (
              <div className="text-muted-foreground text-xs">{member.email}</div>
            )}
          </div>
        </div>
      </TableCell>
      <TableCell>
        <Select value={optimisticRole} disabled={roleIsPending} onValueChange={onRoleChange}>
          <SelectTrigger size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="viewer">viewer</SelectItem>
            <SelectItem value="resumer">resumer</SelectItem>
            <SelectItem value="admin">admin</SelectItem>
          </SelectContent>
        </Select>
        {roleState?.error && (
          <span className="text-destructive ml-2 text-xs">{roleState.error}</span>
        )}
        <AlertDialog
          open={pendingDemoteTo !== null}
          onOpenChange={(open) => !open && setPendingDemoteTo(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove {name}&apos;s admin access?</AlertDialogTitle>
              <AlertDialogDescription>
                They&apos;ll move to {pendingDemoteTo} and lose every admin-only action on this
                project — managing members, redaction config, and viewing other projects&apos; audit
                logs.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (pendingDemoteTo) submitRoleChange(pendingDemoteTo);
                  setPendingDemoteTo(null);
                }}
              >
                Remove admin access
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </TableCell>
      <TableCell>
        <Badge variant={member.source === 'manual' ? 'secondary' : 'outline'}>
          {member.source}
        </Badge>
      </TableCell>
      <TableCell>
        <Button
          type="button"
          variant="link"
          size="xs"
          disabled={removeIsPending}
          className="text-destructive h-auto p-0 text-xs"
          onClick={() => setRemoveConfirmOpen(true)}
        >
          Remove
        </Button>
        <AlertDialog open={removeConfirmOpen} onOpenChange={setRemoveConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove {name} from this project?</AlertDialogTitle>
              <AlertDialogDescription>
                They&apos;ll lose access immediately — they won&apos;t be able to see, pull, or
                resume any session on this project until someone adds them back.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  submitRemove();
                  setRemoveConfirmOpen(false);
                }}
              >
                Remove
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </TableCell>
    </TableRow>
  );
}

export function MembersTable({ members }: { members: MemberWithLogin[] }) {
  const table = useReactTable({
    data: members,
    columns: MEMBER_COLUMNS,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (m) => m.user_id,
  });
  const headerGroups = useMemo(() => table.getHeaderGroups(), [table]);

  if (members.length === 0) {
    return <EmptyState className="mt-4">No members on this project yet.</EmptyState>;
  }

  return (
    <TableCard className="mt-4">
      <Table>
        <TableHeader>
          {headerGroups.map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <MemberRow key={row.id} member={row.original} />
          ))}
        </TableBody>
      </Table>
    </TableCard>
  );
}
