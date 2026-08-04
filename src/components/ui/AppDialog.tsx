"use client";

interface AppDialogAction {
  label: string;
  onClick: () => void;
  variant?: "primary" | "danger" | "secondary";
}

interface AppDialogProps {
  open: boolean;
  title: string;
  message: string;
  actions: AppDialogAction[];
}

const actionClassNames: Record<NonNullable<AppDialogAction["variant"]>, string> = {
  primary: "border-[#1B4F8A] bg-[#1B4F8A] text-white hover:bg-[#153C6A]",
  danger: "border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C] hover:bg-[#FECACA]",
  secondary: "border-[#D1D5DB] bg-white text-[#334155] hover:bg-[#F8FAFC]",
};

export function AppDialog({ open, title, message, actions }: AppDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#0F172A]/50 px-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-md rounded-[8px] bg-white p-5 text-[#172033] shadow-xl">
        <h3 className="text-lg font-bold">{title}</h3>
        <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#64748B]">
          {message}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className={`rounded-[6px] border px-4 py-2 text-sm font-bold ${
                actionClassNames[action.variant ?? "secondary"]
              }`}
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AppAlertDialog({
  open,
  title,
  message,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  onClose: () => void;
}) {
  return (
    <AppDialog
      open={open}
      title={title}
      message={message}
      actions={[{ label: "OK", onClick: onClose, variant: "primary" }]}
    />
  );
}

export function AppConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <AppDialog
      open={open}
      title={title}
      message={message}
      actions={[
        { label: cancelLabel, onClick: onCancel, variant: "secondary" },
        {
          label: confirmLabel,
          onClick: onConfirm,
          variant: danger ? "danger" : "primary",
        },
      ]}
    />
  );
}
