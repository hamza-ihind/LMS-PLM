"use client";

import { useActionState, useState } from "react";
import { updateCourse, type CourseFormState } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  course: {
    id: string;
    title: string;
    description: string | null;
    visibility: "PUBLIC" | "PRIVATE";
    groupIds: string[];
  };
  groups: { id: string; name: string }[];
};

export function CourseDetailsForm({ course, groups }: Props) {
  const [state, action, pending] = useActionState<CourseFormState, FormData>(
    updateCourse.bind(null, course.id),
    undefined,
  );
  const [visibility, setVisibility] = useState(course.visibility);

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" defaultValue={course.title} required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="description">Description</Label>
        <textarea
          id="description"
          name="description"
          defaultValue={course.description ?? ""}
          rows={3}
          className="rounded-md border border-input bg-transparent px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Who can see it</legend>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name="visibility"
            value="PUBLIC"
            checked={visibility === "PUBLIC"}
            onChange={() => setVisibility("PUBLIC")}
          />
          Everyone who is signed in
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name="visibility"
            value="PRIVATE"
            checked={visibility === "PRIVATE"}
            onChange={() => setVisibility("PRIVATE")}
          />
          Only selected groups
        </label>
        {visibility === "PRIVATE" && (
          <div className="ml-6 flex flex-col gap-1.5 rounded-md border p-3">
            {groups.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No groups yet. Create one under Admin → Groups.
              </p>
            ) : (
              groups.map((group) => (
                <label key={group.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="groupIds"
                    value={group.id}
                    defaultChecked={course.groupIds.includes(group.id)}
                  />
                  {group.name}
                </label>
              ))
            )}
          </div>
        )}
      </fieldset>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save details"}
        </Button>
        {state?.error && <span className="text-sm text-destructive">{state.error}</span>}
        {state?.saved && !pending && <span className="text-sm text-muted-foreground">Saved.</span>}
      </div>
    </form>
  );
}
