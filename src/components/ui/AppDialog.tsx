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

function DialogMessage({ message }: { message: string }) {
  const warning = "This cannot be undone.";
  const parts = message.split(warning);

  if (parts.length === 1) {
    return <>{message}</>;
  }

  return (
    <>
      {parts.map((part, index) => (
        <span key={`${part}-${index}`}>
          {part}
          {index < parts.length - 1 && (
            <strong className="font-bold text-[#334155]">{warning}</strong>
          )}
        </span>
      ))}
    </>
  );
}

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
          <DialogMessage message={message} />
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className={`rounded-[6px] border px-[14px] py-1.5 text-sm font-semibold ${
                actionClassNames[action.variant ?? "secondary"]
              }`}
              style={{
                fontFamily: "inherit",
                fontSize: 14,
                fontWeight: 600,
                lineHeight: 1.2,
              }}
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
