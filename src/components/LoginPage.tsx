import { type FormEvent, useEffect, useState } from 'react';
import { signInWithEmail, signInWithGoogle } from '../lib/firebaseAuth';
import type { UserProfile, ViewName } from '../types';
import { BrandMark } from './BrandMark';
import { GoogleMark } from './GoogleMark';

interface LoginPageProps {
  prefillEmail?: string;
  notice?: string | null;
  externalError?: string | null;
  onNavigate: (view: ViewName) => void;
  onLoginSuccess: (user: UserProfile) => void;
}

export function LoginPage({
  prefillEmail = '',
  notice = null,
  externalError = null,
  onNavigate,
  onLoginSuccess,
}: LoginPageProps) {
  const [email, setEmail] = useState(prefillEmail);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(externalError);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (prefillEmail) {
      setEmail(prefillEmail);
    }
  }, [prefillEmail]);

  useEffect(() => {
    if (externalError) {
      setError(externalError);
    }
  }, [externalError]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await signInWithEmail({ email: email.trim(), password });
      onLoginSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : '로그인에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const user = await signInWithGoogle();
      if (user) {
        onLoginSuccess(user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google 로그인에 실패했습니다.');
      setGoogleLoading(false);
    }
  };

  const busy = submitting || googleLoading;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-page-margin py-section bg-light-surface">
      <div className="w-full max-w-md flex flex-col gap-gutter-lg">
        {/* Brand Mark */}
        <div className="flex flex-col items-center gap-gutter-sm text-center">
          <BrandMark size="lg" onClick={() => onNavigate('landing')} />
          <p className="font-body text-body-md text-light-on-surface-variant">
            로그인하고 나만의 학습 상담을 이어가세요
          </p>
        </div>

        {/* Auth Card */}
        <main className="bg-light-surface-container-lowest border border-light-outline-variant/70 rounded-xl p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-md text-light-on-surface">로그인</h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              가입하신 이메일 아이디 또는 Google 계정으로 로그인해 주세요.
            </p>
          </header>

          {notice && (
            <div
              role="status"
              className="rounded-lg bg-light-surface-variant border border-light-primary/30 px-gutter-md py-2.5 flex items-center gap-gutter-sm"
            >
              <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                check_circle
              </span>
              <span className="font-body text-body-sm text-light-primary">{notice}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg bg-light-error-container border border-light-error/30 px-gutter-md py-2.5 flex items-center gap-gutter-sm"
            >
              <span className="material-symbols-outlined text-title-md text-light-error" aria-hidden="true">
                error
              </span>
              <span className="font-body text-body-sm text-light-on-error-container">{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary disabled:opacity-60 cursor-pointer"
          >
            <GoogleMark />
            <span>{googleLoading ? 'Google 연결 중...' : 'Google 계정으로 로그인'}</span>
          </button>

          <div className="flex items-center gap-gutter-sm">
            <div className="flex-1 h-px bg-light-outline-variant/60" />
            <span className="font-label text-label-sm text-light-on-surface-variant">또는</span>
            <div className="flex-1 h-px bg-light-outline-variant/60" />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            {/* User ID (Email) */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">이메일 아이디</span>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-title-md text-light-on-surface-variant absolute left-3.5 pointer-events-none"
                >
                  mail
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="learner@example.kr"
                  inputMode="email"
                  autoComplete="email"
                  className="w-full pl-11 pr-gutter-md py-3 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 transition-colors duration-state-change focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                />
              </div>
            </label>

            {/* Password */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">비밀번호</span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="비밀번호 입력"
                autoComplete="current-password"
                className="w-full px-gutter-md py-3 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 transition-colors duration-state-change focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full mt-gutter-xs inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary disabled:opacity-60 cursor-pointer"
            >
              <span>{submitting ? '로그인 중...' : '이메일로 로그인'}</span>
            </button>
          </form>

          <footer className="pt-gutter-md border-t border-light-outline-variant/60 flex items-center justify-between gap-gutter-xs">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
            >
              메인으로
            </button>
            <div className="flex items-center gap-gutter-xs">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                계정이 없으신가요?
              </span>
              <button
                type="button"
                onClick={() => onNavigate('signup')}
                className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
              >
                회원가입
              </button>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
