import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import './utils.css';

// Utility function to merge Tailwind CSS classes
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Map a status value to Tailwind badge classes
export function getStatusColor(status: string): string {
  const normalized = (status || '').toUpperCase();
  if (['ACTIVE', 'APPROVED', 'PAID', 'COMPLETED', 'SUCCESS'].includes(normalized)) {
    return 'utils';
  }
  if (['PENDING', 'UNDER_REVIEW', 'SUBMITTED', 'INVESTIGATING', 'PENDING_RENEWAL', 'PROCESSING'].includes(normalized)) {
    return 'utils-2';
  }
  if (['REJECTED', 'DENIED', 'FAILED', 'EXPIRED', 'CANCELLED', 'CLOSED'].includes(normalized)) {
    return 'utils-3';
  }
  return 'utils-4';
}