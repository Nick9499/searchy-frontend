import React, { useState, useEffect } from 'react';
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  useRouterState,
} from '@tanstack/react-router';
import { useAuth } from '@/context/AuthContext';
import { Navbar } from '@/components/dashboard/Navbar';
import { AppSidebar } from '@/components/dashboard/AppSidebar';
import { DrivePage } from '@/pages/DrivePage';
import { TrashPage } from '@/pages/TrashPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { AiUsagePage } from '@/pages/AiUsagePage';
import { OrganizationsPage } from '@/pages/OrganizationsPage';
import { OrganizationDetailPage } from '@/pages/OrganizationDetailPage';
import { ChatPage } from '@/pages/ChatPage';
import { ChatHistoryPage } from '@/pages/ChatHistoryPage';
import { AcceptInvitePage } from '@/pages/AcceptInvitePage';
import { SignupDisabledPage } from '@/pages/SignupDisabledPage';
import { AuthCard } from '@/components/auth/AuthCard';
import { BackendOfflineView } from '@/components/common/BackendOfflineView';
import { Toaster } from 'sonner';
import { Loader2, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';

const THEME_STORAGE_KEY = 'searchy-theme';

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
    }
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

const RootComponent: React.FC = () => {
  const { user, isAuthenticated, isLoading, isBackendConnected } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isPublicAuthPage =
    pathname === '/accept-invite' || pathname === '/signup';
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-background text-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isBackendConnected) {
    return (
      <BackendOfflineView
        theme={theme}
        toggleTheme={toggleTheme}
        onRetry={() => window.location.reload()}
      />
    );
  }

  const isChatPage = pathname === '/chat';

  return (
    <div
      className={
        isAuthenticated && user
          ? 'h-dvh flex overflow-hidden bg-background text-foreground'
          : 'min-h-screen flex flex-col bg-background text-foreground'
      }
    >
      <Toaster position="bottom-right" theme={theme} />

      {isAuthenticated && user ? (
        <>
          <AppSidebar
            theme={theme}
            toggleTheme={toggleTheme}
            mobileOpen={mobileSidebarOpen}
            setMobileOpen={setMobileSidebarOpen}
          />

          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            <Navbar
              theme={theme}
              toggleTheme={toggleTheme}
              onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
            />

            <main
              className={
                isChatPage
                  ? 'flex-1 flex flex-col min-h-0 w-full overflow-hidden'
                  : 'flex-1 overflow-y-auto'
              }
            >
              {isChatPage ? (
                <Outlet />
              ) : (
                <div className="container px-4 sm:px-6 py-6 max-w-4xl mx-auto">
                  <Outlet />
                </div>
              )}
            </main>
          </div>
        </>
      ) : (
        <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 relative">
          <div className="absolute top-4 right-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
          </div>
          {isPublicAuthPage ? <Outlet /> : <AuthCard />}
        </div>
      )}
    </div>
  );
};

const rootRoute = createRootRoute({
  component: RootComponent,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: DrivePage,
});

const trashRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/trash',
  component: TrashPage,
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/settings',
  component: SettingsPage,
});

const aiUsageRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/settings/usage',
  component: AiUsagePage,
});

const organizationsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/organizations',
  component: OrganizationsPage,
});

const organizationDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/organizations/$orgId',
  component: OrganizationDetailPage,
});

const chatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/chat',
  validateSearch: (search: Record<string, unknown>): { conversationId?: string } => ({
    conversationId:
      typeof search.conversationId === 'string' ? search.conversationId : undefined,
  }),
  component: ChatPage,
});

const chatHistoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/chat/history',
  component: ChatHistoryPage,
});

const acceptInviteRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/accept-invite',
  component: AcceptInvitePage,
});

const signupRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/signup',
  component: SignupDisabledPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  trashRoute,
  settingsRoute,
  aiUsageRoute,
  organizationsRoute,
  organizationDetailRoute,
  chatRoute,
  chatHistoryRoute,
  acceptInviteRoute,
  signupRoute,
]);

export const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
