import React, { useEffect, useState } from 'react';
import { z } from 'zod';
import { useAppSelector } from '@/hooks/useAppDispatch';
import { useApi } from '@/hooks/useApi';
import { useGenericForm } from '@/hooks/useGenericForm';
import PageHeader from '@/components/common/PageHeader';
import Card from '@/components/common/Card';
import Button from '@/components/common/Button';
import StatusBadge from '@/components/common/StatusBadge';
import { FormField, FormInput } from '@/components/common/Form';
import { 
  Shield, 
  Plus, 
  Search, 
  Filter, 
  Eye, 
  Edit,
  Car,
  Home,
  Heart,
  Activity,
  DollarSign,
  Calendar,
  Users,
  CheckCircle,
  Clock,
  XCircle,
  AlertTriangle,
  Download,
  RefreshCw,
  X
} from 'lucide-react';
import { policySchemas } from '@/lib/validations';
import { downloadCsvFile, downloadTextFile } from '@/lib/exportUtils';
import { toast } from '@/components/ui/toaster';
import { fetchAdminPolicies, fetchAdminUsers } from '@/services/portalService';

const adminCreatePolicySchema = z.object({
  type: z.enum(['AUTO', 'HOME', 'LIFE', 'HEALTH', 'BUSINESS']),
  clientId: z.string().min(1, 'Client is required'),
  agentId: z.string().optional(),
  premium: z.coerce.number().min(0, 'Premium must be positive'),
  coverage: z.coerce.number().min(1000, 'Coverage must be at least $1,000'),
  deductible: z.coerce.number().min(0, 'Deductible must be positive'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  description: z.string().min(1, 'Description is required'),
});

const adminEditPolicySchema = z.object({
  premium: z.coerce.number().min(0),
  coverage: z.coerce.number().min(1000),
  deductible: z.coerce.number().min(0),
  description: z.string().min(1),
});

interface Policy {
  id: string;
  policyNumber: string;
  type: 'AUTO' | 'HOME' | 'LIFE' | 'HEALTH' | 'BUSINESS';
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'EXPIRED' | 'CANCELLED';
  clientId: string;
  clientName: string;
  clientEmail: string;
  agentId?: string;
  agentName?: string;
  premium: number;
  coverage: number;
  deductible: number;
  startDate: string;
  endDate: string;
  renewalDate: string;
  description: string;
  terms: Record<string, any>;
  createdDate: string;
  lastModified: string;
  claimsCount: number;
  totalClaimsAmount: number;
}

interface NewPolicyData {
  type: 'AUTO' | 'HOME' | 'LIFE' | 'HEALTH' | 'BUSINESS';
  clientId: string;
  agentId?: string;
  premium: number;
  coverage: number;
  deductible: number;
  startDate: string;
  endDate: string;
  description: string;
}

const AdminPolicies: React.FC = () => {
  const { user } = useAppSelector((state) => state.auth);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [filteredPolicies, setFilteredPolicies] = useState<Policy[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [showCreatePolicy, setShowCreatePolicy] = useState(false);
  const [showEditPolicy, setShowEditPolicy] = useState(false);
  const [loading, setLoading] = useState(true);

  const { execute: fetchPolicies } = useApi();

  const newPolicyForm = useGenericForm({
    schema: adminCreatePolicySchema,
    defaultValues: {
      type: 'AUTO',
      clientId: '',
      agentId: '',
      premium: 1200,
      coverage: 100000,
      deductible: 500,
      startDate: '',
      endDate: '',
      description: '',
    },
    showSuccessMessage: true,
    successMessage: 'Policy created successfully!',
  });

  const editPolicyForm = useGenericForm({
    schema: adminEditPolicySchema,
    defaultValues: {
      premium: 0,
      coverage: 0,
      deductible: 0,
      description: '',
    },
    showSuccessMessage: true,
    successMessage: 'Policy updated successfully!',
  });

  const [availableClients, setAvailableClients] = useState<
    Array<{ id: string; name: string; email: string }>
  >([]);
  const [availableAgents, setAvailableAgents] = useState<
    Array<{ id: string; name: string; email: string }>
  >([]);

  useEffect(() => {
    const loadPeople = async () => {
      try {
        const users = await fetchAdminUsers();
        const byRole = (role: string) =>
          users
            .filter((u) => u.role === role)
            .map((u) => ({ id: u.id, name: `${u.firstName} ${u.lastName}`, email: u.email }));
        setAvailableClients(byRole('CLIENT'));
        setAvailableAgents(byRole('AGENT'));
      } catch (error) {
        console.error('Failed to load clients:', error);
      }
    };
    loadPeople();
  }, []);

  useEffect(() => {
    loadPolicies();
  }, []);

  useEffect(() => {
    filterPolicies();
  }, [policies, searchTerm, typeFilter, statusFilter]);

  const loadPolicies = async () => {
    try {
      setLoading(true);
      
      setPolicies(await fetchAdminPolicies());
    } catch (error) {
      console.error('Failed to load policies:', error);
      toast.error('Could not load policies', 'Please refresh to try again.');
    } finally {
      setLoading(false);
    }
  };

  const filterPolicies = () => {
    let filtered = [...policies];

    if (searchTerm) {
      filtered = filtered.filter(policy => 
        policy.policyNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        policy.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        policy.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (typeFilter !== 'ALL') {
      filtered = filtered.filter(policy => policy.type === typeFilter);
    }

    if (statusFilter !== 'ALL') {
      filtered = filtered.filter(policy => policy.status === statusFilter);
    }

    setFilteredPolicies(filtered);
  };

  const getTypeIcon = (type: string) => {
    const icons = {
      AUTO: <Car className="h-4 w-4" />,
      HOME: <Home className="h-4 w-4" />,
      LIFE: <Heart className="h-4 w-4" />,
      HEALTH: <Activity className="h-4 w-4" />,
      BUSINESS: <Shield className="h-4 w-4" />
    };
    return icons[type as keyof typeof icons] || <Shield className="h-4 w-4" />;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const handleViewDetails = (policy: Policy) => {
    setSelectedPolicy(policy);
    setShowDetails(true);
  };

  const handleEditPolicy = (policy: Policy) => {
    setSelectedPolicy(policy);
    editPolicyForm.reset({
      premium: policy.premium,
      coverage: policy.coverage,
      deductible: policy.deductible,
      description: policy.description,
    });
    setShowEditPolicy(true);
  };

  const handleCreatePolicy = async (data: NewPolicyData) => {
    try {
      const client = availableClients.find((c) => c.id === data.clientId);
      const agent = data.agentId ? availableAgents.find((a) => a.id === data.agentId) : undefined;
      const newPolicy: Policy = {
        id: String(Date.now()),
        policyNumber: `${data.type}-${new Date().getFullYear()}-${String(policies.length + 1).padStart(3, '0')}`,
        type: data.type,
        status: 'PENDING',
        clientId: data.clientId,
        clientName: client?.name ?? 'Unknown Client',
        clientEmail: client?.email ?? '',
        agentId: data.agentId,
        agentName: agent?.name,
        premium: data.premium,
        coverage: data.coverage,
        deductible: data.deductible,
        startDate: data.startDate,
        endDate: data.endDate,
        renewalDate: data.endDate,
        description: data.description,
        terms: {},
        createdDate: new Date().toISOString().split('T')[0],
        lastModified: new Date().toISOString().split('T')[0],
        claimsCount: 0,
        totalClaimsAmount: 0,
      };
      setPolicies((prev) => [newPolicy, ...prev]);
      setShowCreatePolicy(false);
      newPolicyForm.reset();
      toast.success('Policy created', `${newPolicy.policyNumber} was added.`);
    } catch (error) {
      console.error('Failed to create policy:', error);
      toast.error('Create failed', 'Could not create policy.');
    }
  };

  const handleUpdatePolicy = async (data: { premium: number; coverage: number; deductible: number; description: string }) => {
    if (!selectedPolicy) return;
    setPolicies((prev) =>
      prev.map((policy) =>
        policy.id === selectedPolicy.id
          ? {
              ...policy,
              ...data,
              lastModified: new Date().toISOString().split('T')[0],
            }
          : policy
      )
    );
    setShowEditPolicy(false);
    setShowDetails(false);
    toast.success('Policy updated');
  };

  const handleStatusChange = async (policyId: string, newStatus: string) => {
    setPolicies((prev) =>
      prev.map((policy) =>
        policy.id === policyId
          ? { ...policy, status: newStatus as Policy['status'], lastModified: new Date().toISOString().split('T')[0] }
          : policy
      )
    );
    if (selectedPolicy?.id === policyId) {
      setSelectedPolicy((prev) => (prev ? { ...prev, status: newStatus as Policy['status'] } : prev));
    }
    toast.success('Policy status updated', `Status changed to ${newStatus.replace('_', ' ').toLowerCase()}.`);
  };

  const handleExportPolicies = () => {
    downloadCsvFile(
      'policies-export.csv',
      ['Policy Number', 'Type', 'Status', 'Client', 'Premium', 'Coverage'],
      policies.map((p) => [p.policyNumber, p.type, p.status, p.clientName, p.premium, p.coverage])
    );
    toast.success('Export started', 'Policies CSV is downloading.');
  };

  const handleDownloadPolicy = (policy: Policy) => {
    downloadTextFile(
      `${policy.policyNumber}.txt`,
      [
        `AssureMe Policy Summary`,
        `Policy: ${policy.policyNumber}`,
        `Type: ${policy.type}`,
        `Status: ${policy.status}`,
        `Client: ${policy.clientName}`,
        `Premium: $${policy.premium}`,
        `Coverage: $${policy.coverage}`,
        `Deductible: $${policy.deductible}`,
        `Description: ${policy.description}`,
      ].join('\n')
    );
    toast.success('Policy downloaded');
  };

  const PolicyDetailsModal = () => {
    if (!selectedPolicy) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-primary/10 rounded-full text-primary">
                  {getTypeIcon(selectedPolicy.type)}
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-neutral-900">
                    {selectedPolicy.policyNumber}
                  </h2>
                  <div className="flex items-center space-x-2">
                    <StatusBadge 
                      status={selectedPolicy.type}
                    />
                    <StatusBadge 
                      status={selectedPolicy.status}
                    />
                  </div>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDetails(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Policy Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-4 bg-neutral-50 rounded-lg">
                <p className="text-sm text-neutral-600">Premium</p>
                <p className="text-2xl font-bold text-neutral-900">
                  {formatCurrency(selectedPolicy.premium)}
                </p>
                <p className="text-sm text-neutral-600">per year</p>
              </div>
              <div className="p-4 bg-neutral-50 rounded-lg">
                <p className="text-sm text-neutral-600">Coverage</p>
                <p className="text-2xl font-bold text-neutral-900">
                  {formatCurrency(selectedPolicy.coverage)}
                </p>
              </div>
              <div className="p-4 bg-neutral-50 rounded-lg">
                <p className="text-sm text-neutral-600">Deductible</p>
                <p className="text-2xl font-bold text-neutral-900">
                  {formatCurrency(selectedPolicy.deductible)}
                </p>
              </div>
            </div>

            {/* Client Information */}
            <div>
              <h3 className="text-lg font-medium text-neutral-900 mb-4">Client Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-neutral-600">Client Name</p>
                  <p className="font-medium">{selectedPolicy.clientName}</p>
                </div>
                <div>
                  <p className="text-sm text-neutral-600">Email</p>
                  <p className="font-medium">{selectedPolicy.clientEmail}</p>
                </div>
                {selectedPolicy.agentName && (
                  <>
                    <div>
                      <p className="text-sm text-neutral-600">Agent</p>
                      <p className="font-medium">{selectedPolicy.agentName}</p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Policy Details */}
            <div>
              <h3 className="text-lg font-medium text-neutral-900 mb-4">Policy Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-neutral-600">Start Date</p>
                  <p className="font-medium">{formatDate(selectedPolicy.startDate)}</p>
                </div>
                <div>
                  <p className="text-sm text-neutral-600">End Date</p>
                  <p className="font-medium">{formatDate(selectedPolicy.endDate)}</p>
                </div>
                <div>
                  <p className="text-sm text-neutral-600">Renewal Date</p>
                  <p className="font-medium">{formatDate(selectedPolicy.renewalDate)}</p>
                </div>
                <div>
                  <p className="text-sm text-neutral-600">Created Date</p>
                  <p className="font-medium">{formatDate(selectedPolicy.createdDate)}</p>
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <h3 className="text-lg font-medium text-neutral-900 mb-3">Description</h3>
              <p className="text-neutral-700 p-4 bg-neutral-50 rounded-lg">
                {selectedPolicy.description}
              </p>
            </div>

            {/* Claims Summary */}
            {selectedPolicy.claimsCount > 0 && (
              <div>
                <h3 className="text-lg font-medium text-neutral-900 mb-4">Claims Summary</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-600">Total Claims</p>
                    <p className="text-2xl font-bold text-red-900">{selectedPolicy.claimsCount}</p>
                  </div>
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-600">Claims Amount</p>
                    <p className="text-2xl font-bold text-red-900">
                      {formatCurrency(selectedPolicy.totalClaimsAmount)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end space-x-3 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => handleEditPolicy(selectedPolicy)}
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit Policy
              </Button>
              {selectedPolicy.status === 'ACTIVE' ? (
                <Button
                  variant="outline"
                  onClick={() => handleStatusChange(selectedPolicy.id, 'INACTIVE')}
                  className="text-orange-600 border-orange-300 hover:bg-orange-50"
                >
                  Suspend Policy
                </Button>
              ) : selectedPolicy.status === 'INACTIVE' ? (
                <Button
                  variant="outline"
                  onClick={() => handleStatusChange(selectedPolicy.id, 'ACTIVE')}
                  className="text-green-600 border-green-300 hover:bg-green-50"
                >
                  Activate Policy
                </Button>
              ) : null}
              <Button onClick={() => handleDownloadPolicy(selectedPolicy)}>
                <Download className="h-4 w-4 mr-2" />
                Download Policy
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const CreatePolicyModal = () => {
    const { register, handleSubmit, formState: { errors } } = newPolicyForm;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-neutral-900">Create New Policy</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCreatePolicy(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <form onSubmit={handleSubmit(handleCreatePolicy)} className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Policy Type" required error={errors.type?.message}>
                <select
                  {...register('type')}
                  className="w-full px-4 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                >
                  <option value="AUTO">Auto Insurance</option>
                  <option value="HOME">Home Insurance</option>
                  <option value="LIFE">Life Insurance</option>
                  <option value="HEALTH">Health Insurance</option>
                  <option value="BUSINESS">Business Insurance</option>
                </select>
              </FormField>

              <FormField label="Client" required error={errors.clientId?.message}>
                <select
                  {...register('clientId')}
                  className="w-full px-4 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                >
                  <option value="">Select Client</option>
                  {availableClients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.name} - {client.email}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Agent" error={errors.agentId?.message}>
                <select
                  {...register('agentId')}
                  className="w-full px-4 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                >
                  <option value="">Select Agent (Optional)</option>
                  {availableAgents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name} - {agent.email}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Annual Premium" required error={errors.premium?.message}>
                <FormInput
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="1200.00"
                  leftIcon={<DollarSign className="h-4 w-4" />}
                  {...register('premium', { valueAsNumber: true })}
                />
              </FormField>

              <FormField label="Coverage Amount" required error={errors.coverage?.message}>
                <FormInput
                  type="number"
                  min="0"
                  placeholder="100000"
                  leftIcon={<DollarSign className="h-4 w-4" />}
                  {...register('coverage', { valueAsNumber: true })}
                />
              </FormField>

              <FormField label="Deductible" required error={errors.deductible?.message}>
                <FormInput
                  type="number"
                  min="0"
                  placeholder="500"
                  leftIcon={<DollarSign className="h-4 w-4" />}
                  {...register('deductible', { valueAsNumber: true })}
                />
              </FormField>

              <FormField label="Start Date" required error={errors.startDate?.message}>
                <FormInput type="date" {...register('startDate')} />
              </FormField>

              <FormField label="End Date" required error={errors.endDate?.message}>
                <FormInput type="date" {...register('endDate')} />
              </FormField>
            </div>

            <FormField label="Description" required error={errors.description?.message}>
              <textarea
                {...register('description')}
                rows={3}
                className="w-full px-4 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary resize-none"
                placeholder="Enter policy description..."
              />
            </FormField>

            <div className="flex justify-end space-x-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => setShowCreatePolicy(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={loading}>
                Create Policy
              </Button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  const EditPolicyModal = () => {
    if (!selectedPolicy) return null;
    const { register, handleSubmit, formState: { errors } } = editPolicyForm;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg max-w-lg w-full">
          <div className="p-6 border-b flex items-center justify-between">
            <h2 className="text-xl font-semibold text-neutral-900">Edit {selectedPolicy.policyNumber}</h2>
            <Button variant="outline" size="sm" onClick={() => setShowEditPolicy(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <form onSubmit={handleSubmit(handleUpdatePolicy)} className="p-6 space-y-4">
            <FormField label="Annual Premium" error={errors.premium?.message}>
              <FormInput type="number" {...register('premium', { valueAsNumber: true })} />
            </FormField>
            <FormField label="Coverage" error={errors.coverage?.message}>
              <FormInput type="number" {...register('coverage', { valueAsNumber: true })} />
            </FormField>
            <FormField label="Deductible" error={errors.deductible?.message}>
              <FormInput type="number" {...register('deductible', { valueAsNumber: true })} />
            </FormField>
            <FormField label="Description" error={errors.description?.message}>
              <textarea {...register('description')} rows={3} className="w-full px-4 py-2 border border-neutral-300 rounded-md" />
            </FormField>
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowEditPolicy(false)}>Cancel</Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-neutral-200 rounded w-64 mb-2"></div>
          <div className="h-4 bg-neutral-200 rounded w-48"></div>
        </div>
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-16 bg-neutral-200 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Policy Management"
        description="Manage insurance policies and coverage details"
        actions={
          <div className="flex space-x-2">
            <Button variant="outline" onClick={loadPolicies}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button variant="outline" onClick={handleExportPolicies}>
              <Download className="h-4 w-4 mr-2" />
              Export Policies
            </Button>
            <Button onClick={() => setShowCreatePolicy(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Policy
            </Button>
          </div>
        }
      />

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-neutral-600">Total Policies</p>
              <p className="text-2xl font-bold text-neutral-900">{policies.length}</p>
            </div>
            <Shield className="h-8 w-8 text-blue-500" />
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-neutral-600">Active</p>
              <p className="text-2xl font-bold text-neutral-900">
                {policies.filter(p => p.status === 'ACTIVE').length}
              </p>
            </div>
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-neutral-600">Pending</p>
              <p className="text-2xl font-bold text-neutral-900">
                {policies.filter(p => p.status === 'PENDING').length}
              </p>
            </div>
            <Clock className="h-8 w-8 text-yellow-500" />
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-neutral-600">Expired</p>
              <p className="text-2xl font-bold text-neutral-900">
                {policies.filter(p => p.status === 'EXPIRED').length}
              </p>
            </div>
            <XCircle className="h-8 w-8 text-red-500" />
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-neutral-600">Total Premium</p>
              <p className="text-2xl font-bold text-neutral-900">
                {formatCurrency(policies.reduce((sum, p) => sum + p.premium, 0))}
              </p>
            </div>
            <DollarSign className="h-8 w-8 text-green-500" />
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <FormField label="Search Policies">
            <FormInput
              placeholder="Search by policy number, client..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
              clearable
              onClear={() => setSearchTerm('')}
            />
          </FormField>

          <FormField label="Type">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full px-4 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            >
              <option value="ALL">All Types</option>
              <option value="AUTO">Auto</option>
              <option value="HOME">Home</option>
              <option value="LIFE">Life</option>
              <option value="HEALTH">Health</option>
              <option value="BUSINESS">Business</option>
            </select>
          </FormField>

          <FormField label="Status">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="PENDING">Pending</option>
              <option value="EXPIRED">Expired</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </FormField>

          <div className="flex items-end">
            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm('');
                setTypeFilter('ALL');
                setStatusFilter('ALL');
              }}
              className="w-full"
            >
              <Filter className="h-4 w-4 mr-2" />
              Clear Filters
            </Button>
          </div>
        </div>
      </Card>

      {/* Policies Table */}
      <Card className="p-6">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-neutral-200">
                <th className="text-left py-3 px-4 font-medium text-neutral-900">Policy</th>
                <th className="text-left py-3 px-4 font-medium text-neutral-900">Client</th>
                <th className="text-left py-3 px-4 font-medium text-neutral-900">Type</th>
                <th className="text-left py-3 px-4 font-medium text-neutral-900">Status</th>
                <th className="text-left py-3 px-4 font-medium text-neutral-900">Premium</th>
                <th className="text-left py-3 px-4 font-medium text-neutral-900">Coverage</th>
                <th className="text-left py-3 px-4 font-medium text-neutral-900">Renewal</th>
                <th className="text-left py-3 px-4 font-medium text-neutral-900">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPolicies.map((policy) => (
                <tr key={policy.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-medium text-neutral-900">{policy.policyNumber}</p>
                      <p className="text-sm text-neutral-600 line-clamp-1">{policy.description}</p>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-medium text-neutral-900">{policy.clientName}</p>
                      <p className="text-sm text-neutral-600">{policy.clientEmail}</p>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2">
                      {getTypeIcon(policy.type)}
                      <span className="text-sm font-medium">{policy.type}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge 
                      status={policy.status}
                    />
                  </td>
                  <td className="py-3 px-4 font-medium">
                    {formatCurrency(policy.premium)}
                  </td>
                  <td className="py-3 px-4 font-medium">
                    {formatCurrency(policy.coverage)}
                  </td>
                  <td className="py-3 px-4 text-sm text-neutral-600">
                    {formatDate(policy.renewalDate)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewDetails(policy)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditPolicy(policy)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredPolicies.length === 0 && (
          <div className="text-center py-12">
            <Shield className="h-16 w-16 text-neutral-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-neutral-900 mb-2">No policies found</h3>
            <p className="text-neutral-600 mb-6">
              {searchTerm || typeFilter !== 'ALL' || statusFilter !== 'ALL'
                ? 'Try adjusting your filters to see more policies.'
                : 'Start by creating your first policy.'
              }
            </p>
            <Button onClick={() => setShowCreatePolicy(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create First Policy
            </Button>
          </div>
        )}
      </Card>

      {/* Modals */}
      {showDetails && <PolicyDetailsModal />}
      {showCreatePolicy && <CreatePolicyModal />}
      {showEditPolicy && <EditPolicyModal />}
    </div>
  );
};

export default AdminPolicies;