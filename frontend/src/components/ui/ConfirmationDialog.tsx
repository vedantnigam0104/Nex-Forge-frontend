import { Check, X } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmationDialog = ({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  onConfirm,
  onClose,
}: ConfirmationDialogProps) => (
  <Modal open={open} onClose={onClose}>
    <div className="p-6">
      <div className="flex items-start gap-4">
        <div className="rounded-full bg-red-500/10 p-2.5">
          <X className="text-red-400" size={20} />
        </div>
        <div className="flex-1 pr-6">
          <h3 className="text-base font-semibold text-text-primary">{title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">{message}</p>
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          <Check size={14} />
          {confirmLabel}
        </Button>
      </div>
    </div>
  </Modal>
);
