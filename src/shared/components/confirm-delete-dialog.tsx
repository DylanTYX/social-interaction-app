import { ConfirmDialog, type ConfirmDialogProps } from "./confirm-dialog";

/** Confirmation gate for an irreversible delete. */
export function ConfirmDeleteDialog({
  confirmLabel = "Delete",
  ...props
}: Omit<ConfirmDialogProps, "confirmLabel" | "pendingLabel" | "variant"> & {
  confirmLabel?: string;
}) {
  return (
    <ConfirmDialog
      confirmLabel={confirmLabel}
      pendingLabel="Deleting…"
      variant="destructive"
      {...props}
    />
  );
}
