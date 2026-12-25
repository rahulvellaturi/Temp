import React, { useState } from 'react';
import { UploadCloud, FileImage, FileText, CreditCard, Receipt, ShieldCheck, Folder, Loader2, X } from 'lucide-react';
import Dialog from '@/components/kit/Dialog';
import Button from '@/components/common/Button';
import { api } from '@/lib/api';
import { attempt } from '@/lib/attempt';
import { toast } from '@/components/ui/toaster';

// The server's limits, checked here so a wrong file is refused at once
const ACCEPT = '.pdf,.jpg,.jpeg,.png,.gif,.doc,.docx';
const MAX_BYTES = 10 * 1024 * 1024;

const KINDS = [
  { value: 'CLAIM_SUPPORT', name: 'Claim proof', icon: FileText },
  { value: 'BILLING_STATEMENT', name: 'Billing', icon: Receipt },
  { value: 'ID_CARD', name: 'ID card', icon: CreditCard },
  { value: 'POLICY_CONTRACT', name: 'Policy', icon: ShieldCheck },
  { value: 'OTHER', name: 'Other', icon: Folder },
];

const size = (bytes: number) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

const UploadModal: React.FC<{ onClose: () => void; onUploaded: () => unknown }> = ({ onClose, onUploaded }) => {
  const [file, setFile] = useState<File>();
  const [kind, setKind] = useState('OTHER');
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
    const form = new FormData();
    form.append('file', file);
    form.append('documentType', kind);
    setBusy(true);
    const done = await attempt(
      async () => {
        await api.post('/documents/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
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
      <div onDragOver={(e) => e.preventDefault()} onDrop={drop} className="space-y-5">
        <label
          onDragOver={() => setOver(true)}
          onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
          className={`hero-night relative flex cursor-pointer flex-col items-center gap-3 rounded-2xl p-8 text-center text-white ring-offset-2 transition focus-within:ring-2 focus-within:ring-indigo-500 ${over ? 'scale-[1.02] ring-2 ring-teal-400' : ''}`}
        >
          <input type="file" accept={ACCEPT} className="sr-only" onChange={(e) => choose(e.target.files?.[0])} />
          <span className={`flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-teal-500 shadow-lg shadow-indigo-500/40 ${over ? 'animate-bounce' : ''}`}>
            <UploadCloud className="h-8 w-8" />
          </span>
          <span className="text-lg font-semibold">{over ? 'Let go to add it' : 'Drag your file here'}</span>
          <span className="rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-sm">or browse your computer</span>
          <span className="text-xs text-indigo-200">PDF, JPG, PNG, GIF or Word, up to 10 MB</span>
        </label>

        {file && (
          <div className="flex items-center gap-3 rounded-xl border border-teal-200 bg-teal-50 p-3">
            <span className="rounded-lg bg-gradient-to-br from-indigo-600 to-teal-600 p-2 text-white">
              <Preview className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-neutral-900">{file.name}</span>
              <span className="text-xs text-neutral-500">{size(file.size)} · ready to upload</span>
            </span>
            <button type="button" aria-label="Remove file" onClick={() => setFile(undefined)} className="rounded-full p-1.5 text-neutral-500 hover:bg-white">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-neutral-700">What is it?</legend>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {KINDS.map(({ value, name, icon: Icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={kind === value}
                onClick={() => setKind(value)}
                className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-xs font-medium transition ${
                  kind === value
                    ? 'border-transparent bg-gradient-to-br from-indigo-600 to-teal-600 text-white shadow-md'
                    : 'border-neutral-200 text-neutral-600 hover:border-indigo-400 hover:bg-indigo-50'
                }`}
              >
                <Icon className="h-5 w-5" />
                {name}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button onClick={upload} disabled={!file || busy}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UploadCloud className="mr-2 h-4 w-4" />}
          {busy ? 'Uploading…' : 'Upload'}
        </Button>
      </div>
    </Dialog>
  );
};

export default UploadModal;
