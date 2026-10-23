import React, { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Search,
  Command,
  Filter,
  FileText,
} from 'lucide-react';

export const SearchHero: React.FC = () => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | 'documents' | 'notes'>('all');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut Cmd/Ctrl + K to focus search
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
    <div className="w-full max-w-3xl mx-auto space-y-6">
      {/* Search Header */}
      <div className="space-y-1.5 text-center">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Search
        </h1>
        <p className="text-sm text-muted-foreground">
          Query your documents, notes, and index.
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <div className="relative flex items-center">
          <Search className="absolute left-3.5 h-4 w-4 text-muted-foreground" />
          <Input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a query to search... (Press ⌘K)"
            className="h-11 pl-9 pr-20 text-sm"
          />
          <div className="absolute right-3 flex items-center gap-1.5">
            {query && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setQuery('')}
                className="h-6 px-1.5 text-xs text-muted-foreground"
              >
                Clear
              </Button>
            )}
            <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
              <Command className="h-2.5 w-2.5" /> K
            </kbd>
          </div>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground flex items-center gap-1 mr-1">
            <Filter className="h-3 w-3" /> Filter:
          </span>
          <Button
            variant={category === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setCategory('all')}
            className="h-7 text-xs"
          >
            All
          </Button>
          <Button
            variant={category === 'documents' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setCategory('documents')}
            className="h-7 text-xs"
          >
            Documents
          </Button>
          <Button
            variant={category === 'notes' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setCategory('notes')}
            className="h-7 text-xs"
          >
            Notes
          </Button>
        </div>
      </div>

      {/* Results / Empty State */}
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <FileText className="h-8 w-8 text-muted-foreground mb-3 opacity-60" />
          <h3 className="text-sm font-semibold text-foreground">
            {query.trim() ? `No results for "${query}"` : 'No documents indexed yet'}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mt-1">
            {query.trim()
              ? 'Try refining your query or check your filters.'
              : 'Indexed files and documents from your backend will appear here.'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
