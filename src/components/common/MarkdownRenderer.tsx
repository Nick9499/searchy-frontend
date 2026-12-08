import React from 'react';
import { cn } from '@/lib/utils';

type TableAlign = 'left' | 'center' | 'right';

export function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokenRegex =
    /(\[[^\]]+\]\(https?:\/\/[^)\s]+\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|https?:\/\/[^\s<)]+)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${match.index}-${token.length}`;

    if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(token);
      if (linkMatch) {
        parts.push(
          <a
            key={key}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground font-medium underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-foreground transition-colors"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        parts.push(token);
      }
    } else if (token.startsWith('http://') || token.startsWith('https://')) {
      parts.push(
        <a
          key={key}
          href={token}
          target="_blank"
          rel="noopener noreferrer"
          className="text-foreground font-medium underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-foreground break-all transition-colors"
        >
          {token}
        </a>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded-md bg-muted/70 text-foreground font-mono text-[12px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(<em key={key}>{token.slice(1, -1)}</em>);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim();
  const cells: string[] = [];
  let current = '';
  let inCode = false;

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === '\\' && trimmed[i + 1] === '|') {
      current += '|';
      i++;
      continue;
    }
    if (ch === '`') {
      inCode = !inCode;
      current += ch;
      continue;
    }
    if (ch === '|' && !inCode) {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());

  if (trimmed.startsWith('|') && cells.length > 0 && cells[0] === '') {
    cells.shift();
  }
  if (trimmed.endsWith('|') && cells.length > 0 && cells[cells.length - 1] === '') {
    cells.pop();
  }

  return cells;
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c.trim()));
}

function getColumnAlignment(sepCell: string): TableAlign {
  const trimmed = sepCell.trim();
  const left = trimmed.startsWith(':');
  const right = trimmed.endsWith(':');
  if (left && right) return 'center';
  if (right) return 'right';
  return 'left';
}

const ALIGN_CLASS: Record<TableAlign, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  className,
}) => {
  const blocks = content.split(/(```[\s\S]*?```)/g);

  return (
    <div
      className={
        className || 'space-y-3 text-sm leading-7 text-foreground/95 break-words'
      }
    >
      {blocks.map((block, blockIdx) => {
        if (block.startsWith('```') && block.endsWith('```')) {
          const inner = block.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const lang =
            firstNewline >= 0 ? inner.slice(0, firstNewline).trim() : '';
          const code =
            firstNewline >= 0 ? inner.slice(firstNewline + 1) : inner;
          return (
            <div
              key={blockIdx}
              className="rounded-xl border bg-muted/30 overflow-hidden my-2"
            >
              {lang && (
                <div className="px-3.5 py-1.5 border-b bg-muted/40 text-[11px] font-mono text-muted-foreground">
                  {lang}
                </div>
              )}
              <pre className="p-3.5 overflow-x-auto font-mono text-xs leading-relaxed">
                <code>{code}</code>
              </pre>
            </div>
          );
        }

        const lines = block.split('\n');
        const nodes: React.ReactNode[] = [];

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          const trimmed = line.trim();

          if (!trimmed) {
            nodes.push(<div key={`sp-${i}`} className="h-1" />);
            continue;
          }

          // GFM pipe table: header line followed by separator line
          if (
            trimmed.includes('|') &&
            i + 1 < lines.length &&
            isTableSeparatorLine(lines[i + 1])
          ) {
            const headers = splitTableRow(trimmed);
            const alignments = splitTableRow(lines[i + 1]).map(
              getColumnAlignment
            );
            const rows: string[][] = [];
            let j = i + 2;
            while (
              j < lines.length &&
              lines[j].trim() &&
              lines[j].includes('|')
            ) {
              rows.push(splitTableRow(lines[j]));
              j++;
            }

            const colCount = Math.max(
              headers.length,
              alignments.length,
              ...rows.map((r) => r.length)
            );

            nodes.push(
              <div
                key={`tbl-${i}`}
                className="my-2 w-full overflow-x-auto rounded-xl border bg-card"
              >
                <table className="w-full border-collapse text-xs sm:text-[13px]">
                  <thead>
                    <tr className="border-b bg-muted/40">
                      {Array.from({ length: colCount }).map((_, colIdx) => {
                        const align = alignments[colIdx] || 'left';
                        return (
                          <th
                            key={colIdx}
                            className={cn(
                              'px-3.5 py-2 font-semibold text-foreground border-r last:border-r-0 whitespace-nowrap',
                              ALIGN_CLASS[align]
                            )}
                          >
                            {renderInlineMarkdown(headers[colIdx] ?? '')}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {rows.map((row, rowIdx) => (
                      <tr
                        key={rowIdx}
                        className="hover:bg-muted/20 transition-colors"
                      >
                        {Array.from({ length: colCount }).map((_, colIdx) => {
                          const align = alignments[colIdx] || 'left';
                          return (
                            <td
                              key={colIdx}
                              className={cn(
                                'px-3.5 py-2 text-foreground/90 border-r last:border-r-0 align-top',
                                ALIGN_CLASS[align]
                              )}
                            >
                              {renderInlineMarkdown(row[colIdx] ?? '')}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

            i = j - 1;
            continue;
          }

          if (/^---+$|^\*\*\*+$/.test(trimmed)) {
            nodes.push(<hr key={`hr-${i}`} className="border-border my-2" />);
            continue;
          }

          if (trimmed.startsWith('> ')) {
            nodes.push(
              <blockquote
                key={`bq-${i}`}
                className="border-l-2 border-primary/50 pl-3 text-muted-foreground italic"
              >
                {renderInlineMarkdown(trimmed.slice(2))}
              </blockquote>
            );
            continue;
          }

          if (trimmed.startsWith('### ')) {
            nodes.push(
              <h4 key={`h4-${i}`} className="font-semibold text-sm pt-2">
                {renderInlineMarkdown(trimmed.slice(4))}
              </h4>
            );
            continue;
          }
          if (trimmed.startsWith('## ')) {
            nodes.push(
              <h3 key={`h3-${i}`} className="font-semibold text-base pt-2">
                {renderInlineMarkdown(trimmed.slice(3))}
              </h3>
            );
            continue;
          }
          if (trimmed.startsWith('# ')) {
            nodes.push(
              <h2 key={`h2-${i}`} className="font-semibold text-lg pt-2">
                {renderInlineMarkdown(trimmed.slice(2))}
              </h2>
            );
            continue;
          }

          if (/^[-*]\s+/.test(trimmed)) {
            nodes.push(
              <div key={`ul-${i}`} className="flex items-start gap-2.5 pl-1">
                <span className="mt-2.5 h-1 w-1 rounded-full bg-muted-foreground/70 shrink-0" />
                <span className="flex-1">
                  {renderInlineMarkdown(trimmed.replace(/^[-*]\s+/, ''))}
                </span>
              </div>
            );
            continue;
          }

          const orderedMatch = /^(\d+\.)\s+(.*)$/.exec(trimmed);
          if (orderedMatch) {
            nodes.push(
              <div key={`ol-${i}`} className="flex items-start gap-2.5 pl-1">
                <span className="text-muted-foreground font-medium shrink-0">
                  {orderedMatch[1]}
                </span>
                <span className="flex-1">
                  {renderInlineMarkdown(orderedMatch[2])}
                </span>
              </div>
            );
            continue;
          }

          nodes.push(<p key={`p-${i}`}>{renderInlineMarkdown(line)}</p>);
        }

        return <React.Fragment key={blockIdx}>{nodes}</React.Fragment>;
      })}
    </div>
  );
};
