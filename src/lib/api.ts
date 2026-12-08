import type { ChatMessage } from '../types';

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || '요청을 처리하는 중 오류가 발생했습니다.');
  }
  return data;
}

export async function fetchChatHistory(): Promise<ChatMessage[]> {
  const res = await request<{ messages: ChatMessage[] }>('/api/chat/history');
  return res.messages;
}

export async function resetChatHistory(): Promise<ChatMessage[]> {
  const res = await request<{ messages: ChatMessage[] }>('/api/chat/reset', {
    method: 'POST',
  });
  return res.messages;
}

export async function sendChatMessage(payload: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  userName?: string;
}): Promise<{
  reply: string;
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
}> {
  return request('/api/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
