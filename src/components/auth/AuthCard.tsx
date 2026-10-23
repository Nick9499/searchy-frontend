import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { OtpVerificationForm } from './OtpVerificationForm';
import {
  Search,
  Lock,
  Mail,
  User as UserIcon,
  Sparkles,
  ArrowRight,
  Loader2,
  Server,
  KeyRound
} from 'lucide-react';
import { toast } from 'sonner';

export const AuthCard: React.FC = () => {
  const {
    login,
    signup,
    forgotPassword,
    mockLogin,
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

  return (
    <div className="relative w-full max-w-md mx-auto">
      {/* Decorative ambient cyan glow */}
      <div className="absolute -top-10 -left-10 h-48 w-48 rounded-full bg-cyan-500/20 blur-3xl -z-10 animate-pulse pointer-events-none" />
      <div className="absolute -bottom-10 -right-10 h-48 w-48 rounded-full bg-teal-500/20 blur-3xl -z-10 pointer-events-none" />

      <Card className="border-border/60 shadow-2xl glass-panel relative overflow-hidden">
        {/* Backend Status indicator banner */}
        <div className="flex items-center justify-between px-6 py-2.5 bg-muted/40 border-b border-border/50 text-xs">
          <div className="flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                isBackendConnected ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'
              }`}
            />
            <span
              className={`h-2 w-2 rounded-full -ml-3.5 ${
                isBackendConnected ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <span className="text-muted-foreground font-medium flex items-center gap-1">
              <Server className="h-3 w-3" />
              {isBackendConnected
                ? 'Backend: Online (port 3000)'
                : 'Backend: Offline (ready / demo available)'}
            </span>
          </div>
          <button
            type="button"
            onClick={mockLogin}
            className="text-cyan-600 dark:text-cyan-400 hover:underline font-medium text-[11px] flex items-center gap-1"
          >
            <Sparkles className="h-3 w-3" /> Quick Demo
          </button>
        </div>

        <CardHeader className="text-center pt-6 pb-4">
          {/* Logo */}
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-cyan-500 to-teal-400 text-white shadow-lg cyan-glow">
            <Search className="h-7 w-7 stroke-[2.5]" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">
            Searchy<span className="text-cyan-500">.</span>
          </CardTitle>
          <CardDescription className="text-sm">
            AI-powered unified search and document intelligence
          </CardDescription>
        </CardHeader>

        <CardContent className="px-6 pb-6 pt-0">
          {/* If there's an active OTP step, render OTP form */}
          {pendingOtp ? (
            <OtpVerificationForm />
          ) : showForgotPassword ? (
            /* Forgot Password View */
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-500 mb-1">
                  <KeyRound className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-lg text-foreground">Forgot Password</h3>
                <p className="text-xs text-muted-foreground">
                  Enter your email address to receive a 6-digit recovery code.
                </p>
              </div>

              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="forgot-email">Account Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="forgot-email"
                      type="email"
                      placeholder="name@company.com"
                      className="pl-9"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="cyan"
                  className="w-full h-10 font-medium"
                  disabled={isSubmittingForgot}
                >
                  {isSubmittingForgot ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" /> Sending OTP...
                    </span>
                  ) : (
                    'Send Recovery Code'
                  )}
                </Button>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(false)}
                    className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
                  >
                    Back to Login
                  </button>
                </div>
              </form>
            </div>
          ) : (
            /* Tabs: Login / Sign up */
            <Tabs
              value={activeTab}
              onValueChange={(val) => setActiveTab(val as 'login' | 'signup')}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login">Sign In</TabsTrigger>
                <TabsTrigger value="signup">Sign Up</TabsTrigger>
              </TabsList>

              {/* Login Tab */}
              <TabsContent value="login">
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="login-email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="login-email"
                        type="email"
                        placeholder="name@example.com"
                        className="pl-9"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="login-password">Password</Label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotEmail(loginEmail);
                          setShowForgotPassword(true);
                        }}
                        className="text-xs text-cyan-600 dark:text-cyan-400 hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="login-password"
                        type="password"
                        placeholder="••••••••"
                        className="pl-9"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    variant="cyan"
                    className="w-full h-11 text-base font-semibold"
                    disabled={isLoggingIn}
                  >
                    {isLoggingIn ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" /> Signing in...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        Sign In <ArrowRight className="h-4 w-4" />
                      </span>
                    )}
                  </Button>
                </form>
              </TabsContent>

              {/* Signup Tab */}
              <TabsContent value="signup">
                <form onSubmit={handleSignupSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="signup-name">Full Name</Label>
                    <div className="relative">
                      <UserIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-name"
                        type="text"
                        placeholder="Alex Rivera"
                        className="pl-9"
                        value={signupName}
                        onChange={(e) => setSignupName(e.target.value)}
                        required
                        minLength={2}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signup-email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-email"
                        type="email"
                        placeholder="name@example.com"
                        className="pl-9"
                        value={signupEmail}
                        onChange={(e) => setSignupEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signup-password">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-password"
                        type="password"
                        placeholder="At least 8 characters"
                        className="pl-9"
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        required
                        minLength={8}
                      />
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      An OTP code will be sent to your email to verify your identity.
                    </p>
                  </div>

                  <Button
                    type="submit"
                    variant="cyan"
                    className="w-full h-11 text-base font-semibold"
                    disabled={isSigningUp}
                  >
                    {isSigningUp ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" /> Creating account...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        Create Account <ArrowRight className="h-4 w-4" />
                      </span>
                    )}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          )}

          {/* Social login divider */}
          {!pendingOtp && !showForgotPassword && (
            <div className="mt-6 space-y-4">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border/80" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground font-medium">
                    Or continue with
                  </span>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  toast.info('Google Sign-In ready. Provide a Google OAuth ID token to connect.');
                }}
                className="w-full h-10 flex items-center justify-center gap-2 hover:bg-muted/50"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                Google
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
