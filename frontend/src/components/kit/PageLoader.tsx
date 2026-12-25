import React from 'react';
import './PageLoader.css';

const PageLoader: React.FC = () => (
  <div className="page-loader-div" role="status" aria-label="Loading">
    <div className="page-loader-div-2" />
    {[1, 2, 3, 4].map((n) => (
      <div key={n} className="page-loader-div-3" />
    ))}
  </div>
);

export default PageLoader;
