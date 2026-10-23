import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { KeyRound, RefreshCw, ArrowLeft, ShieldCheck, Lock } from 'lucide-react';
import { toast } from 'sonner';

export const OtpVerificationForm: React.FC = () => {
  const { pendingOtp, setPendingOtp, verifyOtp, resendOtp, resetPassword } = useAuth();
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(60);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!pendingOtp) return null;

  const isResetMode = pendingOtp.purpose === 'RESET_PASSWORD';

  const handleDigitChange = (index: number, val: string) => {
    const char = val.slice(-1);
    const newDigits = [...digits];
    newDigits[index] = char;
    setDigits(newDigits);

    if (char && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const paste = e.clipboardData.getData('text').trim();
    if (!/^\d+$/.test(paste)) return;
    const chars = paste.slice(0, 6).split('');
    const newDigits = [...digits];
    chars.forEach((c, i) => {
      newDigits[i] = c;
    });
    setDigits(newDigits);
    const targetIdx = Math.min(chars.length, 5);
    inputsRef.current[targetIdx]?.focus();
  };

  const code = digits.join('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) {
      toast.error('Please enter the complete 6-digit code');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isResetMode) {
        if (!newPassword || newPassword.length < 8) {
          toast.error('New password must be at least 8 characters');
          setIsSubmitting(false);
          return;
        }
        if (newPassword !== confirmPassword) {
          toast.error('Passwords do not match');
          setIsSubmitting(false);
          return;
        }
        await resetPassword(code, newPassword);
      } else {
        await verifyOtp(code);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setIsResending(true);
    try {
      const ok = await resendOtp();
      if (ok) {
        setCooldown(60);
        setDigits(['', '', '', '', '', '']);
        inputsRef.current[0]?.focus();
      }
    } finally {
      setIsResending(false);
    }
  };

  const getPurposeLabel = () => {
    switch (pendingOtp.purpose) {
      case 'VERIFY_EMAIL':
        return 'Email Verification';
      case 'RESET_PASSWORD':
        return 'Password Reset';
      case 'LOGIN_VERIFICATION':
        return 'Periodic Security Check';
      default:
        return 'Security Verification';
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-foreground mb-1">
          <KeyRound className="h-5 w-5" />
        </div>
        <div className="flex items-center justify-center">
          <Badge variant="secondary">{getPurposeLabel()}</Badge>
        </div>
        <h2 className="text-xl font-bold tracking-tight text-foreground">
          {pendingOtp.title}
        </h2>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
          {pendingOtp.description}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 6 Digit Inputs */}
        <div className="flex justify-center gap-2">
          {digits.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => {
                inputsRef.current[idx] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleDigitChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              onPaste={handlePaste}
              className="h-11 w-10 rounded-md border border-input bg-transparent text-center text-lg font-bold text-foreground transition-colors focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring"
            />
          ))}
        </div>

        {/* If Password Reset Mode: New Password inputs */}
        {isResetMode && (
          <div className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="newPassword">New Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="newPassword"
                  type="password"
                  placeholder="Min 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="pl-9"
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="Repeat new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-9"
                  required
                />
              </div>
            </div>
          </div>
        )}

        <Button
          type="submit"
          className="w-full"
          disabled={code.length !== 6 || isSubmitting}
        >
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 animate-spin" /> Verifying...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" />
              {isResetMode ? 'Reset Password' : 'Verify & Continue'}
            </span>
          )}
        </Button>

        <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
          <button
            type="button"
            onClick={() => setPendingOtp(null)}
            className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Login
          </button>

          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0 || isResending}
            className="inline-flex items-center gap-1 text-primary hover:underline disabled:opacity-50 disabled:no-underline font-medium"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isResending ? 'animate-spin' : ''}`} />
            {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Code'}
          </button>
        </div>
      </form>
    </div>
  );
};
