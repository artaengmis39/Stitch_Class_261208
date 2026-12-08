import { type FormEvent, useEffect, useState } from 'react';
import { deleteFirebaseAccount, updateFirebaseAccount } from '../lib/firebaseAuth';
import type { UserProfile, ViewName } from '../types';
import { AppHeader } from './AppHeader';

interface AccountManagementPageProps {
  user: UserProfile | null;
  onNavigate: (view: ViewName) => void;
  onUserUpdated: (user: UserProfile) => void;
  onAccountDeleted: () => void;
  onLogout: () => void;
}

export function AccountManagementPage({
  user,
  onNavigate,
  onUserUpdated,
  onAccountDeleted,
  onLogout,
}: AccountManagementPageProps) {
  const [name, setName] = useState(user?.name || '김서연');
  const [email, setEmail] = useState(user?.email || 'seoyeon.kim@example.kr');
  const [newPassword, setNewPassword] = useState('');
  const [savedBanner, setSavedBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  const isGoogleUser = user?.provider === 'google.com';

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedBanner(false);

    if (!user) {
      setError('계정 정보를 저장하려면 먼저 로그인해 주세요.');
      return;
    }

    if (!name.trim()) {
      setError('이름(닉네임)을 입력해 주세요.');
      return;
    }

    if (!isGoogleUser && newPassword && newPassword.length < 8) {
      setError('새 비밀번호는 8자 이상으로 입력해 주세요.');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateFirebaseAccount({
        name: name.trim(),
        email: email.trim(),
        newPassword: !isGoogleUser && newPassword ? newPassword : undefined,
      });
      onUserUpdated(updated);
      setNewPassword('');
      setSavedBanner(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : '계정 정보 저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    setError(null);
    if (!user) {
      setShowDeleteModal(false);
      onNavigate('landing');
      return;
    }

    setDeleting(true);
    try {
      await deleteFirebaseAccount();
      setShowDeleteModal(false);
      onAccountDeleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : '계정 삭제에 실패했습니다.');
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <AppHeader activeView="account" user={user} onNavigate={onNavigate} onLogout={onLogout} />

      <main className="flex-1 max-w-2xl w-full mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            계정 관리
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            회원가입 시 등록한 계정 정보를 확인·수정하거나 계정을 삭제할 수 있습니다.
          </p>
        </div>

        {!user && (
          <div className="rounded-xl bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-md text-light-on-surface-variant">
              현재 체험 모드로 보고 계십니다. 개인 정보 수정 및 저장을 위해 로그인해 주세요.
            </span>
            <div className="flex items-center gap-gutter-sm shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="px-3.5 py-1.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors duration-state-change whitespace-nowrap cursor-pointer"
              >
                로그인
              </button>
              <button
                type="button"
                onClick={() => onNavigate('signup')}
                className="px-3.5 py-1.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap cursor-pointer"
              >
                회원가입
              </button>
            </div>
          </div>
        )}

        {savedBanner && (
          <div
            role="status"
            className="rounded-xl bg-light-surface-variant border border-light-primary/30 px-gutter-md py-3 flex items-center gap-gutter-sm"
          >
            <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
              check_circle
            </span>
            <span className="font-body text-body-md text-light-primary">
              변경사항이 저장되었습니다.
            </span>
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
            <span className="font-body text-body-md text-light-on-error-container">{error}</span>
          </div>
        )}

        {/* Account Info Card */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant/70 rounded-xl p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-xs">
            <h2 className="font-title text-title-lg text-light-on-surface">기본 정보</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              상담 화면과 로그인에 사용되는 정보입니다.
              {isGoogleUser ? ' (Google 계정으로 연동됨)' : ''}
            </p>
          </header>

          <form onSubmit={handleSave} className="flex flex-col gap-gutter-md">
            {/* Name */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">이름 (닉네임)</span>
              <input
                type="text"
                required
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-gutter-md py-3 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md transition-colors duration-state-change focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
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
                  readOnly={isGoogleUser}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  inputMode="email"
                  className={`w-full pl-11 pr-gutter-md py-3 rounded-lg border border-light-outline-variant font-body text-body-md transition-colors duration-state-change focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none ${
                    isGoogleUser
                      ? 'bg-light-surface-container-low text-light-on-surface-variant'
                      : 'bg-light-surface-container-lowest text-light-on-surface'
                  }`}
                />
              </div>
            </label>

            {/* Password Change */}
            {!isGoogleUser && (
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  새 비밀번호 (변경 시에만 입력)
                </span>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="변경할 비밀번호 8자 이상 입력"
                  autoComplete="new-password"
                  className="w-full px-gutter-md py-3 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 transition-colors duration-state-change focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                />
              </label>
            )}

            <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-md border-t border-light-outline-variant/60">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{saving ? '저장 중...' : '변경사항 저장'}</span>
              </button>
            </footer>
          </form>
        </section>

        {/* Danger Zone: Delete Account */}
        <section className="bg-light-surface-container-lowest border border-light-error/40 rounded-xl p-gutter-xl flex flex-col gap-gutter-md">
          <header className="flex items-start gap-gutter-sm">
            <span
              className="material-symbols-outlined text-title-lg text-light-error mt-0.5 shrink-0"
              aria-hidden="true"
            >
              warning
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-title text-title-lg text-light-error">계정 삭제</h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                계정을 삭제하면 저장된 학습 상담 내역과 개인 정보가 모두 삭제되며 복구할 수 없습니다.
              </p>
            </div>
          </header>

          <footer className="flex items-center justify-end pt-gutter-sm border-t border-light-error/20">
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-lg bg-light-error text-light-on-error font-label text-label-lg transition-colors duration-state-change ease-state-change hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-error whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>계정 삭제</span>
            </button>
          </footer>
        </section>
      </main>

      {/* Confirmation Dialog for Account Deletion */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-page-margin bg-light-on-surface/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-alert-01-title"
          aria-describedby="modal-alert-01-body"
        >
          <div className="rounded-xl bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant p-gutter-xl max-w-md w-full shadow-lg">
            <header className="flex items-center gap-gutter-sm mb-gutter-sm">
              <span className="material-symbols-outlined text-title-lg text-light-error" aria-hidden="true">
                warning
              </span>
              <h2 id="modal-alert-01-title" className="font-title text-title-lg text-light-on-surface">
                정말 계정을 삭제하시겠어요?
              </h2>
            </header>

            <div id="modal-alert-01-body" className="mb-gutter-lg">
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                계정을 삭제하면 모든 학습 상담 대화와 회원 정보가 즉시 영구 삭제되며 다시 복구할 수 없습니다.
              </p>
            </div>

            <footer className="flex items-center justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
                className="px-gutter-md py-2.5 rounded-lg bg-light-surface-container-low text-light-on-surface font-label text-label-lg hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap cursor-pointer"
              >
                <span>취소</span>
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="inline-flex items-center justify-center px-gutter-md py-2.5 rounded-lg bg-light-error text-light-on-error font-label text-label-lg hover:opacity-90 transition-opacity duration-state-change disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                <span>{deleting ? '삭제 중...' : '영구 삭제'}</span>
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
