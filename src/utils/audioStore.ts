/**
 * 音频持久化：把录音/上传的音频 Blob 存进 IndexedDB，
 * localStorage 里只保留一个短 token（idb-audio://xxx），避免整段 base64 撑爆 5MB 配额。
 */

const DB_NAME = 'embodied_echo_audio_v1';
const STORE_NAME = 'audio';
const TOKEN_PREFIX = 'idb-audio://';

interface StoredAudio {
  id: string;
  blob: Blob;
  createdAt: number;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
  }).catch((err) => {
    dbPromise = null;
    throw err;
  });
  return dbPromise;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function createAudioId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function isAudioStoreUrl(url?: string | null): boolean {
  return typeof url === 'string' && url.startsWith(TOKEN_PREFIX);
}

export async function saveAudioBlob(blob: Blob): Promise<string> {
  const db = await openDb();
  const id = createAudioId();
  const record: StoredAudio = { id, blob, createdAt: Date.now() };
  await requestToPromise(
    db.transaction(STORE_NAME, 'readwrite').objectStore(STORE_NAME).put(record)
  );
  return `${TOKEN_PREFIX}${id}`;
}

async function getStoredAudio(id: string): Promise<StoredAudio | null> {
  try {
    const db = await openDb();
    const record = await requestToPromise<StoredAudio | undefined>(
      db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(id)
    );
    return record ?? null;
  } catch {
    return null;
  }
}

const objectUrlCache = new Map<string, string>();

/**
 * 把 idb-audio:// token 解析成可直接交给 <audio>/Audio 的 Object URL。
 * 其他 URL（data:、相对路径、synth-voice:）原样返回。
 */
export async function resolveAudioUrl(url?: string): Promise<string | undefined> {
  if (!url || !isAudioStoreUrl(url)) return url;
  const cached = objectUrlCache.get(url);
  if (cached) return cached;
  const record = await getStoredAudio(url.slice(TOKEN_PREFIX.length));
  if (!record) return undefined;
  const objectUrl = URL.createObjectURL(record.blob);
  objectUrlCache.set(url, objectUrl);
  return objectUrl;
}

export async function deleteAudioByUrl(url?: string): Promise<void> {
  if (!isAudioStoreUrl(url)) return;
  const cached = objectUrlCache.get(url!);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(url!);
  }
  try {
    const db = await openDb();
    await requestToPromise(
      db
        .transaction(STORE_NAME, 'readwrite')
        .objectStore(STORE_NAME)
        .delete(url!.slice(TOKEN_PREFIX.length))
    );
  } catch {}
}

/** 把历史遗留的 data:audio base64 转成 Blob，便于迁移进 IndexedDB。 */
export function dataUrlToBlob(dataUrl: string): Blob | null {
  const match = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(dataUrl);
  if (!match) return null;
  const mime = match[1] || 'audio/webm';
  try {
    if (match[2]) {
      const binary = atob(match[3]);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new Blob([bytes], { type: mime });
    }
    return new Blob([decodeURIComponent(match[3])], { type: mime });
  } catch {
    return null;
  }
}
