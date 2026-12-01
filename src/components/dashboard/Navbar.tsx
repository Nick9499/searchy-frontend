import React from 'react';
import { Button } from '@/components/ui/button';
import { SearchyLogo } from '@/components/common/SearchyLogo';
import { Link } from '@tanstack/react-router';
import { Menu, Moon, Sun } from 'lucide-react';

interface NavbarProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  onOpenMobileSidebar: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  theme,
  toggleTheme,
  onOpenMobileSidebar,
}) => {
  return (
    <header className="w-full border-b bg-background shrink-0 md:hidden">
      <div className="flex h-12 items-center justify-between px-4">
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onOpenMobileSidebar}
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            title="Open navigation"
          >
            <Menu className="h-4 w-4" />
          </Button>
          <Link
            to="/"
            className="flex items-center gap-2 hover:opacity-90 transition-opacity"
          >
            <SearchyLogo className="h-5 w-5" />
            <span className="text-sm font-semibold tracking-tight text-foreground">
              Searchy
            </span>
          </Link>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? (
            <Sun className="h-3.5 w-3.5" />
          ) : (
            <Moon className="h-3.5 w-3.5" />
          )}
        </Button>
      </div>
    </header>
  );
};
