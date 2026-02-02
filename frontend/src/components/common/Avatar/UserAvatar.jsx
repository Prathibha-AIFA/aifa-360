import React from 'react';

/**
 * UserAvatar - Display user initials in colored circle
 *
 * Props:
 * - name (string): User's full name
 * - size (string): Size variant - 'sm', 'md', 'lg' (default: 'md')
 */
const UserAvatar = ({ name, size = 'md', photoPath }) => {
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2);

  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
  };

  return (
    <div className={`${sizeClasses[size]} bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center text-indigo-600 dark:text-indigo-300 font-semibold overflow-hidden`}>
      {photoPath ? (
        <img src={photoPath} alt={name} className="w-full h-full object-cover" />
      ) : (
        initials
      )}
    </div>
  );
};

export default UserAvatar;
