import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { streamChat } from '@/lib/streamChat';
import {
  chatApi,
  fileApi,
  aiUsageApi,
  ApiError,
  extractErrorMessage,
} from '@/lib/api';
import type {
  ChatMessage,
  ChatModelOption,
  FileItem,
  PersistedChatMessage,
  SubscriptionPlan,
  UserAiLimitsResponse,
} from '@/types';
import {
  ChatMessageBubble,
  type UiChatMessage,
} from '@/components/chat/ChatMessageBubble';
import { FilePreviewDialog } from '@/components/common/FilePreviewDialog';
import {
  AiUsageLimitsMeters,
  formatDailyReset,
  formatWeeklyReset,
  getBarColorClass,
  getPlanBadgeClass,
} from '@/components/usage/AiUsageLimitsCard';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import {
  Sparkles,
  ArrowUp,
  Square,
  Globe,
  RotateCcw,
  FileSearch,
  FolderOpen,
  Trash2,
  ChevronDown,
  Check,
  Cpu,
  History,
  Plus,
  Loader2,
  Lock,
  Gauge,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';

const CHAT_MODEL_STORAGE_KEY = 'searchy_chat_model';
const MODELS_CACHE_TTL_MS = 5 * 60 * 1000;

const DEFAULT_MODELS: ChatModelOption[] = [
  {
    id: 'auto',
    label: 'Auto',
    provider: 'auto',
    description: 'Automatically picks the best model for your query',
  },
];

let cachedModels: ChatModelOption[] | null = null;
let cachedModelsAt = 0;

function getSavedModelId(): string {
  try {
    return localStorage.getItem(CHAT_MODEL_STORAGE_KEY) || 'auto';
  } catch {
    return 'auto';
  }
}

const SUGGESTED_PROMPTS = [
  {
    label: 'List my root files and folders',
    icon: <FolderOpen className="h-3.5 w-3.5 text-amber-500" />,
  },
  {
    label: 'Find PDF files in my drive',
    icon: <FileSearch className="h-3.5 w-3.5 text-primary" />,
  },
  {
    label: 'What is in my trash?',
    icon: <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />,
  },
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

const FILE_CREATION_TOOLS = new Set([
  'create_file',
  'create_pdf',
  'create_docx',
  'create_xlsx',
  'create_pptx',
  'generate_image',
]);

function extractCreatedFile(toolName: string, result: unknown): FileItem | null {
  if (!FILE_CREATION_TOOLS.has(toolName) || !result || typeof result !== 'object') {
    return null;
  }
  const raw = (result as { file?: Record<string, unknown> }).file;
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || typeof raw.name !== 'string') {
    return null;
  }
  const createdAt =
    typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString();
  return {
    id: raw.id,
    name: raw.name,
    storageKey: typeof raw.storageKey === 'string' ? raw.storageKey : '',
    size: typeof raw.size === 'number' ? raw.size : 0,
    mimeType:
      typeof raw.mimeType === 'string' ? raw.mimeType : 'application/octet-stream',
    userId: typeof raw.userId === 'string' ? raw.userId : '',
    folderId: typeof raw.folderId === 'string' ? raw.folderId : null,
    deletedAt: null,
    createdAt,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : createdAt,
  };
}

function mapPersistedMessage(msg: PersistedChatMessage): UiChatMessage {
  const createdFiles: FileItem[] = [];
  msg.toolCalls?.forEach((tc) => {
    const file = extractCreatedFile(tc.toolName, tc.result);
    if (file && !createdFiles.some((f) => f.id === file.id)) {
      createdFiles.push(file);
    }
  });

  return {
    id: msg.id,
    role: msg.role,
    content: msg.content,
    reasoning: msg.reasoning ?? undefined,
    resolvedModel: msg.model ?? undefined,
    sources: msg.sources ?? undefined,
    createdFiles: createdFiles.length > 0 ? createdFiles : undefined,
    tools: msg.toolCalls?.map((tc, idx) => ({
      id: `${tc.toolName}-${idx}`,
      toolName: tc.toolName,
      status: 'done',
    })),
    isStreaming: false,
  };
}

export const ChatPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { conversationId: urlConversationId } = useSearch({ from: '/chat' });

  const [messages, setMessages] = useState<UiChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | undefined>(
    urlConversationId
  );
  const [conversationTitle, setConversationTitle] = useState<string | undefined>(
    undefined
  );
  const [isLoadingConversation, setIsLoadingConversation] = useState(false);

  const [input, setInput] = useState('');
  const [enableWebSearch, setEnableWebSearch] = useState(true);
  const [models, setModels] = useState<ChatModelOption[]>(
    () => cachedModels ?? DEFAULT_MODELS
  );
  const [selectedModel, setSelectedModel] = useState<string>(getSavedModelId);
  const [limits, setLimits] = useState<UserAiLimitsResponse | null>(null);
  const [limitBlockedError, setLimitBlockedError] = useState<{
    window: 'daily' | 'weekly';
    message: string;
    resetsAt: string;
    plan?: SubscriptionPlan;
  } | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);

  const fetchLimits = useCallback(async () => {
    try {
      const res = await aiUsageApi.getLimits();
      setLimits(res);
      setLimitBlockedError((prev) => {
        if (!prev) return null;
        if (prev.window === 'daily' && res.daily.remaining > 0) return null;
        if (prev.window === 'weekly' && res.weekly.remaining > 0) return null;
        return prev;
      });
    } catch {
      // Non-fatal: limits indicator simply stays hidden if endpoint unavailable
    }
  }, []);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load conversation when ?conversationId=... is present
  useEffect(() => {
    if (!urlConversationId) {
      if (!isStreaming) {
        setConversationId(undefined);
        setConversationTitle(undefined);
        setMessages([]);
      }
      return;
    }

    if (urlConversationId === conversationId && messages.length > 0) {
      return;
    }

    let cancelled = false;
    setIsLoadingConversation(true);
    setConversationId(urlConversationId);

    chatApi
      .getConversation(urlConversationId)
      .then((data) => {
        if (cancelled) return;
        setConversationTitle(data.conversation?.title);
        setMessages((data.messages || []).map(mapPersistedMessage));
      })
      .catch((err) => {
        if (cancelled) return;
        toast.error(extractErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingConversation(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [urlConversationId]);

  // Fetch available chat models with 5-minute cache
  useEffect(() => {
    let active = true;

    const applyModels = (fetched: ChatModelOption[]) => {
      const list = fetched.length > 0 ? fetched : DEFAULT_MODELS;
      setModels(list);
      setSelectedModel((current) => {
        const isValid = list.some((m) => m.id === current);
        const next = isValid ? current : 'auto';
        if (next !== current) {
          try {
            localStorage.setItem(CHAT_MODEL_STORAGE_KEY, next);
          } catch {
            // Ignore storage errors
          }
        }
        return next;
      });
    };

    if (cachedModels && Date.now() - cachedModelsAt < MODELS_CACHE_TTL_MS) {
      applyModels(cachedModels);
      return;
    }

    chatApi
      .listModels()
      .then((fetched) => {
        if (!active) return;
        cachedModels = fetched;
        cachedModelsAt = Date.now();
        applyModels(fetched);
      })
      .catch(() => {
        if (!active) return;
        applyModels(DEFAULT_MODELS);
      });

    return () => {
      active = false;
    };
  }, []);

  // Fetch user AI quota & model entitlements on mount
  useEffect(() => {
    fetchLimits();
  }, [fetchLimits]);

  // Fall back to 'auto' if saved model isn't allowed for current plan
  useEffect(() => {
    if (!limits?.allowedModels || limits.allowedModels.length === 0) return;
    if (!limits.allowedModels.includes(selectedModel)) {
      const fallback = limits.allowedModels.includes('auto')
        ? 'auto'
        : limits.allowedModels[0];
      setSelectedModel(fallback);
      try {
        localStorage.setItem(CHAT_MODEL_STORAGE_KEY, fallback);
      } catch {
        // Ignore storage errors
      }
    }
  }, [limits, selectedModel]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  const handleSelectModel = (modelId: string) => {
    setSelectedModel(modelId);
    try {
      localStorage.setItem(CHAT_MODEL_STORAGE_KEY, modelId);
    } catch {
      // Ignore storage errors
    }
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
    setMessages((prev) =>
      prev.map((m) =>
        m.isStreaming
          ? {
              ...m,
              isStreaming: false,
              statusText: undefined,
              tools: m.tools?.map((t) =>
                t.status === 'running' ? { ...t, status: 'done' } : t
              ),
            }
          : m
      )
    );
  };

  const handleNewChat = () => {
    if (isStreaming) {
      handleStop();
    }
    setMessages([]);
    setConversationId(undefined);
    setConversationTitle(undefined);
    if (urlConversationId) {
      navigate({ to: '/chat', search: {}, replace: true });
    }
    textareaRef.current?.focus();
  };

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || isStreaming) return;

    const userMsgId = `user-${Date.now()}`;
    const assistantMsgId = `assistant-${Date.now() + 1}`;

    const historyForApi: ChatMessage[] = [
      ...messages
        .filter((m) => m.content.trim().length > 0)
        .map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: trimmed },
    ];

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: 'user', content: trimmed },
      {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        statusText: 'Thinking...',
        isStreaming: true,
        tools: [],
        sources: [],
      },
    ]);

    if (!textOverride) {
      setInput('');
    }
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await streamChat({
        conversationId,
        messages: historyForApi,
        enableWebSearch,
        model: selectedModel,
        signal: controller.signal,
        onEvent: (event) => {
          if (event.type === 'conversation') {
            setConversationId(event.conversationId);
            setConversationTitle(event.title);
            navigate({
              to: '/chat',
              search: { conversationId: event.conversationId },
              replace: true,
            });
          }

          setMessages((prev) =>
            prev.map((msg) => {
              if (msg.id !== assistantMsgId) return msg;

              switch (event.type) {
                case 'conversation':
                  return { ...msg, resolvedModel: event.model };
                case 'heartbeat':
                  return { ...msg, statusText: event.status };
                case 'reasoning':
                  return {
                    ...msg,
                    reasoning: (msg.reasoning || '') + event.content,
                  };
                case 'tool_call': {
                  const tools = msg.tools ? [...msg.tools] : [];
                  tools.push({
                    id: `${event.toolName}-${tools.length}`,
                    toolName: event.toolName,
                    status: 'running',
                  });
                  return { ...msg, tools };
                }
                case 'tool_result': {
                  const tools = (msg.tools || []).map((t) =>
                    t.toolName === event.toolName && t.status === 'running'
                      ? { ...t, status: 'done' as const }
                      : t
                  );
                  const createdFile = extractCreatedFile(
                    event.toolName,
                    event.result
                  );
                  if (FILE_CREATION_TOOLS.has(event.toolName) && typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('searchy:files-updated'));
                  }
                  const createdFiles =
                    createdFile &&
                    !(msg.createdFiles || []).some((f) => f.id === createdFile.id)
                      ? [...(msg.createdFiles || []), createdFile]
                      : msg.createdFiles;
                  return { ...msg, tools, createdFiles };
                }
                case 'text':
                  return {
                    ...msg,
                    content: msg.content + event.content,
                  };
                case 'sources':
                  return {
                    ...msg,
                    sources: event.sources,
                  };
                case 'done':
                  fetchLimits();
                  return {
                    ...msg,
                    isStreaming: false,
                    statusText: undefined,
                    tools: msg.tools?.map((t) =>
                      t.status === 'running' ? { ...t, status: 'done' } : t
                    ),
                  };
                case 'error':
                  return {
                    ...msg,
                    isStreaming: false,
                    statusText: undefined,
                    error: event.message,
                  };
                default:
                  return msg;
              }
            })
          );
        },
      });
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        return;
      }

      if (err instanceof ApiError && err.status === 429) {
        const data = (err.data || {}) as {
          code?: string;
          window?: 'daily' | 'weekly';
          plan?: SubscriptionPlan;
          resetsAt?: string;
          message?: string;
        };
        if (data.code === 'AI_LIMIT_EXCEEDED' || err.status === 429) {
          setMessages((prev) =>
            prev.filter((m) => m.id !== userMsgId && m.id !== assistantMsgId)
          );
          if (!textOverride) {
            setInput(trimmed);
          }
          setLimitBlockedError({
            window: data.window === 'weekly' ? 'weekly' : 'daily',
            message: data.message || err.message,
            resetsAt: data.resetsAt || '',
            plan: data.plan,
          });
          fetchLimits();
          return;
        }
      }

      if (err instanceof ApiError && err.status === 403) {
        const errMsg = extractErrorMessage(err);
        setMessages((prev) =>
          prev.filter((m) => m.id !== userMsgId && m.id !== assistantMsgId)
        );
        if (!textOverride) {
          setInput(trimmed);
        }
        toast.error(errMsg);
        handleSelectModel('auto');
        fetchLimits();
        return;
      }

      const errMsg = extractErrorMessage(err);
      toast.error(errMsg);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMsgId
            ? {
                ...msg,
                isStreaming: false,
                statusText: undefined,
                error: errMsg,
              }
            : msg
        )
      );
    } finally {
      abortControllerRef.current = null;
      setIsStreaming(false);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMsgId && msg.isStreaming
            ? { ...msg, isStreaming: false, statusText: undefined }
            : msg
        )
      );
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isLimitBlocked) {
        sendMessage();
      }
    }
  };

  const handleDownloadFile = async (file: FileItem) => {
    try {
      const data = await fileApi.getDownloadUrl(file.id);
      if (data.downloadUrl) {
        window.open(data.downloadUrl, '_blank');
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const firstName = user?.name?.split(' ')[0];
  const isEmpty = messages.length === 0 && !isLoadingConversation;
  const activeModelOption =
    models.find((m) => m.id === selectedModel) ?? models[0] ?? DEFAULT_MODELS[0];

  const derivedLimitBlock = (() => {
    if (limitBlockedError) {
      const ts = limitBlockedError.resetsAt
        ? new Date(limitBlockedError.resetsAt).getTime()
        : NaN;
      if (Number.isNaN(ts) || ts > Date.now()) {
        return limitBlockedError;
      }
    }
    if (limits && limits.weekly.remaining <= 0) {
      return {
        window: 'weekly' as const,
        message: `Weekly AI limit reached (${limits.weekly.used}/${limits.weekly.limit}).`,
        resetsAt: limits.weekly.resetsAt,
        plan: limits.plan,
      };
    }
    if (limits && limits.daily.remaining <= 0) {
      return {
        window: 'daily' as const,
        message: `Daily AI limit reached (${limits.daily.used}/${limits.daily.limit}).`,
        resetsAt: limits.daily.resetsAt,
        plan: limits.plan,
      };
    }
    return null;
  })();

  const isLimitBlocked = Boolean(derivedLimitBlock);

  const limitBanner = derivedLimitBlock ? (
    <div className="mb-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs">
      <div className="flex items-start sm:items-center gap-2.5 min-w-0">
        <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5 sm:mt-0" />
        <div className="min-w-0 space-y-0.5">
          <p className="font-medium text-foreground">
            {derivedLimitBlock.window === 'weekly'
              ? 'Weekly message limit reached'
              : 'Daily message limit reached'}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {derivedLimitBlock.resetsAt
              ? derivedLimitBlock.window === 'weekly'
                ? formatWeeklyReset(derivedLimitBlock.resetsAt)
                : formatDailyReset(derivedLimitBlock.resetsAt)
              : derivedLimitBlock.message}
          </p>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        asChild
        className="h-7 px-2.5 text-[11px] shrink-0 self-start sm:self-auto"
      >
        <Link to="/settings/usage">View Usage</Link>
      </Button>
    </div>
  ) : null;

  const composer = (
    <div>
      {limitBanner}
      <Card className="rounded-2xl border bg-card shadow-sm overflow-hidden focus-within:ring-1 focus-within:ring-ring transition-shadow">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!isLimitBlocked) {
              sendMessage();
            }
          }}
          className="flex flex-col"
        >
          <textarea
            ref={textareaRef}
            rows={isEmpty ? 2 : 1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isLimitBlocked
                ? 'AI limit reached — check reset time above'
                : 'How can I help you today?'
            }
            disabled={isStreaming}
            className="w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none max-h-40 min-h-[44px] disabled:opacity-60"
          />

          <div className="flex items-center justify-between gap-2 px-3 pb-2.5 pt-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Model Selector */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isStreaming}
                    className="h-7 px-2.5 rounded-full border bg-muted/30 hover:bg-muted/50 text-[11px] font-medium text-foreground gap-1.5"
                  >
                    <Cpu className="h-3 w-3 text-muted-foreground" />
                    <span className="max-w-[140px] truncate">
                      {activeModelOption.label}
                    </span>
                    <ChevronDown className="h-3 w-3 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-72">
                  <DropdownMenuLabel className="text-[11px] text-muted-foreground font-medium flex items-center justify-between">
                    <span>Select Model</span>
                    {limits && (
                      <Badge
                        variant="outline"
                        className={cn(
                          'text-[9px] px-1.5 py-0 h-4 uppercase font-semibold',
                          getPlanBadgeClass(limits.plan)
                        )}
                      >
                        {limits.planLabel}
                      </Badge>
                    )}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {models.map((modelOption) => {
                    const isSelected = modelOption.id === selectedModel;
                    const isAllowed =
                      !limits?.allowedModels ||
                      limits.allowedModels.includes(modelOption.id);
                    return (
                      <DropdownMenuItem
                        key={modelOption.id}
                        disabled={!isAllowed}
                        onClick={() => {
                          if (isAllowed) {
                            handleSelectModel(modelOption.id);
                          }
                        }}
                        className={cn(
                          'flex items-start justify-between gap-2 py-2 px-2.5',
                          isAllowed
                            ? 'cursor-pointer'
                            : 'cursor-not-allowed opacity-60'
                        )}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-medium text-foreground truncate">
                              {modelOption.label}
                            </span>
                            <Badge
                              variant="outline"
                              className="text-[9px] px-1.5 py-0 h-4 uppercase font-semibold tracking-wider shrink-0"
                            >
                              {modelOption.provider}
                            </Badge>
                            {!isAllowed && (
                              <Badge
                                variant="secondary"
                                className="text-[9px] px-1.5 py-0 h-4 uppercase font-semibold gap-0.5 shrink-0"
                              >
                                <Lock className="h-2.5 w-2.5" />
                                <span>Pro</span>
                              </Badge>
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground leading-snug">
                            {isAllowed
                              ? modelOption.description
                              : 'Requires a Pro or Team plan'}
                          </p>
                        </div>
                        {isSelected && isAllowed && (
                          <Check className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                        )}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>

              <div className="inline-flex items-center gap-2 rounded-full border bg-muted/30 px-2.5 py-1">
                <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                <Label
                  htmlFor="toggle-web-search"
                  className="text-[11px] font-medium text-muted-foreground cursor-pointer select-none"
                >
                  Web search
                </Label>
                <Switch
                  id="toggle-web-search"
                  checked={enableWebSearch}
                  onCheckedChange={setEnableWebSearch}
                  disabled={isStreaming}
                  className="scale-90"
                />
              </div>

              {!isEmpty && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleNewChat}
                  className="h-7 px-2.5 rounded-full text-[11px] text-muted-foreground hover:text-foreground gap-1.5"
                  title="New chat"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>New chat</span>
                </Button>
              )}
            </div>

            {isStreaming ? (
              <Button
                type="button"
                variant="destructive"
                size="icon"
                onClick={handleStop}
                className="h-8 w-8 rounded-full shrink-0"
                title="Stop generating"
                aria-label="Stop generating"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </Button>
            ) : (
              <Button
                type="submit"
                size="icon"
                disabled={!input.trim() || isLimitBlocked}
                className="h-8 w-8 rounded-full shrink-0"
                title={isLimitBlocked ? 'AI limit reached' : 'Send message'}
                aria-label="Send message"
              >
                <ArrowUp className="h-4 w-4" />
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  );

  return (
    <div className="w-full flex-1 min-h-0 flex flex-col">
      {/* Chat Header */}
      <header className="h-12 border-b px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 bg-background">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="h-4 w-4 text-primary shrink-0" />
          <h1
            className="text-sm font-medium text-foreground truncate"
            title={conversationTitle || 'New chat'}
          >
            {conversationTitle || 'New chat'}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {limits && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 px-2.5 text-xs gap-2 text-muted-foreground hover:text-foreground"
                  title="View daily & weekly AI limits"
                  aria-label="View AI usage limits"
                >
                  <Gauge className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden xs:inline font-medium text-foreground">
                    {limits.planLabel}
                  </span>
                  <span className="hidden sm:flex items-center gap-1.5 text-[11px] tabular-nums">
                    <span className="h-1.5 w-10 rounded-full bg-muted overflow-hidden inline-block">
                      <span
                        className={cn(
                          'block h-full rounded-full',
                          getBarColorClass(limits.daily.percentage)
                        )}
                        style={{
                          width: `${Math.min(100, Math.max(0, limits.daily.percentage))}%`,
                        }}
                      />
                    </span>
                    <span>
                      {limits.daily.used}/{limits.daily.limit}
                    </span>
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    Usage & Limits
                  </span>
                  <Badge
                    variant="outline"
                    className={cn(
                      'text-[9px] px-1.5 py-0 h-4 uppercase font-semibold',
                      getPlanBadgeClass(limits.plan)
                    )}
                  >
                    {limits.planLabel} Plan
                  </Badge>
                </div>

                <AiUsageLimitsMeters limits={limits} compact />

                <div className="pt-1 border-t flex items-center justify-between">
                  <span className="text-[11px] text-muted-foreground">
                    {limits.allowedModels.length} models unlocked
                  </span>
                  <Link
                    to="/settings/usage"
                    className="text-[11px] font-medium text-primary hover:underline"
                  >
                    Full dashboard
                  </Link>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {!isEmpty && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleNewChat}
              className="h-8 px-2.5 text-xs gap-1.5 text-muted-foreground hover:text-foreground"
              title="New chat"
              aria-label="New chat"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New chat</span>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            asChild
            className="h-8 px-2.5 text-xs gap-1.5 text-muted-foreground hover:text-foreground"
            title="Recent chats"
            aria-label="Recent chats"
          >
            <Link to="/chat/history">
              <History className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">History</span>
            </Link>
          </Button>
        </div>
      </header>

      {isLoadingConversation ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : isEmpty ? (
        /* Claude-style Centered Empty State */
        <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center px-4 sm:px-6 pb-10">
          <div className="w-full max-w-2xl mx-auto space-y-6">
            <div className="flex flex-col items-center text-center space-y-2.5">
              <div className="h-10 w-10 rounded-full border bg-card flex items-center justify-center shadow-xs">
                <Sparkles className="h-5 w-5 text-primary" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                {getGreeting()}
                {firstName ? `, ${firstName}` : ''}
              </h1>
              <p className="text-xs text-muted-foreground">
                Search your files, explore folders, or ask anything with web search.
              </p>
            </div>

            {composer}

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <Button
                  key={prompt.label}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isLimitBlocked}
                  onClick={() => sendMessage(prompt.label)}
                  className="rounded-full h-8 px-3 text-xs font-normal gap-1.5 bg-card/60 hover:bg-muted/50"
                >
                  {prompt.icon}
                  <span>{prompt.label}</span>
                </Button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Active Conversation Layout - full width scroll container so scrollbar sits on viewport edge */
        <>
          <div className="flex-1 overflow-y-auto w-full">
            <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 py-6 space-y-6">
              {messages.map((msg) => (
                <ChatMessageBubble
                  key={msg.id}
                  message={msg}
                  onPreviewFile={setPreviewFile}
                  onDownloadFile={handleDownloadFile}
                />
              ))}
              <div ref={messagesEndRef} />
            </div>
          </div>

          <div className="w-full shrink-0 pt-2 pb-4 bg-background">
            <div className="w-full max-w-2xl mx-auto px-4 sm:px-6">
              {composer}
            </div>
          </div>
        </>
      )}

      <FilePreviewDialog
        file={previewFile}
        open={Boolean(previewFile)}
        onOpenChange={(open) => !open && setPreviewFile(null)}
      />
    </div>
  );
};
