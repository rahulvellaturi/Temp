import React from 'react';
import { Download, Star } from 'lucide-react';
import Button from '@/components/common/Button';
import Dialog from '@/components/kit/Dialog';
import Details from '@/components/kit/Details';
import { day, fileSize, label } from '@/lib/format';
import { ClientDocument, download } from './DocumentItem';
import './DocumentModal.css';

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
    <div className="document-modal-div">
      <Button variant="outline" onClick={onFavorite}>
        <Star className={`document-modal-star ${document.isFavorite ? 'document-modal-star-2' : ''}`} />
        {document.isFavorite ? 'Unfavorite' : 'Favorite'}
      </Button>
      <Button onClick={() => download(document)}>
        <Download className="document-modal-star" /> Download
      </Button>
    </div>
  </Dialog>
);

export default DocumentModal;
