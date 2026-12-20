"use client";

import { DRAFT_MEDIA_DB_NAME, DRAFT_MEDIA_STORE_NAME } from "@/shared/lib";

export type DraftPhotoSlot = "signage" | "counter" | "extra";

export interface StoredDraftMediaBlob {
  localId: string;
  kind: "photo" | "audio";
  photoSlot?: DraftPhotoSlot;
  blob: Blob;
  fileName: string;
  mimeType: string;
  durationSec?: number;
  consentLogged?: boolean;
  createdAt: number;
}

const DB_VERSION = 1;

function openDraftMediaDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || typeof window.indexedDB === "undefined") {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DRAFT_MEDIA_DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DRAFT_MEDIA_STORE_NAME)) {
          db.createObjectStore(DRAFT_MEDIA_STORE_NAME, { keyPath: "localId" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveDraftMediaBlob(record: StoredDraftMediaBlob): Promise<boolean> {
  const db = await openDraftMediaDb();
  if (!db) return false;

  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(DRAFT_MEDIA_STORE_NAME, "readwrite");
      tx.objectStore(DRAFT_MEDIA_STORE_NAME).put(record);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
      tx.onabort = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function loadDraftMediaBlob(localId: string): Promise<StoredDraftMediaBlob | null> {
  const db = await openDraftMediaDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DRAFT_MEDIA_STORE_NAME, "readonly");
      const req = tx.objectStore(DRAFT_MEDIA_STORE_NAME).get(localId);
      req.onsuccess = () => {
        const result = (req.result as StoredDraftMediaBlob | undefined) ?? null;
        db.close();
        resolve(result && result.blob instanceof Blob ? result : null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
      tx.onabort = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function deleteDraftMediaBlob(localId: string): Promise<void> {
  const db = await openDraftMediaDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(DRAFT_MEDIA_STORE_NAME, "readwrite");
      tx.objectStore(DRAFT_MEDIA_STORE_NAME).delete(localId);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
      tx.onabort = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function clearAllDraftMediaBlobs(): Promise<void> {
  const db = await openDraftMediaDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(DRAFT_MEDIA_STORE_NAME, "readwrite");
      tx.objectStore(DRAFT_MEDIA_STORE_NAME).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
      tx.onabort = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}
