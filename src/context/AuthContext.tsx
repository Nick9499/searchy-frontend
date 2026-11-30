import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  authApi,
  inviteApi,
  integrationApi,
  getStoredToken,
  setStoredToken,
  removeStoredToken,
  extractErrorMessage,
  AUTH_EXPIRED_EVENT,
  BACKEND_DOWN_EVENT,
  BACKEND_UP_EVENT,
} from '@/lib/api';
import type { User, OtpPurpose } from '@/types';
import { toast } from 'sonner';

interface PendingOtpState {
  email: string;
  purpose: OtpPurpose;
  title: string;
  description: string;
}

interface Pending2FAState {
  tempToken: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isBackendConnected: boolean;
  isGoogleDriveEnabled: boolean;
  setIsGoogleDriveEnabled: (enabled: boolean) => void;
  refreshFeatures: () => Promise<void>;
  requiresCaptcha: boolean;
  captchaToken: string | null;
  setCaptchaToken: (token: string | null) => void;
  captchaResetKey: number;
  resetCaptcha: () => void;
  checkHandshake: () => Promise<void>;
  pendingOtp: PendingOtpState | null;
  setPendingOtp: (val: PendingOtpState | null) => void;
  pending2FA: Pending2FAState | null;
  verify2FALogin: (code: string) => Promise<boolean>;
  cancel2FA: () => void;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (name: string, email: string, password: string) => Promise<boolean>;
  acceptInvite: (data: { token: string; name: string; password: string }) => Promise<boolean>;
  verifyOtp: (code: string) => Promise<boolean>;
  resendOtp: () => Promise<boolean>;
  forgotPassword: (email: string) => Promise<boolean>;
  resetPassword: (code: string, newPassword: string) => Promise<boolean>;
  googleSignIn: (idToken: string) => Promise<boolean>;
  googleAuthError: string | null;
  setGoogleAuthError: (err: string | null) => void;
  updateProfile: (data: { name?: string; email?: string }) => Promise<boolean>;
  deleteAccount: () => Promise<boolean>;
  logout: () => void;
  logoutAll: () => Promise<void>;
  refreshUser: () => Promise<void>;
  checkBackendAndUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(getStoredToken());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false);
  const [isGoogleDriveEnabled, setIsGoogleDriveEnabled] = useState<boolean>(false);
  const [requiresCaptcha, setRequiresCaptcha] = useState<boolean>(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaResetKey, setCaptchaResetKey] = useState<number>(0);
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);
  const [pendingOtp, setPendingOtp] = useState<PendingOtpState | null>(null);
  const [pending2FA, setPending2FA] = useState<Pending2FAState | null>(null);

  const resetCaptcha = useCallback(() => {
    setCaptchaToken(null);
    setCaptchaResetKey((k) => k + 1);
  }, []);

  const checkHandshake = useCallback(async () => {
    try {
      const res = await authApi.getHandshake();
      setRequiresCaptcha(Boolean(res.requiresCaptcha));
    } catch {
      // Ignore handshake probe errors on mount; protected requests will still handle 403
    }
  }, []);

  const handleAuthError = useCallback(
    (err: any) => {
      if (err?.response?.status === 403 && err?.response?.data?.requiresCaptcha) {
        setRequiresCaptcha(true);
        resetCaptcha();
      }
      toast.error(extractErrorMessage(err));
    },
    [resetCaptcha]
  );

  const refreshFeatures = useCallback(async () => {
    try {
      await integrationApi.getRemoteFiles('google');
      setIsGoogleDriveEnabled(true);
    } catch (err: any) {
      const errMsg = extractErrorMessage(err);
      const status = err?.response?.status || err?.status;
      if (
        status === 403 ||
        errMsg.toLowerCase().includes('disabled for your organization')
      ) {
        setIsGoogleDriveEnabled(false);
      } else if (status === 400 || status === 401 || status === 404) {
        // Feature is enabled for the org, user just hasn't connected or token expired
        setIsGoogleDriveEnabled(true);
      } else {
        setIsGoogleDriveEnabled(false);
      }
    }
  }, []);

  useEffect(() => {
    if (user && isBackendConnected) {
      refreshFeatures();
    } else {
      setIsGoogleDriveEnabled(false);
      if (isBackendConnected && !user && !isLoading) {
        checkHandshake();
      }
    }
  }, [user?.id, user?.orgId, isBackendConnected, isLoading, refreshFeatures, checkHandshake]);

  const checkBackendAndUser = useCallback(async () => {
    setIsLoading(true);
    let backendAvailable = false;
    try {
      await authApi.healthCheck();
      backendAvailable = true;
      setIsBackendConnected(true);
    } catch {
      backendAvailable = false;
      setIsBackendConnected(false);
    }

    if (backendAvailable) {
      const currentToken = getStoredToken();
      try {
        const userData = await authApi.getMe();
        setUser(userData);
        setToken(currentToken || 'cookie-session');
      } catch {
        removeStoredToken();
        setToken(null);
        setUser(null);
      }
    } else {
      setUser(null);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    checkBackendAndUser();
  }, [checkBackendAndUser]);

  useEffect(() => {
    let lastAlertTime = 0;

    const handleAuthExpired = (event: Event) => {
      const customEvent = event as CustomEvent<{ message?: string }>;
      const msg =
        customEvent.detail?.message ||
        'Your session has expired or was revoked. Please log in again.';

      removeStoredToken();
      setToken(null);
      setPendingOtp(null);
      setPending2FA(null);

      setUser((currentUser) => {
        if (currentUser) {
          const now = Date.now();
          if (now - lastAlertTime > 2500) {
            toast.error(msg);
            lastAlertTime = now;
          }
        }
        return null;
      });
    };

    const handleBackendDown = () => {
      setIsBackendConnected(false);
    };

    const handleBackendUp = () => {
      setIsBackendConnected(true);
    };

    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
    window.addEventListener(BACKEND_DOWN_EVENT, handleBackendDown);
    window.addEventListener(BACKEND_UP_EVENT, handleBackendUp);

    return () => {
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
      window.removeEventListener(BACKEND_DOWN_EVENT, handleBackendDown);
      window.removeEventListener(BACKEND_UP_EVENT, handleBackendUp);
    };
  }, []);

  const refreshUser = async () => {
    if (!token) return;
    try {
      const userData = await authApi.getMe();
      setUser(userData);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const res = await authApi.login({ email, password }, captchaToken || undefined);
      resetCaptcha();

      // Case 1: Periodic verification required (200 with message, no token)
      if (res.message && res.message.includes('Periodic verification required')) {
        setPendingOtp({
          email,
          purpose: 'LOGIN_VERIFICATION',
          title: 'Periodic Verification',
          description: 'A 6-digit verification code has been sent to your email to confirm your identity.',
        });
        toast.info(res.message);
        return false;
      }

      // Case 2: Two-Factor Authentication required (200 with requires2FA: true)
      if (res.requires2FA && res.tempToken) {
        setPending2FA({ tempToken: res.tempToken });
        toast.info(res.message || 'Please provide your 2FA verification code');
        return false;
      }

      // Case 2: Successful direct login (with token or cookie)
      if (res.token) {
        setStoredToken(res.token);
        setToken(res.token);
      } else {
        setToken('cookie-session');
      }
      setRequiresCaptcha(false);
      const userData = await authApi.getMe();
      setUser(userData);
      toast.success(`Welcome back, ${userData.name}!`);
      return true;
    } catch (err: any) {
      // Case 3: Account not verified (403 requiresVerification)
      if (err.response?.status === 403 && err.response?.data?.requiresVerification) {
        resetCaptcha();
        setPendingOtp({
          email,
          purpose: 'VERIFY_EMAIL',
          title: 'Verify Your Email',
          description: 'Your account is not verified yet. We have sent a code to your email.',
        });
        toast.warning('Account not verified. Please enter the OTP sent to your email.');
        return false;
      }
      handleAuthError(err);
      return false;
    }
  };

  const signup = async (name: string, email: string, password: string): Promise<boolean> => {
    try {
      const res = await authApi.signup(
        { name, email, password },
        captchaToken || undefined
      );
      resetCaptcha();
      toast.success(res.message || 'Account created! Please verify your email.');
      setPendingOtp({
        email,
        purpose: 'VERIFY_EMAIL',
        title: 'Verify Your Account',
        description: `We've sent a 6-digit verification code to ${email}.`,
      });
      return true;
    } catch (err) {
      handleAuthError(err);
      return false;
    }
  };

  const verifyOtp = async (code: string): Promise<boolean> => {
    if (!pendingOtp) {
      toast.error('No pending verification found');
      return false;
    }

    try {
      const res = await authApi.verifyOtp(
        {
          email: pendingOtp.email,
          code,
          purpose: pendingOtp.purpose,
        },
        captchaToken || undefined
      );
      resetCaptcha();
      setRequiresCaptcha(false);

      toast.success(res.message || 'Verification successful!');

      if (res.token) {
        setStoredToken(res.token);
        setToken(res.token);
      } else {
        setToken('cookie-session');
      }
      const userData = await authApi.getMe();
      setUser(userData);

      setPendingOtp(null);
      return true;
    } catch (err) {
      handleAuthError(err);
      return false;
    }
  };

  const resendOtp = async (): Promise<boolean> => {
    if (!pendingOtp) return false;
    try {
      const res = await authApi.resendOtp(
        {
          email: pendingOtp.email,
          purpose: pendingOtp.purpose,
        },
        captchaToken || undefined
      );
      resetCaptcha();
      toast.success(res.message || 'Verification code resent!');
      return true;
    } catch (err) {
      handleAuthError(err);
      return false;
    }
  };

  const forgotPassword = async (email: string): Promise<boolean> => {
    try {
      const res = await authApi.forgotPassword({ email }, captchaToken || undefined);
      resetCaptcha();
      toast.success(res.message || 'Password reset code sent!');
      setPendingOtp({
        email,
        purpose: 'RESET_PASSWORD',
        title: 'Reset Password',
        description: `Enter the 6-digit code sent to ${email} and your new password.`,
      });
      return true;
    } catch (err) {
      handleAuthError(err);
      return false;
    }
  };

  const resetPassword = async (code: string, newPassword: string): Promise<boolean> => {
    if (!pendingOtp) return false;
    try {
      const res = await authApi.resetPassword({
        email: pendingOtp.email,
        code,
        newPassword,
      });
      toast.success(res.message || 'Password reset successfully!');
      setPendingOtp(null);
      return true;
    } catch (err) {
      toast.error(extractErrorMessage(err));
      return false;
    }
  };

  const acceptInvite = async (data: {
    token: string;
    name: string;
    password: string;
  }): Promise<boolean> => {
    try {
      const res = await inviteApi.acceptInvite(
        data,
        captchaToken || undefined
      );
      resetCaptcha();
      setRequiresCaptcha(false);

      if (res.token) {
        setStoredToken(res.token);
        setToken(res.token);
      } else {
        setToken('cookie-session');
      }

      if (res.user) {
        setUser(res.user);
      } else {
        const userData = await authApi.getMe();
        setUser(userData);
      }

      toast.success(res.message || 'Account created and verified successfully');
      return true;
    } catch (err) {
      handleAuthError(err);
      return false;
    }
  };

  const googleSignIn = async (idToken: string): Promise<boolean> => {
    setGoogleAuthError(null);
    try {
      const res = await authApi.googleSignIn({ idToken });

      // Two-Factor Authentication required (200 with requires2FA: true)
      if (res.requires2FA && res.tempToken) {
        setPending2FA({ tempToken: res.tempToken });
        toast.info(res.message || 'Please provide your 2FA verification code');
        return false;
      }

      if (res.token) {
        setStoredToken(res.token);
        setToken(res.token);
      } else {
        setToken('cookie-session');
      }
      const userData = await authApi.getMe();
      setUser(userData);
      toast.success(`Welcome, ${userData.name || 'User'}!`);
      return true;
    } catch (err) {
      const msg = extractErrorMessage(err);
      setGoogleAuthError(msg);
      toast.error(msg);
      return false;
    }
  };

  const updateProfile = async (data: { name?: string; email?: string }): Promise<boolean> => {
    try {
      const updated = await authApi.updateMe(data);
      setUser(updated);
      toast.success('Profile updated successfully');
      return true;
    } catch (err) {
      toast.error(extractErrorMessage(err));
      return false;
    }
  };

  const deleteAccount = async (): Promise<boolean> => {
    try {
      await authApi.deleteMe();
      logout();
      toast.success('Account deleted');
      return true;
    } catch (err) {
      toast.error(extractErrorMessage(err));
      return false;
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Backend logout endpoint may not exist yet or token expired; safely continue
    } finally {
      removeStoredToken();
      setToken(null);
      setUser(null);
      setPendingOtp(null);
      setPending2FA(null);
      toast.info('Logged out');
    }
  };

  const logoutAll = async () => {
    try {
      await authApi.logoutAll();
      toast.success('Logged out of all devices');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      removeStoredToken();
      setToken(null);
      setUser(null);
      setPendingOtp(null);
      setPending2FA(null);
    }
  };

  const verify2FALogin = async (code: string): Promise<boolean> => {
    if (!pending2FA) {
      toast.error('No pending 2FA authentication session');
      return false;
    }

    try {
      const res = await authApi.verify2FA({
        tempToken: pending2FA.tempToken,
        code,
      });

      if (res.token) {
        setStoredToken(res.token);
        setToken(res.token);
      } else {
        setToken('cookie-session');
      }

      const userData = await authApi.getMe();
      setUser(userData);
      setPending2FA(null);
      toast.success(res.message || `Welcome back, ${userData.name}!`);
      return true;
    } catch (err) {
      toast.error(extractErrorMessage(err));
      return false;
    }
  };

  const cancel2FA = () => {
    setPending2FA(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!user,
        isBackendConnected,
        isGoogleDriveEnabled,
        setIsGoogleDriveEnabled,
        refreshFeatures,
        requiresCaptcha,
        captchaToken,
        setCaptchaToken,
        captchaResetKey,
        resetCaptcha,
        checkHandshake,
        pendingOtp,
        setPendingOtp,
        pending2FA,
        verify2FALogin,
        cancel2FA,
        login,
        signup,
        acceptInvite,
        verifyOtp,
        resendOtp,
        forgotPassword,
        resetPassword,
        googleSignIn,
        googleAuthError,
        setGoogleAuthError,
        updateProfile,
        deleteAccount,
        logout,
        logoutAll,
        refreshUser,
        checkBackendAndUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
