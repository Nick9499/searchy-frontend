import React from 'react';
import type {
  SubscriptionPlan,
  UserAiLimitsResponse,
  UsageWindowStatus,
} from '@/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Gauge } from 'lucide-react';

export function formatDailyReset(resetsAt: string): string {
  const target = new Date(resetsAt).getTime();
  if (Number.isNaN(target)) return 'Resets daily';
  const diffMs = target - Date.now();
  if (diffMs <= 60_000) return 'Resets soon';
  const totalMins = Math.floor(diffMs / 60_000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours <= 0) return `Resets in ${mins}m`;
  return `Resets in ${hours}h ${mins}m`;
}

export function formatWeeklyReset(resetsAt: string): string {
  const date = new Date(resetsAt);
  if (Number.isNaN(date.getTime())) return 'Resets weekly';
  return `Resets ${date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })}`;
}

export function getBarColorClass(percentage: number): string {
  if (percentage >= 100) return 'bg-destructive';
  if (percentage >= 80) return 'bg-amber-500';
  return 'bg-primary';
}

export function getPlanBadgeClass(plan: SubscriptionPlan): string {
  switch (plan) {
    case 'team':
      return 'bg-primary/15 text-primary border-primary/30';
    case 'pro':
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
    default:
      return '';
  }
}

interface LimitMeterRowProps {
  label: string;
  windowStatus: UsageWindowStatus;
  resetLabel: string;
  compact?: boolean;
}

const LimitMeterRow: React.FC<LimitMeterRowProps> = ({
  label,
  windowStatus,
  resetLabel,
  compact = false,
}) => {
  const pct = Math.min(100, Math.max(0, Math.round(windowStatus.percentage)));
  const barColor = getBarColorClass(pct);

  return (
    <div className={cn('space-y-1.5', compact && 'space-y-1')}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="text-[11px] text-muted-foreground tabular-nums">
          <strong className="font-semibold text-foreground">
            {windowStatus.used}
          </strong>{' '}
          / {windowStatus.limit} ({pct}%)
        </span>
      </div>

      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-300', barColor)}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>{windowStatus.remaining} remaining</span>
        <span>{resetLabel}</span>
      </div>
    </div>
  );
};

export const AiUsageLimitsMeters: React.FC<{
  limits: UserAiLimitsResponse;
  compact?: boolean;
}> = ({ limits, compact = false }) => {
  return (
    <div className={cn('grid gap-4', compact ? 'grid-cols-1 gap-3' : 'grid-cols-1 md:grid-cols-2')}>
      <LimitMeterRow
        label="Daily Limit"
        windowStatus={limits.daily}
        resetLabel={formatDailyReset(limits.daily.resetsAt)}
        compact={compact}
      />
      <LimitMeterRow
        label="Weekly Limit"
        windowStatus={limits.weekly}
        resetLabel={formatWeeklyReset(limits.weekly.resetsAt)}
        compact={compact}
      />
    </div>
  );
};

interface AiUsageLimitsCardProps {
  limits: UserAiLimitsResponse | null;
  isLoading?: boolean;
}

export const AiUsageLimitsCard: React.FC<AiUsageLimitsCardProps> = ({
  limits,
  isLoading = false,
}) => {
  if (isLoading && !limits) {
    return (
      <Card className="shadow-none">
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!limits) return null;

  return (
    <Card className="shadow-none">
      <CardHeader className="pb-3 pt-5 px-5 flex flex-row items-center justify-between gap-3 space-y-0">
        <div className="flex items-center gap-2 min-w-0">
          <Gauge className="h-4 w-4 text-muted-foreground shrink-0" />
          <div className="min-w-0">
            <CardTitle className="text-sm font-semibold">
              Plan & Usage Limits
            </CardTitle>
            <CardDescription className="text-xs">
              Daily and weekly AI chat quota for your current plan.
            </CardDescription>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Badge
            variant="outline"
            className={cn(
              'text-[10px] px-2 py-0.5 uppercase font-semibold tracking-wider',
              getPlanBadgeClass(limits.plan)
            )}
          >
            {limits.planLabel} Plan
          </Badge>
          {limits.status !== 'active' && (
            <Badge
              variant="secondary"
              className="text-[10px] px-1.5 py-0.5 capitalize"
            >
              {limits.status.replace('_', ' ')}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="px-5 pb-5">
        <AiUsageLimitsMeters limits={limits} />
      </CardContent>
    </Card>
  );
};
