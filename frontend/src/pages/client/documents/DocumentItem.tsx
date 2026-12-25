import React from 'react';
import { Download, Eye, FileText, Star } from 'lucide-react';
import Button from '@/components/common/Button';
import { day, fileSize, label } from '@/lib/format';
import { downloadPdf } from '@/lib/pdf';
import { fetchClientDocuments } from '@/services/portalService';

export type ClientDocument = Awaited<ReturnType<typeof fetchClientDocuments>>[number];

/** Saves a file added in demo mode under its own name. */
const saveAs = (url: string, name: string) => Object.assign(document.createElement('a'), { href: url, download: name }).click();

/** Opens the stored file, or saves the record as a PDF when no file is stored. */
export const download = (d: ClientDocument) =>
  d.downloadUrl.startsWith('blob:')
    ? saveAs(d.downloadUrl, d.name)
    : d.downloadUrl.startsWith('http')
    ? window.open(d.downloadUrl, '_blank', 'noopener,noreferrer')
    : downloadPdf(d.name.replace(/\.\w+$/, ''), 'Document record', [
        ['Name', d.name],
        ['Type', label(d.type)],
        ['Category', d.category],
        ['Policy', d.policyNumber ?? 'N/A'],
        ['Uploaded', day(d.uploadDate)],
        ['Note', 'No file is stored for this record.'],
      ]);

const DocumentItem: React.FC<{ document: ClientDocument; onOpen: () => void }> = ({ document, onOpen }) => (
  <div className="flex items-center justify-between gap-3 rounded-lg border border-neutral-200 p-4 hover:shadow-md">
    <div className="flex min-w-0 gap-3">
      <FileText className="h-8 w-8 shrink-0 text-primary" />
      <div className="min-w-0">
        <h4 className="truncate font-medium">
          {document.isFavorite && <Star className="mr-1 inline h-4 w-4 fill-yellow-400 text-yellow-400" />}
          {document.name}
        </h4>
        <p className="text-xs text-neutral-500">
          {document.category} • {fileSize(document.fileSize)} • {day(document.uploadDate)}
        </p>
      </div>
    </div>
    <div className="flex shrink-0 gap-2">
      <Button variant="outline" size="sm" aria-label="Download" onClick={() => download(document)}><Download className="h-4 w-4" /></Button>
      <Button variant="outline" size="sm" aria-label="View details" onClick={onOpen}><Eye className="h-4 w-4" /></Button>
    </div>
  </div>
);

export default DocumentItem;
