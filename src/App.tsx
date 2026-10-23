import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { AuthCard } from '@/components/auth/AuthCard';
import { Navbar } from '@/components/dashboard/Navbar';
import { SearchHero } from '@/components/dashboard/SearchHero';
import { ProfileDialog } from '@/components/dashboard/ProfileDialog';
import { Toaster } from 'sonner';
import { Loader2 } from 'lucide-react';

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
          <Navbar
            onOpenProfile={() => setProfileDialogOpen(true)}
            theme={theme}
            toggleTheme={toggleTheme}
          />

          <main className="flex-1 container px-4 sm:px-6 py-8 max-w-4xl mx-auto">
            <SearchHero />
          </main>

          <footer className="border-t py-4 text-center text-[11px] text-muted-foreground">
            <div className="container px-4 max-w-4xl mx-auto flex items-center justify-between">
              <span>Searchy</span>
              <button
                onClick={toggleTheme}
                className="hover:text-foreground transition-colors"
              >
                {theme === 'dark' ? 'Light' : 'Dark'}
              </button>
            </div>
          </footer>

          <ProfileDialog
            open={profileDialogOpen}
            onOpenChange={setProfileDialogOpen}
          />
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

export default function App() {
  return <AppContent />;
}
