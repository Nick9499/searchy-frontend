import React, { useState, useEffect } from 'react';
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
} from '@tanstack/react-router';
import { useAuth } from '@/context/AuthContext';
import { Navbar } from '@/components/dashboard/Navbar';
import { DrivePage } from '@/pages/DrivePage';
import { TrashPage } from '@/pages/TrashPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { AuthCard } from '@/components/auth/AuthCard';
import { Toaster } from 'sonner';
import { Loader2 } from 'lucide-react';

const RootComponent: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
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

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Toaster position="bottom-right" theme={theme} />

      {isAuthenticated && user ? (
        <>
          <Navbar theme={theme} toggleTheme={toggleTheme} />

          <main className="flex-1 container px-4 sm:px-6 py-6 max-w-4xl mx-auto">
            <Outlet />
          </main>

          <footer className="border-t py-4 text-center text-[11px] text-muted-foreground">
            <div className="container px-4 max-w-4xl mx-auto flex items-center justify-between">
              <span>Searchy Drive</span>
              <button
                onClick={toggleTheme}
                className="hover:text-foreground transition-colors"
              >
                {theme === 'dark' ? 'Light' : 'Dark'}
              </button>
            </div>
          </footer>
        </>
      ) : (
        <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 relative">
          <div className="absolute top-4 right-4">
            <button
              onClick={toggleTheme}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>
          <AuthCard />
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

const routeTree = rootRoute.addChildren([indexRoute, trashRoute, settingsRoute]);

export const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
