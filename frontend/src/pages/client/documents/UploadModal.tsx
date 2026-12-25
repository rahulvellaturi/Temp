import React from 'react';
import FormDialog from '@/components/kit/FormDialog';
import { uploadDocument } from '@/services/portalService';
import { attempt } from '@/lib/attempt';
import { toast } from '@/components/ui/toaster';

const UploadModal: React.FC<{ onClose: () => void; onUploaded: () => unknown }> = ({ onClose, onUploaded }) => {
  const upload = async ({ file }: { file?: FileList }) => {
    if (!file?.length) return void toast.error('Choose a file first');
    const done = await attempt(
      async () => {
        await uploadDocument(file[0]);
        await onUploaded();
      },
      'Document uploaded',
      'Upload failed'
    );
    if (done) onClose();
  };

  return (
    <FormDialog
      title="Upload Document"
      columns={1}
      fields={[{ name: 'file', label: 'File (PDF, image or Word)', type: 'file' }]}
      onSubmit={upload}
      onCancel={onClose}
      submitText="Upload"
    />
  );
};

export default UploadModal;
