import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { AccountManagementPage } from './components/AccountManagementPage';
import { ChatbotPage } from './components/ChatbotPage';
import { LandingPage } from './components/LandingPage';
import { LoginPage } from './components/LoginPage';
import { SignUpPage } from './components/SignUpPage';
import { auth } from './lib/firebase';
import {
  consumePendingRedirectFlag,
  consumeRedirectAuthResult,
  ensureUserProfile,
  signOutFirebase,
} from './lib/firebaseAuth';
import type { UserProfile, ViewName } from './types';

function resolveInitialView(): ViewName {
  if (typeof window === 'undefined') return 'landing';
  const hash = window.location.hash.replace(/^#/, '');
  if (
    hash === 'landing' ||
    hash === 'login' ||
    hash === 'signup' ||
    hash === 'chatbot' ||
    hash === 'account'
  ) {
    return hash;
  }
  return 'landing';
}

export default function App() {
  const [view, setView] = useState<ViewName>(resolveInitialView);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const navigate = (nextView: ViewName) => {
    setAuthError(null);
    setView(nextView);
    window.location.hash = nextView;
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    let active = true;

    consumeRedirectAuthResult()
      .then((redirectUser) => {
        if (!active || !redirectUser) return;
        setUser(redirectUser);
        setAuthReady(true);
        setView('chatbot');
        window.location.hash = 'chatbot';
      })
      .catch((err) => {
        if (!active) return;
        setAuthError(err instanceof Error ? err.message : 'Google 로그인에 실패했습니다.');
      });

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setAuthReady(true);
        return;
      }

      const fromRedirect = consumePendingRedirectFlag();
      try {
        const profile = await ensureUserProfile(firebaseUser);
        if (!active) return;
        setUser(profile);
        if (fromRedirect) {
          setView('chatbot');
          window.location.hash = 'chatbot';
        }
      } catch (err) {
        console.error('Failed to hydrate user profile:', err);
        if (!active) return;
        setUser({
          id: firebaseUser.uid,
          name: firebaseUser.displayName || '학습자',
          email: firebaseUser.email || '',
          provider: firebaseUser.providerData.some((p) => p.providerId === 'google.com')
            ? 'google.com'
            : 'password',
        });
      } finally {
        if (active) setAuthReady(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setView(resolveInitialView());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleAuthSuccess = (authenticatedUser: UserProfile) => {
    setAuthError(null);
    setUser(authenticatedUser);
    setAuthReady(true);
    navigate('chatbot');
  };

  const handleLogout = async () => {
    await signOutFirebase();
    setUser(null);
    navigate('landing');
  };

  const handleAccountDeleted = () => {
    setUser(null);
    navigate('landing');
  };

  if (view === 'login') {
    return (
      <LoginPage
        externalError={authError}
        onNavigate={navigate}
        onLoginSuccess={handleAuthSuccess}
      />
    );
  }

  if (view === 'signup') {
    return (
      <SignUpPage
        externalError={authError}
        onNavigate={navigate}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  if (view === 'chatbot') {
    return (
      <ChatbotPage
        authReady={authReady}
        user={user}
        onNavigate={navigate}
        onLogout={handleLogout}
      />
    );
  }

  if (view === 'account') {
    return (
      <AccountManagementPage
        user={user}
        onNavigate={navigate}
        onUserUpdated={setUser}
        onAccountDeleted={handleAccountDeleted}
        onLogout={handleLogout}
      />
    );
  }

  return <LandingPage user={user} onNavigate={navigate} />;
}
