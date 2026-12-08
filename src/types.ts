export type ViewName = 'landing' | 'login' | 'signup' | 'chatbot' | 'account';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  provider?: 'password' | 'google.com';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
