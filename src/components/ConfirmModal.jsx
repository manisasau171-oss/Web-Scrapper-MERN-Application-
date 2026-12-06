import { useEffect, useRef } from "react";
import { AlertTriangle } from "lucide-react";

// Accessible confirmation dialog: Escape or backdrop click cancels.
export default function ConfirmModal({
  open,
  busy = false,
  title = "Delete History Record",
  message = "Are you sure you want to delete this scraped website record? This action is permanent.",
  confirmLabel = "Delete Record",
  onCancel,
  onConfirm,
}) {
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onCancel();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="modal-icon">
          <AlertTriangle size={26} />
        </span>
        <h3 id="modal-title">{title}</h3>
        <p>{message}</p>
        <div className="modal-actions">
          <button type="button" ref={cancelRef} disabled={busy} className="btn btn-grey btn-sm" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" disabled={busy} className="btn btn-danger-solid btn-sm" onClick={onConfirm}>
            {busy ? "Deleting..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
