"use client";

import { ConfirmationDialog } from "./confirmation-dialog";
import type { useAdministratorSignOut } from "./use-administrator-sign-out";

export function SignOutConfirmation({
  action,
}: {
  action: ReturnType<typeof useAdministratorSignOut>;
}) {
  return action.confirming ? (
    <ConfirmationDialog
      title="Stop uploads and sign out?"
      description="Unfinished photo and song uploads in this tab will stop. Photos already uploaded stay in the library. Items already being finalized may still finish."
      busy={action.busy}
      error=""
      confirmLabel="Stop uploads and sign out"
      retryLabel="Try again"
      onConfirm={() => void action.confirm()}
      onCancel={action.cancel}
    />
  ) : null;
}
