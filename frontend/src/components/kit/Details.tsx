import React from 'react';

export type Pair = [name: string, value: React.ReactNode];

/** A titled grid of label and value pairs; blank values are left out. */
const Details: React.FC<{ title?: string; pairs: Pair[] }> = ({ title, pairs }) => (
  <section>
    {title && <h3 className="mb-3 text-lg font-medium text-neutral-900">{title}</h3>}
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {pairs
        .filter(([, value]) => value !== undefined && value !== null && value !== '')
        .map(([name, value]) => (
          <div key={name}>
            <dt className="text-sm text-neutral-600">{name}</dt>
            <dd className="break-words font-medium text-neutral-900">{value}</dd>
          </div>
        ))}
    </dl>
  </section>
);

export default Details;
