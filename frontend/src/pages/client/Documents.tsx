import React, { useState } from 'react';
import { Archive, FileText, Folder, Star, Upload } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import Card from '@/components/common/Card';
import Button from '@/components/common/Button';
import StatGrid from '@/components/kit/StatGrid';
import FilterBar from '@/components/kit/FilterBar';
import EmptyState from '@/components/kit/EmptyState';
import PageLoader from '@/components/kit/PageLoader';
import { useList } from '@/hooks/useList';
import { useFilter } from '@/hooks/useFilter';
import { fileSize, Option } from '@/lib/format';
import { attempt } from '@/lib/attempt';
import { fetchClientDocuments, setDocumentFavorite } from '@/services/portalService';
import DocumentItem, { ClientDocument } from './documents/DocumentItem';
import DocumentModal from './documents/DocumentModal';
import UploadModal from './documents/UploadModal';

const TYPES: Option[] = [
  ['POLICY', 'Policy documents'],
  ['CLAIM', 'Claims'],
  ['PAYMENT', 'Billing & payments'],
  ['ID_CARD', 'ID cards'],
  ['CERTIFICATE', 'Certificates'],
  ['OTHER', 'Other'],
];

const Documents: React.FC = () => {
  const { items, setItems, loading, reload } = useList<ClientDocument>(fetchClientDocuments, 'documents');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [grid, setGrid] = useState(true);
  const categories: Option[] = Array.from(new Set(items.map((d) => d.category))).map((c) => [c, c]);
  const { rows, bar } = useFilter(items, (d) => `${d.name} ${d.description} ${d.tags.join(' ')}`, [
    { label: 'Type', options: TYPES, value: (d) => d.type },
    { label: 'Category', options: categories, value: (d) => d.category },
  ]);
  const selected = items.find((d) => d.id === selectedId);
  const toggleFavorite = (id: string) =>
    attempt(
      async () => {
        const isFavorite = !items.find((d) => d.id === id)?.isFavorite;
        await setDocumentFavorite(id, isFavorite);
        setItems((all) => all.map((d) => (d.id === id ? { ...d, isFavorite } : d)));
      },
      'Favorites updated',
      'Could not update favorites'
    );
  const uploadButton = (
    <Button onClick={() => setUploading(true)}>
      <Upload className="mr-2 h-4 w-4" /> Upload Document
    </Button>
  );

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Document Center"
        description="Access and manage your insurance documents"
        actions={
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => setGrid(!grid)}>{grid ? 'List View' : 'Grid View'}</Button>
            {uploadButton}
          </div>
        }
      />
      <StatGrid
        stats={[
          { label: 'Documents', value: items.length, icon: FileText, color: 'text-blue-500' },
          { label: 'Favorites', value: items.filter((d) => d.isFavorite).length, icon: Star, color: 'text-yellow-500' },
          { label: 'Categories', value: categories.length, icon: Folder, color: 'text-green-500' },
          { label: 'Total size', value: fileSize(items.reduce((sum, d) => sum + d.fileSize, 0)), icon: Archive },
        ]}
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {TYPES.map(([type, name]) => (
          <button key={type} onClick={() => bar.choose('Type', type)} className="rounded-lg border border-neutral-200 p-3 text-left hover:border-primary">
            <span className="block text-sm font-medium">{name}</span>
            <span className="text-2xl font-bold">{items.filter((d) => d.type === type).length}</span>
          </button>
        ))}
      </div>
      <FilterBar {...bar} placeholder="Name, description, tags..." />
      <Card title={`Documents (${rows.length})`}>
        <div className={grid ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-3'}>
          {rows.map((document) => (
            <DocumentItem key={document.id} document={document} onOpen={() => setSelectedId(document.id)} />
          ))}
        </div>
        {rows.length === 0 && (
          <EmptyState icon={FileText} title="No documents found">{items.length ? 'Try adjusting your filters.' : uploadButton}</EmptyState>
        )}
      </Card>
      {selected && (
        <DocumentModal document={selected} onClose={() => setSelectedId(null)} onFavorite={() => toggleFavorite(selected.id)} />
      )}
      {uploading && <UploadModal onClose={() => setUploading(false)} onUploaded={reload} />}
    </div>
  );
};

export default Documents;
