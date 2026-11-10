import React, { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SearchyLogo } from '@/components/common/SearchyLogo';
import { AlertTriangle, RefreshCw, Moon, Sun, CornerDownLeft } from 'lucide-react';

interface BackendOfflineViewProps {
  theme?: 'light' | 'dark';
  toggleTheme?: () => void;
  onRetry?: () => void;
}

export const BackendOfflineView: React.FC<BackendOfflineViewProps> = ({
  theme,
  toggleTheme,
  onRetry,
}) => {
  const handleReload = () => {
    if (onRetry) {
      onRetry();
    } else {
      window.location.reload();
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        handleReload();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 relative bg-background text-foreground">
      {toggleTheme && (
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
      )}

      <Card className="w-full max-w-sm shadow-none border bg-card text-card-foreground">
        <CardContent className="pt-6 pb-6 px-6 text-center space-y-4">
          <div className="flex justify-center">
            <SearchyLogo size={32} />
          </div>

          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-500 border border-amber-500/20">
            <AlertTriangle className="h-6 w-6" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-sm font-semibold text-foreground">
              Backend Service Unavailable
            </h1>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Unable to reach the backend server. The service might be offline, restarting, or your internet connection may be interrupted.
            </p>
          </div>

          <div className="pt-2">
            <Button
              type="button"
              onClick={handleReload}
              size="sm"
              className="w-full text-xs font-medium gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reload Page</span>
              <CornerDownLeft className="h-3 w-3 opacity-70" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
