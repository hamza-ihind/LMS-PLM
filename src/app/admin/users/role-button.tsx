"use client";

import { useActionState } from "react";
import { setUserRole } from "./actions";
import { Button } from "@/components/ui/button";

export function RoleButton({
  userId,
  role,
  label,
  variant = "outline",
  confirmMessage,
}: {
  userId: string;
  role: "USER" | "ADMIN" | "SUPER_ADMIN";
  label: string;
  variant?: "outline" | "ghost";
  /** Asks before submitting, for changes that can't be undone from the app. */
  confirmMessage?: string;
}) {
  const [state, action, pending] = useActionState(setUserRole, undefined);

  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="role" value={role} />
      {state?.error && <span className="text-xs text-destructive">{state.error}</span>}
      <Button
        type="submit"
        variant={variant}
        size="sm"
        disabled={pending}
        onClick={(event) => {
          if (confirmMessage && !window.confirm(confirmMessage)) event.preventDefault();
        }}
      >
        {label}
      </Button>
    </form>
  );
}
