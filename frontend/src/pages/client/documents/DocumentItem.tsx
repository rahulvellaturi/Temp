import React from 'react';
import { Download, Eye, FileText, Star } from 'lucide-react';
import Button from '@/components/common/Button';
import { day, fileSize, label } from '@/lib/format';
import { downloadPdf } from '@/lib/pdf';
import { fetchClientDocuments } from '@/services/portalService';
import './DocumentItem.css';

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
  <div className="document-item-div panel">
    <div className="document-item-div-2">
      <FileText className="document-item-file-text" />
      <div className="document-item-div-3">
        <h4 className="document-item-h4">
          {document.isFavorite && <Star className="document-item-star" />}
          {document.name}
        </h4>
        <p className="document-item-p">
          {document.category} • {fileSize(document.fileSize)} • {day(document.uploadDate)}
        </p>
      </div>
    </div>
    <div className="document-item-div-4">
      <Button variant="outline" size="sm" aria-label="Download" onClick={() => download(document)}><Download className="document-item-download" /></Button>
      <Button variant="outline" size="sm" aria-label="View details" onClick={onOpen}><Eye className="document-item-download" /></Button>
    </div>
  </div>
);

export default DocumentItem;
