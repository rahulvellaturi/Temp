import React from 'react';
import { CheckCircle, Clock, Download, FileText, Mail, Phone } from 'lucide-react';
import Button from '@/components/common/Button';
import Dialog from '@/components/kit/Dialog';
import Details, { Pair } from '@/components/kit/Details';
import { day, fileSize, money } from '@/lib/format';
import { downloadPdf } from '@/lib/pdf';
import './ClaimDetailsModal.css';

export interface ClientClaim {
  id: string;
  claimNumber: string;
  policyId: string;
  policyType: 'AUTO' | 'HOME' | 'LIFE' | 'HEALTH';
  policyNumber: string;
  type: string;
  status: string;
  amount: number;
  submittedDate: string;
  incidentDate: string;
  description: string;
  location?: string;
  adjusterName?: string;
  adjusterPhone?: string;
  adjusterEmail?: string;
  documents: Array<{ id: string; name: string; type: string; uploadDate: string; size: number }>;
  timeline: Array<{ id: string; date: string; event: string; description: string; status: string }>;
}

const summary = (claim: ClientClaim): [string, string][] => [
  ['Claim amount', money(claim.amount)],
  ['Incident date', day(claim.incidentDate)],
  ['Submitted', day(claim.submittedDate)],
  ['Location', claim.location || 'Not specified'],
];

const download = (claim: ClientClaim) =>
  downloadPdf(claim.claimNumber, 'Claim summary', [
    ['Claim number', claim.claimNumber],
    ['Policy', claim.policyNumber],
    ['Type', claim.type],
    ['Status', claim.status],
    ...summary(claim),
    ['Description', claim.description],
    ...claim.documents.map((d): [string, string] => ['Attached file', d.name]),
  ]);

const ClaimDetailsModal: React.FC<{ claim: ClientClaim; onClose: () => void }> = ({ claim, onClose }) => {
  const adjuster: Pair[] = [['Name', claim.adjusterName], ['Phone', claim.adjusterPhone], ['Email', claim.adjusterEmail]];
  return (
    <Dialog title={`Claim ${claim.claimNumber}`} subtitle={`${claim.type} - ${claim.policyNumber}`} onClose={onClose}>
      <Details title="Claim details" pairs={summary(claim)} />
      <Details title="Description" pairs={[['What happened', claim.description]]} />
      <section>
        <h3 className="claim-details-modal-h3">Timeline</h3>
        {claim.timeline.map((event) => {
          const Icon = event.status === 'COMPLETED' ? CheckCircle : Clock;
          return (
            <div key={event.id} className="claim-details-modal-div">
              <Icon className={`claim-details-modal-icon ${event.status === 'COMPLETED' ? 'claim-details-modal-icon-2' : 'claim-details-modal-icon-3'}`} />
              <div>
                <h4 className="claim-details-modal-h4">{event.event}</h4>
                <p className="claim-details-modal-p">{event.description} • {day(event.date)}</p>
              </div>
            </div>
          );
        })}
      </section>
      {claim.documents.length > 0 && (
        <section>
          <h3 className="claim-details-modal-h3">Documents</h3>
          {claim.documents.map((doc) => (
            <p key={doc.id} className="claim-details-modal-p-2">
              <FileText className="claim-details-modal-file-text" /> {doc.name} ({fileSize(doc.size)}, uploaded {day(doc.uploadDate)})
            </p>
          ))}
        </section>
      )}
      {claim.adjusterName && <Details title="Your adjuster" pairs={adjuster} />}
      <div className="claim-details-modal-div-2">
        {claim.adjusterPhone && (
          <Button variant="outline" size="sm" onClick={() => window.open(`tel:${claim.adjusterPhone}`, '_self')}>
            <Phone className="claim-details-modal-phone" /> Call Adjuster
          </Button>
        )}
        {claim.adjusterEmail && (
          <Button variant="outline" size="sm" onClick={() => window.open(`mailto:${claim.adjusterEmail}?subject=Claim ${claim.claimNumber}`, '_self')}>
            <Mail className="claim-details-modal-phone" /> Email Adjuster
          </Button>
        )}
        <Button size="sm" onClick={() => download(claim)}>
          <Download className="claim-details-modal-phone" /> Download PDF
        </Button>
      </div>
    </Dialog>
  );
};

export default ClaimDetailsModal;
