import React from 'react';
import { cn } from '@/lib/utils';
import './Card.css';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  description?: string;
  onClick?: () => void;
}

const Card: React.FC<CardProps> = ({ 
  children, 
  className, 
  title, 
  description, 
  onClick 
}) => {
  return (
    <div 
      className={cn(
        'card-div card',
        onClick && 'card-div-2',
        className
      )}
      onClick={onClick}
    >
      {title && (
        <div className="card-div-3">
          <h3 className="card-h3">
            {title}
          </h3>
          {description && (
            <p className="card-p">
              {description}
            </p>
          )}
        </div>
      )}
      {children}
    </div>
  );
};

export default Card;