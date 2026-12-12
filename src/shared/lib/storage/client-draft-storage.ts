export const VISIT_DRAFT_STORAGE_NAME = "outlet-scout:visit-draft:v1";
export const DRAFT_MEDIA_DB_NAME = "outlet-scout-drafts";
export const DRAFT_MEDIA_STORE_NAME = "pending-media";

export function clearClientDraftStorage(): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(VISIT_DRAFT_STORAGE_NAME);
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }

  if (typeof window.indexedDB === "undefined") return;
  try {
    const req = window.indexedDB.open(DRAFT_MEDIA_DB_NAME, 1);
    req.onsuccess = () => {
      const db = req.result;
      try {
        if (db.objectStoreNames.contains(DRAFT_MEDIA_STORE_NAME)) {
          const tx = db.transaction(DRAFT_MEDIA_STORE_NAME, "readwrite");
          tx.objectStore(DRAFT_MEDIA_STORE_NAME).clear();
          tx.oncomplete = () => db.close();
          tx.onerror = () => db.close();
          tx.onabort = () => db.close();
        } else {
          db.close();
        }
      } catch {
        db.close();
      }
    };
  } catch {
    // Ignore IndexedDB cleanup errors on sign-out.
  }
}
