import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { AuthCard } from '@/components/auth/AuthCard';
import { Navbar } from '@/components/dashboard/Navbar';
import { SearchHero } from '@/components/dashboard/SearchHero';
import { ProfileDialog } from '@/components/dashboard/ProfileDialog';
import { Button } from '@/components/ui/button';
import { Toaster } from 'sonner';
import { Search, Loader2 } from 'lucide-react';

export const AppContent: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);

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
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background text-foreground space-y-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Search className="h-5 w-5" />
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading Searchy...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Toaster position="top-right" richColors theme={theme} closeButton />

      {isAuthenticated && user ? (
        <>
          <Navbar
            onOpenProfile={() => setProfileDialogOpen(true)}
            theme={theme}
            toggleTheme={toggleTheme}
          />

          <main className="flex-1 container px-4 sm:px-8 py-8 max-w-5xl mx-auto space-y-8">
            <SearchHero />
          </main>

          <footer className="border-t py-6 text-center text-xs text-muted-foreground">
            <div className="container flex flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-8 max-w-5xl mx-auto">
              <span className="font-medium text-foreground">Searchy</span>
              <p className="text-[11px]">Intelligent Search & Knowledge Platform</p>
            </div>
          </footer>

          <ProfileDialog
            open={profileDialogOpen}
            onOpenChange={setProfileDialogOpen}
          />
        </>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center px-4 py-12 relative">
          <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleTheme}
              className="text-xs"
            >
              {theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </Button>
          </div>
          <AuthCard />
        </div>
      )}
    </div>
  );
};

export default function App() {
  return <AppContent />;
}
