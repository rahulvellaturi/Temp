import React from 'react';

const PageLoader: React.FC = () => (
  <div className="animate-pulse space-y-4" role="status" aria-label="Loading">
    <div className="h-8 w-64 rounded bg-neutral-200" />
    {[1, 2, 3, 4].map((n) => (
      <div key={n} className="h-16 rounded-lg bg-neutral-200" />
    ))}
  </div>
);

export default PageLoader;
