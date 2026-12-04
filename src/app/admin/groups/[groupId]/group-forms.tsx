"use client";

import { useActionState, useRef, useEffect } from "react";
import { addGroupMember, updateGroup, type GroupFormState } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function GroupDetailsForm({
  group,
}: {
  group: { id: string; name: string; description: string | null };
}) {
  const [state, action, pending] = useActionState<GroupFormState, FormData>(
    updateGroup.bind(null, group.id),
    undefined,
  );
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" defaultValue={group.name} required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="description">Description</Label>
        <Input id="description" name="description" defaultValue={group.description ?? ""} />
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        {state?.error && <span className="text-sm text-destructive">{state.error}</span>}
        {state?.saved && !pending && <span className="text-sm text-muted-foreground">Saved.</span>}
      </div>
    </form>
  );
}

export function AddMemberForm({ groupId }: { groupId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<GroupFormState, FormData>(
    addGroupMember.bind(null, groupId),
    undefined,
  );
  useEffect(() => {
    if (state?.saved) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-2">
      <div className="flex max-w-md items-center gap-2">
        <Input name="email" type="email" placeholder="user@example.com" aria-label="Member email" required className="h-8" />
        <Button type="submit" variant="outline" size="sm" disabled={pending}>
          Add member
        </Button>
      </div>
      {state?.error && <span className="text-sm text-destructive">{state.error}</span>}
    </form>
  );
}
