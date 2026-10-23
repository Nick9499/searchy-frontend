import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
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
        setDigits(['', '', '', '', '', '']);
        inputsRef.current[0]?.focus();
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
        <div className="flex justify-center gap-1.5">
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
              className="h-10 w-9 rounded-lg border border-input bg-transparent text-center text-base font-semibold text-foreground transition-colors hover:border-foreground/40 focus:outline-none focus:ring-1 focus:ring-ring"
            />
          ))}
        </div>

        {isResetMode && (
          <div className="space-y-2 pt-1">
            <div className="space-y-1">
              <Label htmlFor="newPassword" className="text-xs">New Password</Label>
              <Input
                id="newPassword"
                type="password"
                placeholder="Min 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="confirmPassword" className="text-xs">Confirm Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>
        )}

        <Button
          type="submit"
          className="w-full text-xs font-medium"
          size="sm"
          disabled={code.length !== 6 || isSubmitting}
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
