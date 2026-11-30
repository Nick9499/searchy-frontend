import React, { useState, useEffect, useCallback } from 'react';
import { inviteApi, extractErrorMessage } from '@/lib/api';
import type { InviteRole, OrgInvite } from '@/types';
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
import {
  MailPlus,
  Loader2,
  Trash2,
  RefreshCw,
  Clock,
  Mail,
} from 'lucide-react';
import { toast } from 'sonner';

export const TeamInvitesSettings: React.FC = () => {
  const [invites, setInvites] = useState<OrgInvite[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<InviteRole>('member');
  const [isSending, setIsSending] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const fetchInvites = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await inviteApi.listInvites();
      setInvites(data || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvites();
  }, [fetchInvites]);

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) return;

    setIsSending(true);
    try {
      const res = await inviteApi.createInvite({ email: cleanEmail, role });
      toast.success(res.message || 'Invitation sent successfully');
      setEmail('');
      setRole('member');
      await fetchInvites();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsSending(false);
    }
  };

  const handleRevoke = async (inviteId: string) => {
    setRevokingId(inviteId);
    try {
      const res = await inviteApi.revokeInvite(inviteId);
      toast.success(res.message || 'Invite revoked successfully');
      setInvites((prev) => prev.filter((inv) => inv.id !== inviteId));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <Card className="shadow-none">
      <CardHeader className="pb-3 pt-5 px-5 flex flex-row items-start justify-between gap-2 space-y-0">
        <div>
          <div className="flex items-center gap-2">
            <MailPlus className="h-4 w-4 text-primary" />
            <CardTitle className="text-sm font-semibold">
              Team Invites
            </CardTitle>
          </div>
          <CardDescription className="text-xs mt-1">
            Invite team members to your organization and manage pending invitations.
          </CardDescription>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={fetchInvites}
          disabled={isLoading}
          className="h-7 w-7 text-muted-foreground hover:text-foreground shrink-0"
          title="Refresh invites"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
          />
        </Button>
      </CardHeader>

      <CardContent className="px-5 pb-5 space-y-4">
        {/* Send Invite Form */}
        <form onSubmit={handleSendInvite} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="sm:col-span-2 space-y-1">
              <Label htmlFor="invite-email" className="text-[11px]">
                Email Address
              </Label>
              <Input
                id="invite-email"
                type="email"
                placeholder="coworker@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="text-xs h-8"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="invite-role" className="text-[11px]">
                Role
              </Label>
              <select
                id="invite-role"
                value={role}
                onChange={(e) => setRole(e.target.value as InviteRole)}
                className="w-full h-8 px-2.5 text-xs rounded-md border border-input bg-background text-foreground shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="member">Member</option>
                <option value="org_admin">Org Admin</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={isSending || !email.trim()}
              className="text-xs h-8 gap-1.5"
            >
              {isSending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <MailPlus className="h-3.5 w-3.5" />
                  Send Invite
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Pending Invites List */}
        <div className="space-y-2 pt-1">
          <p className="text-[11px] font-medium text-muted-foreground">
            Pending Invitations ({invites.length})
          </p>

          {isLoading ? (
            <div className="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Loading pending invites...
            </div>
          ) : invites.length === 0 ? (
            <div className="p-4 text-center rounded-lg border border-dashed text-xs text-muted-foreground">
              No pending invitations.
            </div>
          ) : (
            <div className="divide-y rounded-lg border bg-muted/10 overflow-hidden">
              {invites.map((invite) => (
                <div
                  key={invite.id}
                  className="p-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-1.5 rounded-md bg-background border shrink-0">
                      <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">
                        {invite.email}
                      </p>
                      <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Clock className="h-3 w-3 shrink-0" />
                        <span>
                          Expires{' '}
                          {new Date(invite.expiresAt).toLocaleDateString(
                            'en-US',
                            {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            }
                          )}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Badge
                      variant={
                        invite.role === 'org_admin' ? 'secondary' : 'outline'
                      }
                      className="text-[10px] px-2 py-0.5 uppercase tracking-wide font-semibold"
                    >
                      {invite.role.replace('_', ' ')}
                    </Badge>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={revokingId === invite.id}
                      onClick={() => handleRevoke(invite.id)}
                      className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      title="Revoke invite"
                    >
                      {revokingId === invite.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
