import { type FormEvent, useEffect, useRef, useState } from 'react';
import { sendChatQuestion } from '../lib/api';
import {
  loadFirestoreMessages,
  resetFirestoreMessages,
  saveFirestoreMessagePair,
} from '../lib/firebaseAuth';
import type { ChatMessage, UserProfile, ViewName } from '../types';
import { AppHeader } from './AppHeader';
import { MessageContent } from './MessageContent';
import { ResilientImage } from './ResilientImage';

export const MENTOR_AVATAR_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrBsjN6jLlvzMDSThbgtYSd3Qm3Culx_vC0mWAMMVr6Mxb5-KX8BOK96OsOQ8Jl__ay0xD7jUTE2zJJH5cqcedorMcZB7qLWxLdbWciD5kxjInI4SN0h96vqDNFYrItcNktOrWi23FLWnzgFkjp5Dh1L3mImGYFNao62JG3X6g4o66HWifmVc1AJaeoSJpRE-f6OezFeI4sRHck-2LnzwXI3lDEyWLF_IIchOQ_RFZ1-yg';

const QUICK_PROMPTS = [
  {
    label: '4주 자격증 루틴 짜기',
    prompt: '자격증 시험까지 4주 남았는데 주간 학습 루틴을 짜고 싶어요.',
  },
  {
    label: '전공·어학 병행 시간표',
    prompt: '전공 시험과 영어 공부를 하루에 어떻게 병행하면 좋을까요?',
  },
  {
    label: '퇴근 후 90분 공부법',
    prompt: '퇴근 후 1시간 반만 공부해도 효과가 있을까요?',
  },
];

const INITIAL_WELCOME_TEXT =
  '현재 준비 중인 시험이나 학습 목표, 그리고 하루에 확보할 수 있는 공부 시간을 알려주세요. 상황에 맞춘 현실적인 학습 계획을 함께 세워드릴게요.';

interface ChatbotPageProps {
  authReady: boolean;
  user: UserProfile | null;
  onNavigate: (view: ViewName) => void;
  onLogout: () => void;
}

function getNowHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function createInitialGuestMessages(): ChatMessage[] {
  return [
    {
      id: 'msg-welcome',
      role: 'assistant',
      content: INITIAL_WELCOME_TEXT,
      timestamp: getNowHHMM(),
    },
  ];
}

export function ChatbotPage({ authReady, user, onNavigate, onLogout }: ChatbotPageProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [inputValue, setInputValue] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const displayName = user?.name || '김서연';
  const uid = user?.id;

  useEffect(() => {
    if (!authReady) return;
    let active = true;
    setLoadingHistory(true);
    setError(null);

    if (!uid) {
      setMessages(createInitialGuestMessages());
      setLoadingHistory(false);
      return;
    }

    loadFirestoreMessages(uid)
      .then((loaded) => {
        if (active) setMessages(loaded);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : '대화 내역을 불러오지 못했습니다.');
        }
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, uid]);

  useEffect(() => {
    if (!loadingHistory) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, sending, loadingHistory]);

  const handleFillPrompt = (prompt: string) => {
    setInputValue(prompt);
    inputRef.current?.focus();
  };

  const handleReset = async () => {
    setError(null);
    if (!uid) {
      setMessages(createInitialGuestMessages());
      return;
    }
    try {
      const fresh = await resetFirestoreMessages(uid);
      setMessages(fresh);
    } catch (err) {
      setError(err instanceof Error ? err.message : '대화 초기화에 실패했습니다.');
    }
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const text = inputValue.trim();
    if (!text || sending) return;

    setError(null);
    const userTime = getNowHHMM();
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: userTime,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setSending(true);

    try {
      const answer = await sendChatQuestion(text);
      const assistantTime = getNowHHMM();

      if (uid) {
        const saved = await saveFirestoreMessagePair(uid, text, userTime, answer, assistantTime);
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== userMsg.id),
          saved.userMessage,
          saved.assistantMessage,
        ]);
      } else {
        const assistantMsg: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: answer,
          timestamp: assistantTime,
        };
        setMessages((prev) => [...prev, assistantMsg]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : '서버와 통신 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <AppHeader activeView="chatbot" user={user} onNavigate={onNavigate} onLogout={onLogout} />

      <main className="flex-1 flex flex-col max-w-3xl w-full mx-auto px-page-margin py-gutter-lg gap-gutter-lg">
        {/* Pinned Welcome Guide Card */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <ResilientImage
                src={MENTOR_AVATAR_URL}
                alt="배움터 톡 상담 멘토 아바타"
                className="w-12 h-12 rounded-full object-cover border border-light-outline-variant/60 shrink-0"
                fallbackVariant="avatar"
              />
              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-title text-title-lg text-light-on-surface">
                  안녕하세요, {displayName}님. 오늘 어떤 공부 고민이 있으신가요?
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  목표 시험, 공부 시간 배분, 집중력 유지 방법 등 편하게 질문해 보세요.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReset}
              disabled={sending}
              className="px-3 py-1.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
            >
              새 상담
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleFillPrompt(item.prompt)}
                className="px-3.5 py-2 rounded-full bg-light-surface-container-low hover:bg-light-surface-variant text-light-on-surface border border-light-outline-variant/70 font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Conversation Thread */}
        <section id="chat-messages" aria-label="대화 내역" className="flex-1 flex flex-col gap-gutter-md">
          {loadingHistory ? (
            <div className="py-8 text-center font-body text-body-md text-light-on-surface-variant">
              대화 내역을 불러오는 중입니다...
            </div>
          ) : (
            messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div
                    key={msg.id}
                    className="flex items-start justify-end gap-gutter-sm self-end max-w-xl"
                  >
                    <div className="flex flex-col items-end gap-gutter-xs">
                      <div className="flex items-center gap-gutter-sm">
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {msg.timestamp}
                        </span>
                        <span className="font-label text-label-md text-light-on-surface">나</span>
                      </div>
                      <div className="bg-light-primary text-light-on-primary rounded-xl rounded-tr-sm px-gutter-md py-3.5 shadow-sm">
                        <MessageContent content={msg.content} isUser />
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex items-start gap-gutter-sm max-w-2xl">
                  <ResilientImage
                    src={MENTOR_AVATAR_URL}
                    alt=""
                    className="w-9 h-9 rounded-full object-cover border border-light-outline-variant/60 shrink-0 mt-1"
                    fallbackVariant="avatar"
                  />
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="font-label text-label-md text-light-on-surface">
                        배움터 멘토
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {msg.timestamp}
                      </span>
                    </div>
                    <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-xl rounded-tl-sm px-gutter-md py-4 shadow-sm">
                      <MessageContent content={msg.content} isUser={false} />
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-start gap-gutter-sm max-w-2xl" aria-live="polite">
              <ResilientImage
                src={MENTOR_AVATAR_URL}
                alt=""
                className="w-9 h-9 rounded-full object-cover border border-light-outline-variant/60 shrink-0 mt-1"
                fallbackVariant="avatar"
              />
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-sm">
                  <span className="font-label text-label-md text-light-on-surface">배움터 멘토</span>
                </div>
                <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-xl rounded-tl-sm px-gutter-md py-3.5 shadow-sm">
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    답변을 생성하고 있어요...
                  </p>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-light-error-container border border-light-error/30 px-gutter-md py-3 flex items-center gap-gutter-sm"
            >
              <span className="material-symbols-outlined text-title-md text-light-error" aria-hidden="true">
                error
              </span>
              <span className="font-body text-body-sm text-light-on-error-container">{error}</span>
            </div>
          )}

          <div ref={endRef} />
        </section>

        {/* Bottom Input Bar */}
        <section className="sticky bottom-0 pt-gutter-sm pb-gutter-xs bg-light-surface">
          <form
            id="chat-form"
            onSubmit={handleSend}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-sm shadow-sm flex items-center gap-gutter-sm"
          >
            <label htmlFor="chat-input" className="sr-only">
              학습 상담 질문 입력
            </label>
            <input
              ref={inputRef}
              id="chat-input"
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={sending}
              placeholder="공부 방법, 시간표, 시험 대비 고민을 입력해 주세요..."
              className="flex-1 px-gutter-md py-2.5 bg-transparent border-0 text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 focus:ring-0 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !inputValue.trim()}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>전송</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                send
              </span>
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
