import React from 'react';
import { DOMAIN_COLORS } from '@/constants/colors';

/**
 * DomainBadge - Display colored badge for approval domain
 *
 * Props:
 * - domainCode (string): Domain code (e.g., 'FINANCE', 'HR')
 * - domains (array): Array of domain objects
 */
const DomainBadge = ({ domainCode, domains }) => {
  const domain = domains.find(d => d.code === domainCode);

  // Dark mode color mappings
  const DARK_MODE_COLORS = {
    FINANCE: 'dark:bg-green-900/30 dark:text-green-300',
    HR: 'dark:bg-purple-900/30 dark:text-purple-300',
    PROJECT: 'dark:bg-blue-900/30 dark:text-blue-300',
    RESOURCE: 'dark:bg-orange-900/30 dark:text-orange-300',
  };

  const lightColor = DOMAIN_COLORS[domainCode] || 'bg-gray-100 text-gray-800';
  const darkColor = DARK_MODE_COLORS[domainCode] || 'dark:bg-gray-700 dark:text-gray-300';

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${lightColor} ${darkColor}`}>
      {domain?.name || domainCode}
    </span>
  );
};

export default DomainBadge;
