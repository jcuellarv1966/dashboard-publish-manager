const DB_NAME = "TikTokPublisherDB";
const VIDEOS_STORE = "videos";
const PENDING_FILES_STORE = "pendingFiles";
const DB_VERSION = 2;

export interface StoredVideo {
  id: string;
  name: string;
  size: number;
  type: string;
  blob: Blob;
}

interface StoredRecord {
  id: string;
  name: string;
  size: number;
  type: string;
  buffer: ArrayBuffer;
}

function openDB(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB no está disponible en este entorno"));
  }
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error ?? new Error("Error abriendo IndexedDB"));
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(VIDEOS_STORE)) {
        db.createObjectStore(VIDEOS_STORE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(PENDING_FILES_STORE)) {
        db.createObjectStore(PENDING_FILES_STORE, { keyPath: "id" });
      }
    };
  });
}

// Convertir Blob/File a ArrayBuffer antes de abrir la transacción de IndexedDB
async function blobToArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === "function") {
    return blob.arrayBuffer();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error ?? new Error("Error leyendo archivo"));
    reader.readAsArrayBuffer(blob);
  });
}

function arrayBufferToBlob(buffer: ArrayBuffer, type: string): Blob {
  return new Blob([buffer], { type });
}

async function putRecord(storeName: string, item: StoredVideo): Promise<void> {
  // La conversión asíncrona debe completarse ANTES de iniciar la transacción,
  // de lo contrario IndexedDB cierra la transacción automáticamente (TransactionInactiveError).
  const buffer = await blobToArrayBuffer(item.blob);
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Error guardando en IndexedDB"));
      tx.onabort = () => reject(tx.error ?? new Error("Transacción IndexedDB abortada"));

      const record: StoredRecord = {
        id: item.id,
        name: item.name,
        size: item.size,
        type: item.type,
        buffer,
      };
      store.put(record);
    });
  } finally {
    db.close();
  }
}

async function getAllRecords(storeName: string): Promise<StoredVideo[]> {
  const db = await openDB();
  try {
    return await new Promise<StoredVideo[]>((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const store = tx.objectStore(storeName);
      const request = store.getAll();

      tx.onerror = () => reject(tx.error ?? new Error("Error leyendo IndexedDB"));
      tx.onabort = () => reject(tx.error ?? new Error("Transacción IndexedDB abortada"));

      request.onsuccess = () => {
        const raw = Array.isArray(request.result) ? request.result : [];
        const results: StoredVideo[] = raw
          .filter((item: any) => item && item.id && (item.buffer || item.blob instanceof Blob))
          .map((item: any) => ({
            id: item.id,
            name: item.name,
            size: item.size,
            type: item.type,
            blob:
              item.blob instanceof Blob
                ? item.blob
                : arrayBufferToBlob(item.buffer, item.type),
          }));
        resolve(results);
      };
      request.onerror = () => reject(request.error ?? new Error("Error obteniendo registros"));
    });
  } finally {
    db.close();
  }
}

async function deleteRecord(storeName: string, id: string): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Error eliminando de IndexedDB"));
      tx.onabort = () => reject(tx.error ?? new Error("Transacción IndexedDB abortada"));
      store.delete(id);
    });
  } finally {
    db.close();
  }
}

async function clearRecords(storeName: string): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Error limpiando IndexedDB"));
      tx.onabort = () => reject(tx.error ?? new Error("Transacción IndexedDB abortada"));
      store.clear();
    });
  } finally {
    db.close();
  }
}

export async function saveVideo(video: StoredVideo): Promise<void> {
  return putRecord(VIDEOS_STORE, video);
}

export async function getAllVideos(): Promise<StoredVideo[]> {
  return getAllRecords(VIDEOS_STORE);
}

export async function deleteVideo(id: string): Promise<void> {
  return deleteRecord(VIDEOS_STORE, id);
}

export async function savePendingFile(file: StoredVideo): Promise<void> {
  return putRecord(PENDING_FILES_STORE, file);
}

export async function getAllPendingFiles(): Promise<StoredVideo[]> {
  return getAllRecords(PENDING_FILES_STORE);
}

export async function deletePendingFile(id: string): Promise<void> {
  return deleteRecord(PENDING_FILES_STORE, id);
}

export async function clearPendingFiles(): Promise<void> {
  return clearRecords(PENDING_FILES_STORE);
}
