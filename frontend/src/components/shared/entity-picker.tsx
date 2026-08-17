'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useDebounce } from '@/hooks/use-debounce';

interface EntityPickerProps {
  label: string;
  endpoint: string;
  value?: string;
  onChange: (id: string, display?: string) => void;
  displayField?: string | ((item: any) => string);
  subField?: string | ((item: any) => string);
  placeholder?: string;
  required?: boolean;
  error?: string;
}

export function EntityPicker({
  label,
  endpoint,
  value,
  onChange,
  displayField = 'name',
  subField,
  placeholder = 'Search...',
  required,
  error,
}: EntityPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedLabel, setSelectedLabel] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data } = useQuery({
    queryKey: [endpoint, debouncedSearch],
    queryFn: async () => {
      const res = await api.get(endpoint, {
        params: { search: debouncedSearch, limit: 10 },
      });
      return res.data?.data || res.data || [];
    },
    enabled: open,
  });

  const items = Array.isArray(data) ? data : [];

  const getDisplay = (item: any) => {
    if (typeof displayField === 'function') return displayField(item);
    return item[displayField] || item.name || item.companyName || '';
  };

  const getSub = (item: any) => {
    if (!subField) return '';
    if (typeof subField === 'function') return subField(item);
    return item[subField] || '';
  };

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Load initial display label
  useEffect(() => {
    if (value && !selectedLabel) {
      api.get(`${endpoint}/${value}`)
        .then((res) => {
          const item = res.data?.data || res.data;
          if (item) setSelectedLabel(getDisplay(item));
        })
        .catch(() => setSelectedLabel(value));
    }
  }, [value]);

  const handleSelect = (item: any) => {
    const display = getDisplay(item);
    setSelectedLabel(display);
    onChange(item.id, display);
    setOpen(false);
    setSearch('');
  };

  const handleClear = () => {
    setSelectedLabel('');
    onChange('', '');
  };

  return (
    <div ref={containerRef} className="relative">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}{required && ' *'}
      </label>

      {value && selectedLabel ? (
        <div className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
          <span className="text-sm text-gray-900 truncate">{selectedLabel}</span>
          <button
            type="button"
            onClick={handleClear}
            className="ml-2 rounded p-0.5 text-gray-400 hover:text-gray-600 hover:bg-gray-200 transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onFocus={() => setOpen(true)}
            placeholder={placeholder}
            className="w-full rounded-lg border border-gray-200 pl-9 pr-3 py-2 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
          />
        </div>
      )}

      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}

      {open && !value && (
        <div className="absolute z-50 mt-1 w-full rounded-lg border border-gray-200 bg-white shadow-lg max-h-48 overflow-y-auto">
          {items.length === 0 ? (
            <div className="px-3 py-4 text-center">
              <p className="text-sm text-gray-400">
                {debouncedSearch ? 'No results found' : 'Type to search'}
              </p>
            </div>
          ) : (
            items.map((item: any) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item)}
                className="w-full text-left px-3 py-2.5 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0"
              >
                <p className="text-sm font-medium text-gray-900 truncate">{getDisplay(item)}</p>
                {getSub(item) && (
                  <p className="text-xs text-gray-500 truncate">{getSub(item)}</p>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
