import type { ChatMessage, ChatStreamEvent } from '@/types';
import { ApiError, notifyAuthExpired } from './fetcher';
import { getStoredToken } from './token';

function buildChatUrl(): string {
  const rawBase =
    import.meta.env.VITE_API_BASE_URL ??
    import.meta.env.VITE_API_URL ??
    '/api';
  const baseURL = rawBase.replace(/\/$/, '');

  if (baseURL.startsWith('http://') || baseURL.startsWith('https://')) {
    return `${baseURL}/api/chat`;
  }
  return '/api/chat';
}

export interface StreamChatOptions {
  conversationId?: string;
  messages: ChatMessage[];
  enableWebSearch?: boolean;
  model?: string;
  signal?: AbortSignal;
  onEvent: (event: ChatStreamEvent) => void;
}

export async function streamChat({
  conversationId,
  messages,
  enableWebSearch = true,
  model = 'auto',
  signal,
  onEvent,
}: StreamChatOptions): Promise<void> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token && token !== 'cookie-session') {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(buildChatUrl(), {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({
      ...(conversationId ? { conversationId } : {}),
      messages,
      enableWebSearch,
      model,
    }),
    signal,
  });

  if (res.status === 401) {
    const errData = await res.json().catch(() => ({}));
    notifyAuthExpired(errData?.message);
    throw new ApiError(errData?.message || 'Unauthorized', 401, errData);
  }

  if (!res.ok || !res.body) {
    const err = await res.json().catch(() => ({ message: 'Chat request failed' }));
    throw new ApiError(err.message || 'Chat request failed', res.status, err);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const processFrame = (frame: string) => {
    const lines = frame.split('\n');
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith('data: ')) continue;
      const json = line.slice(6);
      if (!json) continue;
      const event = JSON.parse(json) as ChatStreamEvent;
      onEvent(event);
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    const frames = buffer.split('\n\n');
    buffer = frames.pop() ?? '';

    for (const frame of frames) {
      if (frame.trim()) {
        processFrame(frame);
      }
    }
  }

  if (buffer.trim()) {
    processFrame(buffer);
  }
}
