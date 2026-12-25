import React, { useState } from 'react';
import { UploadCloud, FileImage, FileText, CreditCard, Receipt, ShieldCheck, Folder, Loader2, X } from 'lucide-react';
import Dialog from '@/components/kit/Dialog';
import Button from '@/components/common/Button';
import { uploadDocument } from '@/services/portalService';
import { attempt } from '@/lib/attempt';
import { toast } from '@/components/ui/toaster';
import './UploadModal.css';

// The server's limits, checked here so a wrong file is refused at once
const ACCEPT = '.pdf,.jpg,.jpeg,.png,.gif,.doc,.docx';
const MAX_BYTES = 10 * 1024 * 1024;

const KINDS = [
  { value: 'CLAIM_SUPPORT', name: 'Claim proof', icon: FileText },
  { value: 'BILLING_STATEMENT', name: 'Billing', icon: Receipt },
  { value: 'ID_CARD', name: 'ID card', icon: CreditCard },
  { value: 'POLICY_CONTRACT', name: 'Policy', icon: ShieldCheck },
  { value: 'OTHER', name: 'Other', icon: Folder },
] as const;

const size = (bytes: number) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

const UploadModal: React.FC<{ onClose: () => void; onUploaded: () => unknown }> = ({ onClose, onUploaded }) => {
  const [file, setFile] = useState<File>();
  const [kind, setKind] = useState<(typeof KINDS)[number]['value']>('OTHER');
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);

  const choose = (next?: File) => {
    if (!next) return;
    const extension = `.${next.name.split('.').pop()?.toLowerCase()}`;
    if (!ACCEPT.split(',').includes(extension)) return void toast.error('That file type is not supported', 'Use a PDF, image or Word file.');
    if (next.size > MAX_BYTES) return void toast.error('That file is too large', 'The limit is 10 MB.');
    setFile(next);
  };

  const drop = (event: React.DragEvent) => {
    event.preventDefault();
    setOver(false);
    choose(event.dataTransfer.files[0]);
  };

  const upload = async () => {
    if (!file) return;
    setBusy(true);
    const done = await attempt(
      async () => {
        await uploadDocument(file, kind);
        await onUploaded();
      },
      'Document uploaded',
      'Upload failed'
    );
    setBusy(false);
    if (done) onClose();
  };

  const Preview = file?.type.startsWith('image/') ? FileImage : FileText;

  return (
    <Dialog title="Upload Document" subtitle="Add it to your document center" onClose={onClose}>
      {/* A file dropped just outside the box must not make the browser open it */}
      <div onDragOver={(e) => e.preventDefault()} onDrop={drop} className="upload-modal-div">
        <label
          onDragOver={() => setOver(true)}
          onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
          className={`upload-modal-label hero-night ${over ? 'upload-modal-label-2' : ''}`}
        >
          <input type="file" accept={ACCEPT} className="upload-modal-input" onChange={(e) => choose(e.target.files?.[0])} />
          <span className={`upload-modal-span ${over ? 'upload-modal-span-2' : ''}`}>
            <UploadCloud className="upload-modal-upload-cloud" />
          </span>
          <span className="upload-modal-span-3">{over ? 'Let go to add it' : 'Drag your file here'}</span>
          <span className="upload-modal-span-4">or browse your computer</span>
          <span className="upload-modal-span-5">PDF, JPG, PNG, GIF or Word, up to 10 MB</span>
        </label>

        {file && (
          <div className="upload-modal-div-2">
            <span className="upload-modal-span-6">
              <Preview className="upload-modal-preview" />
            </span>
            <span className="upload-modal-span-7">
              <span className="upload-modal-span-8">{file.name}</span>
              <span className="upload-modal-span-9">{size(file.size)} · ready to upload</span>
            </span>
            <button type="button" aria-label="Remove file" onClick={() => setFile(undefined)} className="upload-modal-button">
              <X className="upload-modal-x" />
            </button>
          </div>
        )}

        <fieldset>
          <legend className="upload-modal-legend">What is it?</legend>
          <div className="upload-modal-div-3">
            {KINDS.map(({ value, name, icon: Icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={kind === value}
                onClick={() => setKind(value)}
                className={`upload-modal-button-2 ${
                  kind === value
                    ? 'upload-modal-button-3'
                    : 'upload-modal-button-4'
                }`}
              >
                <Icon className="upload-modal-preview" />
                {name}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="upload-modal-div-4">
        <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button onClick={upload} disabled={!file || busy}>
          {busy ? <Loader2 className="upload-modal-loader2" /> : <UploadCloud className="upload-modal-upload-cloud-2" />}
          {busy ? 'Uploading…' : 'Upload'}
        </Button>
      </div>
    </Dialog>
  );
};

export default UploadModal;
