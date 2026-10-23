import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  authApi,
  getStoredToken,
  setStoredToken,
  removeStoredToken,
  extractErrorMessage,
} from '@/lib/api';
import type { User, OtpPurpose } from '@/types';
import { toast } from 'sonner';

interface PendingOtpState {
  email: string;
  purpose: OtpPurpose;
  title: string;
  description: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isBackendConnected: boolean;
  isMockMode: boolean;
  pendingOtp: PendingOtpState | null;
  setPendingOtp: (val: PendingOtpState | null) => void;
  setIsMockMode: (val: boolean) => void;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (name: string, email: string, password: string) => Promise<boolean>;
  verifyOtp: (code: string) => Promise<boolean>;
  resendOtp: () => Promise<boolean>;
  forgotPassword: (email: string) => Promise<boolean>;
  resetPassword: (code: string, newPassword: string) => Promise<boolean>;
  googleSignIn: (idToken: string) => Promise<boolean>;
  mockLogin: () => void;
  updateProfile: (data: { name?: string; email?: string }) => Promise<boolean>;
  deleteAccount: () => Promise<boolean>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(getStoredToken());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false);
  const [isMockMode, setIsMockMode] = useState<boolean>(false);
  const [pendingOtp, setPendingOtp] = useState<PendingOtpState | null>(null);

  // Check health and initial user
  const checkBackendAndUser = useCallback(async () => {
    setIsLoading(true);
    try {
      await authApi.healthCheck();
      setIsBackendConnected(true);
    } catch {
      setIsBackendConnected(false);
    }

    const currentToken = getStoredToken();
    if (currentToken) {
      try {
        const userData = await authApi.getMe();
        setUser(userData);
        setToken(currentToken);
      } catch (err) {
        console.warn('Failed to fetch current user:', err);
        removeStoredToken();
        setToken(null);
        setUser(null);
      }
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    checkBackendAndUser();
  }, [checkBackendAndUser]);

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
      const res = await authApi.login({ email, password });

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

      // Case 2: Successful direct login
      if (res.token) {
        setStoredToken(res.token);
        setToken(res.token);
        const userData = await authApi.getMe();
        setUser(userData);
        toast.success(`Welcome back, ${userData.name}!`);
        return true;
      }

      return false;
    } catch (err: any) {
      // Case 3: Account not verified (403 requiresVerification)
      if (err.response?.status === 403 && err.response?.data?.requiresVerification) {
        setPendingOtp({
          email,
          purpose: 'VERIFY_EMAIL',
          title: 'Verify Your Email',
          description: 'Your account is not verified yet. We have sent a code to your email.',
        });
        toast.warning('Account not verified. Please enter the OTP sent to your email.');
        return false;
      }
      toast.error(extractErrorMessage(err));
      return false;
    }
  };

  const signup = async (name: string, email: string, password: string): Promise<boolean> => {
    try {
      const res = await authApi.signup({ name, email, password });
      toast.success(res.message || 'Account created! Please verify your email.');
      setPendingOtp({
        email,
        purpose: 'VERIFY_EMAIL',
        title: 'Verify Your Account',
        description: `We've sent a 6-digit verification code to ${email}.`,
      });
      return true;
    } catch (err) {
      toast.error(extractErrorMessage(err));
      return false;
    }
  };

  const verifyOtp = async (code: string): Promise<boolean> => {
    if (!pendingOtp) {
      toast.error('No pending verification found');
      return false;
    }

    try {
      const res = await authApi.verifyOtp({
        email: pendingOtp.email,
        code,
        purpose: pendingOtp.purpose,
      });

      toast.success(res.message || 'Verification successful!');

      if (res.token) {
        setStoredToken(res.token);
        setToken(res.token);
        const userData = await authApi.getMe();
        setUser(userData);
      }

      setPendingOtp(null);
      return true;
    } catch (err) {
      toast.error(extractErrorMessage(err));
      return false;
    }
  };

  const resendOtp = async (): Promise<boolean> => {
    if (!pendingOtp) return false;
    try {
      const res = await authApi.resendOtp({
        email: pendingOtp.email,
        purpose: pendingOtp.purpose,
      });
      toast.success(res.message || 'Verification code resent!');
      return true;
    } catch (err) {
      toast.error(extractErrorMessage(err));
      return false;
    }
  };

  const forgotPassword = async (email: string): Promise<boolean> => {
    try {
      const res = await authApi.forgotPassword({ email });
      toast.success(res.message || 'Password reset code sent!');
      setPendingOtp({
        email,
        purpose: 'RESET_PASSWORD',
        title: 'Reset Password',
        description: `Enter the 6-digit code sent to ${email} and your new password.`,
      });
      return true;
    } catch (err) {
      toast.error(extractErrorMessage(err));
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

  const googleSignIn = async (idToken: string): Promise<boolean> => {
    try {
      const res = await authApi.googleSignIn({ idToken });
      if (res.token) {
        setStoredToken(res.token);
        setToken(res.token);
        if (res.user) {
          setUser(res.user);
        } else {
          const userData = await authApi.getMe();
          setUser(userData);
        }
        toast.success(`Welcome, ${res.user?.name || 'User'}!`);
        return true;
      }
      return false;
    } catch (err) {
      toast.error(extractErrorMessage(err));
      return false;
    }
  };

  const mockLogin = () => {
    const mockUser: User = {
      id: 'demo-user-123',
      name: 'Cyan Explorer',
      email: 'demo@searchy.io',
      createdAt: new Date().toISOString(),
      isVerified: true,
    };
    setUser(mockUser);
    setToken('mock-jwt-token-searchy');
    setIsMockMode(true);
    toast.success('Logged in with Demo Account');
  };

  const updateProfile = async (data: { name?: string; email?: string }): Promise<boolean> => {
    if (isMockMode) {
      setUser((prev) => (prev ? { ...prev, ...data } : null));
      toast.success('Profile updated (Demo Mode)');
      return true;
    }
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
    if (isMockMode) {
      logout();
      toast.success('Account deleted (Demo Mode)');
      return true;
    }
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

  const logout = () => {
    removeStoredToken();
    setToken(null);
    setUser(null);
    setPendingOtp(null);
    setIsMockMode(false);
    toast.info('Logged out');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!user && !!token,
        isBackendConnected,
        isMockMode,
        pendingOtp,
        setPendingOtp,
        setIsMockMode,
        login,
        signup,
        verifyOtp,
        resendOtp,
        forgotPassword,
        resetPassword,
        googleSignIn,
        mockLogin,
        updateProfile,
        deleteAccount,
        logout,
        refreshUser,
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
