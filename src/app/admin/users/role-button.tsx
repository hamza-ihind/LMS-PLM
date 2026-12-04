"use client";

import { useActionState } from "react";
import { setUserRole } from "./actions";
import { Button } from "@/components/ui/button";

export function RoleButton({ userId, isAdmin }: { userId: string; isAdmin: boolean }) {
  const [state, action, pending] = useActionState(setUserRole, undefined);

  return (
    <form action={action} className="flex items-center justify-end gap-2">
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="role" value={isAdmin ? "USER" : "ADMIN"} />
      {state?.error && <span className="text-xs text-destructive">{state.error}</span>}
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {isAdmin ? "Remove admin" : "Make admin"}
      </Button>
    </form>
  );
}
