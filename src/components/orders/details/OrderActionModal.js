"use client";

import { Button, Modal, ModalBody, ModalFooter, ModalHeader } from "reactstrap";

const OrderActionModal = ({ open, title, children, confirmLabel = "Confirm", loading = false, size, modalClassName = "", onConfirm, onClose }) => {
  return (
    <Modal isOpen={open} toggle={onClose} centered size={size} className={`theme-modal theme-form ${modalClassName}`}>
      <ModalHeader toggle={onClose}>{title}</ModalHeader>
      <ModalBody>{children}</ModalBody>
      <ModalFooter>
        <div className="button-box">
          <Button color="light" disabled={loading} onClick={onClose}>
            Cancel
          </Button>
          <Button color="primary" disabled={loading} onClick={onConfirm}>
            {loading ? "Processing..." : confirmLabel}
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
};

export default OrderActionModal;
