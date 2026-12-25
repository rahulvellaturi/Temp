import React from 'react';
import './PageHeader.css';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

const PageHeader: React.FC<PageHeaderProps> = ({ title, description, actions }) => {
  return (
    <div className="page-header-div">
      <div>
        <h1 className="page-header-h1">
          {title}
        </h1>
        {description && (
          <p className="page-header-p">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="page-header-div-2">
          {actions}
        </div>
      )}
    </div>
  );
};

export default PageHeader;