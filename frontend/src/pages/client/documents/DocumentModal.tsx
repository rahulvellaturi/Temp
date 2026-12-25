import React from 'react';
import { Download, Star } from 'lucide-react';
import Button from '@/components/common/Button';
import Dialog from '@/components/kit/Dialog';
import Details from '@/components/kit/Details';
import { day, fileSize, label } from '@/lib/format';
import { ClientDocument, download } from './DocumentItem';

interface Props {
  document: ClientDocument;
  onClose: () => void;
  onFavorite: () => void;
}

const DocumentModal: React.FC<Props> = ({ document, onClose, onFavorite }) => (
  <Dialog title={document.name} subtitle={`${document.fileType} • ${fileSize(document.fileSize)}`} onClose={onClose}>
    <Details
      pairs={[
        ['Category', document.category],
        ['Type', label(document.type)],
        ['Uploaded', day(document.uploadDate)],
        ['Description', document.description],
        ['Policy number', document.policyNumber],
        ['Claim number', document.claimNumber],
      ]}
    />
    <div className="flex flex-wrap justify-end gap-3">
      <Button variant="outline" onClick={onFavorite}>
        <Star className={`mr-2 h-4 w-4 ${document.isFavorite ? 'fill-yellow-400 text-yellow-400' : ''}`} />
        {document.isFavorite ? 'Unfavorite' : 'Favorite'}
      </Button>
      <Button onClick={() => download(document)}>
        <Download className="mr-2 h-4 w-4" /> Download
      </Button>
    </div>
  </Dialog>
);

export default DocumentModal;
