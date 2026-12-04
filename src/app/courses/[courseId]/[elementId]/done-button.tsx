"use client";

import { useTransition } from "react";
import { Check } from "lucide-react";
import { setElementDone } from "../../actions";
import { Button } from "@/components/ui/button";

export function DoneButton({ elementId, done }: { elementId: string; done: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant={done ? "outline" : "default"}
      disabled={pending}
      onClick={() => startTransition(() => setElementDone(elementId, !done))}
    >
      {done ? (
        <>
          <Check className="size-4 text-done" /> Done, click to undo
        </>
      ) : (
        "Mark as done"
      )}
    </Button>
  );
}
