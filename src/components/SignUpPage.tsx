import { type FormEvent, useEffect, useState } from 'react';
import { signInWithGoogle, signUpWithEmail } from '../lib/firebaseAuth';
import type { UserProfile, ViewName } from '../types';
import { BrandMark } from './BrandMark';
import { GoogleMark } from './GoogleMark';

interface SignUpPageProps {
  externalError?: string | null;
  onNavigate: (view: ViewName) => void;
  onAuthSuccess: (user: UserProfile) => void;
}

export function SignUpPage({ externalError = null, onNavigate, onAuthSuccess }: SignUpPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState<string | null>(externalError);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (externalError) {
      setError(externalError);
    }
  }, [externalError]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('이름(닉네임)을 입력해 주세요.');
      return;
    }
    if (password.length < 8) {
      setError('비밀번호는 8자 이상으로 설정해 주세요.');
      return;
    }
    if (password !== passwordConfirm) {
      setError('비밀번호 확인이 일치하지 않습니다.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await signUpWithEmail({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      onAuthSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : '회원가입에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const user = await signInWithGoogle();
      if (user) {
        onAuthSuccess(user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google 계정 가입에 실패했습니다.');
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
            간단한 정보만 입력하면 바로 학습 상담을 시작할 수 있어요
          </p>
        </div>

        {/* Sign Up Card */}
        <main className="bg-light-surface-container-lowest border border-light-outline-variant/70 rounded-xl p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-md text-light-on-surface">회원가입</h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Google 계정으로 바로 시작하거나 이메일 아이디를 등록해 주세요.
            </p>
          </header>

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
            onClick={handleGoogleSignUp}
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary disabled:opacity-60 cursor-pointer"
          >
            <GoogleMark />
            <span>{googleLoading ? 'Google 연결 중...' : 'Google 계정으로 회원가입'}</span>
          </button>

          <div className="flex items-center gap-gutter-sm">
            <div className="flex-1 h-px bg-light-outline-variant/60" />
            <span className="font-label text-label-sm text-light-on-surface-variant">또는</span>
            <div className="flex-1 h-px bg-light-outline-variant/60" />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            {/* Name */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">이름 (닉네임)</span>
              <input
                type="text"
                required
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="김서연"
                className="w-full px-gutter-md py-3 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 transition-colors duration-state-change focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </label>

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
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8자 이상 입력"
                autoComplete="new-password"
                className="w-full px-gutter-md py-3 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 transition-colors duration-state-change focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </label>

            {/* Password Confirmation */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">비밀번호 확인</span>
              <input
                type="password"
                required
                minLength={8}
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                placeholder="비밀번호를 한 번 더 입력"
                autoComplete="new-password"
                className="w-full px-gutter-md py-3 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 transition-colors duration-state-change focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full mt-gutter-xs inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary disabled:opacity-60 cursor-pointer"
            >
              <span>{submitting ? '가입 처리 중...' : '이메일로 회원가입'}</span>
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
                이미 계정이 있으신가요?
              </span>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
              >
                로그인
              </button>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
