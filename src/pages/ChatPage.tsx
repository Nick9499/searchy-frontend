import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { streamChat } from '@/lib/streamChat';
import { extractErrorMessage } from '@/lib/api';
import type { ChatMessage } from '@/types';
import {
  ChatMessageBubble,
  type UiChatMessage,
} from '@/components/chat/ChatMessageBubble';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Sparkles,
  ArrowUp,
  Square,
  Globe,
  RotateCcw,
  FileSearch,
  FolderOpen,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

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

export const ChatPage: React.FC = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<UiChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [enableWebSearch, setEnableWebSearch] = useState(true);
  const [isStreaming, setIsStreaming] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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

  const handleClear = () => {
    if (isStreaming) {
      handleStop();
    }
    setMessages([]);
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
        messages: historyForApi,
        enableWebSearch,
        signal: controller.signal,
        onEvent: (event) => {
          setMessages((prev) =>
            prev.map((msg) => {
              if (msg.id !== assistantMsgId) return msg;

              switch (event.type) {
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
                  return { ...msg, tools };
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
      sendMessage();
    }
  };

  const firstName = user?.name?.split(' ')[0];
  const isEmpty = messages.length === 0;

  const composer = (
    <Card className="rounded-2xl border bg-card shadow-sm overflow-hidden focus-within:ring-1 focus-within:ring-ring transition-shadow">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex flex-col"
      >
        <textarea
          ref={textareaRef}
          rows={isEmpty ? 2 : 1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="How can I help you today?"
          disabled={isStreaming}
          className="w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none max-h-40 min-h-[44px] disabled:opacity-60"
        />

        <div className="flex items-center justify-between gap-2 px-3 pb-2.5 pt-1">
          <div className="flex items-center gap-2">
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
                onClick={handleClear}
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
              disabled={!input.trim()}
              className="h-8 w-8 rounded-full shrink-0"
              title="Send message"
              aria-label="Send message"
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
          )}
        </div>
      </form>
    </Card>
  );

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col h-[calc(100vh-5.5rem)]">
      {isEmpty ? (
        /* Claude-style Centered Empty State */
        <div className="flex-1 flex flex-col items-center justify-center px-2 pb-10">
          <div className="w-full space-y-6">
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
        /* Active Conversation Layout */
        <>
          <div className="flex-1 overflow-y-auto py-4 space-y-6 pr-1">
            {messages.map((msg) => (
              <ChatMessageBubble key={msg.id} message={msg} />
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div className="pt-2 pb-1 shrink-0">{composer}</div>
        </>
      )}
    </div>
  );
};
