import React, { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Search, Command, Layers, FileText, StickyNote } from 'lucide-react';

const FILTER_TABS = [
  { id: 'all', label: 'All', icon: Layers },
  { id: 'documents', label: 'Documents', icon: FileText },
  { id: 'notes', label: 'Notes', icon: StickyNote },
] as const;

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
        <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
        <Input
          ref={searchInputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search documents, files, notes... (⌘K)"
          className="pl-8 pr-16 shadow-none"
        />
        <div className="absolute right-2 top-1.5 flex items-center gap-1.5">
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-[11px] text-muted-foreground hover:text-foreground mr-1"
            >
              Clear
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border px-1 py-0.5 text-[9px] font-mono text-muted-foreground bg-muted/30">
            <Command className="h-2 w-2" /> K
          </kbd>
        </div>
      </div>

      {/* Filter Tabs with Lucide Icons */}
      <div className="flex items-center gap-2">
        {FILTER_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = filter === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md transition-colors ${
                isActive
                  ? 'bg-muted font-medium text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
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
