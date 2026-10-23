import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { OtpVerificationForm } from './OtpVerificationForm';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export const AuthCard: React.FC = () => {
  const {
    login,
    signup,
    forgotPassword,
    googleSignIn,
    pendingOtp,
    isBackendConnected,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login');
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Signup form state
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [isSigningUp, setIsSigningUp] = useState(false);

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
          window.google.accounts.id.renderButton(googleBtnRef.current, {
            theme: 'outline',
            size: 'medium',
            text: 'continue_with',
            shape: 'rectangular',
            width: 334,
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
    setIsLoggingIn(true);
    try {
      await login(loginEmail, loginPassword);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupName || !signupEmail || !signupPassword) return;
    if (signupPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setIsSigningUp(true);
    try {
      await signup(signupName, signupEmail, signupPassword);
    } finally {
      setIsSigningUp(false);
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
          <CardTitle className="text-xl font-semibold tracking-tight">
            Searchy
          </CardTitle>
          <CardDescription className="text-xs">
            {showForgotPassword
              ? 'Reset your account password'
              : activeTab === 'login'
              ? 'Sign in to your account'
              : 'Create a new account'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-0">
          {pendingOtp ? (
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

              <Button
                type="submit"
                className="w-full text-xs font-medium"
                size="sm"
                disabled={isSubmittingForgot}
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
                  onClick={() => setShowForgotPassword(false)}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          ) : (
            <>
              <Tabs
                value={activeTab}
                onValueChange={(val) => setActiveTab(val as 'login' | 'signup')}
                className="w-full"
              >
                <TabsList className="grid w-full grid-cols-2 mb-4 h-8">
                  <TabsTrigger value="login" className="text-xs">
                    Sign In
                  </TabsTrigger>
                  <TabsTrigger value="signup" className="text-xs">
                    Sign Up
                  </TabsTrigger>
                </TabsList>

                {/* Login Tab */}
                <TabsContent value="login">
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
                          }}
                          className="text-[11px] text-muted-foreground hover:text-foreground"
                        >
                          Forgot?
                        </button>
                      </div>
                      <Input
                        id="login-password"
                        type="password"
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        required
                      />
                    </div>

                    <Button
                      type="submit"
                      className="w-full text-xs font-medium mt-1"
                      size="sm"
                      disabled={isLoggingIn}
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
                </TabsContent>

                {/* Signup Tab */}
                <TabsContent value="signup">
                  <form onSubmit={handleSignupSubmit} className="space-y-3">
                    <div className="space-y-1">
                      <Label htmlFor="signup-name" className="text-xs">
                        Name
                      </Label>
                      <Input
                        id="signup-name"
                        type="text"
                        placeholder="Alex Rivera"
                        value={signupName}
                        onChange={(e) => setSignupName(e.target.value)}
                        required
                        minLength={2}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="signup-email" className="text-xs">
                        Email
                      </Label>
                      <Input
                        id="signup-email"
                        type="email"
                        placeholder="name@example.com"
                        value={signupEmail}
                        onChange={(e) => setSignupEmail(e.target.value)}
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="signup-password" className="text-xs">
                        Password
                      </Label>
                      <Input
                        id="signup-password"
                        type="password"
                        placeholder="Min 8 characters"
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        required
                        minLength={8}
                      />
                    </div>

                    <Button
                      type="submit"
                      className="w-full text-xs font-medium mt-1"
                      size="sm"
                      disabled={isSigningUp}
                    >
                      {isSigningUp ? (
                        <span className="flex items-center gap-2">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Creating account...
                        </span>
                      ) : (
                        'Create Account'
                      )}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>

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
            </>
          )}

          {/* Minimalist connection note */}
          <div className="pt-2 text-center">
            <span className="text-[10px] text-muted-foreground inline-flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isBackendConnected ? 'bg-emerald-500' : 'bg-muted-foreground'
                }`}
              />
              {isBackendConnected ? 'Backend connected' : 'Backend offline (port 5000)'}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
