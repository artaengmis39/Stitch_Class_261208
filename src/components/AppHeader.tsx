import type { UserProfile, ViewName } from '../types';
import { BrandMark } from './BrandMark';

interface AppHeaderProps {
  activeView: 'chatbot' | 'account';
  user: UserProfile | null;
  onNavigate: (view: ViewName) => void;
  onLogout: () => void;
}

export function AppHeader({ activeView, user, onNavigate, onLogout }: AppHeaderProps) {
  const activeCls =
    'inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-lg bg-light-surface-variant text-light-primary font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer';
  const idleCls =
    'inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface font-label text-label-lg transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer';

  return (
    <header className="w-full border-b border-light-outline-variant/60 bg-light-surface-container-lowest sticky top-0 z-20">
      <div className="max-w-5xl mx-auto px-page-margin py-gutter-md flex items-center justify-between gap-gutter-md">
        <BrandMark onClick={() => onNavigate('landing')} />

        <nav className="flex items-center gap-gutter-sm" aria-label="서비스 메뉴">
          <button
            type="button"
            onClick={() => onNavigate('chatbot')}
            aria-current={activeView === 'chatbot' ? 'page' : undefined}
            className={activeView === 'chatbot' ? activeCls : idleCls}
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              chat
            </span>
            <span>학습 상담</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('account')}
            aria-current={activeView === 'account' ? 'page' : undefined}
            className={activeView === 'account' ? activeCls : idleCls}
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              manage_accounts
            </span>
            <span>계정 관리</span>
          </button>

          {user && (
            <button
              type="button"
              onClick={onLogout}
              className="hidden sm:inline-flex items-center gap-gutter-xs px-3 py-2 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>로그아웃</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
