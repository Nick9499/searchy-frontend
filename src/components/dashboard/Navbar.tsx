import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Search,
  Settings,
  LogOut,
  Moon,
  Sun,
  ShieldCheck,
  Server,
  Sparkles,
} from 'lucide-react';

interface NavbarProps {
  onOpenProfile: () => void;
  onOpenSearchFocus?: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenProfile,
  theme,
  toggleTheme,
}) => {
  const { user, logout, isBackendConnected, isMockMode } = useAuth();

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'SY';

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between px-4 sm:px-8 max-w-7xl">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-cyan-500 to-teal-400 text-white shadow-md cyan-glow-subtle">
            <Search className="h-5 w-5 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold tracking-tight text-foreground">
                Searchy<span className="text-cyan-500">.</span>
              </span>
              <span className="rounded-full bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
                v1.0
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground hidden sm:block">
              Intelligent Search Engine
            </p>
          </div>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Backend Connection status indicator */}
          <div
            className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
              isBackendConnected
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
            }`}
          >
            <Server className="h-3 w-3" />
            <span>{isBackendConnected ? 'Backend Live' : 'Demo / Standalone'}</span>
          </div>

          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="rounded-lg h-9 w-9 text-muted-foreground hover:text-foreground hover:bg-muted"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-cyan-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-700" />
            )}
          </Button>

          {/* User Menu */}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-10 rounded-full pl-2 pr-3 flex items-center gap-2 hover:bg-muted/80"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-cyan-500 text-white text-xs font-bold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col items-start text-left hidden sm:flex">
                    <span className="text-xs font-semibold text-foreground max-w-[120px] truncate">
                      {user.name}
                    </span>
                    <span className="text-[10px] text-muted-foreground max-w-[120px] truncate">
                      {user.email}
                    </span>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-semibold leading-none">{user.name}</p>
                    <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                    {isMockMode && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-cyan-600 dark:text-cyan-400 pt-1">
                        <Sparkles className="h-3 w-3" /> Demo Account
                      </span>
                    )}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={onOpenProfile}
                  className="cursor-pointer gap-2"
                >
                  <Settings className="h-4 w-4 text-muted-foreground" />
                  Account Settings
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={onOpenProfile}
                  className="cursor-pointer gap-2"
                >
                  <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                  Security & Profile
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={logout}
                  className="cursor-pointer gap-2 text-destructive focus:bg-destructive/10 focus:text-destructive"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </div>
    </header>
  );
};
