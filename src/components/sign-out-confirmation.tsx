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
      title={
        action.hasUnfinishedUploads
          ? "Stop uploads and sign out?"
          : "Sign out of the garden?"
      }
      description={
        action.hasUnfinishedUploads
          ? "Unfinished photo and song uploads in this tab will stop. Photos already uploaded stay in the library. Items already being finalized may still finish."
          : "You’ll need to sign in again to manage the garden."
      }
      busy={action.busy}
      error=""
      confirmLabel={
        action.hasUnfinishedUploads ? "Stop uploads and sign out" : "Sign out"
      }
      retryLabel="Try again"
      onConfirm={() => void action.confirm()}
      onCancel={action.cancel}
    />
  ) : null;
}
