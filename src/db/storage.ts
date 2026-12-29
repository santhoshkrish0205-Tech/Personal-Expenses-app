import {
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  createDemoTransactions,
} from '../constants/defaults';
import type { AppSettings, Category, Transaction } from '../types';

const DB_NAME = 'copper-ledger-db';
const DB_VERSION = 1;
const STORE_TX = 'transactions';
const STORE_CAT = 'categories';
const STORE_META = 'settings';
const SETTINGS_KEY = 'app-settings';

const LS_TX_KEY = 'copper-ledger-transactions';
const LS_CAT_KEY = 'copper-ledger-categories';
const LS_SETTINGS_KEY = 'copper-ledger-settings';
export const LS_THEME_KEY = 'copper-ledger-theme';

export interface LocalSnapshot {
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
  storageEngine: 'indexeddb' | 'localstorage';
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_TX)) {
        db.createObjectStore(STORE_TX, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_CAT)) {
        db.createObjectStore(STORE_CAT, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
  });
}

function readAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

function readFromStore<T>(db: IDBDatabase, storeName: string, key: string): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

function replaceStoreItems<T extends { id?: string; key?: string }>(
  db: IDBDatabase,
  storeName: string,
  items: T[]
): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.clear();
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function readLocalFallback(): LocalSnapshot | null {
  try {
    const rawSettings = localStorage.getItem(LS_SETTINGS_KEY);
    if (!rawSettings) return null;
    const settings = JSON.parse(rawSettings) as AppSettings;
    const transactions = JSON.parse(localStorage.getItem(LS_TX_KEY) ?? '[]') as Transaction[];
    const categories = JSON.parse(localStorage.getItem(LS_CAT_KEY) ?? '[]') as Category[];
    return {
      transactions,
      categories: categories.length > 0 ? categories : DEFAULT_CATEGORIES,
      settings: { ...DEFAULT_SETTINGS, ...settings },
      storageEngine: 'localstorage',
    };
  } catch {
    return null;
  }
}

function writeLocalFallback(
  transactions: Transaction[],
  categories: Category[],
  settings: AppSettings
): void {
  try {
    localStorage.setItem(LS_TX_KEY, JSON.stringify(transactions));
    localStorage.setItem(LS_CAT_KEY, JSON.stringify(categories));
    localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings));
    localStorage.setItem(LS_THEME_KEY, settings.theme);
  } catch {
    // Ignore storage quota errors safely
  }
}

export async function loadInitialData(): Promise<LocalSnapshot> {
  try {
    const db = await openDB();
    const meta = await readFromStore<{ key: string; value: AppSettings }>(
      db,
      STORE_META,
      SETTINGS_KEY
    );

    if (!meta) {
      // First launch — seed realistic demo transactions once
      const seededSettings: AppSettings = { ...DEFAULT_SETTINGS, demoSeeded: true };
      const seededTransactions = createDemoTransactions();
      const seededCategories = DEFAULT_CATEGORIES;

      await replaceStoreItems(db, STORE_TX, seededTransactions);
      await replaceStoreItems(db, STORE_CAT, seededCategories);
      await replaceStoreItems(db, STORE_META, [{ key: SETTINGS_KEY, value: seededSettings }]);
      writeLocalFallback(seededTransactions, seededCategories, seededSettings);

      return {
        transactions: seededTransactions,
        categories: seededCategories,
        settings: seededSettings,
        storageEngine: 'indexeddb',
      };
    }

    const [transactions, categories] = await Promise.all([
      readAllFromStore<Transaction>(db, STORE_TX),
      readAllFromStore<Category>(db, STORE_CAT),
    ]);

    const resolvedCategories = categories.length > 0 ? categories : DEFAULT_CATEGORIES;
    const resolvedSettings = { ...DEFAULT_SETTINGS, ...meta.value };
    try {
      localStorage.setItem(LS_THEME_KEY, resolvedSettings.theme);
    } catch {
      // ignore
    }

    return {
      transactions,
      categories: resolvedCategories,
      settings: resolvedSettings,
      storageEngine: 'indexeddb',
    };
  } catch {
    const fallback = readLocalFallback();
    if (fallback) return fallback;

    const seededSettings: AppSettings = { ...DEFAULT_SETTINGS, demoSeeded: true };
    const seededTransactions = createDemoTransactions();
    const seededCategories = DEFAULT_CATEGORIES;
    writeLocalFallback(seededTransactions, seededCategories, seededSettings);

    return {
      transactions: seededTransactions,
      categories: seededCategories,
      settings: seededSettings,
      storageEngine: 'localstorage',
    };
  }
}

export async function saveTransactions(transactions: Transaction[]): Promise<void> {
  try {
    localStorage.setItem(LS_TX_KEY, JSON.stringify(transactions));
  } catch {
    // ignore
  }
  try {
    const db = await openDB();
    await replaceStoreItems(db, STORE_TX, transactions);
  } catch {
    // localStorage fallback already updated
  }
}

export async function saveCategories(categories: Category[]): Promise<void> {
  try {
    localStorage.setItem(LS_CAT_KEY, JSON.stringify(categories));
  } catch {
    // ignore
  }
  try {
    const db = await openDB();
    await replaceStoreItems(db, STORE_CAT, categories);
  } catch {
    // localStorage fallback already updated
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  try {
    localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings));
    localStorage.setItem(LS_THEME_KEY, settings.theme);
  } catch {
    // ignore
  }
  try {
    const db = await openDB();
    await replaceStoreItems(db, STORE_META, [{ key: SETTINGS_KEY, value: settings }]);
  } catch {
    // localStorage fallback already updated
  }
}
