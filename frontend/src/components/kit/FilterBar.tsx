import React from 'react';
import { Filter, Search } from 'lucide-react';
import Card from '@/components/common/Card';
import Button from '@/components/common/Button';
import { FormField, FormInput } from '@/components/common/Form';
import Select from './Select';
import type { useFilter } from '@/hooks/useFilter';
import './FilterBar.css';

type Props = ReturnType<typeof useFilter>['bar'] & { placeholder: string };

const FilterBar: React.FC<Props> = ({ search, setSearch, chosen, choose, clear, selects, placeholder }) => (
  <Card className="filter-bar-card">
    <div className="filter-bar-div">
      <FormField label="Search">
        <FormInput
          placeholder={placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<Search className="filter-bar-search" />}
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
      <div className="filter-bar-div-2">
        <Button variant="outline" className="filter-bar-button" onClick={clear}>
          <Filter className="filter-bar-filter" /> Clear filters
        </Button>
      </div>
    </div>
  </Card>
);

export default FilterBar;
