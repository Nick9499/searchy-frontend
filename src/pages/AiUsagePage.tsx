import React, { useState, useEffect, useCallback } from 'react';
import { aiUsageApi, extractErrorMessage } from '@/lib/api';
import type { AiUsageRange, AiUsageResponse, UserAiLimitsResponse } from '@/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from '@tanstack/react-router';
import { ActivityHeatmap } from '@/components/usage/ActivityHeatmap';
import { AiUsageLimitsCard } from '@/components/usage/AiUsageLimitsCard';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  Activity,
  CheckCircle2,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';

const RANGE_OPTIONS: Array<{ value: AiUsageRange; label: string }> = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
];

const FEATURE_LABELS: Record<string, string> = {
  chat: 'AI Chat',
  web_search: 'Web Search',
  create_file: 'File Creation',
  create_pdf: 'PDF Generation',
  create_docx: 'Word Document',
  create_xlsx: 'Spreadsheet',
  create_pptx: 'Presentation',
  generate_image: 'Image Generation',
  create_folder: 'Folder Creation',
  drive_read: 'Drive Read',
};

const MODEL_COLORS = [
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
];

function formatFeatureLabel(feature: string | null | undefined): string {
  if (!feature) return '—';
  if (FEATURE_LABELS[feature]) return FEATURE_LABELS[feature];
  return feature
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function formatShortDate(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatLogTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const AiUsagePage: React.FC = () => {
  const [range, setRange] = useState<AiUsageRange>('30d');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AiUsageResponse | null>(null);
  const [limits, setLimits] = useState<UserAiLimitsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingLimits, setIsLoadingLimits] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchUsage = useCallback(
    async (silent = false) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
        setIsLoadingLimits(true);
      }

      try {
        const [usageRes, limitsRes] = await Promise.all([
          aiUsageApi.getUsage({ range, page, limit: 20 }),
          aiUsageApi.getLimits().catch(() => null),
        ]);
        setData(usageRes);
        if (limitsRes) {
          setLimits(limitsRes);
        }
      } catch (err) {
        toast.error(extractErrorMessage(err));
      } finally {
        setIsLoading(false);
        setIsLoadingLimits(false);
        setIsRefreshing(false);
      }
    },
    [range, page]
  );

  useEffect(() => {
    fetchUsage();
  }, [fetchUsage]);

  const handleRangeChange = (nextRange: AiUsageRange) => {
    if (nextRange === range) return;
    setRange(nextRange);
    setPage(1);
  };

  const summary = data?.summary;
  const dailySeries = data?.dailySeries ?? [];
  const byFeature = (data?.byFeature ?? []).map((item) => ({
    ...item,
    label: formatFeatureLabel(item.name),
  }));
  const byModel = data?.byModel ?? [];
  const recentLogs = data?.recentLogs ?? [];
  const pagination = data?.pagination;

  return (
    <div className="w-full space-y-6 pt-2 pb-10">
      {/* Back link */}
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="h-3.5 w-3.5 -ml-1" /> Back to Search
        </Link>
      </div>

      {/* Header + Range Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Credit & AI Usage
          </h1>
          <p className="text-xs text-muted-foreground">
            Monitor AI chat requests, tool invocations, model breakdown, and latency.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex items-center rounded-lg border bg-muted/30 p-0.5">
            {RANGE_OPTIONS.map((opt) => (
              <Button
                key={opt.value}
                type="button"
                variant={range === opt.value ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => handleRangeChange(opt.value)}
                className="h-7 px-2.5 text-xs"
              >
                {opt.label}
              </Button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => fetchUsage(true)}
            disabled={isLoading || isRefreshing}
            className="h-8 w-8"
            title="Refresh usage"
            aria-label="Refresh usage"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
            />
          </Button>
        </div>
      </div>

      {/* Claude-Style Plan & Usage Limits */}
      <AiUsageLimitsCard limits={limits} isLoading={isLoadingLimits} />

      {/* KPI Summary Cards */}
      {isLoading && !data ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <Card key={i} className="shadow-none">
              <CardContent className="p-5 space-y-3">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-7 w-20" />
                <Skeleton className="h-3 w-40" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="shadow-none">
            <CardHeader className="pb-2 pt-4 px-5 flex flex-row items-center justify-between space-y-0">
              <CardDescription className="text-xs font-medium">
                Requests
              </CardDescription>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="px-5 pb-4 space-y-1">
              <div className="text-2xl font-bold tracking-tight tabular-nums">
                {summary?.totalRequests ?? 0}
              </div>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {summary?.todayRequests ?? 0} today • {summary?.weekRequests ?? 0} this week
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-none">
            <CardHeader className="pb-2 pt-4 px-5 flex flex-row items-center justify-between space-y-0">
              <CardDescription className="text-xs font-medium">
                Success & Latency
              </CardDescription>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent className="px-5 pb-4 space-y-1">
              <div className="text-2xl font-bold tracking-tight tabular-nums">
                {summary ? `${summary.successRate}%` : '—'}
              </div>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                Avg latency: {summary ? `${summary.avgLatencyMs}ms` : '—'}
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-none">
            <CardHeader className="pb-2 pt-4 px-5 flex flex-row items-center justify-between space-y-0">
              <CardDescription className="text-xs font-medium">
                Top Feature & Model
              </CardDescription>
              <Sparkles className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent className="px-5 pb-4 space-y-1">
              <div className="text-base font-semibold tracking-tight truncate">
                {formatFeatureLabel(summary?.topFeature)}
              </div>
              <p
                className="text-[11px] text-muted-foreground font-mono truncate"
                title={summary?.topModel || undefined}
              >
                {summary?.topModel || 'No model usage yet'}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* GitHub-style Activity Heatmap */}
      <ActivityHeatmap dailySeries={dailySeries} range={range} />

      {/* Daily Activity Chart */}
      <Card className="shadow-none">
        <CardHeader className="pb-2 pt-5 px-5">
          <CardTitle className="text-sm font-semibold">Daily Activity</CardTitle>
          <CardDescription className="text-xs">
            Chat turns vs tool invocations over the last {range}.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-5 pb-5">
          {dailySeries.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-muted-foreground">
              No activity recorded in this period.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={dailySeries}
                  margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="chatFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="toolsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border/50"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatShortDate}
                    tick={{ fontSize: 11 }}
                    className="text-muted-foreground"
                    minTickGap={24}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11 }}
                    className="text-muted-foreground"
                  />
                  <Tooltip
                    labelFormatter={(label) => formatShortDate(String(label))}
                    contentStyle={{
                      backgroundColor: 'hsl(var(--popover))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                      color: 'hsl(var(--popover-foreground))',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area
                    type="monotone"
                    dataKey="chat"
                    name="AI Chat"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#chatFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="tools"
                    name="Tools"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#toolsFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Feature & Model Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* What You Use AI In */}
        <Card className="shadow-none">
          <CardHeader className="pb-2 pt-5 px-5">
            <CardTitle className="text-sm font-semibold">
              What You Use AI In
            </CardTitle>
            <CardDescription className="text-xs">
              Breakdown by chat and tool features.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-3 sm:px-5 pb-5">
            {byFeature.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-muted-foreground">
                No feature usage recorded yet.
              </div>
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={byFeature}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      className="stroke-border/50"
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={120}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--popover))',
                        borderColor: 'hsl(var(--border))',
                        borderRadius: '0.5rem',
                        fontSize: '12px',
                        color: 'hsl(var(--popover-foreground))',
                      }}
                    />
                    <Bar
                      dataKey="count"
                      name="Requests"
                      fill="#3b82f6"
                      radius={[0, 4, 4, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Usage by Model */}
        <Card className="shadow-none">
          <CardHeader className="pb-2 pt-5 px-5">
            <CardTitle className="text-sm font-semibold">
              Usage by Model
            </CardTitle>
            <CardDescription className="text-xs">
              Distribution across AI models and providers.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            {byModel.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-muted-foreground">
                No model usage recorded yet.
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="h-48 w-48 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={byModel}
                        dataKey="count"
                        nameKey="model"
                        cx="50%"
                        cy="50%"
                        innerRadius={44}
                        outerRadius={74}
                        paddingAngle={2}
                      >
                        {byModel.map((entry, idx) => (
                          <Cell
                            key={`${entry.provider}-${entry.model}`}
                            fill={MODEL_COLORS[idx % MODEL_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--popover))',
                          borderColor: 'hsl(var(--border))',
                          borderRadius: '0.5rem',
                          fontSize: '12px',
                          color: 'hsl(var(--popover-foreground))',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex-1 min-w-0 w-full space-y-2">
                  {byModel.map((item, idx) => (
                    <div
                      key={`${item.provider}-${item.model}`}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor:
                              MODEL_COLORS[idx % MODEL_COLORS.length],
                          }}
                        />
                        <span
                          className="font-mono text-[11px] text-foreground truncate"
                          title={item.model}
                        >
                          {item.model}
                        </span>
                        <Badge
                          variant="outline"
                          className="text-[9px] px-1.5 py-0 h-4 uppercase font-semibold shrink-0"
                        >
                          {item.provider}
                        </Badge>
                      </div>
                      <span className="font-medium tabular-nums text-muted-foreground shrink-0">
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity Table */}
      <Card className="shadow-none overflow-hidden">
        <CardHeader className="pb-3 pt-5 px-5">
          <CardTitle className="text-sm font-semibold">Recent Activity</CardTitle>
          <CardDescription className="text-xs">
            Detailed log of AI turns and tool executions.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {recentLogs.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground border-t">
              No recent activity logs found.
            </div>
          ) : (
            <div className="overflow-x-auto border-t">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b bg-muted/30 text-muted-foreground">
                    <th className="text-left font-medium px-4 py-2.5">Time</th>
                    <th className="text-left font-medium px-4 py-2.5">Feature</th>
                    <th className="text-left font-medium px-4 py-2.5">
                      Model & Provider
                    </th>
                    <th className="text-left font-medium px-4 py-2.5">Status</th>
                    <th className="text-right font-medium px-4 py-2.5">
                      Latency
                    </th>
                    <th className="text-right font-medium px-4 py-2.5">Chat</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {recentLogs.map((log) => (
                    <tr
                      key={log.id}
                      className="hover:bg-muted/20 transition-colors"
                    >
                      <td className="px-4 py-2.5 whitespace-nowrap text-muted-foreground">
                        {formatLogTime(log.createdAt)}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <Badge
                          variant="secondary"
                          className="text-[11px] font-normal"
                        >
                          {formatFeatureLabel(log.feature)}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono text-[11px] truncate max-w-[200px]">
                            {log.model}
                          </span>
                          <Badge
                            variant="outline"
                            className="text-[9px] px-1.5 py-0 h-4 uppercase font-semibold shrink-0"
                          >
                            {log.provider}
                          </Badge>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <Badge
                          variant={
                            log.status === 'success' ? 'outline' : 'destructive'
                          }
                          className={
                            log.status === 'success'
                              ? 'text-[10px] border-emerald-500/30 text-emerald-500 bg-emerald-500/10'
                              : 'text-[10px]'
                          }
                        >
                          {log.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums text-muted-foreground">
                        {log.latencyMs !== null ? `${log.latencyMs}ms` : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        {log.conversationId ? (
                          <Link
                            to="/chat"
                            search={{ conversationId: log.conversationId }}
                            className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                          >
                            <span>Open</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-t bg-muted/10 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total}{' '}
                total)
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={pagination.page <= 1 || isLoading}
                  className="h-7 px-2.5 text-xs gap-1"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Previous</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                  disabled={pagination.page >= pagination.totalPages || isLoading}
                  className="h-7 px-2.5 text-xs gap-1"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
