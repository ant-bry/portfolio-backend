import { useEffect, useId, useRef, type ReactNode } from 'react';
import { icons } from './icons';

interface ModalProps {
  title: string;
  onClose(): void;
  children: ReactNode;
}

/** A native <dialog>: focus trapping, Escape to close and inert background for free. */
export function Modal({ title, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="modal__header">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
          {icons.close}
        </button>
      </header>
      <div className="modal__body">{children}</div>
    </dialog>
  );
}
