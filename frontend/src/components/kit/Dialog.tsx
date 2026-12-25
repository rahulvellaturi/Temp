import React from 'react';
import Modal from '@/components/common/Modal';
import './Dialog.css';

interface Props {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** A modal that is open for as long as it is rendered. */
const Dialog: React.FC<Props> = ({ children, ...props }) => (
  <Modal isOpen size="2xl" {...props}>
    <div className="dialog-div">{children}</div>
  </Modal>
);

export default Dialog;
