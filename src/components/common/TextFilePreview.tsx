import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Copy, Check, Code, Eye, Table as TableIcon } from 'lucide-react';
import { MarkdownRenderer } from '@/components/common/MarkdownRenderer';

export type PreviewFormat = 'md' | 'txt' | 'csv' | 'json' | 'html' | 'code';

export function detectPreviewFormat(
  fileName: string,
  mimeType: string
): PreviewFormat {
  const lower = fileName.toLowerCase();
  const mime = mimeType.toLowerCase();

  if (lower.endsWith('.md') || lower.endsWith('.markdown') || mime === 'text/markdown') {
    return 'md';
  }
  if (lower.endsWith('.csv') || mime === 'text/csv' || mime === 'application/csv') {
    return 'csv';
  }
  if (lower.endsWith('.json') || mime === 'application/json') {
    return 'json';
  }
  if (lower.endsWith('.html') || lower.endsWith('.htm') || mime === 'text/html') {
    return 'html';
  }
  if (lower.endsWith('.txt') || mime === 'text/plain') {
    return 'txt';
  }
  return 'code';
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.length > 0));
}

interface TextFilePreviewProps {
  content: string;
  fileName: string;
  mimeType: string;
}

export const TextFilePreview: React.FC<TextFilePreviewProps> = ({
  content,
  fileName,
  mimeType,
}) => {
  const format = detectPreviewFormat(fileName, mimeType);
  const [viewMode, setViewMode] = useState<'rendered' | 'raw'>('rendered');
  const [copied, setCopied] = useState(false);

  const formattedJson = useMemo(() => {
    if (format !== 'json') return null;
    try {
      return JSON.stringify(JSON.parse(content), null, 2);
    } catch {
      return null;
    }
  }, [content, format]);

  const csvRows = useMemo(() => {
    if (format !== 'csv') return [];
    return parseCsv(content);
  }, [content, format]);

  const hasToggle = format === 'md' || format === 'csv' || format === 'html';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        format === 'json' && formattedJson ? formattedJson : content
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div className="w-full flex-1 min-h-0 flex flex-col gap-2">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1">
          {hasToggle && (
            <div className="inline-flex items-center rounded-md border bg-muted/30 p-0.5">
              <Button
                type="button"
                variant={viewMode === 'rendered' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('rendered')}
                className="h-6 px-2 text-[11px] gap-1"
              >
                {format === 'csv' ? (
                  <TableIcon className="h-3 w-3" />
                ) : (
                  <Eye className="h-3 w-3" />
                )}
                <span>{format === 'csv' ? 'Table' : 'Preview'}</span>
              </Button>
              <Button
                type="button"
                variant={viewMode === 'raw' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('raw')}
                className="h-6 px-2 text-[11px] gap-1"
              >
                <Code className="h-3 w-3" />
                <span>Raw</span>
              </Button>
            </div>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleCopy}
          className="h-7 px-2.5 text-[11px] gap-1.5"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-500" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </Button>
      </div>

      {/* Content */}
      {format === 'md' && viewMode === 'rendered' ? (
        <div className="w-full flex-1 min-h-0 overflow-auto p-4 sm:p-5 bg-card rounded-md border">
          <MarkdownRenderer
            content={content}
            className="space-y-2.5 text-xs sm:text-sm leading-relaxed text-foreground break-words"
          />
        </div>
      ) : format === 'html' && viewMode === 'rendered' ? (
        <iframe
          srcDoc={content}
          title={fileName}
          sandbox=""
          className="w-full flex-1 min-h-0 rounded-md border bg-white"
        />
      ) : format === 'csv' && viewMode === 'rendered' && csvRows.length > 0 ? (
        <div className="w-full flex-1 min-h-0 overflow-auto rounded-md border bg-card">
          <table className="w-full border-collapse text-xs text-left">
            <thead className="sticky top-0 bg-muted/90 backdrop-blur-xs border-b">
              <tr>
                {csvRows[0].map((header, idx) => (
                  <th
                    key={idx}
                    className="px-3 py-2 font-semibold text-foreground border-r last:border-r-0 whitespace-nowrap"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {csvRows.slice(1).map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-muted/30 transition-colors">
                  {csvRows[0].map((_, colIdx) => (
                    <td
                      key={colIdx}
                      className="px-3 py-1.5 text-muted-foreground border-r last:border-r-0 whitespace-nowrap"
                    >
                      {row[colIdx] ?? ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <pre className="w-full flex-1 min-h-0 overflow-auto p-4 text-xs font-mono bg-muted/40 rounded-md border whitespace-pre-wrap break-words text-foreground">
          {format === 'json' && formattedJson ? formattedJson : content}
        </pre>
      )}
    </div>
  );
};
