"use client";

import { LogOut } from "lucide-react";
import { useAdministratorSignOut } from "./use-administrator-sign-out";
import { SignOutConfirmation } from "./sign-out-confirmation";

export function PublicSignOut({ accountId }: { accountId: string }) {
  const action = useAdministratorSignOut(accountId);
  return (
    <li className="public-menu-sign-out-item">
      <button
        type="button"
        className="public-menu-action public-menu-sign-out"
        disabled={!action.ready || action.busy}
        onClick={action.request}
      >
        <LogOut aria-hidden="true" />
        <span className="public-menu-label">
          {action.busy ? "Signing Out…" : "Sign Out"}
        </span>
      </button>
      {action.error && <p role="alert">{action.error}</p>}
      <SignOutConfirmation action={action} />
    </li>
  );
}
