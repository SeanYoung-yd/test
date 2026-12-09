import type { DemoConfig, DemoRoleKey, DemoSession } from '@/api/types';
import type { DemoUser, MockDb } from './db';
import { DB_KEY, SEED_VERSION, SESSION_KEY } from './db';
import { createSeedDb } from './seed';

let db: MockDb = relinkDb(createSeedDb());
let dbLoaded = false;
const CONFIG_KEY = 'mf3.demo.config.v1';

function defaultConfig(): DemoConfig {
  return {
    delayMode: 'NORMAL',
    delayMs: 300,
    fault: 'NONE',
    offline: false,
    seedVersion: SEED_VERSION,
    mockMode: true,
  };
}

function loadConfig(): DemoConfig {
  try {
    const raw = window.sessionStorage.getItem(CONFIG_KEY);
    if (!raw) return defaultConfig();
    const parsed = JSON.parse(raw) as Partial<DemoConfig>;
    return { ...defaultConfig(), ...parsed, seedVersion: SEED_VERSION, mockMode: true };
  } catch {
    return defaultConfig();
  }
}

function persistConfig(value: DemoConfig): void {
  try {
    window.sessionStorage.setItem(CONFIG_KEY, JSON.stringify(value));
  } catch {
    // 忽略存储失败
  }
}

let config: DemoConfig = loadConfig();

let tick = 0;

function isMockDb(value: unknown): value is MockDb {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<MockDb>;
  return candidate.seedVersion === SEED_VERSION && Array.isArray(candidate.contracts) && Array.isArray(candidate.users);
}


function relinkDb(database: MockDb): MockDb {
  database.reviewRounds.forEach((round) => {
    round.tasks = database.tasks.filter((task) => task.instanceId === round.id);
    round.opinions = database.opinions.filter((opinion) => opinion.roundId === round.id);
  });
  database.approvals.forEach((instance) => {
    instance.tasks = database.tasks.filter((task) => task.instanceId === instance.id);
  });
  database.signs.forEach((instance) => {
    instance.tasks = database.tasks.filter((task) => task.instanceId === instance.id);
  });
  database.archives.forEach((instance) => {
    instance.tasks = database.tasks.filter((task) => task.instanceId === instance.id);
  });
  return database;
}

function safeSession(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function loadDb(): MockDb {
  if (dbLoaded) return db;
  dbLoaded = true;
  const storage = safeSession();
  if (storage) {
    const raw = storage.getItem(DB_KEY);
    if (raw) {
      try {
        const parsed: unknown = JSON.parse(raw);
        if (isMockDb(parsed)) {
          db = relinkDb(parsed);
          return db;
        }
      } catch {
        // 快照损坏时丢弃，回落到种子
      }
      storage.removeItem(DB_KEY);
    }
  }
  db = relinkDb(createSeedDb());
  return db;
}

export function getDb(): MockDb {
  if (!dbLoaded) loadDb();
  return db;
}

export function persistDb(): void {
  const storage = safeSession();
  if (!storage) return;
  try {
    storage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // 忽略配额错误（演示数据量小）
  }
}

export function resetDb(): MockDb {
  dbLoaded = true;
  db = relinkDb(createSeedDb());
  config = defaultConfig();
  persistConfig(config);
  tick = 0;
  persistDb();
  return db;
}

export function getConfig(): DemoConfig {
  return { ...config };
}

export function setConfig(patch: Partial<DemoConfig>): DemoConfig {
  config = { ...config, ...patch, seedVersion: SEED_VERSION, mockMode: true };
  persistConfig(config);
  return getConfig();
}

export function readSession(): DemoSession | null {
  const storage = safeSession();
  getDb();
  if (!storage) return null;
  const raw = storage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const candidate = parsed as Partial<DemoSession>;
    if (!candidate.userId || !candidate.roleKey) return null;
    const user = db.users.find((u) => u.id === candidate.userId);
    if (!user) return null;
    return {
      userId: candidate.userId,
      roleKey: candidate.roleKey as DemoRoleKey,
      loginAt: candidate.loginAt ?? '2026-12-08T08:00:00+08:00',
    };
  } catch {
    return null;
  }
}

export function writeSession(session: DemoSession): void {
  safeSession()?.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  safeSession()?.removeItem(SESSION_KEY);
}

export function findUser(username: string): DemoUser | undefined {
  return db.users.find((u) => u.username === username || u.id === username);
}

export function userById(id: string): DemoUser | undefined {
  return db.users.find((u) => u.id === id);
}

export function demoNow(): string {
  tick += 1;
  const minutes = tick;
  const date = new Date('2026-12-08T12:00:00+08:00');
  date.setMinutes(date.getMinutes() + minutes);
  return date.toISOString();
}

let idSeq = 1000;
export function nextId(prefix: string): string {
  idSeq += 1;
  return `${prefix}-${Date.now().toString(36)}-${idSeq}`;
}
