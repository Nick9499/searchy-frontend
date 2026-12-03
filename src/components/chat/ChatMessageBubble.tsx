import React, { useState } from 'react';
import type { ChatSource, FileItem } from '@/types';
import { formatBytes } from '@/lib/formatters';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sparkles,
  ChevronDown,
  ChevronRight,
  Search,
  Folder,
  Trash2,
  User as UserIcon,
  Globe,
  Wrench,
  CheckCircle2,
  Loader2,
  ExternalLink,
  Copy,
  Check,
  AlertCircle,
  FilePlus,
  FileText,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  Eye,
  Download,
} from 'lucide-react';

export interface ToolActivity {
  id: string;
  toolName: string;
  status: 'running' | 'done';
}

export interface UiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  reasoning?: string;
  resolvedModel?: string;
  statusText?: string;
  tools?: ToolActivity[];
  createdFiles?: FileItem[];
  sources?: ChatSource[];
  error?: string;
  isStreaming?: boolean;
}

interface ChatMessageBubbleProps {
  message: UiChatMessage;
  onPreviewFile?: (file: FileItem) => void;
  onDownloadFile?: (file: FileItem) => void;
}

const TOOL_LABELS: Record<
  string,
  { label: string; doneLabel: string; icon: React.ReactNode }
> = {
  search_files: {
    label: 'Searching files',
    doneLabel: 'Searched files',
    icon: <Search className="h-3 w-3" />,
  },
  list_root_files: {
    label: 'Listing root files',
    doneLabel: 'Listed root files',
    icon: <Folder className="h-3 w-3" />,
  },
  list_folders: {
    label: 'Listing folders',
    doneLabel: 'Listed folders',
    icon: <Folder className="h-3 w-3" />,
  },
  get_folder_content: {
    label: 'Inspecting folder',
    doneLabel: 'Inspected folder',
    icon: <Folder className="h-3 w-3" />,
  },
  get_trash: {
    label: 'Checking trash',
    doneLabel: 'Checked trash',
    icon: <Trash2 className="h-3 w-3" />,
  },
  get_user_profile: {
    label: 'Reading profile',
    doneLabel: 'Read profile',
    icon: <UserIcon className="h-3 w-3" />,
  },
  google_search: {
    label: 'Searching web',
    doneLabel: 'Searched web',
    icon: <Globe className="h-3 w-3" />,
  },
  create_file: {
    label: 'Creating file',
    doneLabel: 'Created file',
    icon: <FilePlus className="h-3 w-3" />,
  },
  create_pdf: {
    label: 'Creating PDF',
    doneLabel: 'Created PDF',
    icon: <FileText className="h-3 w-3" />,
  },
  create_docx: {
    label: 'Creating Word document',
    doneLabel: 'Created Word document',
    icon: <FileText className="h-3 w-3" />,
  },
  create_xlsx: {
    label: 'Creating spreadsheet',
    doneLabel: 'Created spreadsheet',
    icon: <FileSpreadsheet className="h-3 w-3" />,
  },
  create_pptx: {
    label: 'Creating presentation',
    doneLabel: 'Created presentation',
    icon: <Presentation className="h-3 w-3" />,
  },
  generate_image: {
    label: 'Generating image',
    doneLabel: 'Generated image',
    icon: <ImageIcon className="h-3 w-3" />,
  },
};

function renderInlineMarkdown(text: string): React.ReactNode[] {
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

const MarkdownContent: React.FC<{ content: string; className?: string }> = ({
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
          const lang = firstNewline >= 0 ? inner.slice(0, firstNewline).trim() : '';
          const code = firstNewline >= 0 ? inner.slice(firstNewline + 1) : inner;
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
        return (
          <React.Fragment key={blockIdx}>
            {lines.map((line, lineIdx) => {
              const trimmed = line.trim();
              if (!trimmed) {
                return <div key={lineIdx} className="h-1" />;
              }

              if (trimmed.startsWith('### ')) {
                return (
                  <h4 key={lineIdx} className="font-semibold text-sm pt-2">
                    {renderInlineMarkdown(trimmed.slice(4))}
                  </h4>
                );
              }
              if (trimmed.startsWith('## ')) {
                return (
                  <h3 key={lineIdx} className="font-semibold text-base pt-2">
                    {renderInlineMarkdown(trimmed.slice(3))}
                  </h3>
                );
              }
              if (trimmed.startsWith('# ')) {
                return (
                  <h2 key={lineIdx} className="font-semibold text-lg pt-2">
                    {renderInlineMarkdown(trimmed.slice(2))}
                  </h2>
                );
              }
              if (/^[-*]\s+/.test(trimmed)) {
                return (
                  <div key={lineIdx} className="flex items-start gap-2.5 pl-1">
                    <span className="mt-3 h-1 w-1 rounded-full bg-muted-foreground/70 shrink-0" />
                    <span className="flex-1">
                      {renderInlineMarkdown(trimmed.replace(/^[-*]\s+/, ''))}
                    </span>
                  </div>
                );
              }
              const orderedMatch = /^(\d+\.)\s+(.*)$/.exec(trimmed);
              if (orderedMatch) {
                return (
                  <div key={lineIdx} className="flex items-start gap-2.5 pl-1">
                    <span className="text-muted-foreground font-medium shrink-0">
                      {orderedMatch[1]}
                    </span>
                    <span className="flex-1">
                      {renderInlineMarkdown(orderedMatch[2])}
                    </span>
                  </div>
                );
              }

              return <p key={lineIdx}>{renderInlineMarkdown(line)}</p>;
            })}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export const ChatMessageBubble: React.FC<ChatMessageBubbleProps> = ({
  message,
  onPreviewFile,
  onDownloadFile,
}) => {
  const [showReasoning, setShowReasoning] = useState(false);
  const [copied, setCopied] = useState(false);

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[82%] sm:max-w-[75%] rounded-2xl bg-secondary text-secondary-foreground px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words">
          {message.content}
        </div>
      </div>
    );
  }

  const handleCopy = async () => {
    if (!message.content) return;
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div className="flex items-start gap-3.5 group">
      <div className="h-7 w-7 rounded-full border bg-card flex items-center justify-center shrink-0 mt-1 shadow-xs">
        <Sparkles className="h-3.5 w-3.5 text-primary" />
      </div>

      <div className="flex-1 min-w-0 space-y-2.5 pt-0.5">
        {/* Live Heartbeat Status */}
        {message.isStreaming && message.statusText && (
          <div className="inline-flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span>{message.statusText}</span>
          </div>
        )}

        {/* Claude-style Collapsible Thinking Block */}
        {message.reasoning && (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setShowReasoning((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {showReasoning ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>Thought process</span>
            </button>
            {showReasoning && (
              <div className="ml-1.5 pl-3 border-l-2 border-border py-0.5">
                <MarkdownContent
                  content={message.reasoning}
                  className="space-y-2 text-xs leading-relaxed text-muted-foreground break-words"
                />
              </div>
            )}
          </div>
        )}

        {/* Tool Activity Badges */}
        {message.tools && message.tools.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {message.tools.map((tool) => {
              const meta = TOOL_LABELS[tool.toolName] || {
                label: `Running ${tool.toolName}`,
                doneLabel: tool.toolName,
                icon: <Wrench className="h-3 w-3" />,
              };
              const isDone = tool.status === 'done';

              return (
                <Badge
                  key={tool.id}
                  variant="secondary"
                  className="text-[11px] font-normal gap-1.5 py-0.5 px-2.5 rounded-full"
                >
                  {meta.icon}
                  <span>{isDone ? meta.doneLabel : `${meta.label}...`}</span>
                  {isDone ? (
                    <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
                  )}
                </Badge>
              );
            })}
          </div>
        )}

        {/* Error Banner */}
        {message.error && (
          <div className="flex items-start gap-2 p-3 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive text-xs">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{message.error}</span>
          </div>
        )}

        {/* Unboxed Editorial Assistant Prose */}
        {message.content ? (
          <MarkdownContent content={message.content} />
        ) : message.isStreaming && !message.error ? (
          <div className="inline-flex items-center gap-1.5 py-2 text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60 animate-bounce [animation-delay:-0.3s]" />
            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60 animate-bounce [animation-delay:-0.15s]" />
            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60 animate-bounce" />
          </div>
        ) : null}

        {/* Created File Attachments */}
        {message.createdFiles && message.createdFiles.length > 0 && (
          <div className="flex flex-col gap-2 pt-1">
            {message.createdFiles.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border bg-card hover:bg-muted/30 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onPreviewFile?.(file)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left"
                >
                  <div className="p-2 rounded-lg bg-primary/10 border border-primary/20 text-primary shrink-0">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">
                      {file.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {formatBytes(file.size)} • {file.mimeType}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  {onPreviewFile && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onPreviewFile(file)}
                      className="h-7 px-2.5 text-[11px] gap-1"
                    >
                      <Eye className="h-3 w-3" />
                      <span>Preview</span>
                    </Button>
                  )}
                  {onDownloadFile && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => onDownloadFile(file)}
                      className="h-7 w-7 text-muted-foreground hover:text-foreground"
                      title="Download file"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Sources / Citations */}
        {message.sources && message.sources.length > 0 && (
          <div className="pt-1 flex flex-wrap gap-1.5">
            {message.sources.map((src, idx) => (
              <a
                key={`${src.url}-${idx}`}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full border bg-card hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors max-w-[240px]"
                title={src.url}
              >
                <Globe className="h-3 w-3 shrink-0" />
                <span className="truncate">{src.title || src.url}</span>
                <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-70" />
              </a>
            ))}
          </div>
        )}

        {/* Subtle Action Bar */}
        {message.content && !message.isStreaming && (
          <div className="flex items-center gap-2 pt-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              className="h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground gap-1"
              title="Copy response"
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
            {message.resolvedModel && (
              <span className="text-[10px] text-muted-foreground/70 font-mono">
                {message.resolvedModel}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
