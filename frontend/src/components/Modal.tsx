import { ReactNode, useEffect } from "react";
import { Button } from "./Button";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function Modal({ open, onClose, title, children, footer }: ModalProps) {
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 dark:bg-black/70"
        onClick={onClose}
        aria-hidden
      />
      <div
        className="relative w-full max-w-lg rounded-xl bg-white shadow-xl dark:bg-gray-800 max-h-[90vh] flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
          <h2 id="modal-title" className="text-lg font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
            aria-label="Cerrar"
          >
            <span className="text-xl leading-none">×</span>
          </button>
        </div>
        <div className="overflow-y-auto flex-1 p-4">{children}</div>
        {footer !== undefined && (
          <div className="border-t border-gray-200 px-4 py-3 dark:border-gray-700 flex justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ModalFooter({ onClose, submitLabel = "Guardar", onSubmit, loading }: {
  onClose: () => void;
  submitLabel?: string;
  onSubmit?: () => void;
  loading?: boolean;
}) {
  return (
    <>
      <Button variant="ghost" onClick={onClose}>Cancelar</Button>
      {onSubmit && (
        <Button onClick={onSubmit} loading={loading}>
          {submitLabel}
        </Button>
      )}
    </>
  );
}
