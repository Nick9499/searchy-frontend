import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { organizationApi, extractErrorMessage } from '@/lib/api';
import type {
  OrganizationWithDetails,
  SubscriptionPlan,
  SubscriptionStatus,
  UserRole,
} from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { ConfirmDeleteDialog } from '@/components/common/ConfirmDeleteDialog';
import { GoogleDriveIcon } from '@/components/common/GoogleDriveIcon';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import {
  Building2,
  ChevronLeft,
  Users,
  Trash2,
  Loader2,
  RefreshCw,
  UserPlus,
  Gauge,
} from 'lucide-react';
import { toast } from 'sonner';

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001';

export const OrganizationDetailPage: React.FC = () => {
  const { orgId } = useParams({ from: '/organizations/$orgId' });
  const { user, setIsGoogleDriveEnabled } = useAuth();
  const navigate = useNavigate();

  const [org, setOrg] = useState<OrganizationWithDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Assign User Form
  const [assignUserId, setAssignUserId] = useState('');
  const [assignRole, setAssignRole] = useState<UserRole>('member');
  const [isAssigning, setIsAssigning] = useState(false);

  // Delete Org Modal
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Plan state
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>('free');
  const [selectedPlanStatus, setSelectedPlanStatus] =
    useState<SubscriptionStatus>('active');
  const [isUpdatingPlan, setIsUpdatingPlan] = useState(false);

  const fetchOrganization = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await organizationApi.getOrganization(orgId);
      setOrg(data);
      const initialPlan = data.subscription?.plan ?? data.plan ?? 'free';
      const initialStatus =
        data.subscription?.status ?? data.status ?? 'active';
      setSelectedPlan(initialPlan);
      setSelectedPlanStatus(initialStatus);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    fetchOrganization();
  }, [fetchOrganization]);

  const handleToggleGoogleDrive = async (newEnabled: boolean) => {
    if (!org) return;
    const previousSettings = org.settings;
    const previousEnabled = Boolean(previousSettings?.googleDriveEnabled);

    // Optimistic update
    setOrg((prev) =>
      prev
        ? {
            ...prev,
            settings: prev.settings
              ? { ...prev.settings, googleDriveEnabled: newEnabled }
              : {
                  id: '',
                  orgId: prev.id,
                  googleDriveEnabled: newEnabled,
                  createdAt: null,
                  updatedAt: null,
                },
          }
        : prev
    );
    if (user?.orgId === org.id) {
      setIsGoogleDriveEnabled(newEnabled);
    }

    try {
      const res = await organizationApi.updateSettings(org.id, {
        googleDriveEnabled: newEnabled,
      });
      setOrg((prev) =>
        prev
          ? {
              ...prev,
              settings: res.settings,
            }
          : prev
      );
      toast.success(
        `Google Drive integration ${newEnabled ? 'enabled' : 'disabled'} for ${org.name}`
      );
    } catch (err) {
      // Revert optimistic update on failure
      setOrg((prev) =>
        prev
          ? {
              ...prev,
              settings: previousSettings,
            }
          : prev
      );
      if (user?.orgId === org.id) {
        setIsGoogleDriveEnabled(previousEnabled);
      }
      toast.error(extractErrorMessage(err));
    }
  };

  const handleUpdatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org) return;
    setIsUpdatingPlan(true);
    try {
      const res = await organizationApi.updatePlan(org.id, {
        plan: selectedPlan,
        status: selectedPlanStatus,
      });
      setOrg((prev) =>
        prev
          ? {
              ...prev,
              plan: res.subscription.plan,
              status: res.subscription.status,
              subscription: res.subscription,
            }
          : prev
      );
      toast.success(
        `Updated ${org.name} plan to ${selectedPlan.toUpperCase()} (${selectedPlanStatus})`
      );
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsUpdatingPlan(false);
    }
  };

  const handleAssignUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org) return;

    const cleanUserId = assignUserId.trim();
    const uuidRegex =
      /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(cleanUserId)) {
      toast.error('Please enter a valid User UUID');
      return;
    }

    setIsAssigning(true);
    try {
      await organizationApi.assignUser(org.id, {
        userId: cleanUserId,
        role: assignRole,
      });
      toast.success('User assigned to organization successfully');
      setAssignUserId('');
      setAssignRole('member');
      await fetchOrganization();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsAssigning(false);
    }
  };

  const handleDeleteOrg = async () => {
    if (!org || org.id === DEFAULT_ORG_ID) return;
    setIsDeleting(true);
    try {
      await organizationApi.deleteOrganization(org.id);
      toast.success(`Organization "${org.name}" deleted successfully`);
      navigate({ to: '/organizations' });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsDeleting(false);
    }
  };

  const isDefault = org?.id === DEFAULT_ORG_ID;
  const isGoogleDriveEnabled = Boolean(org?.settings?.googleDriveEnabled);

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 pt-2">
      {/* Back link */}
      <div>
        <Link
          to="/organizations"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="h-3.5 w-3.5 -ml-1" /> Back to Organizations
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      ) : !org ? (
        <Card className="shadow-none border-dashed">
          <CardContent className="p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-foreground">
              Organization not found
            </p>
            <p className="text-xs text-muted-foreground">
              The requested organization could not be loaded.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate({ to: '/organizations' })}
              className="text-xs"
            >
              Return to Organizations
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2.5 rounded-lg bg-primary/10 border border-primary/20 text-primary shrink-0">
                <Building2 className="h-5 w-5" />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl font-bold tracking-tight text-foreground truncate">
                    {org.name}
                  </h1>
                  <code className="text-[11px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-mono">
                    {org.slug}
                  </code>
                  {isDefault && (
                    <Badge
                      variant="secondary"
                      className="text-[10px] font-semibold"
                    >
                      Default
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Created{' '}
                  {new Date(org.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={fetchOrganization}
              disabled={isLoading}
              className="text-xs h-8 gap-1.5 self-start sm:self-auto shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
          </div>

          {/* Subscription & AI Plan Card */}
          <Card className="shadow-none">
            <CardHeader className="pb-3 pt-5 px-5">
              <div className="flex items-center gap-2">
                <Gauge className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm font-semibold">
                  Subscription & AI Plan
                </CardTitle>
              </div>
              <CardDescription className="text-xs">
                Switch this organization&apos;s AI tier (Free, Pro, Team) and subscription status.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <form
                onSubmit={handleUpdatePlan}
                className="flex flex-col sm:flex-row sm:items-end gap-3"
              >
                <div className="flex-1 space-y-1.5">
                  <Label htmlFor="org-plan-select" className="text-xs">
                    Plan Tier
                  </Label>
                  <select
                    id="org-plan-select"
                    value={selectedPlan}
                    onChange={(e) =>
                      setSelectedPlan(e.target.value as SubscriptionPlan)
                    }
                    className="w-full h-8 px-2.5 text-xs rounded-md border border-input bg-background text-foreground shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    <option value="free">Free (15/day · 60/week)</option>
                    <option value="pro">Pro (100/day · 500/week · All Models)</option>
                    <option value="team">Team (300/day · 1500/week · All Models)</option>
                  </select>
                </div>

                <div className="sm:w-44 space-y-1.5">
                  <Label htmlFor="org-plan-status" className="text-xs">
                    Status
                  </Label>
                  <select
                    id="org-plan-status"
                    value={selectedPlanStatus}
                    onChange={(e) =>
                      setSelectedPlanStatus(e.target.value as SubscriptionStatus)
                    }
                    className="w-full h-8 px-2.5 text-xs rounded-md border border-input bg-background text-foreground shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    <option value="active">Active</option>
                    <option value="trialing">Trialing</option>
                    <option value="past_due">Past Due</option>
                    <option value="canceled">Canceled</option>
                  </select>
                </div>

                <Button
                  type="submit"
                  size="sm"
                  disabled={isUpdatingPlan}
                  className="h-8 text-xs gap-1.5 shrink-0"
                >
                  {isUpdatingPlan && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>Save Plan</span>
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Features & Integrations Card */}
          <Card className="shadow-none">
            <CardHeader className="pb-3 pt-5 px-5">
              <CardTitle className="text-sm font-semibold">
                Features & Integrations
              </CardTitle>
              <CardDescription className="text-xs">
                Enable or disable features for this organization. Disabled features are hidden from users in this organization.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-5 pb-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border bg-muted/20">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-md bg-background border shrink-0">
                    <GoogleDriveIcon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground">
                      Google Drive Integration
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Allow members of this organization to connect Google Drive and import files.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                  <Label
                    htmlFor="toggle-google-drive"
                    className="text-xs text-muted-foreground cursor-pointer select-none"
                  >
                    {isGoogleDriveEnabled ? 'Enabled' : 'Disabled'}
                  </Label>
                  <Switch
                    id="toggle-google-drive"
                    checked={isGoogleDriveEnabled}
                    onCheckedChange={handleToggleGoogleDrive}
                    aria-label="Toggle Google Drive Integration"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Assign User Card */}
          <Card className="shadow-none">
            <CardHeader className="pb-3 pt-5 px-5">
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm font-semibold">
                  Assign User to Organization
                </CardTitle>
              </div>
              <CardDescription className="text-xs">
                Assign an existing user to {org.name} and set their organization role.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <form onSubmit={handleAssignUser} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1.5">
                    <Label htmlFor="assign-user-id" className="text-xs">
                      User UUID
                    </Label>
                    <Input
                      id="assign-user-id"
                      type="text"
                      placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
                      value={assignUserId}
                      onChange={(e) => setAssignUserId(e.target.value)}
                      required
                      className="text-xs font-mono h-8"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="assign-role" className="text-xs">
                      Role
                    </Label>
                    <select
                      id="assign-role"
                      value={assignRole}
                      onChange={(e) =>
                        setAssignRole(e.target.value as UserRole)
                      }
                      className="w-full h-8 px-2.5 text-xs rounded-md border border-input bg-background text-foreground shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    >
                      <option value="member">Member</option>
                      <option value="org_admin">Org Admin</option>
                      <option value="super_admin">Super Admin</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isAssigning}
                    className="text-xs h-8 gap-1.5"
                  >
                    {isAssigning ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Assigning...
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" /> Assign User
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Members List Card */}
          <Card className="shadow-none">
            <CardHeader className="pb-3 pt-5 px-5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="text-sm font-semibold">
                  Members ({org.users?.length || 0})
                </CardTitle>
              </div>
              <CardDescription className="text-xs">
                Users currently assigned to this organization.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              {!org.users || org.users.length === 0 ? (
                <div className="p-6 text-center rounded-lg border border-dashed text-xs text-muted-foreground">
                  No members assigned to this organization yet.
                </div>
              ) : (
                <div className="divide-y rounded-lg border bg-background overflow-hidden">
                  {org.users.map((member) => (
                    <div
                      key={member.id}
                      className="p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar className="h-7 w-7 text-xs shrink-0 ring-1 ring-border/60">
                          <AvatarFallback
                            name={member.name || member.email}
                            className="text-[10px] font-semibold"
                          >
                            {(member.name || member.email || 'User')
                              .split(/[\s._@-]+/)
                              .filter(Boolean)
                              .map((n) => n[0])
                              .join('')
                              .toUpperCase()
                              .slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate">
                            {member.name}
                          </p>
                          <p
                            className="text-[11px] text-muted-foreground truncate"
                            title={member.email}
                          >
                            {member.email}
                          </p>
                        </div>
                      </div>

                      <Badge
                        variant={
                          member.role === 'super_admin'
                            ? 'default'
                            : member.role === 'org_admin'
                            ? 'secondary'
                            : 'outline'
                        }
                        className="text-[10px] px-2 py-0.5 uppercase tracking-wide font-semibold shrink-0"
                      >
                        {member.role.replace('_', ' ')}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Danger Zone Card */}
          {!isDefault && (
            <Card className="shadow-none border-destructive/20">
              <CardHeader className="pb-3 pt-5 px-5">
                <CardTitle className="text-sm font-semibold text-destructive">
                  Danger Zone
                </CardTitle>
                <CardDescription className="text-xs">
                  Permanently delete this organization.
                </CardDescription>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-foreground">
                      Delete Organization
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Members will be reassigned to the default organization as standard members.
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
          )}

          <ConfirmDeleteDialog
            open={showDeleteConfirm}
            onOpenChange={setShowDeleteConfirm}
            title="Delete Organization?"
            description={`Are you sure you want to delete "${org.name}"? All assigned members will be reassigned to the default organization as standard members.`}
            warning="This action cannot be undone."
            confirmText="Delete Organization"
            isDeleting={isDeleting}
            onConfirm={handleDeleteOrg}
          />
        </>
      )}
    </div>
  );
};
