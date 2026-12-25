import React from 'react';
import { Download } from 'lucide-react';
import Button from '@/components/common/Button';
import Dialog from '@/components/kit/Dialog';
import Details from '@/components/kit/Details';
import { day, label, money } from '@/lib/format';
import { attempt } from '@/lib/attempt';
import { downloadPdf } from '@/lib/pdf';
import { fetchClientPolicies, requestPolicyChange } from '@/services/portalService';
import './PolicyModal.css';

export type ClientPolicy = Awaited<ReturnType<typeof fetchClientPolicies>>[number];

const overview = (p: ClientPolicy): [string, string][] => [
  ['Coverage amount', money(p.coverage)],
  ['Annual premium', money(p.premium)],
  ['Deductible', p.deductible ? money(p.deductible) : 'N/A'],
  ['Next payment', day(p.nextPayment)],
  ['Start date', day(p.startDate)],
  ['End date', day(p.endDate)],
];

export const downloadPolicy = (p: ClientPolicy) =>
  downloadPdf(p.policyNumber, 'Policy summary', [
    ['Policy number', p.policyNumber],
    ['Type', label(p.type)],
    ['Status', label(p.status)],
    ['Insured', p.description],
    ...overview(p),
  ]);

const PolicyModal: React.FC<{ policy: ClientPolicy; onClose: () => void }> = ({ policy, onClose }) => (
  <Dialog title={`${label(policy.type)} Insurance`} subtitle={policy.policyNumber} onClose={onClose}>
    <Details title="Policy overview" pairs={overview(policy)} />
    {policy.vehicles?.map((v: { make: string; model: string; year: number; vin: string }) => (
      <Details key={v.vin} title="Covered vehicle" pairs={[['Make & model', `${v.make} ${v.model}`], ['Year', v.year], ['VIN', v.vin]]} />
    ))}
    {policy.property && <Details title="Property" pairs={Object.entries(policy.property).map(([k, v]) => [label(k), String(v)])} />}
    <div className="client-policy-modal-div">
      <Button variant="outline" onClick={() => downloadPolicy(policy)}>
        <Download className="client-policy-modal-download" /> Download PDF
      </Button>
      <Button
        onClick={() =>
          attempt(() => requestPolicyChange(policy.id), 'Change request submitted', 'Request failed')
        }
      >
        Request Changes
      </Button>
    </div>
  </Dialog>
);

export default PolicyModal;
