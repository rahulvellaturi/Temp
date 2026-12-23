import React from 'react';

const NotPublishedPage: React.FC<{ title: string }> = ({ title }) => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-2 p-6 text-center">
    <h1 className="text-2xl font-heading font-bold text-neutral-800">{title}</h1>
    <p className="text-neutral-600">This document has not been published yet. Please contact AssureMe for a copy.</p>
  </div>
);

export default NotPublishedPage;
