import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || '알 수 없는 오류가 발생했습니다.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught application error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-light-surface px-page-margin py-section">
          <div className="max-w-md w-full bg-light-surface-container-lowest border border-light-error/40 rounded-xl p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm text-light-error">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                error
              </span>
              <h1 className="font-title text-title-lg">화면을 불러오는 중 문제가 발생했습니다</h1>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              일시적인 연결 또는 권한 오류가 발생했습니다. 페이지를 새로고침하거나 다시 로그인해 주세요.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="self-end px-gutter-lg py-2.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer"
            >
              새로고침
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
