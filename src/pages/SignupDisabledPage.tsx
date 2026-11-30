import React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SearchyLogo } from '@/components/common/SearchyLogo';
import { Link } from '@tanstack/react-router';
import { MailCheck, ArrowLeft } from 'lucide-react';

export const SignupDisabledPage: React.FC = () => {
  return (
    <div className="w-full max-w-sm mx-auto">
      <Card className="border shadow-none">
        <CardHeader className="text-center pb-3 pt-6">
          <SearchyLogo className="h-9 w-9 mx-auto mb-2.5" withContainer />
          <CardTitle className="text-xl font-semibold tracking-tight">
            Invite-Only Access
          </CardTitle>
          <CardDescription className="text-xs">
            Public registration is disabled
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-1">
          <div className="flex items-start gap-2.5 p-3 rounded-lg border bg-muted/30 text-xs text-foreground">
            <MailCheck className="h-4 w-4 shrink-0 text-primary mt-0.5" />
            <p className="leading-relaxed">
              Searchy is invite-only. Please use the invite link sent to your email.
            </p>
          </div>

          <Button asChild size="sm" className="w-full text-xs gap-1.5">
            <Link to="/">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
