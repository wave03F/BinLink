'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Users, Target, Handshake, FileText, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useDebounce } from '@/hooks/use-debounce';

interface SearchResult {
  id: string;
  type: 'customer' | 'lead' | 'deal' | 'quotation';
  title: string;
  subtitle: string;
  href: string;
}

const typeConfig = {
  customer: { icon: Users, label: 'Customer', color: 'text-blue-600 bg-blue-50' },
  lead: { icon: Target, label: 'Lead', color: 'text-purple-600 bg-purple-50' },
  deal: { icon: Handshake, label: 'Deal', color: 'text-amber-600 bg-amber-50' },
  quotation: { icon: FileText, label: 'Quotation', color: 'text-emerald-600 bg-emerald-50' },
};

export function GlobalSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const debouncedQuery = useDebounce(query, 250);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Search across multiple entities
  const { data: results = [], isLoading } = useQuery({
    queryKey: ['global-search', debouncedQuery],
    queryFn: async (): Promise<SearchResult[]> => {
      if (!debouncedQuery || debouncedQuery.length < 2) return [];

      const [customers, leads, deals, quotations] = await Promise.allSettled([
        api.get('/customers', { params: { search: debouncedQuery, limit: 5 } }),
        api.get('/leads', { params: { search: debouncedQuery, limit: 5 } }),
        api.get('/deals', { params: { search: debouncedQuery, limit: 5 } }),
        api.get('/quotations', { params: { search: debouncedQuery, limit: 5 } }),
      ]);

      const items: SearchResult[] = [];

      if (customers.status === 'fulfilled') {
        const data = customers.value.data?.data || [];
        data.forEach((c: any) => items.push({
          id: c.id,
          type: 'customer',
          title: c.companyName,
          subtitle: c.customerCode || c.email || '',
          href: `/dashboard/customers/${c.id}`,
        }));
      }

      if (leads.status === 'fulfilled') {
        const data = leads.value.data?.data || [];
        data.forEach((l: any) => items.push({
          id: l.id,
          type: 'lead',
          title: l.title,
          subtitle: l.leadCode || '',
          href: `/dashboard/leads/${l.id}`,
        }));
      }

      if (deals.status === 'fulfilled') {
        const data = deals.value.data?.data || [];
        data.forEach((d: any) => items.push({
          id: d.id,
          type: 'deal',
          title: d.title,
          subtitle: d.dealCode || '',
          href: `/dashboard/deals/${d.id}`,
        }));
      }

      if (quotations.status === 'fulfilled') {
        const data = quotations.value.data?.data || [];
        data.forEach((q: any) => items.push({
          id: q.id,
          type: 'quotation',
          title: q.quotationNumber,
          subtitle: q.customer?.companyName || '',
          href: `/dashboard/quotations/${q.id}`,
        }));
      }

      return items;
    },
    enabled: open && debouncedQuery.length >= 2,
  });

  // Keyboard shortcut: / to open search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && !open && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setOpen(true);
      }
      if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  // Focus input when opened
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  const navigate = useCallback((href: string) => {
    setOpen(false);
    router.push(href);
  }, [router]);

  // Keyboard navigation in results
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      navigate(results[activeIndex].href);
    }
  };

  return (
    <div ref={containerRef} className="hidden sm:flex flex-1 items-center relative">
      {/* Input trigger */}
      <div
        onClick={() => setOpen(true)}
        className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 transition-all max-w-md w-full cursor-text ${
          open ? 'border-gray-300 bg-white shadow-sm' : 'border-transparent bg-gray-50'
        }`}
      >
        <Search className="h-3.5 w-3.5 text-gray-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setActiveIndex(0); }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search customers, leads, deals..."
          aria-label="Global search"
          className="h-6 w-full bg-transparent text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
        />
        {open && query ? (
          <button
            onClick={(e) => { e.stopPropagation(); setQuery(''); inputRef.current?.focus(); }}
            className="rounded p-0.5 text-gray-400 hover:text-gray-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          <kbd className="hidden md:inline-flex h-5 items-center rounded border border-gray-200 bg-white px-1.5 text-[10px] font-medium text-gray-400">
            /
          </kbd>
        )}
      </div>

      {/* Results dropdown */}
      {open && query.length >= 2 && (
        <div className="absolute left-0 top-full mt-2 w-full max-w-md rounded-xl border border-gray-200 bg-white shadow-xl z-50 overflow-hidden">
          {isLoading ? (
            <div className="p-4 text-center">
              <div className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
              <p className="mt-2 text-xs text-gray-400">Searching...</p>
            </div>
          ) : results.length === 0 ? (
            <div className="p-4 text-center">
              <Search className="mx-auto h-6 w-6 text-gray-200" />
              <p className="mt-2 text-sm text-gray-400">No results for &ldquo;{debouncedQuery}&rdquo;</p>
            </div>
          ) : (
            <div className="max-h-72 overflow-y-auto py-1">
              {results.map((result, index) => {
                const config = typeConfig[result.type];
                const Icon = config.icon;
                const isActive = index === activeIndex;

                return (
                  <button
                    key={`${result.type}-${result.id}`}
                    onClick={() => navigate(result.href)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                      isActive ? 'bg-gray-50' : ''
                    }`}
                  >
                    <div className={`flex h-7 w-7 items-center justify-center rounded-md ${config.color}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{result.title}</p>
                      <p className="text-xs text-gray-500 truncate">{result.subtitle}</p>
                    </div>
                    <span className="flex-shrink-0 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-500">
                      {config.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Footer hint */}
          <div className="border-t border-gray-100 px-3 py-2 flex items-center gap-3 text-[11px] text-gray-400">
            <span><kbd className="rounded border border-gray-200 px-1">↑↓</kbd> navigate</span>
            <span><kbd className="rounded border border-gray-200 px-1">↵</kbd> open</span>
            <span><kbd className="rounded border border-gray-200 px-1">esc</kbd> close</span>
          </div>
        </div>
      )}
    </div>
  );
}
