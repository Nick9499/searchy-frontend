import React, { useMemo, useState } from 'react';
import type { AiUsageDailyPoint, AiUsageRange } from '@/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface ActivityHeatmapProps {
  dailySeries: AiUsageDailyPoint[];
  range: AiUsageRange;
}

interface HeatmapCell {
  date: string;
  total: number;
  chat: number;
  tools: number;
  level: 0 | 1 | 2 | 3 | 4;
  isPlaceholder?: boolean;
}

const LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-muted/60 border border-border/40',
  1: 'bg-emerald-500/25 dark:bg-emerald-900/70 border border-emerald-500/20',
  2: 'bg-emerald-500/50 dark:bg-emerald-700/80 border border-emerald-500/30',
  3: 'bg-emerald-500/75 dark:bg-emerald-500/85 border border-emerald-500/40',
  4: 'bg-emerald-600 dark:bg-emerald-400 border border-emerald-600/50',
};

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatFullDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({
  dailySeries,
  range,
}) => {
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);

  const { weeks, monthLabels, maxTotal } = useMemo(() => {
    if (dailySeries.length === 0) {
      return {
        weeks: [] as HeatmapCell[][],
        monthLabels: [] as Array<{ weekIndex: number; label: string }>,
        maxTotal: 0,
      };
    }

    const sorted = [...dailySeries].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const max = sorted.reduce((acc, item) => Math.max(acc, item.total), 0);

    const getLevel = (total: number): 0 | 1 | 2 | 3 | 4 => {
      if (total <= 0 || max <= 0) return 0;
      const ratio = total / max;
      if (ratio <= 0.25) return 1;
      if (ratio <= 0.5) return 2;
      if (ratio <= 0.75) return 3;
      return 4;
    };

    const firstDate = new Date(`${sorted[0].date}T00:00:00`);
    const leadingEmptyDays = Number.isNaN(firstDate.getTime())
      ? 0
      : firstDate.getDay();

    const cells: HeatmapCell[] = [];
    for (let i = 0; i < leadingEmptyDays; i++) {
      cells.push({
        date: `pad-start-${i}`,
        total: 0,
        chat: 0,
        tools: 0,
        level: 0,
        isPlaceholder: true,
      });
    }

    for (const item of sorted) {
      cells.push({
        date: item.date,
        total: item.total,
        chat: item.chat,
        tools: item.tools,
        level: getLevel(item.total),
      });
    }

    while (cells.length % 7 !== 0) {
      cells.push({
        date: `pad-end-${cells.length}`,
        total: 0,
        chat: 0,
        tools: 0,
        level: 0,
        isPlaceholder: true,
      });
    }

    const groupedWeeks: HeatmapCell[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      groupedWeeks.push(cells.slice(i, i + 7));
    }

    const labels: Array<{ weekIndex: number; label: string }> = [];
    let lastMonth = -1;
    groupedWeeks.forEach((week, weekIdx) => {
      const firstReal = week.find((c) => !c.isPlaceholder);
      if (!firstReal) return;
      const d = new Date(`${firstReal.date}T00:00:00`);
      if (Number.isNaN(d.getTime())) return;
      const m = d.getMonth();
      if (m !== lastMonth) {
        labels.push({
          weekIndex: weekIdx,
          label: d.toLocaleDateString('en-US', { month: 'short' }),
        });
        lastMonth = m;
      }
    });

    return { weeks: groupedWeeks, monthLabels: labels, maxTotal: max };
  }, [dailySeries]);

  return (
    <Card className="shadow-none">
      <CardHeader className="pb-3 pt-5 px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 space-y-0">
        <div>
          <CardTitle className="text-sm font-semibold">
            Activity Heatmap
          </CardTitle>
          <CardDescription className="text-xs">
            Daily AI intensity across the last {range} (peak: {maxTotal}/day).
          </CardDescription>
        </div>

        <div className="text-[11px] text-muted-foreground min-h-[18px]">
          {hoveredCell ? (
            <span>
              <strong className="font-medium text-foreground">
                {hoveredCell.total}{' '}
                {hoveredCell.total === 1 ? 'request' : 'requests'}
              </strong>{' '}
              ({hoveredCell.chat} chat, {hoveredCell.tools} tools) on{' '}
              {formatFullDate(hoveredCell.date)}
            </span>
          ) : (
            <span>Hover a square to inspect daily requests</span>
          )}
        </div>
      </CardHeader>

      <CardContent className="px-5 pb-5">
        {weeks.length === 0 ? (
          <div className="h-32 flex items-center justify-center text-xs text-muted-foreground">
            No activity recorded in this period.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="overflow-x-auto pb-1">
              <div className="inline-flex flex-col gap-1.5 min-w-max">
                {/* Month labels */}
                <div className="flex items-center pl-8 text-[10px] text-muted-foreground h-4 relative">
                  {weeks.map((_, weekIdx) => {
                    const monthLabel = monthLabels.find(
                      (m) => m.weekIndex === weekIdx
                    );
                    return (
                      <div key={weekIdx} className="w-4 mr-1 shrink-0">
                        {monthLabel ? monthLabel.label : ''}
                      </div>
                    );
                  })}
                </div>

                {/* Grid: Day labels + Week columns */}
                <div className="flex items-start gap-2">
                  <div className="flex flex-col gap-1 text-[10px] text-muted-foreground w-6 shrink-0 pt-0.5">
                    {DAY_LABELS.map((day, idx) => (
                      <div
                        key={day}
                        className="h-3.5 leading-[14px] select-none"
                      >
                        {idx === 1 || idx === 3 || idx === 5 ? day : ''}
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-1">
                    {weeks.map((week, weekIdx) => (
                      <div key={weekIdx} className="flex flex-col gap-1">
                        {week.map((cell) => {
                          if (cell.isPlaceholder) {
                            return (
                              <div
                                key={cell.date}
                                className="h-3.5 w-3.5 rounded-[3px] opacity-0 pointer-events-none"
                              />
                            );
                          }

                          const title = `${cell.total} requests (${cell.chat} chat, ${cell.tools} tools) on ${formatFullDate(cell.date)}`;

                          return (
                            <button
                              key={cell.date}
                              type="button"
                              title={title}
                              aria-label={title}
                              onMouseEnter={() => setHoveredCell(cell)}
                              onMouseLeave={() => setHoveredCell(null)}
                              onFocus={() => setHoveredCell(cell)}
                              onBlur={() => setHoveredCell(null)}
                              className={cn(
                                'h-3.5 w-3.5 rounded-[3px] transition-transform hover:scale-110 focus:outline-none focus:ring-1 focus:ring-ring',
                                LEVEL_CLASSES[cell.level]
                              )}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Legend */}
            <div className="flex items-center justify-end gap-1.5 text-[10px] text-muted-foreground">
              <span>Less</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span
                  key={lvl}
                  className={cn(
                    'h-3 w-3 rounded-[2px] inline-block',
                    LEVEL_CLASSES[lvl]
                  )}
                />
              ))}
              <span>More</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
