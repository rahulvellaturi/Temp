/**
 * Loads portal data from the Express API and maps database records
 * to the shapes the pages render.
 */
import { api } from '@/lib/api';
import {
  BillingStatement,
  Claim,
  Document as ApiDocument,
  Payment,
  Policy,
  UserRole,
} from '@/types';

/** Date-only columns arrive as UTC midnight; keep the calendar day in every timezone. */
export const toDay = (value?: string) => (value ? `${value.slice(0, 10)}T00:00:00` : '');

/** Payment dates are timestamps, except date-only values such as the seeded ones. */
const toMoment = (value: string) => (value.endsWith('T00:00:00.000Z') ? toDay(value) : value);

const titleCase = (value: string) =>
  value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' ');

/** Coverage is free-form JSON such as { collision: '$50,000' }; report the highest limit. */
const coverageAmount = (details: unknown): number => {
  const amounts = (JSON.stringify(details ?? {}).match(/\$[\d,]+/g) ?? []).map((text) =>
    Number(text.replace(/[$,]/g, ''))
  );
  return Math.max(0, ...amounts);
};

const describePolicy = (policy: Policy) => {
  if (policy.insuredAssets?.description) return policy.insuredAssets.description as string;
  const vehicle = policy.insuredAssets?.vehicles?.[0];
  if (vehicle) return `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  const property = policy.insuredAssets?.properties?.[0];
  if (property) return property.address as string;
  return `${titleCase(policy.policyType)} insurance policy`;
};

const toPolicyStatus = (status: Policy['status']) =>
  status === 'PENDING_RENEWAL' ? ('PENDING' as const) : status;

async function fetchAllPages<T>(url: string, key: string, params: object = {}): Promise<T[]> {
  const items: T[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const { data } = await api.get(url, { params: { ...params, page, limit: 100 } });
    items.push(...(data[key] as T[]));
    totalPages = data.totalPages;
    page += 1;
  } while (page <= totalPages);
  return items;
}

// ---------------------------------------------------------------------------
// Client portal
// ---------------------------------------------------------------------------

const fetchPolicyRecords = async (): Promise<Policy[]> => (await api.get('/policies')).data.policies;
const fetchClaimRecords = async (): Promise<Claim[]> => (await api.get('/claims')).data.claims;
const fetchPaymentRecords = async (): Promise<Payment[]> => (await api.get('/payments')).data.payments;
const fetchStatements = async (): Promise<BillingStatement[]> =>
  (await api.get('/payments/billing/statements')).data.statements;

const toClientPolicy = (policy: Policy, statements: BillingStatement[]) => {
  const nextDue = statements
    .filter((s) => s.policyId === policy.id && !s.isPaid)
    .map((s) => s.dueDate)
    .sort()[0];

  return {
    id: policy.id,
    type: policy.policyType as 'AUTO' | 'HOME' | 'LIFE' | 'HEALTH' | 'BUSINESS',
    policyNumber: policy.policyNumber,
    status: toPolicyStatus(policy.status),
    premium: policy.premiumAmount,
    coverage: coverageAmount(policy.coverageDetails),
    deductible: policy.deductible,
    startDate: toDay(policy.startDate),
    endDate: toDay(policy.endDate),
    expiryDate: toDay(policy.endDate),
    nextPayment: toDay(nextDue),
    description: describePolicy(policy),
    vehicles: policy.insuredAssets?.vehicles,
    property: policy.insuredAssets?.properties?.[0],
  };
};

export const fetchClientPolicies = async () => {
  const [policies, statements] = await Promise.all([fetchPolicyRecords(), fetchStatements()]);
  return policies.map((policy) => toClientPolicy(policy, statements));
};

export const fetchClientClaims = async () => {
  const claims = await fetchClaimRecords();
  return claims.map((claim) => ({
    id: claim.id,
    claimNumber: claim.claimNumber,
    policyId: claim.policyId,
    policyType: (claim.policy?.policyType ?? 'AUTO') as 'AUTO' | 'HOME' | 'LIFE' | 'HEALTH',
    policyNumber: claim.policy?.policyNumber ?? '',
    type: `${titleCase(claim.policy?.policyType ?? 'OTHER')} claim`,
    status:
      claim.status === 'REJECTED'
        ? ('DENIED' as const)
        : claim.status === 'ADJUSTER_ASSIGNED'
          ? ('UNDER_REVIEW' as const)
          : claim.status,
    amount: claim.payoutAmount ?? 0,
    submittedDate: claim.submittedAt,
    incidentDate: toDay(claim.incidentDate),
    description: claim.description,
    location: claim.incidentLocation,
    documents: (claim.documents ?? []).map((doc) => ({
      id: doc.id,
      name: doc.filename,
      type: doc.documentType,
      uploadDate: doc.uploadedAt,
      size: doc.fileSize,
    })),
    timeline: [
      {
        id: 'submitted',
        date: claim.submittedAt,
        event: 'Claim Submitted',
        description: 'Your claim was received.',
        status: 'COMPLETED',
      },
      ...(claim.status === 'SUBMITTED'
        ? []
        : [
            {
              id: 'current',
              date: claim.updatedAt,
              event: titleCase(claim.status),
              description: 'Current claim status.',
              status: ['APPROVED', 'PAID', 'CLOSED'].includes(claim.status) ? 'COMPLETED' : 'PENDING',
            },
          ]),
    ],
  }));
};

export const submitClaim = (claim: {
  policyId: string;
  incidentDate: string;
  incidentLocation: string;
  description: string;
}) => api.post('/claims', claim);

const toClientPayments = (payments: Payment[], statements: BillingStatement[]) => [
  ...statements
    .filter((statement) => !statement.isPaid)
    .map((statement) => ({
      id: statement.id,
      paymentNumber: `INV-${statement.id.slice(0, 8).toUpperCase()}`,
      policyId: statement.policyId ?? '',
      policyNumber: statement.policy?.policyNumber ?? 'N/A',
      policyType: statement.policy?.policyType ?? 'OTHER',
      amount: statement.amountDue,
      dueDate: toDay(statement.dueDate),
      paidDate: undefined as string | undefined,
      status: (new Date(statement.dueDate) < new Date() ? 'OVERDUE' : 'PENDING') as
        | 'OVERDUE'
        | 'PENDING',
      paymentMethod: 'Not paid yet',
      description: 'Billing statement',
      transactionId: undefined as string | undefined,
      isAutoPayEnabled: false,
    })),
  ...payments.map((payment) => ({
    id: payment.id,
    paymentNumber: `PAY-${payment.id.slice(0, 8).toUpperCase()}`,
    policyId: payment.policyId ?? '',
    policyNumber: payment.policy?.policyNumber ?? 'N/A',
    policyType: payment.policy?.policyType ?? 'OTHER',
    amount: payment.amount,
    dueDate: toMoment(payment.paymentDate),
    paidDate: payment.status === 'COMPLETED' ? toMoment(payment.paymentDate) : undefined,
    status: payment.status,
    paymentMethod: payment.method ?? 'N/A',
    description: `Premium payment for ${payment.policy?.policyNumber ?? 'your account'}`,
    transactionId: payment.transactionId,
    isAutoPayEnabled: false,
  })),
];

export const fetchClientPayments = async () => {
  const [payments, statements] = await Promise.all([fetchPaymentRecords(), fetchStatements()]);
  return toClientPayments(payments, statements);
};

/** Policies that can be paid or claimed against, with any unpaid statement balance. */
export const fetchPolicyOptions = async () => {
  const [policies, statements] = await Promise.all([fetchPolicyRecords(), fetchStatements()]);
  return policies.map((policy) => ({
    id: policy.id,
    number: policy.policyNumber,
    type: policy.policyType,
    description: describePolicy(policy),
    balance: statements
      .filter((s) => s.policyId === policy.id && !s.isPaid)
      .reduce((sum, s) => sum + s.amountDue, 0),
  }));
};

export const submitPayment = (payment: {
  policyId: string;
  amount: number;
  paymentMethodToken: string;
}) => api.post('/payments', payment);

export const requestPolicyChange = (policyId: string) =>
  api.post(`/policies/${policyId}/change-request`, {
    requestType: 'General change',
    requestDetails: { source: 'client portal' },
  });

export const fetchClientDashboard = async () => {
  const [policyRecords, claims, paymentRecords, statements] = await Promise.all([
    fetchPolicyRecords(),
    fetchClientClaims(),
    fetchPaymentRecords(),
    fetchStatements(),
  ]);
  const policies = policyRecords.map((policy) => toClientPolicy(policy, statements));
  const payments = toClientPayments(paymentRecords, statements);

  return {
    policies: policies.map((policy) => ({
      ...policy,
      type: `${titleCase(policy.type)} Insurance`,
    })),
    claims: claims.slice(0, 5),
    payments: payments.slice(0, 5).map((p) => ({ ...p, method: p.paymentMethod })),
    stats: {
      totalPolicies: policies.length,
      activeClaims: claims.filter((c) => !['PAID', 'CLOSED', 'DENIED', 'APPROVED'].includes(c.status))
        .length,
      pendingPayments: payments.filter((p) => p.status === 'PENDING' || p.status === 'OVERDUE').length,
      totalCoverage: policies.reduce((sum, policy) => sum + policy.coverage, 0),
    },
  };
};

export const fetchClientDocuments = async () => {
  const documents: ApiDocument[] = (await api.get('/documents')).data.documents;
  const types = {
    POLICY_CONTRACT: 'POLICY',
    DECLARATION_PAGE: 'POLICY',
    ENDORSEMENT: 'CERTIFICATE',
    BILLING_STATEMENT: 'PAYMENT',
    CLAIM_SUPPORT: 'CLAIM',
    ID_CARD: 'ID_CARD',
    OTHER: 'OTHER',
  } as const;

  return documents.map((doc) => ({
    id: doc.id,
    name: doc.filename,
    type: types[doc.documentType],
    category: doc.policy ? `${titleCase(doc.policy.policyType)} Insurance` : 'General',
    fileType: (doc.filename.split('.').pop() ?? '').toUpperCase(),
    fileSize: doc.fileSize,
    uploadDate: doc.uploadedAt,
    lastModified: doc.uploadedAt,
    policyId: doc.policyId,
    policyNumber: doc.policy?.policyNumber,
    claimId: doc.claimId,
    claimNumber: doc.claim?.claimNumber,
    isConfidential: false,
    isFavorite: false,
    description: titleCase(doc.documentType),
    tags: [doc.documentType.toLowerCase()],
    downloadUrl: doc.url,
    status: 'ACTIVE' as const,
  }));
};

// ---------------------------------------------------------------------------
// Admin portal
// ---------------------------------------------------------------------------

interface AdminUserRecord {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  _count: { policies: number; claims: number };
  policies: Array<{ premiumAmount: number }>;
}

export const fetchAdminUsers = async () => {
  const users = await fetchAllPages<AdminUserRecord>('/admin/users', 'users');
  return users.map((user) => ({
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone ?? undefined,
    role: (user.role === 'CLIENT'
      ? 'CLIENT'
      : user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'
        ? 'ADMIN'
        : 'AGENT') as 'CLIENT' | 'AGENT' | 'ADMIN',
    status: (user.isActive ? 'ACTIVE' : 'INACTIVE') as 'ACTIVE' | 'INACTIVE' | 'SUSPENDED',
    dateJoined: user.createdAt,
    address: user.address ?? undefined,
    city: user.city ?? undefined,
    state: user.state ?? undefined,
    zipCode: user.zipCode ?? undefined,
    policiesCount: user._count.policies,
    claimsCount: user._count.claims,
    totalPremiums: user.policies.reduce((sum, p) => sum + p.premiumAmount, 0),
  }));
};

export const setUserActive = (userId: string, isActive: boolean) =>
  api.put(`/admin/users/${userId}/status`, { isActive });

export const fetchAdminPolicies = async () => {
  type Record_ = Policy & { claims: Array<{ payoutAmount: number | null }> };
  const policies = await fetchAllPages<Record_>('/admin/policies', 'policies');
  return policies.map((policy) => ({
    id: policy.id,
    policyNumber: policy.policyNumber,
    type: policy.policyType as 'AUTO' | 'HOME' | 'LIFE' | 'HEALTH' | 'BUSINESS',
    status: toPolicyStatus(policy.status),
    clientId: policy.userId,
    clientName: `${policy.user?.firstName ?? ''} ${policy.user?.lastName ?? ''}`.trim(),
    clientEmail: policy.user?.email ?? '',
    premium: policy.premiumAmount,
    coverage: coverageAmount(policy.coverageDetails),
    deductible: policy.deductible,
    startDate: toDay(policy.startDate),
    endDate: toDay(policy.endDate),
    renewalDate: toDay(policy.renewalDate),
    description: describePolicy(policy),
    terms: policy.coverageDetails,
    createdDate: policy.createdAt,
    lastModified: policy.updatedAt,
    claimsCount: policy.claims.length,
    totalClaimsAmount: policy.claims.reduce((sum, c) => sum + (c.payoutAmount ?? 0), 0),
  }));
};

export const fetchAdminClaims = () => fetchAllPages<Claim>('/admin/claims', 'claims');

export const setClaimStatus = (claimId: string, status: Claim['status']) =>
  api.put(`/admin/claims/${claimId}/status`, { status });

export const fetchAdminDashboard = async () => (await api.get('/admin/dashboard')).data;

interface UserFields {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
}

export const createAdminUser = async (user: UserFields & { role: UserRole }) =>
  (await api.post('/admin/users', user)).data as { temporaryPassword: string };

export const updateAdminUser = (userId: string, user: UserFields) =>
  api.put(`/admin/users/${userId}`, user);

export const createAdminPolicy = async (policy: {
  clientId: string;
  type: string;
  premium: number;
  coverage: number;
  deductible: number;
  startDate: string;
  endDate: string;
  description: string;
}) => (await api.post('/admin/policies', policy)).data as { policyNumber: string };

export const updateAdminPolicy = (
  policyId: string,
  policy: { premium: number; coverage?: number; deductible: number; description: string }
) => api.put(`/admin/policies/${policyId}`, policy);

export const setPolicyStatus = (policyId: string, status: 'ACTIVE' | 'CANCELLED') =>
  api.put(`/admin/policies/${policyId}/status`, { status });
