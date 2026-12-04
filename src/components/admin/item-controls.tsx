import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PendingButton } from "@/components/admin/pending-button";

type Action = () => Promise<void>;

/** Inline title editor: an input and a Save button. */
export function RenameForm({
  action,
  defaultValue,
  label,
  className,
}: {
  action: (formData: FormData) => Promise<void>;
  defaultValue: string;
  label: string;
  className?: string;
}) {
  return (
    <form action={action} className={`flex min-w-0 flex-1 items-center gap-2 ${className ?? ""}`}>
      <Input name="title" defaultValue={defaultValue} aria-label={label} required className="h-8" />
      <PendingButton variant="ghost" size="sm">
        Save
      </PendingButton>
    </form>
  );
}

/** Add-item form: an input and a button. */
export function AddForm({
  action,
  placeholder,
  button,
}: {
  action: (formData: FormData) => Promise<void>;
  placeholder: string;
  button: string;
}) {
  return (
    <form action={action} className="flex items-center gap-2">
      <Input name="title" placeholder={placeholder} aria-label={placeholder} required className="h-8" />
      <PendingButton variant="outline" size="sm">
        {button}
      </PendingButton>
    </form>
  );
}

/** Move up, move down and delete buttons for one item. */
export function ItemControls({
  onUp,
  onDown,
  onDelete,
  isFirst,
  isLast,
  deleteMessage,
}: {
  onUp: Action;
  onDown: Action;
  onDelete: Action;
  isFirst: boolean;
  isLast: boolean;
  deleteMessage: string;
}) {
  return (
    <div className="flex shrink-0 items-center">
      <form action={onUp}>
        <PendingButton variant="ghost" size="sm" disabled={isFirst} aria-label="Move up">
          <ArrowUp className="size-4" />
        </PendingButton>
      </form>
      <form action={onDown}>
        <PendingButton variant="ghost" size="sm" disabled={isLast} aria-label="Move down">
          <ArrowDown className="size-4" />
        </PendingButton>
      </form>
      <form action={onDelete}>
        <ConfirmButton variant="ghost" size="sm" message={deleteMessage} aria-label="Delete">
          <Trash2 className="size-4" />
        </ConfirmButton>
      </form>
    </div>
  );
}
