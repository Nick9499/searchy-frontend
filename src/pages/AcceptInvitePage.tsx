import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { SearchyLogo } from '@/components/common/SearchyLogo';
import { TurnstileWidget } from '@/components/auth/TurnstileWidget';
import { Link, useNavigate } from '@tanstack/react-router';
import { AlertCircle, Loader2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

export const AcceptInvitePage: React.FC = () => {
  const {
    acceptInvite,
    checkHandshake,
    requiresCaptcha,
    captchaToken,
    setCaptchaToken,
    captchaResetKey,
  } = useAuth();
  const navigate = useNavigate();

  const [token] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('token') || '';
  });

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    checkHandshake();
  }, [checkHandshake]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      toast.error('Name must be at least 2 characters');
      return;
    }
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }

    setIsSubmitting(true);
    try {
      const ok = await acceptInvite({
        token,
        name: cleanName,
        password,
      });
      if (ok) {
        navigate({ to: '/' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto">
      <Card className="border shadow-none">
        <CardHeader className="text-center pb-4 pt-6">
          <SearchyLogo className="h-9 w-9 mx-auto mb-2.5" withContainer />
          <CardTitle className="text-xl font-semibold tracking-tight">
            Accept Invitation
          </CardTitle>
          <CardDescription className="text-xs">
            Complete your account setup to join your organization on Searchy
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-0">
          {!token ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 p-3 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Invalid Invitation Link</p>
                  <p className="mt-0.5 text-muted-foreground">
                    Missing invitation token. Please open the full link sent to your email.
                  </p>
                </div>
              </div>

              <Button asChild variant="outline" size="sm" className="w-full text-xs gap-1.5">
                <Link to="/">
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
                </Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="invite-name" className="text-xs">
                  Full Name
                </Label>
                <Input
                  id="invite-name"
                  type="text"
                  placeholder="Alex Rivera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                  maxLength={100}
                  autoFocus
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="invite-password" className="text-xs">
                  Password
                </Label>
                <PasswordInput
                  id="invite-password"
                  placeholder="Min 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                />
              </div>

              {requiresCaptcha && (
                <TurnstileWidget
                  onVerify={setCaptchaToken}
                  onExpire={() => setCaptchaToken(null)}
                  resetKey={captchaResetKey}
                />
              )}

              <Button
                type="submit"
                className="w-full text-xs font-medium mt-1"
                size="sm"
                disabled={isSubmitting || (requiresCaptcha && !captchaToken)}
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Creating account...
                  </span>
                ) : (
                  'Accept Invite & Join'
                )}
              </Button>

              <div className="text-center pt-1">
                <Link
                  to="/"
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Already have an account? Sign in
                </Link>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
