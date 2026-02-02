import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

const ThemeToggle = () => {
  const { themeMode, setTheme } = useTheme();

  const themes = [
    { id: 'light', name: 'Light', icon: Sun },
    { id: 'dark', name: 'Dark', icon: Moon },
    { id: 'system', name: 'System', icon: Monitor },
  ];

  return (
    <div className="py-1">
      <div className="px-4 py-2">
        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Theme</p>
      </div>
      {themes.map((theme) => {
        const Icon = theme.icon;
        const isActive = themeMode === theme.id;

        return (
          <button
            key={theme.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setTheme(theme.id);
            }}
            className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 transition-colors ${
              isActive
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300'
                : 'text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700'
            }`}
          >
            <Icon size={16} />
            <span>{theme.name}</span>
            {isActive && (
              <span className="ml-auto w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400"></span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default ThemeToggle;
