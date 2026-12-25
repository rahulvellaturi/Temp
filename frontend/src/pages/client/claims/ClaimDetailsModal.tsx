import React from 'react';
import { CheckCircle, Clock, Download, FileText, Mail, Phone } from 'lucide-react';
import Button from '@/components/common/Button';
import Dialog from '@/components/kit/Dialog';
import Details, { Pair } from '@/components/kit/Details';
import { day, fileSize, money } from '@/lib/format';
import { downloadPdf } from '@/lib/pdf';
import { attempt } from '@/lib/attempt';
import { uploadDocument } from '@/services/portalService';
import ClaimThread from '@/components/common/ClaimThread';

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
        <h3 className="mb-3 text-lg font-medium">Timeline</h3>
        {claim.timeline.map((event) => {
          const Icon = event.status === 'COMPLETED' ? CheckCircle : Clock;
          return (
            <div key={event.id} className="mb-3 flex gap-3">
              <Icon className={`h-5 w-5 shrink-0 ${event.status === 'COMPLETED' ? 'text-green-500' : 'text-yellow-500'}`} />
              <div>
                <h4 className="font-medium">{event.event}</h4>
                <p className="text-sm text-neutral-600">{event.description} • {day(event.date)}</p>
              </div>
            </div>
          );
        })}
      </section>
      <label className="block text-sm font-medium">
        Attach a photo or document
        <input
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.gif,.doc,.docx"
          className="mt-1 block w-full text-sm"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (file && (await attempt(() => uploadDocument(file, claim.id), 'File attached', 'Upload failed'))) {
              onClose();
            }
          }}
        />
      </label>
      {claim.documents.length > 0 && (
        <section>
          <h3 className="mb-3 text-lg font-medium">Documents</h3>
          {claim.documents.map((doc) => (
            <p key={doc.id} className="flex items-center gap-2 text-sm">
              <FileText className="h-4 w-4" /> {doc.name} ({fileSize(doc.size)}, uploaded {day(doc.uploadDate)})
            </p>
          ))}
        </section>
      )}
      <ClaimThread claimId={claim.id} />
      {claim.adjusterName && <Details title="Your adjuster" pairs={adjuster} />}
      <div className="flex flex-wrap justify-end gap-3">
        {claim.adjusterPhone && (
          <Button variant="outline" size="sm" onClick={() => window.open(`tel:${claim.adjusterPhone}`, '_self')}>
            <Phone className="mr-2 h-4 w-4" /> Call Adjuster
          </Button>
        )}
        {claim.adjusterEmail && (
          <Button variant="outline" size="sm" onClick={() => window.open(`mailto:${claim.adjusterEmail}?subject=Claim ${claim.claimNumber}`, '_self')}>
            <Mail className="mr-2 h-4 w-4" /> Email Adjuster
          </Button>
        )}
        <Button size="sm" onClick={() => download(claim)}>
          <Download className="mr-2 h-4 w-4" /> Download PDF
        </Button>
      </div>
    </Dialog>
  );
};

export default ClaimDetailsModal;
