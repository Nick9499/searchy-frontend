import React, { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Search, Command } from 'lucide-react';

export const SearchHero: React.FC = () => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'documents' | 'notes'>('all');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 pt-6">
      {/* Search Input Bar */}
      <div className="relative">
        <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          ref={searchInputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search documents, files, notes... (⌘K)"
          className="h-11 pl-10 pr-20 text-sm shadow-none rounded-lg"
        />
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-xs text-muted-foreground hover:text-foreground mr-1"
            >
              Clear
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground bg-muted/30">
            <Command className="h-2.5 w-2.5" /> K
          </kbd>
        </div>
      </div>

      {/* Filter Options */}
      <div className="flex items-center gap-2">
        {(['all', 'documents', 'notes'] as const).map((item) => (
          <button
            key={item}
            onClick={() => setFilter(item)}
            className={`text-xs px-2.5 py-1 rounded-md transition-colors capitalize ${
              filter === item
                ? 'bg-muted font-medium text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {/* Empty State */}
      <div className="rounded-lg border border-dashed py-14 px-4 text-center">
        <p className="text-xs text-muted-foreground">
          {query.trim()
            ? `No results for "${query}"`
            : 'Start typing to search your workspace'}
        </p>
      </div>
    </div>
  );
};
