import React from 'react';
import { Filter, Search } from 'lucide-react';
import Card from '@/components/common/Card';
import Button from '@/components/common/Button';
import { FormField, FormInput } from '@/components/common/Form';
import Select from './Select';
import type { useFilter } from '@/hooks/useFilter';

type Props = ReturnType<typeof useFilter>['bar'] & { placeholder: string };

const FilterBar: React.FC<Props> = ({ search, setSearch, chosen, choose, clear, selects, placeholder }) => (
  <Card className="p-4 sm:p-6">
    <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
      <FormField label="Search">
        <FormInput
          placeholder={placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
          clearable
          onClear={() => setSearch('')}
        />
      </FormField>
      {selects.map((s) => (
        <FormField key={s.label} label={s.label}>
          <Select
            aria-label={s.label}
            options={s.options}
            placeholder="All"
            value={chosen[s.label] ?? ''}
            onChange={(e) => choose(s.label, e.target.value)}
          />
        </FormField>
      ))}
      <div className="flex items-end">
        <Button variant="outline" className="w-full" onClick={clear}>
          <Filter className="mr-2 h-4 w-4" /> Clear filters
        </Button>
      </div>
    </div>
  </Card>
);

export default FilterBar;
