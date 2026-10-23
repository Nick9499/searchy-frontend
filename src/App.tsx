import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { AuthCard } from '@/components/auth/AuthCard';
import { Navbar } from '@/components/dashboard/Navbar';
import { SearchHero } from '@/components/dashboard/SearchHero';
import { DocumentExplorerPreview } from '@/components/dashboard/DocumentExplorerPreview';
import { ProfileDialog } from '@/components/dashboard/ProfileDialog';
import { Toaster } from 'sonner';
import { Search, Loader2 } from 'lucide-react';

export const AppContent: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);

  // Sync theme with html class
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
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-cyan-500 to-teal-400 text-white shadow-xl cyan-glow animate-pulse">
          <Search className="h-8 w-8 stroke-[2.5]" />
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
          <Loader2 className="h-4 w-4 animate-spin text-cyan-500" />
          <span>Initializing Searchy...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors duration-200">
      <Toaster position="top-right" richColors theme={theme} closeButton />

      {isAuthenticated && user ? (
        <>
          <Navbar
            onOpenProfile={() => setProfileDialogOpen(true)}
            theme={theme}
            toggleTheme={toggleTheme}
          />

          <main className="flex-1 container px-4 sm:px-8 py-8 max-w-7xl mx-auto space-y-12">
            <SearchHero />
            <DocumentExplorerPreview />
          </main>

          <footer className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
            <div className="container flex flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-8 max-w-7xl mx-auto">
              <div className="flex items-center gap-2">
                <span className="font-bold text-foreground">Searchy</span>
                <span>• Unified Intelligent Search Platform</span>
              </div>
              <p className="text-[11px]">
                Brand Theme: <span className="text-cyan-500 font-semibold">Cyan</span> • Node 24 Compatible
              </p>
            </div>
          </footer>

          <ProfileDialog
            open={profileDialogOpen}
            onOpenChange={setProfileDialogOpen}
          />
        </>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
          <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl text-muted-foreground hover:text-foreground bg-muted/50 border border-border/50 text-xs flex items-center gap-1.5 transition-colors"
            >
              Theme: {theme === 'dark' ? '🌙 Dark' : '☀️ Light'}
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
