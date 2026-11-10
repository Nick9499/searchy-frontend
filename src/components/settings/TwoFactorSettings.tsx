import React, { useState, useEffect } from 'react';
import { authApi, extractErrorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  Copy,
  Check,
  Loader2,
  Lock,
  Download,
  CornerDownLeft,
} from 'lucide-react';
import { toast } from 'sonner';

export const TwoFactorSettings: React.FC = () => {
  const [isEnabled, setIsEnabled] = useState<boolean | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);

  // Setup state
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [isSettingUp, setIsSettingUp] = useState(false);
  const [setupData, setSetupData] = useState<{
    secret: string;
    qrCodeUrl: string;
  } | null>(null);
  const [setupCode, setSetupCode] = useState('');
  const [isEnabling, setIsEnabling] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Recovery codes modal state
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [copiedCodes, setCopiedCodes] = useState(false);

  // Disable state
  const [showDisableModal, setShowDisableModal] = useState(false);
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [isDisabling, setIsDisabling] = useState(false);

  // Check initial 2FA status
  const checkStatus = async () => {
    setIsLoadingStatus(true);
    try {
      // If 2FA is enabled, calling setup2FA will throw 400 '2FA is already enabled'
      await authApi.setup2FA();
      // If setup2FA succeeded, 2FA is currently NOT enabled
      setIsEnabled(false);
    } catch (err: any) {
      const msg = extractErrorMessage(err);
      if (msg.toLowerCase().includes('already enabled')) {
        setIsEnabled(true);
      } else {
        setIsEnabled(false);
      }
    } finally {
      setIsLoadingStatus(false);
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  // Handle open setup
  const handleOpenSetup = async () => {
    setIsSettingUp(true);
    setSetupCode('');
    try {
      const data = await authApi.setup2FA();
      setSetupData({ secret: data.secret, qrCodeUrl: data.qrCodeUrl });
      setShowSetupModal(true);
    } catch (err) {
      toast.error(extractErrorMessage(err));
      await checkStatus();
    } finally {
      setIsSettingUp(false);
    }
  };

  // Copy secret key
  const handleCopySecret = () => {
    if (!setupData?.secret) return;
    navigator.clipboard.writeText(setupData.secret);
    setCopiedSecret(true);
    toast.success('Secret key copied to clipboard');
    setTimeout(() => setCopiedSecret(false), 2000);
  };

  // Enable 2FA with 6-digit code
  const handleEnableSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setupCode.trim()) return;

    setIsEnabling(true);
    try {
      const res = await authApi.enable2FA({ code: setupCode.trim() });
      toast.success(res.message || '2FA enabled successfully!');
      setIsEnabled(true);
      setShowSetupModal(false);
      setRecoveryCodes(res.recoveryCodes || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsEnabling(false);
    }
  };

  // Copy recovery codes
  const handleCopyCodes = () => {
    if (!recoveryCodes || recoveryCodes.length === 0) return;
    navigator.clipboard.writeText(recoveryCodes.join('\n'));
    setCopiedCodes(true);
    toast.success('Recovery codes copied to clipboard');
    setTimeout(() => setCopiedCodes(false), 2000);
  };

  // Download recovery codes as txt file
  const handleDownloadCodes = () => {
    if (!recoveryCodes || recoveryCodes.length === 0) return;
    const blob = new Blob(
      [
        `SEARCHY 2FA BACKUP RECOVERY CODES\nGenerated: ${new Date().toISOString()}\n\nEach code can be used once if you lose access to your authenticator app:\n\n` +
          recoveryCodes.join('\n'),
      ],
      { type: 'text/plain' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'searchy-recovery-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Downloaded recovery codes file');
  };

  // Disable 2FA
  const handleDisableSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disablePassword || !disableCode) return;

    setIsDisabling(true);
    try {
      const res = await authApi.disable2FA({
        password: disablePassword,
        code: disableCode.trim(),
      });
      toast.success(res.message || '2FA has been disabled');
      setIsEnabled(false);
      setShowDisableModal(false);
      setDisablePassword('');
      setDisableCode('');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setIsDisabling(false);
    }
  };

  return (
    <>
      <Card className="shadow-none">
        <CardHeader className="pb-3 pt-5 px-5">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" /> Two-Factor Authentication (2FA)
          </CardTitle>
          <CardDescription className="text-xs">
            Add an extra layer of security to your account using TOTP
            authenticator apps (Google Authenticator, 1Password, Authy).
          </CardDescription>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg border bg-muted/20">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 rounded-md bg-background border shrink-0">
                {isEnabled ? (
                  <ShieldCheck className="h-5 w-5 text-emerald-500" />
                ) : (
                  <ShieldAlert className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-foreground">
                  Authenticator App
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isLoadingStatus
                        ? 'bg-amber-500 animate-pulse'
                        : isEnabled
                        ? 'bg-emerald-500'
                        : 'bg-muted-foreground/60'
                    }`}
                  />
                  <span className="text-[11px] text-muted-foreground">
                    {isLoadingStatus
                      ? 'Checking status...'
                      : isEnabled
                      ? 'Enabled & Protecting Account'
                      : 'Not enabled'}
                  </span>
                </div>
              </div>
            </div>

            {isEnabled ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setDisablePassword('');
                  setDisableCode('');
                  setShowDisableModal(true);
                }}
                className="text-xs text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/20 w-full sm:w-auto shrink-0"
              >
                Disable 2FA
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleOpenSetup}
                disabled={isSettingUp || isLoadingStatus}
                className="text-xs w-full sm:w-auto shrink-0 gap-1.5"
              >
                {isSettingUp ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Setting up...
                  </>
                ) : (
                  <>
                    <KeyRound className="h-3.5 w-3.5" /> Enable 2FA
                  </>
                )}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 2FA Setup Modal */}
      <Dialog open={showSetupModal} onOpenChange={setShowSetupModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500" /> Set Up Two-Factor Authentication
            </DialogTitle>
            <DialogDescription className="text-xs">
              Scan the QR code with your authenticator app, then enter the 6-digit code below to confirm.
            </DialogDescription>
          </DialogHeader>

          {setupData && (
            <form onSubmit={handleEnableSubmit} className="space-y-4 pt-1">
              {/* QR Code Container */}
              <div className="flex flex-col items-center justify-center p-3 bg-white rounded-xl border w-fit mx-auto shadow-xs">
                <img
                  src={setupData.qrCodeUrl}
                  alt="2FA QR Code"
                  className="w-44 h-44 object-contain"
                />
              </div>

              {/* Secret key fallback */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-[11px] text-muted-foreground">
                    Can't scan? Enter key manually:
                  </Label>
                  <button
                    type="button"
                    onClick={handleCopySecret}
                    className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline font-medium"
                  >
                    {copiedSecret ? (
                      <>
                        <Check className="h-3 w-3" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy Key
                      </>
                    )}
                  </button>
                </div>
                <div className="p-2 rounded-md bg-muted/40 border font-mono text-xs text-center select-all tracking-wider break-all text-foreground">
                  {setupData.secret}
                </div>
              </div>

              {/* Code Verification Input */}
              <div className="space-y-1.5 pt-1">
                <Label htmlFor="setup-code" className="text-xs">
                  6-Digit Verification Code
                </Label>
                <Input
                  id="setup-code"
                  type="text"
                  inputMode="numeric"
                  placeholder="123456"
                  value={setupCode}
                  onChange={(e) => setSetupCode(e.target.value)}
                  maxLength={6}
                  className="text-center font-mono tracking-widest text-sm"
                  autoFocus
                  required
                />
              </div>

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSetupModal(false)}
                  disabled={isEnabling}
                  className="text-xs w-full sm:w-auto"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={setupCode.trim().length !== 6 || isEnabling}
                  className="text-xs gap-1.5 w-full sm:w-auto"
                >
                  {isEnabling ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Verifying...
                    </>
                  ) : (
                    <>
                      <span>Confirm & Activate</span>
                      <CornerDownLeft className="h-3 w-3 opacity-70" />
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Recovery Codes Modal (Shown right after enabling) */}
      <Dialog
        open={!!recoveryCodes && recoveryCodes.length > 0}
        onOpenChange={(open) => !open && setRecoveryCodes(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-amber-500" /> Save Your Recovery Codes
            </DialogTitle>
            <DialogDescription className="text-xs">
              If you lose your device or authenticator app, these codes are the only way to recover access. Each code can only be used once.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-muted/40 border font-mono text-xs text-center select-all text-foreground">
              {recoveryCodes?.map((code, idx) => (
                <div key={idx} className="p-1 rounded bg-background border">
                  {code}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyCodes}
                className="text-xs gap-1.5 flex-1"
              >
                {copiedCodes ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy Codes
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownloadCodes}
                className="text-xs gap-1.5 flex-1"
              >
                <Download className="h-3.5 w-3.5" /> Download (.txt)
              </Button>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setRecoveryCodes(null)}
              className="text-xs w-full sm:w-auto"
            >
              I Have Saved These Codes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 2FA Disable Modal */}
      <Dialog open={showDisableModal} onOpenChange={setShowDisableModal}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold flex items-center gap-2 text-destructive">
              <Lock className="h-4 w-4" /> Disable Two-Factor Authentication
            </DialogTitle>
            <DialogDescription className="text-xs">
              Enter your account password and the 6-digit code from your authenticator app to disable 2FA.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleDisableSubmit} className="space-y-3 pt-1">
            <div className="space-y-1">
              <Label htmlFor="disable-password" className="text-xs">
                Account Password
              </Label>
              <Input
                id="disable-password"
                type="password"
                placeholder="••••••••"
                value={disablePassword}
                onChange={(e) => setDisablePassword(e.target.value)}
                autoFocus
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="disable-code" className="text-xs">
                Current 2FA Code
              </Label>
              <Input
                id="disable-code"
                type="text"
                inputMode="numeric"
                placeholder="123456"
                value={disableCode}
                onChange={(e) => setDisableCode(e.target.value)}
                maxLength={6}
                className="text-center font-mono tracking-widest text-sm"
                required
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowDisableModal(false)}
                disabled={isDisabling}
                className="text-xs w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                size="sm"
                disabled={!disablePassword || disableCode.length !== 6 || isDisabling}
                className="text-xs gap-1.5 w-full sm:w-auto"
              >
                {isDisabling ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Disabling...
                  </>
                ) : (
                  <>
                    <span>Disable 2FA</span>
                    <CornerDownLeft className="h-3 w-3 opacity-70" />
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};
