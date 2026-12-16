const DB_NAME = "visao-do-oculto";
const DB_VERSION = 2;

export type StoreName = "dados" | "fontes" | "pdfs" | "favoritos" | "grupos";

let db_promise: Promise<IDBDatabase> | null = null;

function abrirDB(): Promise<IDBDatabase> {
    if (db_promise) return db_promise;

    db_promise = new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
            const db = (e.target as IDBOpenDBRequest).result;

            if (!db.objectStoreNames.contains("dados")) db.createObjectStore("dados");
            if (!db.objectStoreNames.contains("fontes")) db.createObjectStore("fontes");
            if (!db.objectStoreNames.contains("pdfs")) db.createObjectStore("pdfs");
            if (!db.objectStoreNames.contains("favoritos")) db.createObjectStore("favoritos");
            if (!db.objectStoreNames.contains("grupos")) db.createObjectStore("grupos");
        };
        req.onsuccess = () => {
            const db = req.result;
            db.onclose = () => {
                db_promise = null;
            };
            db.onversionchange = () => {
                db.close();
                db_promise = null;
            };
            resolve(db);
        };
        req.onerror = () => {
            db_promise = null;
            reject(req.error);
        };
    });

    return db_promise;
}

export async function dbGet<T>(store: StoreName, key: string): Promise<T | undefined> {
    const db = await abrirDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(store, "readonly");
        const req = tx.objectStore(store).get(key);
        req.onsuccess = () => resolve(req.result as T);
        req.onerror = () => reject(req.error);
    });
}

export async function dbSet(store: StoreName, key: string, value: unknown): Promise<void> {
    const db = await abrirDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(store, "readwrite");
        tx.objectStore(store).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

export async function dbDelete(store: StoreName, key: string): Promise<void> {
    const db = await abrirDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(store, "readwrite");
        tx.objectStore(store).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

export async function dbGetAllKeys(store: StoreName): Promise<string[]> {
    const db = await abrirDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(store, "readonly");
        const req = tx.objectStore(store).getAllKeys();
        req.onsuccess = () => resolve(req.result as string[]);
        req.onerror = () => reject(req.error);
    });
}

export async function dbClear(store: StoreName): Promise<void> {
    const db = await abrirDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(store, "readwrite");
        tx.objectStore(store).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}
