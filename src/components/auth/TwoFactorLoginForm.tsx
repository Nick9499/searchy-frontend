import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { OtpInput } from '@/components/ui/otp-input';
import { ShieldCheck, KeyRound, Loader2, ArrowLeft, CornerDownLeft } from 'lucide-react';

export const TwoFactorLoginForm: React.FC = () => {
  const { verify2FALogin, cancel2FA } = useAuth();
  const [code, setCode] = useState('');
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim();
    if (!cleanCode) return;

    setIsSubmitting(true);
    try {
      await verify2FALogin(cleanCode);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center text-center space-y-2">
        <div className="p-2.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
          {isRecoveryMode ? (
            <KeyRound className="h-5 w-5" />
          ) : (
            <ShieldCheck className="h-5 w-5" />
          )}
        </div>
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            {isRecoveryMode ? 'Use Recovery Code' : 'Two-Factor Authentication'}
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isRecoveryMode
              ? 'Enter one of your 10-character backup recovery codes.'
              : 'Enter the 6-digit code from your authenticator app.'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 pt-1">
        <div className="space-y-2">
          <Label htmlFor="2fa-code" className="text-xs text-center block">
            {isRecoveryMode ? 'Backup Recovery Code' : '6-Digit Authenticator Code'}
          </Label>

          {isRecoveryMode ? (
            <Input
              id="2fa-code"
              type="text"
              autoComplete="one-time-code"
              placeholder="e.g. 4a2f8b9c1d"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="text-center font-mono tracking-widest text-sm"
              maxLength={20}
              autoFocus
              required
            />
          ) : (
            <div className="py-1">
              <OtpInput
                value={code}
                onChange={setCode}
                autoFocus
                disabled={isSubmitting}
              />
            </div>
          )}
        </div>

        <Button
          type="submit"
          className="w-full text-xs font-medium gap-1.5"
          size="sm"
          disabled={isRecoveryMode ? !code.trim() : code.length !== 6 || isSubmitting}
        >
          {isSubmitting ? (
            <span className="flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Verifying...
            </span>
          ) : (
            <>
              <span>Verify & Sign In</span>
              <CornerDownLeft className="h-3 w-3 opacity-70" />
            </>
          )}
        </Button>

        <div className="flex items-center justify-between pt-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setIsRecoveryMode((prev) => !prev);
              setCode('');
            }}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            {isRecoveryMode
              ? 'Use Authenticator code'
              : 'Lost your device? Use recovery code'}
          </button>

          <button
            type="button"
            onClick={cancel2FA}
            className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3 w-3" /> Back
          </button>
        </div>
      </form>
    </div>
  );
};
