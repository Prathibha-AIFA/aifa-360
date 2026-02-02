import { useState, useRef, useEffect } from 'react';
import { ChevronDown, X, Search } from 'lucide-react';

const SearchableMultiSelect = ({
  options = [],
  selectedValues = [],
  onChange,
  placeholder = 'Select...',
  label,
  disabled = false,
  error = null,
  required = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  const handleToggle = (option) => {
    const value = typeof option === 'object' ? (option.name || option.value) : option;
    if (selectedValues.includes(value)) {
      onChange(selectedValues.filter(v => v !== value));
    } else {
      onChange([...selectedValues, value]);
    }
  };

  const handleRemoveTag = (value, e) => {
    e.stopPropagation();
    onChange(selectedValues.filter(v => v !== value));
  };

  const handleClearAll = (e) => {
    e.stopPropagation();
    onChange([]);
  };

  // Filter options based on search term
  const filteredOptions = options.filter(option => {
    const displayValue = typeof option === 'object' ? (option.name || option.value) : option;
    return displayValue.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const getOptionValue = (option) => {
    return typeof option === 'object' ? (option.name || option.value) : option;
  };

  const getOptionDisplay = (option) => {
    return typeof option === 'object' ? (option.name || option.label || option.value) : option;
  };

  return (
    <div ref={dropdownRef} className="relative w-full">
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full min-h-[42px] px-3 py-2 border ${
          error ? 'border-red-500' : 'border-gray-300'
        } rounded-lg bg-white focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500 outline-none transition-colors cursor-pointer ${
          disabled ? 'bg-gray-50 cursor-not-allowed' : 'hover:border-gray-400'
        }`}
      >
        <div className="flex flex-wrap gap-2 items-center">
          {selectedValues.length > 0 ? (
            selectedValues.map(value => (
              <span
                key={value}
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800"
              >
                {value}
                {!disabled && (
                  <button
                    onClick={(e) => handleRemoveTag(value, e)}
                    className="ml-1 hover:text-indigo-900 focus:outline-none"
                    type="button"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </span>
            ))
          ) : (
            <span className="text-gray-500 text-sm">{placeholder}</span>
          )}
          {!disabled && (
            <ChevronDown
              className={`w-4 h-4 text-gray-400 ml-auto transition-transform ${
                isOpen ? 'transform rotate-180' : ''
              }`}
            />
          )}
        </div>
      </div>

      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}

      {isOpen && !disabled && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-80 overflow-hidden flex flex-col">
          {/* Search Input */}
          <div className="p-2 border-b border-gray-200">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search..."
                className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>

          {/* Options List */}
          <div className="overflow-y-auto flex-1">
            <div className="p-2">
              {selectedValues.length > 0 && (
                <button
                  onClick={handleClearAll}
                  className="w-full text-left px-3 py-2 text-xs text-red-600 hover:bg-red-50 rounded mb-1 font-medium"
                  type="button"
                >
                  Clear All ({selectedValues.length})
                </button>
              )}

              {filteredOptions.length > 0 ? (
                filteredOptions.map((option, index) => {
                  const value = getOptionValue(option);
                  const display = getOptionDisplay(option);
                  return (
                    <label
                      key={index}
                      className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 rounded cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedValues.includes(value)}
                        onChange={() => handleToggle(option)}
                        className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500 cursor-pointer"
                      />
                      <span className="text-sm text-gray-700">{display}</span>
                    </label>
                  );
                })
              ) : (
                <div className="px-3 py-6 text-sm text-gray-500 text-center">
                  {searchTerm ? `No results found for "${searchTerm}"` : 'No options available'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchableMultiSelect;
