import React from 'react';
import './NotPublishedPage.css';

const NotPublishedPage: React.FC<{ title: string }> = ({ title }) => (
  <div className="not-published-page-div">
    <h1 className="not-published-page-h1">{title}</h1>
    <p className="not-published-page-p">This document has not been published yet. Please contact AssureMe for a copy.</p>
  </div>
);

export default NotPublishedPage;
