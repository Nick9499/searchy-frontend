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
import { SearchyLogo } from '@/components/common/SearchyLogo';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  Moon,
  Sun,
  Settings,
  LogOut,
  Trash2,
  HardDrive,
  Building2,
  Sparkles,
} from 'lucide-react';

interface NavbarProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  theme,
  toggleTheme,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const displayName = user?.name || user?.email || 'User';
  const initials = displayName
    .split(/[\s._@-]+/)
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || displayName.slice(0, 2).toUpperCase() || 'SY';

  return (
    <header className="w-full border-b bg-background sticky top-0 z-30">
      <div className="container flex h-12 items-center justify-between px-4 sm:px-6 max-w-4xl mx-auto">
        {/* Brand & Nav links */}
        <div className="flex items-center gap-5">
          <Link to="/" className="flex items-center gap-2 hover:opacity-90 transition-opacity">
            <SearchyLogo className="h-5 w-5" />
            <span className="text-sm font-semibold tracking-tight text-foreground">
              Searchy
            </span>
          </Link>

          <nav className="flex items-center gap-1 text-xs">
            <Link
              to="/"
              className="px-2.5 py-1 rounded-md text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1.5"
              activeProps={{ className: 'text-foreground font-medium bg-muted/50' }}
            >
              <HardDrive className="h-3.5 w-3.5" />
              <span>Drive</span>
            </Link>

            <Link
              to="/chat"
              className="px-2.5 py-1 rounded-md text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1.5"
              activeProps={{ className: 'text-foreground font-medium bg-muted/50' }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Chat</span>
            </Link>

            <Link
              to="/trash"
              className="px-2.5 py-1 rounded-md text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1.5"
              activeProps={{ className: 'text-foreground font-medium bg-muted/50' }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Trash</span>
            </Link>

            {user?.role === 'super_admin' && (
              <Link
                to="/organizations"
                className="px-2.5 py-1 rounded-md text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1.5"
                activeProps={{ className: 'text-foreground font-medium bg-muted/50' }}
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>Organizations</span>
              </Link>
            )}
          </nav>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-1.5">
          {/* Theme Toggle */}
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

          {/* User Menu */}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="h-8 w-8 rounded-full p-0 hover:opacity-90"
                >
                  <Avatar className="h-8 w-8 text-xs ring-1 ring-border/60">
                    <AvatarFallback name={displayName} className="text-xs font-semibold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-auto min-w-[14rem] max-w-xs" align="end" forceMount>
                <DropdownMenuLabel className="font-normal py-2 px-2.5">
                  <div className="flex items-center gap-2.5">
                    <Avatar className="h-9 w-9 text-xs shrink-0 ring-1 ring-border/60">
                      <AvatarFallback name={displayName} className="text-xs font-semibold">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col space-y-0.5 overflow-hidden">
                      <p className="text-xs font-medium leading-none text-foreground truncate">{user.name}</p>
                      <p className="text-[11px] leading-none text-muted-foreground truncate" title={user.email}>{user.email}</p>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => navigate({ to: '/chat' })}
                  className="cursor-pointer text-xs flex items-center gap-2"
                >
                  <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>AI Chat</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => navigate({ to: '/trash' })}
                  className="cursor-pointer text-xs flex items-center gap-2"
                >
                  <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Trash</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => navigate({ to: '/settings' })}
                  className="cursor-pointer text-xs flex items-center gap-2"
                >
                  <Settings className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Settings</span>
                </DropdownMenuItem>
                {user?.role === 'super_admin' && (
                  <DropdownMenuItem
                    onClick={() => navigate({ to: '/organizations' })}
                    className="cursor-pointer text-xs flex items-center gap-2"
                  >
                    <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Organizations</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={logout}
                  className="cursor-pointer text-xs text-destructive focus:text-destructive flex items-center gap-2"
                >
                  <LogOut className="h-3.5 w-3.5 text-destructive" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </div>
    </header>
  );
};
