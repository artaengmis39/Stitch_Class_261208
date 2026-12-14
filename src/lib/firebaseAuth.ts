import { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  getRedirectResult,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateEmail,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { ChatMessage, UserProfile } from '../types';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';

const REDIRECT_PENDING_KEY = 'bt_google_redirect_pending';

const STARTER_WELCOME_CONTENT =
  '현재 준비 중인 시험이나 학습 목표, 그리고 하루에 확보할 수 있는 공부 시간을 알려주세요. 상황에 맞춘 현실적인 학습 계획을 함께 세워드릴게요.';

function sanitizeName(raw: string | null | undefined, fallbackEmail?: string | null): string {
  const trimmed = (raw || '').trim();
  if (trimmed.length >= 1) {
    return trimmed.slice(0, 40);
  }
  if (fallbackEmail && fallbackEmail.includes('@')) {
    return fallbackEmail.split('@')[0].slice(0, 40) || '학습자';
  }
  return '학습자';
}

function sanitizeEmail(raw: string | null | undefined): string {
  const trimmed = (raw || '').trim().toLowerCase();
  if (trimmed.length >= 3) {
    return trimmed.slice(0, 160);
  }
  return 'learner@example.kr';
}

function sanitizeContent(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '...';
  return trimmed.slice(0, 8000);
}

function formatNowHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function mapFirebaseAuthError(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/email-already-in-use':
        return '이미 가입된 이메일 아이디입니다. 로그인을 진행해 주세요.';
      case 'auth/invalid-email':
        return '올바른 이메일 아이디 형식을 입력해 주세요.';
      case 'auth/weak-password':
        return '비밀번호는 8자 이상으로 설정해 주세요.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return '이메일 아이디 또는 비밀번호가 올바르지 않습니다.';
      case 'auth/too-many-requests':
        return '로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.';
      case 'auth/popup-closed-by-user':
        return 'Google 로그인 창이 닫혔습니다. 다시 시도해 주세요.';
      case 'auth/popup-blocked':
        return '브라우저에서 팝업이 차단되어 리다이렉트 로그인으로 전환합니다.';
      case 'auth/unauthorized-domain': {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        return `현재 도메인(${host})이 Firebase 승인된 도메인에 등록되어 있지 않습니다. Firebase Console > Authentication > Settings > 승인된 도메인에 추가해 주세요.`;
      }
      case 'auth/operation-not-allowed':
        return 'Firebase 콘솔에서 이메일/비밀번호 로그인이 아직 활성화되지 않았습니다. Google 계정 로그인을 이용하거나 콘솔에서 이메일 로그인을 켜주세요.';
      case 'auth/requires-recent-login':
        return '보안을 위해 최근 로그인 확인이 필요합니다. 로그아웃 후 다시 로그인해 주세요.';
      default:
        return `인증 처리 중 오류가 발생했습니다. (${error.code})`;
    }
  }
  return error instanceof Error ? error.message : '인증 처리 중 오류가 발생했습니다.';
}

export function consumePendingRedirectFlag(): boolean {
  try {
    const flag = sessionStorage.getItem(REDIRECT_PENDING_KEY) === '1';
    sessionStorage.removeItem(REDIRECT_PENDING_KEY);
    return flag;
  } catch {
    return false;
  }
}

export async function consumeRedirectAuthResult(): Promise<UserProfile | null> {
  try {
    const result = await getRedirectResult(auth);
    if (!result?.user) {
      return null;
    }
    consumePendingRedirectFlag();
    return await ensureUserProfile(result.user);
  } catch (error) {
    consumePendingRedirectFlag();
    throw new Error(mapFirebaseAuthError(error));
  }
}

const inFlightProfilePromises = new Map<string, Promise<UserProfile>>();

export function ensureUserProfile(
  firebaseUser: User,
  preferredName?: string
): Promise<UserProfile> {
  const uid = firebaseUser.uid;
  const existingPromise = inFlightProfilePromises.get(uid);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = ensureUserProfileInternal(firebaseUser, preferredName).finally(() => {
    inFlightProfilePromises.delete(uid);
  });
  inFlightProfilePromises.set(uid, promise);
  return promise;
}

async function ensureUserProfileInternal(
  firebaseUser: User,
  preferredName?: string
): Promise<UserProfile> {
  const uid = firebaseUser.uid;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (snap.exists()) {
    const data = snap.data();
    return {
      id: uid,
      name: String(data.name || sanitizeName(firebaseUser.displayName, firebaseUser.email)),
      email: String(data.email || sanitizeEmail(firebaseUser.email)),
      provider: data.provider === 'google.com' ? 'google.com' : 'password',
    };
  }

  const providerId = firebaseUser.providerData.some((p) => p.providerId === 'google.com')
    ? 'google.com'
    : 'password';
  const profileName = sanitizeName(preferredName || firebaseUser.displayName, firebaseUser.email);
  const profileEmail = sanitizeEmail(firebaseUser.email);

  try {
    await setDoc(userRef, {
      uid,
      name: profileName,
      email: profileEmail,
      provider: providerId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  // Seed initial welcome message under users/{uid}/messages
  const welcomeId = `msg-welcome-${Date.now()}`;
  const welcomePath = `users/${uid}/messages/${welcomeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'messages', welcomeId), {
      userId: uid,
      role: 'assistant',
      content: STARTER_WELCOME_CONTENT,
      timestampLabel: formatNowHHMM(),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, welcomePath);
  }

  return {
    id: uid,
    name: profileName,
    email: profileEmail,
    provider: providerId,
  };
}

export async function signInWithGoogle(): Promise<UserProfile | null> {
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    return await ensureUserProfile(credential.user);
  } catch (error) {
    if (
      error instanceof FirebaseError &&
      (error.code === 'auth/popup-blocked' ||
        error.code === 'auth/operation-not-supported-in-this-environment' ||
        error.code === 'auth/cancelled-popup-request')
    ) {
      try {
        sessionStorage.setItem(REDIRECT_PENDING_KEY, '1');
      } catch {
        // Ignore sessionStorage errors
      }
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw new Error(mapFirebaseAuthError(error));
  }
}

export async function signUpWithEmail(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<UserProfile> {
  try {
    const credential = await createUserWithEmailAndPassword(
      auth,
      payload.email.trim(),
      payload.password
    );
    const cleanName = sanitizeName(payload.name, payload.email);
    await updateProfile(credential.user, { displayName: cleanName });
    const profile = await ensureUserProfile(credential.user, cleanName);
    if (profile.name !== cleanName) {
      const userPath = `users/${credential.user.uid}`;
      try {
        await updateDoc(doc(db, 'users', credential.user.uid), {
          name: cleanName,
          updatedAt: serverTimestamp(),
        });
        return { ...profile, name: cleanName };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    }
    return profile;
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error));
  }
}

export async function signInWithEmail(payload: {
  email: string;
  password: string;
}): Promise<UserProfile> {
  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      payload.email.trim(),
      payload.password
    );
    return await ensureUserProfile(credential.user);
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error));
  }
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export async function updateFirebaseAccount(payload: {
  name: string;
  email: string;
  newPassword?: string;
}): Promise<UserProfile> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('로그인이 필요합니다.');
  }

  const uid = currentUser.uid;
  const cleanName = sanitizeName(payload.name, payload.email);
  const cleanEmail = sanitizeEmail(payload.email);

  try {
    if (cleanName !== currentUser.displayName) {
      await updateProfile(currentUser, { displayName: cleanName });
    }
    if (cleanEmail !== (currentUser.email || '').toLowerCase()) {
      await updateEmail(currentUser, cleanEmail);
    }
    if (payload.newPassword) {
      await updatePassword(currentUser, payload.newPassword);
    }
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error));
  }

  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      name: cleanName,
      email: cleanEmail,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }

  const providerId = currentUser.providerData.some((p) => p.providerId === 'google.com')
    ? 'google.com'
    : 'password';

  return {
    id: uid,
    name: cleanName,
    email: cleanEmail,
    provider: providerId,
  };
}

export async function deleteFirebaseAccount(): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('로그인이 필요합니다.');
  }

  const uid = currentUser.uid;
  const messagesPath = `users/${uid}/messages`;

  try {
    const q = query(
      collection(db, 'users', uid, 'messages'),
      where('userId', '==', uid),
      limit(100)
    );
    const snapshot = await getDocs(q);
    await Promise.all(snapshot.docs.map((d) => deleteDoc(d.ref)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, messagesPath);
  }

  const userPath = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }

  try {
    await deleteUser(currentUser);
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error));
  }
}

export async function loadFirestoreMessages(uid: string): Promise<ChatMessage[]> {
  const messagesPath = `users/${uid}/messages`;
  try {
    const q = query(
      collection(db, 'users', uid, 'messages'),
      where('userId', '==', uid),
      limit(100)
    );
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      const ts = data.createdAt as Timestamp | undefined;
      return {
        id: docSnap.id,
        role: data.role === 'user' ? ('user' as const) : ('assistant' as const),
        content: String(data.content || ''),
        timestamp: String(data.timestampLabel || '00:00'),
        sortMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0,
      };
    });
    items.sort((a, b) => a.sortMs - b.sortMs);

    if (items.length === 0) {
      return [
        {
          id: 'msg-welcome-fallback',
          role: 'assistant',
          content: STARTER_WELCOME_CONTENT,
          timestamp: formatNowHHMM(),
        },
      ];
    }

    return items.map(({ id, role, content, timestamp }) => ({
      id,
      role,
      content,
      timestamp,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, messagesPath);
  }
}

export async function saveFirestoreMessagePair(
  uid: string,
  userText: string,
  userTime: string,
  assistantText: string,
  assistantTime: string
): Promise<{ userMessage: ChatMessage; assistantMessage: ChatMessage }> {
  const baseMs = Date.now();
  const userMsgId = `msg-u-${baseMs}-${Math.random().toString(36).slice(2, 8)}`;
  const assistantMsgId = `msg-a-${baseMs + 1}-${Math.random().toString(36).slice(2, 8)}`;

  const cleanUserText = sanitizeContent(userText);
  const cleanAssistantText = sanitizeContent(assistantText);

  try {
    await setDoc(doc(db, 'users', uid, 'messages', userMsgId), {
      userId: uid,
      role: 'user',
      content: cleanUserText,
      timestampLabel: userTime.slice(0, 10),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/messages/${userMsgId}`);
  }

  try {
    await setDoc(doc(db, 'users', uid, 'messages', assistantMsgId), {
      userId: uid,
      role: 'assistant',
      content: cleanAssistantText,
      timestampLabel: assistantTime.slice(0, 10),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/messages/${assistantMsgId}`);
  }

  return {
    userMessage: {
      id: userMsgId,
      role: 'user',
      content: cleanUserText,
      timestamp: userTime,
    },
    assistantMessage: {
      id: assistantMsgId,
      role: 'assistant',
      content: cleanAssistantText,
      timestamp: assistantTime,
    },
  };
}

export async function resetFirestoreMessages(uid: string): Promise<ChatMessage[]> {
  const messagesPath = `users/${uid}/messages`;
  try {
    const q = query(
      collection(db, 'users', uid, 'messages'),
      where('userId', '==', uid),
      limit(100)
    );
    const snapshot = await getDocs(q);
    await Promise.all(snapshot.docs.map((d) => deleteDoc(d.ref)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, messagesPath);
  }

  const welcomeId = `msg-welcome-${Date.now()}`;
  const timeLabel = formatNowHHMM();
  try {
    await setDoc(doc(db, 'users', uid, 'messages', welcomeId), {
      userId: uid,
      role: 'assistant',
      content: STARTER_WELCOME_CONTENT,
      timestampLabel: timeLabel,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/messages/${welcomeId}`);
  }

  return [
    {
      id: welcomeId,
      role: 'assistant',
      content: STARTER_WELCOME_CONTENT,
      timestamp: timeLabel,
    },
  ];
}
