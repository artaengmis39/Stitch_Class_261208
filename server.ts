import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

interface ChatMessageRecord {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
}

interface SessionRecord {
  userId: string;
  createdAt: string;
}

interface DatabaseSchema {
  users: Record<string, UserRecord>;
  sessions: Record<string, SessionRecord>;
  chats: Record<string, ChatMessageRecord[]>;
}

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');
const SESSION_COOKIE = 'bt_session';

let writeQueue = Promise.resolve();

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash, salt: actualSalt };
}

function verifyPassword(password: string, expectedHash: string, salt: string): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function formatHHMM(date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function createStarterMessages(includeSampleExchange = true): ChatMessageRecord[] {
  const welcome: ChatMessageRecord = {
    id: 'msg-welcome',
    role: 'assistant',
    timestamp: '20:10',
    content:
      '현재 준비 중인 시험이나 학습 목표, 그리고 하루에 확보할 수 있는 공부 시간을 알려주세요. 상황에 맞춘 현실적인 학습 계획을 함께 세워드릴게요.',
  };

  if (!includeSampleExchange) {
    return [welcome];
  }

  return [
    welcome,
    {
      id: 'msg-sample-user',
      role: 'user',
      timestamp: '20:12',
      content:
        '다음 달 정보처리기사 필기 시험을 준비 중인데, 대학 수업이랑 병행하려니 자꾸 계획이 밀려요. 하루 2시간 기준으로 어떻게 나누면 좋을까요?',
    },
    {
      id: 'msg-sample-assistant',
      role: 'assistant',
      timestamp: '20:12',
      content: [
        '학업과 자격증을 함께 준비할 때는 **평일 2시간을 70분 + 50분**으로 쪼개는 방법이 가장 안정적입니다.',
        '',
        '- **앞 70분 (새 개념 + 기출 1회독):** 집중력이 가장 높은 시간에 핵심 과목 1단원을 봅니다.',
        '- **뒤 50분 (오답 복습):** 전날 틀린 문제만 빠르게 다시 풀고 마무리합니다.',
        '- **주말 보충 블록:** 평일에 하루 밀리더라도 토요일 오전 2시간을 비워두면 계획이 무너지지 않습니다.',
        '',
        '원하신다면 이번 주 월~일요일 7일 치 세부 진도표로 바로 정리해 드릴까요?',
      ].join('\n'),
    },
  ];
}

function createInitialDb(): DatabaseSchema {
  const { hash, salt } = hashPassword('password1234');
  const demoId = 'user-demo-seoyeon';
  return {
    users: {
      [demoId]: {
        id: demoId,
        name: '김서연',
        email: 'seoyeon.kim@example.kr',
        passwordHash: hash,
        passwordSalt: salt,
        createdAt: new Date().toISOString(),
      },
    },
    sessions: {},
    chats: {
      [demoId]: createStarterMessages(true),
    },
  };
}

async function readDb(): Promise<DatabaseSchema> {
  try {
    const raw = await fs.readFile(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      users: parsed.users ?? {},
      sessions: parsed.sessions ?? {},
      chats: parsed.chats ?? {},
    };
  } catch {
    const initial = createInitialDb();
    await saveDb(initial);
    return initial;
  }
}

async function saveDb(db: DatabaseSchema): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tempPath = `${DB_PATH}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(db, null, 2), 'utf8');
    await fs.rename(tempPath, DB_PATH);
  });
  return writeQueue;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex === -1) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    if (key) result[key] = decodeURIComponent(val);
  }
  return result;
}

function extractSessionToken(req: Request): string | null {
  const headerToken = req.header('x-session-token');
  if (headerToken && headerToken.trim()) {
    return headerToken.trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE] || null;
}

async function getAuthenticatedUser(req: Request, db: DatabaseSchema): Promise<{ user: UserRecord; token: string } | null> {
  const token = extractSessionToken(req);
  if (!token) return null;
  const session = db.sessions[token];
  if (!session) return null;
  const user = db.users[session.userId];
  if (!user) return null;
  return { user, token };
}

function sanitizeUser(user: UserRecord) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/auth/me', async (req: Request, res: Response) => {
    try {
      const db = await readDb();
      const auth = await getAuthenticatedUser(req, db);
      if (!auth) {
        return res.json({ user: null });
      }
      return res.json({ user: sanitizeUser(auth.user) });
    } catch (error) {
      console.error('GET /api/auth/me error:', error);
      return res.status(500).json({ error: '사용자 정보를 확인하는 중 오류가 발생했습니다.' });
    }
  });

  app.post('/api/auth/signup', async (req: Request, res: Response) => {
    try {
      const name = String(req.body?.name ?? '').trim();
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');
      const passwordConfirm = String(req.body?.passwordConfirm ?? '');

      if (!name || name.length > 40) {
        return res.status(400).json({ error: '이름(닉네임)을 1~40자 이내로 입력해 주세요.' });
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: '올바른 이메일 아이디 형식을 입력해 주세요.' });
      }
      if (password.length < 8) {
        return res.status(400).json({ error: '비밀번호는 8자 이상으로 설정해 주세요.' });
      }
      if (password !== passwordConfirm) {
        return res.status(400).json({ error: '비밀번호 확인이 일치하지 않습니다.' });
      }

      const db = await readDb();
      const existing = Object.values(db.users).find((u) => u.email.toLowerCase() === email);
      if (existing) {
        return res.status(409).json({ error: '이미 가입된 이메일 아이디입니다. 로그인을 진행해 주세요.' });
      }

      const id = `user-${crypto.randomUUID()}`;
      const { hash, salt } = hashPassword(password);
      const user: UserRecord = {
        id,
        name,
        email,
        passwordHash: hash,
        passwordSalt: salt,
        createdAt: new Date().toISOString(),
      };

      db.users[id] = user;
      db.chats[id] = createStarterMessages(false);
      await saveDb(db);

      return res.status(201).json({
        user: sanitizeUser(user),
        message: '회원가입이 완료되었습니다. 로그인해 주세요.',
      });
    } catch (error) {
      console.error('POST /api/auth/signup error:', error);
      return res.status(500).json({ error: '회원가입 처리 중 오류가 발생했습니다.' });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');

      if (!isValidEmail(email) || !password) {
        return res.status(400).json({ error: '이메일 아이디와 비밀번호를 모두 입력해 주세요.' });
      }

      const db = await readDb();
      const user = Object.values(db.users).find((u) => u.email.toLowerCase() === email);
      if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
        return res.status(401).json({ error: '이메일 아이디 또는 비밀번호가 올바르지 않습니다.' });
      }

      const token = crypto.randomBytes(32).toString('hex');
      db.sessions[token] = {
        userId: user.id,
        createdAt: new Date().toISOString(),
      };
      await saveDb(db);

      res.setHeader(
        'Set-Cookie',
        `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 14}`
      );
      return res.json({ user: sanitizeUser(user), token });
    } catch (error) {
      console.error('POST /api/auth/login error:', error);
      return res.status(500).json({ error: '로그인 처리 중 오류가 발생했습니다.' });
    }
  });

  app.post('/api/auth/logout', async (req: Request, res: Response) => {
    try {
      const token = extractSessionToken(req);
      if (token) {
        const db = await readDb();
        if (db.sessions[token]) {
          delete db.sessions[token];
          await saveDb(db);
        }
      }
      res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`);
      return res.json({ ok: true });
    } catch (error) {
      console.error('POST /api/auth/logout error:', error);
      return res.status(500).json({ error: '로그아웃 처리 중 오류가 발생했습니다.' });
    }
  });

  app.put('/api/account', async (req: Request, res: Response) => {
    try {
      const db = await readDb();
      const auth = await getAuthenticatedUser(req, db);
      if (!auth) {
        return res.status(401).json({ error: '로그인이 필요합니다.' });
      }

      const name = String(req.body?.name ?? '').trim();
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const newPassword = String(req.body?.newPassword ?? '');

      if (!name || name.length > 40) {
        return res.status(400).json({ error: '이름(닉네임)을 1~40자 이내로 입력해 주세요.' });
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: '올바른 이메일 아이디 형식을 입력해 주세요.' });
      }
      if (newPassword && newPassword.length < 8) {
        return res.status(400).json({ error: '새 비밀번호는 8자 이상으로 입력해 주세요.' });
      }

      const duplicate = Object.values(db.users).find(
        (u) => u.id !== auth.user.id && u.email.toLowerCase() === email
      );
      if (duplicate) {
        return res.status(409).json({ error: '이미 다른 계정에서 사용 중인 이메일입니다.' });
      }

      auth.user.name = name;
      auth.user.email = email;
      if (newPassword) {
        const { hash, salt } = hashPassword(newPassword);
        auth.user.passwordHash = hash;
        auth.user.passwordSalt = salt;
      }

      db.users[auth.user.id] = auth.user;
      await saveDb(db);

      return res.json({ user: sanitizeUser(auth.user) });
    } catch (error) {
      console.error('PUT /api/account error:', error);
      return res.status(500).json({ error: '계정 정보를 수정하는 중 오류가 발생했습니다.' });
    }
  });

  app.delete('/api/account', async (req: Request, res: Response) => {
    try {
      const db = await readDb();
      const auth = await getAuthenticatedUser(req, db);
      if (!auth) {
        return res.status(401).json({ error: '로그인이 필요합니다.' });
      }

      const userId = auth.user.id;
      delete db.users[userId];
      delete db.chats[userId];
      for (const [token, session] of Object.entries(db.sessions)) {
        if (session.userId === userId) {
          delete db.sessions[token];
        }
      }
      await saveDb(db);

      res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`);
      return res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/account error:', error);
      return res.status(500).json({ error: '계정 삭제 처리 중 오류가 발생했습니다.' });
    }
  });

  app.get('/api/chat/history', async (req: Request, res: Response) => {
    try {
      const db = await readDb();
      const auth = await getAuthenticatedUser(req, db);
      if (!auth) {
        return res.json({ messages: createStarterMessages(true) });
      }
      const messages = db.chats[auth.user.id] ?? createStarterMessages(false);
      return res.json({ messages });
    } catch (error) {
      console.error('GET /api/chat/history error:', error);
      return res.status(500).json({ error: '대화 내역을 불러오는 중 오류가 발생했습니다.' });
    }
  });

  app.post('/api/chat/reset', async (req: Request, res: Response) => {
    try {
      const db = await readDb();
      const auth = await getAuthenticatedUser(req, db);
      const fresh = createStarterMessages(false);
      if (auth) {
        db.chats[auth.user.id] = fresh;
        await saveDb(db);
      }
      return res.json({ messages: fresh });
    } catch (error) {
      console.error('POST /api/chat/reset error:', error);
      return res.status(500).json({ error: '대화 초기화 중 오류가 발생했습니다.' });
    }
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const text = String(req.body?.message ?? '').trim();
      const clientHistory = Array.isArray(req.body?.history) ? req.body.history : [];

      if (!text) {
        return res.status(400).json({ error: '질문 내용을 입력해 주세요.' });
      }
      if (text.length > 2000) {
        return res.status(400).json({ error: '질문은 2,000자 이내로 입력해 주세요.' });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'GEMINI_API_KEY가 아직 설정되지 않았습니다. Settings > Secrets 패널에서 Gemini API 키를 등록해 주세요.',
        });
      }

      const db = await readDb();
      const auth = await getAuthenticatedUser(req, db);
      const learnerName = auth?.user.name || String(req.body?.userName || '학습자');

      const storedHistory = auth ? db.chats[auth.user.id] ?? [] : [];
      const effectiveHistory = (
        storedHistory.length > 0
          ? storedHistory.map((m) => ({ role: m.role, content: m.content }))
          : clientHistory
      ).slice(-12);

      const contents = [
        ...effectiveHistory.map((item: { role?: string; content?: string }) => ({
          role: item.role === 'user' ? 'user' : 'model',
          parts: [{ text: String(item.content ?? '') }],
        })),
        {
          role: 'user',
          parts: [{ text }],
        },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: [
            `당신은 '배움터 톡'의 따뜻하고 실용적인 1:1 학습 상담 멘토 '배움터 멘토'입니다.`,
            `현재 상담 중인 학습자의 이름은 '${learnerName}'님입니다.`,
            `중고등학생, 대학생, 취업준비생, 직장인 성인 학습자의 공부 방향, 시험 대비 전략, 주간·일일 시간표 배분, 집중력 유지, 복습 루틴 고민을 차분하고 현실적으로 상담해 주세요.`,
            `답변 규칙:`,
            `1. 한국어로 자연스럽고 존중 어린 경어체(~해요, ~입니다)로 답하세요.`,
            `2. 추상적인 격려보다 바로 실천할 수 있는 구체적인 시간 블록이나 단계별 계획을 2~4가지 항목('- ' 불릿 리스트와 **강조**)으로 정리해 주세요.`,
            `3. 너무 길지 않게 핵심 위주로 150~350자 내외로 간결하게 작성하고, 마지막에는 다음 단계로 이어갈 수 있는 짧은 확인 질문을 한 줄 덧붙이세요.`,
            `4. 학습 상담과 무관한 요청이라도 정중하게 학습/자기계발 관점으로 안내해 주세요.`,
          ].join('\n'),
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        return res.status(502).json({
          error: '멘토 응답을 생성하지 못했습니다. 잠시 후 다시 시도해 주세요.',
        });
      }

      const nowStr = formatHHMM();
      const userMessage: ChatMessageRecord = {
        id: `msg-${crypto.randomUUID()}`,
        role: 'user',
        content: text,
        timestamp: nowStr,
      };
      const assistantMessage: ChatMessageRecord = {
        id: `msg-${crypto.randomUUID()}`,
        role: 'assistant',
        content: replyText,
        timestamp: nowStr,
      };

      if (auth) {
        const existing = db.chats[auth.user.id] ?? createStarterMessages(false);
        db.chats[auth.user.id] = [...existing, userMessage, assistantMessage];
        await saveDb(db);
      }

      return res.json({
        reply: replyText,
        userMessage,
        assistantMessage,
      });
    } catch (error) {
      console.error('POST /api/chat error:', error);
      const message =
        error instanceof Error && error.message
          ? error.message
          : '학습 상담 응답을 가져오는 중 문제가 발생했습니다.';
      return res.status(500).json({
        error: `상담 응답 처리 중 오류가 발생했습니다. (${message})`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
