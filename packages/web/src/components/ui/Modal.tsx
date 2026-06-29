import { type ReactNode, useEffect } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/** Modal simple (bottom-sheet en mobile, centrado en desktop). */
export function Modal({ open, onClose, title, children }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      {/* Backdrop: cerrar al tocar fuera */}
      <button
        type="button"
        aria-label="Cerrar"
        className="absolute inset-0 h-full w-full cursor-default"
        onClick={onClose}
      />
      {/* biome-ignore lint/a11y/useSemanticElements: <dialog> nativo no permite el control de backdrop/posicionamiento que necesitamos */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative w-full max-w-sm rounded-xl border border-border bg-surface p-5"
      >
        <h2 className="mb-4 font-semibold text-fg text-lg">{title}</h2>
        {children}
      </div>
    </div>
  );
}
