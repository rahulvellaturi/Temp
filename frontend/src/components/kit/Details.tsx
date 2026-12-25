import React from 'react';
import './Details.css';

export type Pair = [name: string, value: React.ReactNode];

/** A titled grid of label and value pairs; blank values are left out. */
const Details: React.FC<{ title?: string; pairs: Pair[] }> = ({ title, pairs }) => (
  <section>
    {title && <h3 className="details-h3">{title}</h3>}
    <dl className="details-dl">
      {pairs
        .filter(([, value]) => value !== undefined && value !== null && value !== '')
        .map(([name, value]) => (
          <div key={name}>
            <dt className="details-dt">{name}</dt>
            <dd className="details-dd">{value}</dd>
          </div>
        ))}
    </dl>
  </section>
);

export default Details;
