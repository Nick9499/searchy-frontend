import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ConfirmDeleteDialog } from '@/components/common/ConfirmDeleteDialog';
import { GoogleDriveIcon } from '@/components/common/GoogleDriveIcon';
import { GoogleDriveImportDialog } from '@/components/common/GoogleDriveImportDialog';
import { TwoFactorSettings } from '@/components/settings/TwoFactorSettings';
import { SessionsSettings } from '@/components/settings/SessionsSettings';
import { TeamInvitesSettings } from '@/components/settings/TeamInvitesSettings';
import { integrationApi, extractErrorMessage } from '@/lib/api';
import { Link, useNavigate } from '@tanstack/react-router';
import { ChevronLeft, Loader2, Trash2, CornerDownLeft, Building2 } from 'lucide-react';
import { toast } from 'sonner';

export const SettingsPage: React.FC = () => {
  const { user, updateProfile, deleteAccount, isGoogleDriveEnabled } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Cloud integrations state
  const [driveStatus, setDriveStatus] = useState<
    'checking' | 'connected' | 'not_connected' | 'expired' | 'disabled'
  >('checking');
  const [showDriveModal, setShowDriveModal] = useState(false);

  const checkDriveStatus = React.useCallback(() => {
    setDriveStatus('checking');
    integrationApi
      .getRemoteFiles('google')
      .then(() => setDriveStatus('connected'))
      .catch((err) => {
        const errMsg = extractErrorMessage(err);
        const status = err?.response?.status || err?.status;
        if (
          status === 403 ||
          errMsg.toLowerCase().includes('disabled for your organization')
        ) {
          setDriveStatus('disabled');
        } else if (
          status === 401 ||
          errMsg.toLowerCase().includes('expired') ||
          errMsg.toLowerCase().includes('revoked') ||
          errMsg.toLowerCase().includes('reconnect')
        ) {
          setDriveStatus('expired');
        } else if (
          status === 400 ||
          status === 404 ||
          errMsg.toLowerCase().includes('not connected')
        ) {
          setDriveStatus('not_connected');
        } else {
          setDriveStatus('not_connected');
        }
      });
  }, []);

  React.useEffect(() => {
    if (isGoogleDriveEnabled) {
      checkDriveStatus();
    }
  }, [checkDriveStatus, isGoogleDriveEnabled]);

  React.useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  if (!user) {
    return null;
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Name cannot be empty');
      return;
    }
    setIsUpdating(true);
    try {
      const payload: { name?: string; email?: string } = {};
      if (name !== user.name) payload.name = name;
      if (email !== user.email) payload.email = email;

      if (Object.keys(payload).length === 0) {
        toast.info('No changes made');
        setIsUpdating(false);
        return;
      }

      await updateProfile(payload);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteAccount();
      navigate({ to: '/' });
    } finally {
      setIsDeleting(false);
    }
  };

  const formattedDate = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Recently';

  return (
    <div className="w-full max-w-xl mx-auto space-y-6 pt-2">
      {/* Back link */}
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="h-3.5 w-3.5 -ml-1" /> Back to Search
        </Link>
      </div>

      <div className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          Settings
        </h1>
        <p className="text-xs text-muted-foreground">
          Manage your account profile and preferences.
        </p>
      </div>

      {/* Profile Form Card */}
      <Card className="shadow-none">
        <CardHeader className="pb-3 pt-5 px-5 flex flex-row items-center gap-3 space-y-0">
          <Avatar className="h-10 w-10 text-sm shrink-0 ring-1 ring-border/60">
            <AvatarFallback name={user.name || user.email} className="font-semibold text-sm">
              {(user.name || user.email || 'User')
                .split(/[\s._@-]+/)
                .filter(Boolean)
                .map((n) => n[0])
                .join('')
                .toUpperCase()
                .slice(0, 2) || 'SY'}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <CardTitle className="text-sm font-semibold truncate">{user.name}</CardTitle>
              {user.role && (
                <Badge
                  variant={user.role === 'super_admin' ? 'default' : user.role === 'org_admin' ? 'secondary' : 'outline'}
                  className="text-[10px] px-1.5 py-0 h-4 uppercase font-semibold tracking-wider"
                >
                  {user.role.replace('_', ' ')}
                </Badge>
              )}
            </div>
            <CardDescription className="text-xs">
              Member since {formattedDate}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="settings-name" className="text-xs">
                Name
              </Label>
              <Input
                id="settings-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="settings-email" className="text-xs">
                Email
              </Label>
              <Input
                id="settings-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="submit"
                size="sm"
                disabled={isUpdating}
                className="text-xs gap-1.5"
              >
                {isUpdating ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving...
                  </span>
                ) : (
                  <>
                    <span>Save Changes</span>
                    <CornerDownLeft className="h-3 w-3 opacity-70" />
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Cloud Integrations Card - only shown if Google Drive is enabled for the organization */}
      {isGoogleDriveEnabled && driveStatus !== 'disabled' && (
        <Card className="shadow-none">
          <CardHeader className="pb-3 pt-5 px-5">
            <CardTitle className="text-sm font-semibold">
              Cloud Integrations
            </CardTitle>
            <CardDescription className="text-xs">
              Connect third-party cloud storage accounts to import files into Searchy.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg border bg-muted/20">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-md bg-background border shrink-0">
                  <GoogleDriveIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground">Google Drive</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        driveStatus === 'connected'
                          ? 'bg-emerald-500'
                          : driveStatus === 'expired'
                          ? 'bg-amber-500'
                          : driveStatus === 'not_connected'
                          ? 'bg-muted-foreground/60'
                          : 'bg-amber-500 animate-pulse'
                      }`}
                    />
                    <span className="text-[11px] text-muted-foreground">
                      {driveStatus === 'connected'
                        ? 'Connected'
                        : driveStatus === 'expired'
                        ? 'Connection expired / revoked'
                        : driveStatus === 'not_connected'
                        ? 'Not connected'
                        : 'Checking status...'}
                    </span>
                  </div>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowDriveModal(true)}
                className="text-xs h-8 gap-1.5 w-full sm:w-auto shrink-0"
              >
                <GoogleDriveIcon className="h-3.5 w-3.5" />
                {driveStatus === 'connected'
                  ? 'Browse & Import'
                  : driveStatus === 'expired'
                  ? 'Reconnect'
                  : 'Connect'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Super Admin Organizations Card */}
      {user.role === 'super_admin' && (
        <Card className="shadow-none border-primary/20 bg-primary/[0.02]">
          <CardHeader className="pb-3 pt-5 px-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm font-semibold">
                  Organization Administration
                </CardTitle>
              </div>
              <Badge variant="default" className="text-[10px] font-semibold">Super Admin</Badge>
            </div>
            <CardDescription className="text-xs">
              Manage multi-tenant organizations, member assignments, and integration feature flags.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                Configure organizations, toggle Google Drive availability per organization, and manage members.
              </p>
              <Button
                type="button"
                size="sm"
                onClick={() => navigate({ to: '/organizations' })}
                className="text-xs gap-1.5 w-full sm:w-auto shrink-0"
              >
                <Building2 className="h-3.5 w-3.5" />
                Manage Organizations
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Team Invites Card (Org Admin & Super Admin) */}
      {(user.role === 'org_admin' || user.role === 'super_admin') && (
        <TeamInvitesSettings />
      )}

      {/* Two-Factor Authentication Card */}
      <TwoFactorSettings />

      {/* Active Sessions Card */}
      <SessionsSettings />

      {/* Danger Zone Card */}
      <Card className="shadow-none border-destructive/20">
        <CardHeader className="pb-3 pt-5 px-5">
          <CardTitle className="text-sm font-semibold text-destructive">
            Danger Zone
          </CardTitle>
          <CardDescription className="text-xs">
            Permanently delete your account and all associated data.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-foreground">Delete Account</p>
              <p className="text-[11px] text-muted-foreground">
                Permanently remove this account and logout.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowDeleteConfirm(true)}
              className="text-xs text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/30 w-full sm:w-auto shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Reusable Confirm Delete Dialog for Account Deletion */}
      <ConfirmDeleteDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="Delete Account Permanently?"
        description="All your files, folders, and profile data will be permanently erased."
        warning="You can not undo this action"
        confirmText="Delete Account"
        isDeleting={isDeleting}
        onConfirm={handleDelete}
      />

      {/* Google Drive Import Dialog */}
      {isGoogleDriveEnabled && (
        <GoogleDriveImportDialog
          open={showDriveModal}
          onOpenChange={(open) => {
            setShowDriveModal(open);
            if (!open) {
              checkDriveStatus();
            }
          }}
          targetFolderName="Drive"
        />
      )}
    </div>
  );
};
