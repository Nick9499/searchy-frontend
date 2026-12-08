import React, { useState, useEffect, useCallback } from 'react';
import { organizationApi, extractErrorMessage } from '@/lib/api';
import type { OrganizationDetails, SubscriptionPlan } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ConfirmDeleteDialog } from '@/components/common/ConfirmDeleteDialog';
import { Link } from '@tanstack/react-router';
import {
  Building2,
  ChevronLeft,
  Plus,
  Search,
  Users,
  Trash2,
  Loader2,
  RefreshCw,
  Settings,
  CornerDownLeft,
} from 'lucide-react';
import { toast } from 'sonner';

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001';

export const OrganizationsPage: React.FC = () => {
  const [organizations, setOrganizations] = useState<OrganizationDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Create Org Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createSlug, setCreateSlug] = useState('');
  const [createAdminEmail, setCreateAdminEmail] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Delete Org Modal
  const [deleteTarget, setDeleteTarget] = useState<OrganizationDetails | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [updatingPlanOrgId, setUpdatingPlanOrgId] = useState<string | null>(null);

  // Fetch all organizations
  const fetchOrganizations = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await organizationApi.listOrganizations();
      setOrganizations(data || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrganizations();
  }, [fetchOrganizations]);

  // Create organization
  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = createName.trim();
    const cleanSlug = createSlug.trim().toLowerCase();

    if (!cleanName || cleanName.length < 2) {
      toast.error('Name must be at least 2 characters');
      return;
    }
    if (!cleanSlug || cleanSlug.length < 2) {
      toast.error('Slug must be at least 2 characters');
      return;
    }
    if (!/^[a-z0-9]+$/.test(cleanSlug)) {
      toast.error('Slug must contain only lowercase letters and numbers');
      return;
    }

    setIsCreating(true);
    try {
      const cleanAdminEmail = createAdminEmail.trim();
      await organizationApi.createOrganization({
        name: cleanName,
        slug: cleanSlug,
        ...(cleanAdminEmail ? { adminEmail: cleanAdminEmail } : {}),
      });
      toast.success(
        cleanAdminEmail
          ? `Organization "${cleanName}" created and invite sent to ${cleanAdminEmail}!`
          : `Organization "${cleanName}" created successfully!`
      );
      setShowCreateModal(false);
      setCreateName('');
      setCreateSlug('');
      setCreateAdminEmail('');
      fetchOrganizations();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsCreating(false);
    }
  };

  // Delete organization
  const handleDeleteOrg = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.id === DEFAULT_ORG_ID) {
      toast.error('The default organization cannot be deleted');
      return;
    }

    setIsDeleting(true);
    try {
      await organizationApi.deleteOrganization(deleteTarget.id);
      toast.success(`Organization "${deleteTarget.name}" deleted successfully`);
      setDeleteTarget(null);
      fetchOrganizations();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsDeleting(false);
    }
  };

  // Update organization plan
  const handleUpdateOrgPlan = async (
    org: OrganizationDetails,
    plan: SubscriptionPlan
  ) => {
    setUpdatingPlanOrgId(org.id);
    try {
      const res = await organizationApi.updatePlan(org.id, { plan });
      setOrganizations((prev) =>
        prev.map((item) =>
          item.id === org.id
            ? {
                ...item,
                plan: res.subscription.plan,
                status: res.subscription.status,
                subscription: res.subscription,
              }
            : item
        )
      );
      toast.success(`Updated "${org.name}" to ${plan.toUpperCase()} plan`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUpdatingPlanOrgId(null);
    }
  };

  // Filter organizations
  const filteredOrgs = organizations.filter(
    (org) =>
      org.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      org.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 pt-2">
      {/* Back Link */}
      <div>
        <Link
          to="/settings"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="h-3.5 w-3.5 -ml-1" /> Back to Settings
        </Link>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              Organizations
            </h1>
            <Badge variant="default" className="text-[10px] font-semibold">
              Super Admin
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Manage multi-tenant organizations, workspace settings, and member assignments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchOrganizations}
            disabled={isLoading}
            className="text-xs h-8 gap-1.5"
            title="Refresh organizations"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
            />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => setShowCreateModal(true)}
            className="text-xs h-8 gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            New Organization
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
        <Input
          type="text"
          placeholder="Filter organizations by name or slug..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 text-xs h-9 bg-background shadow-none"
        />
      </div>

      {/* Organizations List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="shadow-none">
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-8 w-24 rounded" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredOrgs.length === 0 ? (
        <Card className="shadow-none border-dashed">
          <CardContent className="p-10 text-center flex flex-col items-center justify-center space-y-3">
            <div className="p-3 rounded-full bg-muted/60 text-muted-foreground">
              <Building2 className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                No organizations found
              </p>
              <p className="text-xs text-muted-foreground">
                {searchQuery
                  ? 'No organizations match your search query.'
                  : 'Get started by creating your first organization.'}
              </p>
            </div>
            {!searchQuery && (
              <Button
                size="sm"
                onClick={() => setShowCreateModal(true)}
                className="text-xs gap-1.5 mt-2"
              >
                <Plus className="h-3.5 w-3.5" /> Create Organization
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredOrgs.map((org) => {
            const isDefault = org.id === DEFAULT_ORG_ID;
            const isGoogleDriveEnabled =
              org.settings?.googleDriveEnabled ?? false;

            return (
              <Card
                key={org.id}
                className="shadow-none hover:border-border transition-colors"
              >
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {/* Left: Organization Info */}
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div className="p-2.5 rounded-lg bg-primary/10 border border-primary/20 text-primary shrink-0">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          to="/organizations/$orgId"
                          params={{ orgId: org.id }}
                          className="text-sm font-semibold text-foreground hover:underline truncate"
                        >
                          {org.name}
                        </Link>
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
                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground flex-wrap">
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {org.memberCount} member
                          {org.memberCount === 1 ? '' : 's'}
                        </span>
                        <span>•</span>
                        <span>
                          Created{' '}
                          {new Date(org.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isGoogleDriveEnabled
                                ? 'bg-emerald-500'
                                : 'bg-muted-foreground/50'
                            }`}
                          />
                          Google Drive{' '}
                          {isGoogleDriveEnabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Plan Selector & Actions */}
                  <div className="flex items-center gap-2 justify-end shrink-0 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-muted-foreground">
                        Plan:
                      </span>
                      <select
                        aria-label={`Plan for ${org.name}`}
                        value={org.subscription?.plan ?? org.plan ?? 'free'}
                        disabled={updatingPlanOrgId === org.id}
                        onChange={(e) =>
                          handleUpdateOrgPlan(
                            org,
                            e.target.value as SubscriptionPlan
                          )
                        }
                        className="h-8 px-2 text-xs rounded-md border border-input bg-background text-foreground shadow-xs focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-60"
                      >
                        <option value="free">Free</option>
                        <option value="pro">Pro</option>
                        <option value="team">Team</option>
                      </select>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                      className="text-xs h-8 gap-1.5"
                    >
                      <Link
                        to="/organizations/$orgId"
                        params={{ orgId: org.id }}
                      >
                        <Settings className="h-3.5 w-3.5" />
                        <span>Manage</span>
                      </Link>
                    </Button>

                    {!isDefault && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(org)}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        title="Delete Organization"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Organization Dialog */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-foreground">
              Create New Organization
            </DialogTitle>
            <DialogDescription className="text-xs">
              Add a new tenant organization to partition users and configure specific integration features.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateOrg} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="create-org-name" className="text-xs">
                Organization Name
              </Label>
              <Input
                id="create-org-name"
                type="text"
                placeholder="e.g. Acme Corporation"
                value={createName}
                onChange={(e) => {
                  setCreateName(e.target.value);
                  if (
                    !createSlug ||
                    createSlug ===
                      createName.toLowerCase().replace(/[^a-z0-9]/g, '')
                  ) {
                    setCreateSlug(
                      e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '')
                    );
                  }
                }}
                required
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="create-org-slug" className="text-xs">
                Slug (Unique Identifier)
              </Label>
              <Input
                id="create-org-slug"
                type="text"
                placeholder="e.g. acmecorp"
                value={createSlug}
                onChange={(e) =>
                  setCreateSlug(
                    e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '')
                  )
                }
                required
                className="text-xs font-mono"
              />
              <p className="text-[11px] text-muted-foreground">
                Lowercase letters and numbers only.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="create-org-admin-email" className="text-xs">
                Admin Email <span className="text-muted-foreground font-normal">(Optional)</span>
              </Label>
              <Input
                id="create-org-admin-email"
                type="email"
                placeholder="e.g. founder@acme.com"
                value={createAdminEmail}
                onChange={(e) => setCreateAdminEmail(e.target.value)}
                className="text-xs"
              />
              <p className="text-[11px] text-muted-foreground">
                Automatically sends an org admin onboarding invite link to this email.
              </p>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowCreateModal(false)}
                disabled={isCreating}
                className="text-xs w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isCreating}
                className="text-xs gap-1.5 w-full sm:w-auto"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <span>Create Organization</span>
                    <CornerDownLeft className="h-3 w-3 opacity-70" />
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Organization Confirmation Dialog */}
      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Organization?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? All assigned members will be reassigned to the default organization as standard members.`
            : ''
        }
        warning="This action cannot be undone."
        confirmText="Delete Organization"
        isDeleting={isDeleting}
        onConfirm={handleDeleteOrg}
      />
    </div>
  );
};
