import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SearchyLogo } from '@/components/common/SearchyLogo';
import { OtpVerificationForm } from './OtpVerificationForm';
import { TwoFactorLoginForm } from './TwoFactorLoginForm';
import { TurnstileWidget } from './TurnstileWidget';
import { AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export const AuthCard: React.FC = () => {
  const {
    login,
    forgotPassword,
    googleSignIn,
    googleAuthError,
    setGoogleAuthError,
    pendingOtp,
    pending2FA,
    requiresCaptcha,
    captchaToken,
    setCaptchaToken,
    captchaResetKey,
    resetCaptcha,
  } = useAuth();

  const [showForgotPassword, setShowForgotPassword] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Forgot password form state
  const [forgotEmail, setForgotEmail] = useState('');
  const [isSubmittingForgot, setIsSubmittingForgot] = useState(false);

  const googleBtnRef = useRef<HTMLDivElement>(null);
  const [isGoogleSdkReady, setIsGoogleSdkReady] = useState(false);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId) return;

    const setupGoogle = () => {
      if (window.google?.accounts?.id) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (response.credential) {
              await googleSignIn(response.credential);
            }
          },
        });
        setIsGoogleSdkReady(true);

        if (googleBtnRef.current) {
          googleBtnRef.current.innerHTML = '';
          const computedWidth = Math.min(334, Math.max(240, googleBtnRef.current.offsetWidth || 320));
          window.google.accounts.id.renderButton(googleBtnRef.current, {
            theme: 'outline',
            size: 'medium',
            text: 'continue_with',
            shape: 'rectangular',
            width: computedWidth,
          });
        }
      }
    };

    if (window.google?.accounts?.id) {
      setupGoogle();
    } else {
      const timer = setInterval(() => {
        if (window.google?.accounts?.id) {
          clearInterval(timer);
          setupGoogle();
        }
      }, 300);
      return () => clearInterval(timer);
    }
  }, [clientId, googleSignIn]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) return;
    setGoogleAuthError(null);
    setIsLoggingIn(true);
    try {
      await login(loginEmail, loginPassword);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) return;
    setIsSubmittingForgot(true);
    try {
      const ok = await forgotPassword(forgotEmail);
      if (ok) {
        setShowForgotPassword(false);
      }
    } finally {
      setIsSubmittingForgot(false);
    }
  };

  const handleGoogleFallbackClick = () => {
    if (!clientId) {
      toast.error('VITE_GOOGLE_CLIENT_ID is not configured in .env');
      return;
    }
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
    } else {
      toast.info('Google Sign-In is initializing. Please click again.');
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto">
      <Card className="border shadow-none">
        <CardHeader className="text-center pb-4 pt-6">
          <SearchyLogo className="h-9 w-9 mx-auto mb-2.5" withContainer />
          <CardTitle className="text-xl font-semibold tracking-tight">
            Searchy
          </CardTitle>
          <CardDescription className="text-xs">
            {pending2FA
              ? 'Enter your authentication code'
              : showForgotPassword
              ? 'Reset your account password'
              : 'Sign in to your account'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-0">
          {pending2FA ? (
            <TwoFactorLoginForm />
          ) : pendingOtp ? (
            <OtpVerificationForm />
          ) : showForgotPassword ? (
            <form onSubmit={handleForgotSubmit} className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="forgot-email" className="text-xs">
                  Email
                </Label>
                <Input
                  id="forgot-email"
                  type="email"
                  placeholder="name@example.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  required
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
                className="w-full text-xs font-medium"
                size="sm"
                disabled={isSubmittingForgot || (requiresCaptcha && !captchaToken)}
              >
                {isSubmittingForgot ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Sending...
                  </span>
                ) : (
                  'Send Reset Code'
                )}
              </Button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotPassword(false);
                    resetCaptcha();
                  }}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          ) : (
            <>
              <form onSubmit={handleLoginSubmit} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="login-email" className="text-xs">
                    Email
                  </Label>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="name@example.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="login-password" className="text-xs">
                      Password
                    </Label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotEmail(loginEmail);
                        setShowForgotPassword(true);
                        resetCaptcha();
                      }}
                      className="text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      Forgot?
                    </button>
                  </div>
                  <PasswordInput
                    id="login-password"
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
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
                  disabled={isLoggingIn || (requiresCaptcha && !captchaToken)}
                >
                  {isLoggingIn ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Signing in...
                    </span>
                  ) : (
                    'Sign In'
                  )}
                </Button>
              </form>

              <div className="relative my-3">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-[10px] uppercase">
                  <span className="bg-card px-2 text-muted-foreground">
                    or
                  </span>
                </div>
              </div>

              {googleAuthError && (
                <div className="flex items-start gap-2 p-2.5 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{googleAuthError}</span>
                </div>
              )}

              {/* Google Sign In Component */}
              <div className="w-full flex justify-center">
                <div ref={googleBtnRef} className={`w-full flex justify-center ${!isGoogleSdkReady ? 'hidden' : ''}`} />
                {!isGoogleSdkReady && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleGoogleFallbackClick}
                    className="w-full text-xs font-normal"
                  >
                    Continue with Google
                  </Button>
                )}
              </div>

              <p className="text-[11px] text-center text-muted-foreground pt-1">
                Searchy is invite-only. Contact your organization administrator for access.
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
