"use client";

import { Button } from "@/components/ui/button";

/** A submit button that asks for confirmation first. Use inside a <form action={...}>. */
export function ConfirmButton({
  message,
  children,
  ...props
}: React.ComponentProps<typeof Button> & { message: string }) {
  return (
    <Button
      type="submit"
      {...props}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </Button>
  );
}
