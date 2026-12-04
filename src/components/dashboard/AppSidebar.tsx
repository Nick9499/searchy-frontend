import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import {
  Moon,
  Sun,
  Settings,
  User as UserIcon,
  BarChart3,
  ChevronLeft,
  LogOut,
  Trash2,
  HardDrive,
  Building2,
  Sparkles,
  PanelLeft,
  ChevronsUpDown,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface AppSidebarProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  theme,
  toggleTheme,
  mobileOpen,
  setMobileOpen,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [collapsed, setCollapsed] = useState(false);

  const displayName = user?.name || user?.email || 'User';
  const initials =
    displayName
      .split(/[\s._@-]+/)
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) ||
    displayName.slice(0, 2).toUpperCase() ||
    'SY';

  const isSettingsMode = pathname.startsWith('/settings');

  const mainNavItems = [
    {
      to: '/' as const,
      label: 'Drive',
      icon: HardDrive,
      active: pathname === '/',
    },
    {
      to: '/chat' as const,
      label: 'AI Chat',
      icon: Sparkles,
      active: pathname.startsWith('/chat'),
    },
    {
      to: '/trash' as const,
      label: 'Trash',
      icon: Trash2,
      active: pathname === '/trash',
    },
    ...(user?.role === 'super_admin'
      ? [
          {
            to: '/organizations' as const,
            label: 'Organizations',
            icon: Building2,
            active: pathname.startsWith('/organizations'),
          },
        ]
      : []),
    {
      to: '/settings' as const,
      label: 'Settings',
      icon: Settings,
      active: pathname.startsWith('/settings'),
    },
  ];

  const settingsNavItems = [
    {
      to: '/settings' as const,
      label: 'Profile',
      icon: UserIcon,
      active: pathname === '/settings',
    },
    {
      to: '/settings/usage' as const,
      label: 'Credit Usage',
      icon: BarChart3,
      active: pathname === '/settings/usage',
    },
  ];

  const handleNavClick = () => {
    setMobileOpen(false);
  };

  const sidebarContent = (isMobile: boolean) => {
    const isCollapsed = !isMobile && collapsed;

    return (
      <div className="flex flex-col h-full bg-card border-r select-none">
        {/* Top Brand + Collapse Button */}
        <div
          className={cn(
            'h-12 flex items-center border-b px-3 shrink-0',
            isCollapsed ? 'justify-center' : 'justify-between'
          )}
        >
          {!isCollapsed && (
            <Link
              to="/"
              onClick={handleNavClick}
              className="flex items-center gap-2 hover:opacity-90 transition-opacity min-w-0"
            >
              <SearchyLogo className="h-5 w-5 shrink-0" />
              <span className="text-sm font-semibold tracking-tight text-foreground truncate">
                Searchy
              </span>
            </Link>
          )}

          {isMobile ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen(false)}
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              title="Close navigation"
            >
              <X className="h-4 w-4" />
            </Button>
          ) : isCollapsed ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(false)}
              className="group h-8 w-8 text-muted-foreground hover:text-foreground shrink-0"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <SearchyLogo className="h-5 w-5 shrink-0 group-hover:hidden group-focus-visible:hidden" />
              <PanelLeft className="h-4 w-4 hidden group-hover:block group-focus-visible:block" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(true)}
              className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeft className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto p-2 space-y-1">
          {isSettingsMode ? (
            <>
              <Link
                to="/"
                onClick={handleNavClick}
                title={isCollapsed ? 'Back to app' : undefined}
                className={cn(
                  'flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors mb-2',
                  isCollapsed && 'justify-center px-0'
                )}
              >
                <ChevronLeft className="h-4 w-4 shrink-0" />
                {!isCollapsed && <span className="truncate font-medium">Back to app</span>}
              </Link>

              {!isCollapsed && (
                <p className="px-2.5 pb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/70">
                  Settings
                </p>
              )}

              {settingsNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={handleNavClick}
                    title={isCollapsed ? item.label : undefined}
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors',
                      isCollapsed && 'justify-center px-0',
                      item.active
                        ? 'bg-muted text-foreground font-medium'
                        : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </>
          ) : (
            mainNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={handleNavClick}
                  title={isCollapsed ? item.label : undefined}
                  className={cn(
                    'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors',
                    isCollapsed && 'justify-center px-0',
                    item.active
                      ? 'bg-muted text-foreground font-medium'
                      : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })
          )}
        </nav>

        {/* Bottom Footer: Theme Toggle + User Menu */}
        <div className="p-2 border-t space-y-1 shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleTheme}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className={cn(
              'w-full h-8 text-xs text-muted-foreground hover:text-foreground font-normal',
              isCollapsed ? 'justify-center px-0' : 'justify-start gap-2.5 px-2.5'
            )}
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 shrink-0" />
            ) : (
              <Moon className="h-4 w-4 shrink-0" />
            )}
            {!isCollapsed && (
              <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
            )}
          </Button>

          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  className={cn(
                    'w-full h-auto py-1.5 hover:bg-muted/60',
                    isCollapsed
                      ? 'justify-center px-0'
                      : 'justify-between px-2 gap-2'
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar className="h-7 w-7 text-[10px] shrink-0 ring-1 ring-border/60">
                      <AvatarFallback
                        name={displayName}
                        className="text-[10px] font-semibold"
                      >
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    {!isCollapsed && (
                      <div className="text-left min-w-0">
                        <p className="text-xs font-medium text-foreground truncate leading-tight">
                          {user.name}
                        </p>
                        <p className="text-[10px] text-muted-foreground truncate leading-tight">
                          {user.email}
                        </p>
                      </div>
                    )}
                  </div>
                  {!isCollapsed && (
                    <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  )}
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                side={isCollapsed ? 'right' : 'top'}
                align="start"
                className="w-56"
              >
                <DropdownMenuLabel className="font-normal py-2 px-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">
                        {user.name}
                      </p>
                      <p
                        className="text-[11px] text-muted-foreground truncate"
                        title={user.email}
                      >
                        {user.email}
                      </p>
                    </div>
                    {user.role && (
                      <Badge
                        variant="outline"
                        className="text-[9px] px-1.5 py-0 h-4 uppercase font-semibold shrink-0"
                      >
                        {user.role.replace('_', ' ')}
                      </Badge>
                    )}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => {
                    handleNavClick();
                    navigate({ to: '/settings' });
                  }}
                  className="cursor-pointer text-xs flex items-center gap-2"
                >
                  <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Profile</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    handleNavClick();
                    navigate({ to: '/settings/usage' });
                  }}
                  className="cursor-pointer text-xs flex items-center gap-2"
                >
                  <BarChart3 className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Credit Usage</span>
                </DropdownMenuItem>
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
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden md:block shrink-0 transition-all duration-200',
          collapsed ? 'w-14' : 'w-56'
        )}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-background/80 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 h-full">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
};
