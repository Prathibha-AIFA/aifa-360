import React from 'react';
import { Loader2 } from 'lucide-react';

/**
 * LoadingSpinner - Display animated loading spinner
 *
 * Props:
 * - size (string): Size variant - 'sm', 'md', 'lg' (default: 'md')
 */
const LoadingSpinner = ({ size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <Loader2 className={`${sizeClasses[size]} animate-spin text-indigo-600`} />
    </div>
  );
};

export default LoadingSpinner;
