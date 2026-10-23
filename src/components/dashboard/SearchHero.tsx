import React, { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import type { SearchItem } from '@/types';
import {
  Search,
  FileText,
  FileCode,
  StickyNote,
  FolderArchive,
  Sparkles,
  Command,
  Clock,
  ArrowUpRight,
  Filter,
} from 'lucide-react';

const SAMPLE_ITEMS: SearchItem[] = [
  {
    id: 'item-1',
    title: 'Authentication & Session Architecture RFC',
    category: 'document',
    snippet: 'Comprehensive specification of JWT tokens, OTP verification lifecycle, and bcrypt hashing mechanisms.',
    updatedAt: '2 hours ago',
    tags: ['Auth', 'Security', 'RFC'],
    relevanceScore: 98,
  },
  {
    id: 'item-2',
    title: 'user.controller.ts (Master Branch)',
    category: 'code',
    snippet: 'Express route handlers for signup, login, verifyOtp, forgotPassword, and user profile management.',
    updatedAt: 'Yesterday',
    tags: ['TypeScript', 'Express', 'Backend'],
    relevanceScore: 94,
  },
  {
    id: 'item-3',
    title: 'Search Indexing & Storage Engine Pipeline',
    category: 'document',
    snippet: 'Vector embedding search, text indexing, and high-performance querying architecture for enterprise files.',
    updatedAt: '3 days ago',
    tags: ['Search', 'Vector', 'Pipeline'],
    relevanceScore: 89,
  },
  {
    id: 'item-4',
    title: 'Database Schema & Drizzle ORM Migrations',
    category: 'code',
    snippet: 'PostgreSQL schema definitions for users, verification tokens, otps table with enum purpose types.',
    updatedAt: '4 days ago',
    tags: ['Drizzle', 'Postgres', 'Database'],
    relevanceScore: 85,
  },
  {
    id: 'item-5',
    title: 'Frontend Brand Guidelines - Cyan Palette',
    category: 'note',
    snippet: 'Primary cyan brand tokens: hsl(189 94% 43%), dark mode contrast ratios, and glassmorphic UI patterns.',
    updatedAt: 'Just now',
    tags: ['Design', 'Brand', 'Tailwind'],
    relevanceScore: 99,
  },
];

export const SearchHero: React.FC = () => {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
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

  const filteredItems = SAMPLE_ITEMS.filter((item) => {
    const matchesCategory =
      activeCategory === 'all' || item.category === activeCategory;
    const matchesQuery =
      query.trim() === '' ||
      item.title.toLowerCase().includes(query.toLowerCase()) ||
      item.snippet.toLowerCase().includes(query.toLowerCase()) ||
      item.tags.some((tag) => tag.toLowerCase().includes(query.toLowerCase()));
    return matchesCategory && matchesQuery;
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'document':
        return <FileText className="h-4 w-4 text-cyan-500" />;
      case 'code':
        return <FileCode className="h-4 w-4 text-emerald-500" />;
      case 'note':
        return <StickyNote className="h-4 w-4 text-amber-500" />;
      default:
        return <FolderArchive className="h-4 w-4 text-blue-500" />;
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8">
      {/* Search Header */}
      <div className="text-center space-y-3 pt-4 sm:pt-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 text-xs font-semibold border border-cyan-500/20">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Next-Gen Enterprise Search & Storage</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground">
          Search anything in{' '}
          <span className="bg-gradient-to-r from-cyan-500 via-teal-400 to-cyan-600 bg-clip-text text-transparent">
            Searchy
          </span>
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
          Fast, semantic search across documents, source code, and knowledge bases.
        </p>
      </div>

      {/* Omnibox Search Bar */}
      <div className="relative group">
        <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-400 opacity-20 blur-md group-hover:opacity-40 transition duration-300 pointer-events-none" />
        <div className="relative flex items-center bg-card rounded-2xl border-2 border-border group-focus-within:border-cyan-500 shadow-xl overflow-hidden transition-all duration-200">
          <div className="pl-4 sm:pl-5 text-muted-foreground group-focus-within:text-cyan-500 transition-colors">
            <Search className="h-6 w-6 stroke-[2.2]" />
          </div>
          <Input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search documents, API routes, schemas, tags... (Press ⌘K)"
            className="h-14 sm:h-16 border-0 bg-transparent text-base sm:text-lg focus-visible:ring-0 shadow-none px-4 placeholder:text-muted-foreground/70"
          />
          <div className="pr-3 sm:pr-4 flex items-center gap-2">
            {query && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setQuery('')}
                className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                Clear
              </Button>
            )}
            <kbd className="hidden sm:inline-flex items-center gap-1 rounded bg-muted px-2 py-1 text-[11px] font-mono text-muted-foreground border border-border">
              <Command className="h-3 w-3" /> K
            </kbd>
          </div>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="text-xs font-medium text-muted-foreground flex items-center gap-1 mr-1">
            <Filter className="h-3 w-3" /> Filter:
          </span>
          {[
            { id: 'all', label: 'All Results' },
            { id: 'document', label: 'Documents' },
            { id: 'code', label: 'Code' },
            { id: 'note', label: 'Notes' },
          ].map((cat) => (
            <Button
              key={cat.id}
              variant={activeCategory === cat.id ? 'cyan' : 'outline'}
              size="sm"
              onClick={() => setActiveCategory(cat.id)}
              className="h-8 rounded-full text-xs font-medium"
            >
              {cat.label}
            </Button>
          ))}
        </div>

        <span className="text-xs text-muted-foreground">
          Showing <span className="font-semibold text-foreground">{filteredItems.length}</span> items
        </span>
      </div>

      {/* Search Results List */}
      <div className="space-y-3">
        {filteredItems.length > 0 ? (
          filteredItems.map((item) => (
            <Card
              key={item.id}
              className="border border-border/70 hover:border-cyan-500/50 hover:shadow-md hover:shadow-cyan-500/5 transition-all duration-200 group cursor-pointer"
            >
              <CardContent className="p-4 sm:p-5 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted group-hover:bg-cyan-500/10 transition-colors">
                    {getCategoryIcon(item.category)}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-base font-semibold text-foreground group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                        {item.title}
                      </h4>
                      {item.relevanceScore && (
                        <Badge variant="cyan" className="text-[10px]">
                          {item.relevanceScore}% Match
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                      {item.snippet}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1 text-[11px]">
                        <Clock className="h-3 w-3" /> {item.updatedAt}
                      </span>
                      <span>•</span>
                      <div className="flex items-center gap-1">
                        {item.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-muted-foreground group-hover:text-cyan-500 transition-colors">
                  <ArrowUpRight className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="text-center py-12 rounded-2xl border border-dashed border-border/80 bg-card/50">
            <Search className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
            <h3 className="text-base font-semibold text-foreground">No matching items found</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              We couldn't find anything matching "{query}". Try checking your spelling or search with different keywords.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery('');
                setActiveCategory('all');
              }}
              className="mt-4 text-xs"
            >
              Reset Filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
