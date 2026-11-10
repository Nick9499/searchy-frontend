import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { authApi, extractErrorMessage } from '@/lib/api';
import { UserSession } from '@/types';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ConfirmDeleteDialog } from '@/components/common/ConfirmDeleteDialog';
import {
  Laptop,
  Smartphone,
  Tablet,
  Globe,
  Loader2,
  RefreshCw,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';

function parseUserAgent(ua: string) {
  let browser = 'Web Browser';
  let os = 'Unknown OS';
  let deviceType: 'desktop' | 'mobile' | 'tablet' = 'desktop';

  if (!ua) {
    return { browser: 'Unknown Client', os: 'Unknown OS', deviceType };
  }

  // OS Detection
  if (/iPad/i.test(ua)) {
    os = 'iPadOS';
    deviceType = 'tablet';
  } else if (/iPhone/i.test(ua)) {
    os = 'iOS';
    deviceType = 'mobile';
  } else if (/Android/i.test(ua)) {
    os = 'Android';
    deviceType = /Mobile/i.test(ua) ? 'mobile' : 'tablet';
  } else if (/Macintosh|Mac OS X/i.test(ua)) {
    os = 'macOS';
  } else if (/Windows/i.test(ua)) {
    os = 'Windows';
  } else if (/Linux/i.test(ua)) {
    os = 'Linux';
  }

  // Browser Detection
  if (/Edg\//i.test(ua)) {
    browser = 'Edge';
  } else if (/OPR\/|Opera\//i.test(ua)) {
    browser = 'Opera';
  } else if (/Chrome\/|CriOS\//i.test(ua)) {
    browser = 'Chrome';
  } else if (/Firefox\/|FxiOS\//i.test(ua)) {
    browser = 'Firefox';
  } else if (/Safari\//i.test(ua)) {
    browser = 'Safari';
  } else if (/Bruno/i.test(ua)) {
    browser = 'Bruno Client';
  } else if (/Postman/i.test(ua)) {
    browser = 'Postman';
  } else if (/curl/i.test(ua)) {
    browser = 'curl';
  }

  return { browser, os, deviceType };
}

function formatRelativeTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Active just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return 'Recently';
  }
}

export const SessionsSettings: React.FC = () => {
  const { logoutAll } = useAuth();
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionToRevoke, setSessionToRevoke] = useState<UserSession | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);
  const [showLogoutAllConfirm, setShowLogoutAllConfirm] = useState(false);
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);

  const fetchSessions = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await authApi.listSessions();
      setSessions(data || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const handleConfirmRevoke = async () => {
    if (!sessionToRevoke) return;
    setIsRevoking(true);
    try {
      await authApi.revokeSession(sessionToRevoke.id);
      setSessions((prev) => prev.filter((s) => s.id !== sessionToRevoke.id));
      toast.success('Session revoked successfully');
      setSessionToRevoke(null);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsRevoking(false);
    }
  };

  const handleLogoutAll = async () => {
    setIsLoggingOutAll(true);
    try {
      await logoutAll();
    } finally {
      setIsLoggingOutAll(false);
      setShowLogoutAllConfirm(false);
    }
  };

  return (
    <Card className="shadow-none">
      <CardHeader className="pb-3 pt-5 px-5">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Active Sessions
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Manage devices where you are currently signed in.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={fetchSessions}
            disabled={isLoading}
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            title="Refresh active sessions"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="px-5 pb-5 space-y-3">
        {isLoading && sessions.length === 0 ? (
          <div className="flex items-center justify-center py-8 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            Loading active sessions...
          </div>
        ) : sessions.length === 0 ? (
          <div className="text-xs text-muted-foreground text-center py-6 border border-dashed rounded-lg">
            No active sessions found.
          </div>
        ) : (
          <div className="space-y-2">
            {sessions.map((session) => {
              const { browser, os, deviceType } = parseUserAgent(session.userAgent);
              const DeviceIcon =
                deviceType === 'mobile'
                  ? Smartphone
                  : deviceType === 'tablet'
                  ? Tablet
                  : Laptop;

              return (
                <div
                  key={session.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg border transition-colors ${
                    session.current
                      ? 'bg-muted/40 border-emerald-500/30'
                      : 'bg-muted/10 hover:bg-muted/20'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div
                      className={`p-2 rounded-md border shrink-0 ${
                        session.current
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                          : 'bg-background text-muted-foreground'
                      }`}
                    >
                      <DeviceIcon className="h-4 w-4" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-xs font-medium text-foreground">
                          {browser} on {os}
                        </p>
                        {session.current && (
                          <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                            Current device
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Globe className="h-3 w-3 opacity-70" />
                          {session.ip || 'Unknown IP'}
                        </span>
                        <span>•</span>
                        <span>{formatRelativeTime(session.lastActiveAt)}</span>
                      </div>
                    </div>
                  </div>

                  {!session.current && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSessionToRevoke(session)}
                      className="text-xs h-7 px-2.5 text-muted-foreground hover:text-destructive hover:border-destructive/30 shrink-0 self-end sm:self-center"
                    >
                      Revoke
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Global logout button */}
        {sessions.length > 0 && (
          <div className="pt-2 flex justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowLogoutAllConfirm(true)}
              className="text-xs text-muted-foreground hover:text-destructive hover:border-destructive/30 gap-1.5"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out of all devices
            </Button>
          </div>
        )}
      </CardContent>

      {/* Individual Session Revoke Confirm Dialog */}
      <ConfirmDeleteDialog
        open={!!sessionToRevoke}
        onOpenChange={(open) => {
          if (!open && !isRevoking) setSessionToRevoke(null);
        }}
        title="Revoke Session Access?"
        description={
          sessionToRevoke
            ? `Are you sure you want to sign out ${
                parseUserAgent(sessionToRevoke.userAgent).browser
              } on ${parseUserAgent(sessionToRevoke.userAgent).os}? This device will be logged out immediately.`
            : 'Are you sure you want to revoke access for this device?'
        }
        warning={false}
        confirmText="Revoke Access"
        isDeleting={isRevoking}
        onConfirm={handleConfirmRevoke}
      />

      {/* Logout All Confirm Dialog */}
      <ConfirmDeleteDialog
        open={showLogoutAllConfirm}
        onOpenChange={setShowLogoutAllConfirm}
        title="Sign out of all devices?"
        description="This will invalidate all active sessions across all browsers and devices, including this one. You will need to log in again."
        confirmText="Sign out of all devices"
        isDeleting={isLoggingOutAll}
        onConfirm={handleLogoutAll}
      />
    </Card>
  );
};
