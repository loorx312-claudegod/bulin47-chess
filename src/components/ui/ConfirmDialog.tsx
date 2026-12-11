"use client";

import { Modal } from "./Modal";
import { Button } from "./controls";

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  tone?: "danger" | "gold";
  onConfirm: () => void;
}

export function ConfirmDialog({ request, onClose }: { request: ConfirmRequest | null; onClose: () => void }) {
  return (
    <Modal
      open={!!request}
      onClose={onClose}
      title={request?.title ?? ""}
      eyebrow="Confirmación"
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant={request?.tone === "gold" ? "gold" : "danger"}
            data-autofocus
            onClick={() => {
              request?.onConfirm();
              onClose();
            }}
          >
            {request?.confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-ivory/70">{request?.message}</p>
    </Modal>
  );
}
