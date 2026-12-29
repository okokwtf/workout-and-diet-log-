import {
  AppBackupPayload,
  DailyLog,
  ExerciseDef,
  SavedFood,
  SplitDay,
  UserSettings,
  WorkoutSession
} from '../types';
import { DEFAULT_EXERCISES, DEFAULT_SAVED_FOODS, DEFAULT_SETTINGS, DEFAULT_SPLITS } from '../data/exercises';

const DB_NAME = 'iron-pace-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      // Non-destructive store creation so future app updates never wipe user data
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta');
      }
      if (!db.objectStoreNames.contains('exercises')) {
        db.createObjectStore('exercises', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('splits')) {
        db.createObjectStore('splits', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('workouts')) {
        const ws = db.createObjectStore('workouts', { keyPath: 'id' });
        ws.createIndex('date', 'date', { unique: false });
        ws.createIndex('splitId', 'splitId', { unique: false });
      }
      if (!db.objectStoreNames.contains('dailyLogs')) {
        db.createObjectStore('dailyLogs', { keyPath: 'date' });
      }
      if (!db.objectStoreNames.contains('savedFoods')) {
        db.createObjectStore('savedFoods', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function reqPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readonly');
  return reqPromise(tx.objectStore(storeName).getAll());
}

export async function putInStore<T>(storeName: string, value: T): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readwrite');
  tx.objectStore(storeName).put(value);
  await txDone(tx);
}

export async function deleteFromStore(storeName: string, key: IDBValidKey): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readwrite');
  tx.objectStore(storeName).delete(key);
  await txDone(tx);
}

export async function getMeta<T>(key: string): Promise<T | undefined> {
  const db = await openDB();
  const tx = db.transaction('meta', 'readonly');
  return reqPromise(tx.objectStore('meta').get(key));
}

export async function setMeta<T>(key: string, value: T): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('meta', 'readwrite');
  tx.objectStore('meta').put(value, key);
  await txDone(tx);
}

export async function initAndSeedDB(): Promise<{
  settings: UserSettings;
  exercises: ExerciseDef[];
  splits: SplitDay[];
  workouts: WorkoutSession[];
  dailyLogs: DailyLog[];
  savedFoods: SavedFood[];
}> {
  const db = await openDB();
  const seeded = await getMeta<boolean>('seeded');

  if (!seeded) {
    const tx = db.transaction(['meta', 'exercises', 'splits', 'savedFoods'], 'readwrite');
    tx.objectStore('meta').put(DEFAULT_SETTINGS, 'settings');
    tx.objectStore('meta').put(true, 'seeded');
    for (const ex of DEFAULT_EXERCISES) tx.objectStore('exercises').put(ex);
    for (const sp of DEFAULT_SPLITS) tx.objectStore('splits').put(sp);
    for (const fd of DEFAULT_SAVED_FOODS) tx.objectStore('savedFoods').put(fd);
    await txDone(tx);
  }

  const [settings, exercises, splits, workouts, dailyLogs, savedFoods] = await Promise.all([
    getMeta<UserSettings>('settings'),
    getAllFromStore<ExerciseDef>('exercises'),
    getAllFromStore<SplitDay>('splits'),
    getAllFromStore<WorkoutSession>('workouts'),
    getAllFromStore<DailyLog>('dailyLogs'),
    getAllFromStore<SavedFood>('savedFoods')
  ]);

  return {
    settings: { ...DEFAULT_SETTINGS, ...(settings || {}) },
    exercises,
    splits,
    workouts: workouts.sort((a, b) => b.startedAt - a.startedAt),
    dailyLogs: dailyLogs.sort((a, b) => a.date.localeCompare(b.date)),
    savedFoods
  };
}

export async function exportAllData(): Promise<AppBackupPayload> {
  const [settings, exercises, splits, workouts, dailyLogs, savedFoods] = await Promise.all([
    getMeta<UserSettings>('settings'),
    getAllFromStore<ExerciseDef>('exercises'),
    getAllFromStore<SplitDay>('splits'),
    getAllFromStore<WorkoutSession>('workouts'),
    getAllFromStore<DailyLog>('dailyLogs'),
    getAllFromStore<SavedFood>('savedFoods')
  ]);

  return {
    version: 1,
    exportedAt: Date.now(),
    settings: { ...DEFAULT_SETTINGS, ...(settings || {}) },
    exercises,
    splits,
    workouts,
    dailyLogs,
    savedFoods
  };
}

export async function importAllData(payload: AppBackupPayload): Promise<void> {
  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.workouts)) {
    throw new Error('Invalid backup file format.');
  }
  const db = await openDB();
  const stores = ['meta', 'exercises', 'splits', 'workouts', 'dailyLogs', 'savedFoods'];
  const tx = db.transaction(stores, 'readwrite');
  for (const s of stores) {
    tx.objectStore(s).clear();
  }
  tx.objectStore('meta').put({ ...DEFAULT_SETTINGS, ...(payload.settings || {}) }, 'settings');
  tx.objectStore('meta').put(true, 'seeded');
  for (const ex of payload.exercises || DEFAULT_EXERCISES) tx.objectStore('exercises').put(ex);
  for (const sp of payload.splits || DEFAULT_SPLITS) tx.objectStore('splits').put(sp);
  for (const w of payload.workouts || []) tx.objectStore('workouts').put(w);
  for (const d of payload.dailyLogs || []) tx.objectStore('dailyLogs').put(d);
  for (const f of payload.savedFoods || DEFAULT_SAVED_FOODS) tx.objectStore('savedFoods').put(f);
  await txDone(tx);
}
