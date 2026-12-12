import type { Draft } from "./invitation";

let opening: Promise<IDBDatabase> | undefined;

function open(): Promise<IDBDatabase> {
  if (opening) return opening;
  const connection = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("dawat-studio", 1);
    let expired = false;
    function fail() {
      expired = true;
      clearTimeout(timer);
      reject(Error("device-storage"));
    }
    const timer = setTimeout(fail, 3500);
    request.onblocked = fail;
    request.onerror = fail;
    request.onupgradeneeded = () => {
      if (expired) request.transaction?.abort();
      else if (!request.result.objectStoreNames.contains("drafts")) request.result.createObjectStore("drafts");
    };
    request.onsuccess = () => {
      clearTimeout(timer);
      const db = request.result;
      if (expired) {
        db.close();
        return;
      }
      db.onversionchange = () => {
        if (opening === connection) opening = undefined;
        db.close();
      };
      db.onclose = () => {
        if (opening === connection) opening = undefined;
      };
      resolve(db);
    };
  });
  opening = connection;
  void connection.catch(() => {
    if (opening === connection) opening = undefined;
  });
  return connection;
}

async function transact<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("drafts", mode);
    const request = operation(tx.objectStore("drafts"));
    const timer = setTimeout(() => {
      try { tx.abort(); } catch {}
      reject(Error("device-storage"));
    }, 7000);
    tx.oncomplete = () => {
      clearTimeout(timer);
      resolve(request.result);
    };
    tx.onerror = tx.onabort = () => {
      clearTimeout(timer);
      reject(tx.error ?? Error("device-storage"));
    };
  });
}

export async function loadDraft(): Promise<Draft | null> {
  const draft = await transact("readonly", store => store.get("current"));
  if (draft === undefined || draft === null) return null;
  if (draft.version !== 1 || !draft.invitation?.facts || !draft.invitation?.design ||
      !Array.isArray(draft.references) || typeof draft.brief !== "string") throw Error("unreadable-draft");
  return draft;
}

export async function saveDraft(draft: Draft) {
  await transact("readwrite", store => store.put(draft, "current"));
}
