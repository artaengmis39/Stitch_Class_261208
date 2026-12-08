import type { UserProfile, ViewName } from '../types';
import { BrandMark } from './BrandMark';
import { ResilientImage } from './ResilientImage';

export const HERO_ILLUSTRATION_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrBjHfG88E1y5M40fylSEoNJcNElLHMZoloskglaAPZdmjb-Y5bc1vrFJTuNpusqNXSSEY2MHxGNh9jSxM0MR6vk7yrEgTHkrCSoFznDK56bzr_kz_zGerWTSxnT52YV2W9DZJDIhwTw99entU_Ssyb-ohq_CVPT5t5ek8IkcA9edrVXloXLZL8IZqs67ebw4FVrVJctyYOl3JYqdbLACuEWUmMOLZ4RyVrHrAaIkjQlVDjE9mgt6NjIDg';

interface LandingPageProps {
  user: UserProfile | null;
  onNavigate: (view: ViewName) => void;
}

export function LandingPage({ user, onNavigate }: LandingPageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Header */}
      <header className="w-full border-b border-light-outline-variant/60 bg-light-surface-container-lowest">
        <div className="max-w-6xl mx-auto px-page-margin py-gutter-md flex items-center justify-between gap-gutter-md">
          <BrandMark onClick={() => onNavigate('landing')} />

          <nav className="flex items-center gap-gutter-sm" aria-label="계정 메뉴">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('account')}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-lg bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>계정 관리</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('chatbot')}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>학습 상담</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-lg bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>로그인</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('signup')}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>회원가입</span>
                </button>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Asymmetric 7:5 Hero */}
        <section className="max-w-6xl mx-auto px-page-margin py-section">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
            <div className="lg:col-span-7 flex flex-col items-start gap-gutter-lg">
              <span className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-full bg-light-surface-variant text-light-primary font-label text-label-md">
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  forum
                </span>
                <span>학생 · 대학생 · 직장인 모두를 위한 1:1 학습 상담</span>
              </span>

              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
                혼자 고민하던 공부 방향,
                <br />
                대화로 차근히 풀어보세요
              </h1>

              <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
                배움터 톡은 시험 대비부터 자격증, 직무 공부까지 학습 고민을 편하게 털어놓을 수 있는 학습 상담 챗봇입니다. 지금의 목표와 하루 공부 시간을 알려주시면 맞춤형 학습 루틴을 함께 설계해 드립니다.
              </p>

              <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => onNavigate('chatbot')}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>상담 시작하기</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>

                {user ? (
                  <span className="font-body text-body-md text-light-on-surface-variant px-gutter-sm">
                    {user.name}님으로 로그인됨
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-3 rounded-lg text-light-primary font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>기존 계정으로 이어하기</span>
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-2xl p-gutter-md shadow-sm">
                <ResilientImage
                  src={HERO_ILLUSTRATION_URL}
                  alt="따뜻한 햇살 아래 노트와 머그컵이 놓인 학습 책상 일러스트"
                  className="w-full h-auto aspect-[4/3] object-cover rounded-xl"
                  fallbackVariant="hero"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Learner Use-Case Strips */}
        <section className="max-w-6xl mx-auto px-page-margin pb-section">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
              <header className="flex items-center gap-gutter-sm">
                <span className="w-10 h-10 rounded-lg bg-light-surface-variant text-light-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    school
                  </span>
                </span>
                <h2 className="font-title text-title-md text-light-on-surface">중고등 · 수험생</h2>
              </header>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                내신과 모의고사 취약 과목 우선순위를 정하고, 과목별 복습 주기를 현실적으로 조율해 드립니다.
              </p>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
              <header className="flex items-center gap-gutter-sm">
                <span className="w-10 h-10 rounded-lg bg-light-surface-variant text-light-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    edit_calendar
                  </span>
                </span>
                <h2 className="font-title text-title-md text-light-on-surface">대학생 · 취업준비생</h2>
              </header>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                전공 과제와 어학·자격증 시험을 병행할 때 지치지 않도록 주간 시간표를 균형 있게 나눠드립니다.
              </p>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
              <header className="flex items-center gap-gutter-sm">
                <span className="w-10 h-10 rounded-lg bg-light-surface-variant text-light-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    auto_stories
                  </span>
                </span>
                <h2 className="font-title text-title-md text-light-on-surface">직장인 · 성인 학습자</h2>
              </header>
              <p className="font-body text-body-md text-light-on-surface-variant text-balance">
                퇴근 후 60~90분의 짧은 자투리 시간에도 꾸준히 이어갈 수 있는 직무·자격증 학습 습관을 함께 만듭니다.
              </p>
            </article>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-light-outline-variant/60 bg-light-surface-container-low">
        <div className="max-w-6xl mx-auto px-page-margin py-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="font-label text-label-lg text-light-on-surface">배움터 톡</span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              모두를 위한 학습 상담 웹 서비스
            </span>
          </div>
          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => onNavigate('chatbot')}
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary cursor-pointer"
            >
              상담 시작하기
            </button>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary cursor-pointer"
            >
              로그인
            </button>
            <button
              type="button"
              onClick={() => onNavigate('signup')}
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary cursor-pointer"
            >
              회원가입
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
