import { Search, X } from 'lucide-react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  className,
}: SearchInputProps) {
  return (
    <div className={`flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 ${className || 'flex-1 max-w-sm'}`}>
      <Search className="h-4 w-4 text-gray-400 flex-shrink-0" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none bg-transparent"
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="flex-shrink-0 rounded p-0.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
