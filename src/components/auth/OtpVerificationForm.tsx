import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import { Label } from '@/components/ui/label';
import { OtpInput } from '@/components/ui/otp-input';
import { TurnstileWidget } from './TurnstileWidget';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export const OtpVerificationForm: React.FC = () => {
  const {
    pendingOtp,
    setPendingOtp,
    verifyOtp,
    resendOtp,
    resetPassword,
    requiresCaptcha,
    captchaToken,
    setCaptchaToken,
    captchaResetKey,
  } = useAuth();
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(60);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!pendingOtp) return null;

  const isResetMode = pendingOtp.purpose === 'RESET_PASSWORD';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) {
      toast.error('Enter 6-digit code');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isResetMode) {
        if (!newPassword || newPassword.length < 8) {
          toast.error('Password must be at least 8 characters');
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
        setCode('');
      }
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="w-full space-y-4">
      <div className="text-center space-y-1">
        <h3 className="text-sm font-semibold text-foreground">
          {pendingOtp.title}
        </h3>
        <p className="text-xs text-muted-foreground">
          Enter the 6-digit code sent to {pendingOtp.email}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="py-1">
          <OtpInput
            value={code}
            onChange={setCode}
            autoFocus
            disabled={isSubmitting}
          />
        </div>

        {isResetMode && (
          <div className="space-y-2 pt-1">
            <div className="space-y-1">
              <Label htmlFor="newPassword" className="text-xs">New Password</Label>
              <PasswordInput
                id="newPassword"
                placeholder="Min 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="confirmPassword" className="text-xs">Confirm Password</Label>
              <PasswordInput
                id="confirmPassword"
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>
        )}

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
          disabled={code.length !== 6 || isSubmitting || (requiresCaptcha && !captchaToken)}
        >
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Verifying...
            </span>
          ) : isResetMode ? (
            'Reset Password'
          ) : (
            'Verify & Continue'
          )}
        </Button>

        <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
          <button
            type="button"
            onClick={() => setPendingOtp(null)}
            className="hover:text-foreground text-[11px]"
          >
            Back
          </button>

          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0 || isResending}
            className="text-[11px] hover:text-foreground disabled:opacity-40"
          >
            {cooldown > 0 ? `Resend (${cooldown}s)` : 'Resend Code'}
          </button>
        </div>
      </form>
    </div>
  );
};
