const DB_NAME = "todo-app";
const DB_VERSION = 1;
const STORE = "archive";

function transactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error ?? new Error("Transaction aborted"));
  });
}

export function openArchiveDb() {
  return new Promise((resolve, reject) => {
    let request;
    try {
      if (typeof indexedDB === "undefined" || !indexedDB) {
        throw new Error("IndexedDB is not available");
      }
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (error) {
      reject(error);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("archivedAt", "archivedAt");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadArchive(db) {
  const transaction = db.transaction(STORE, "readonly");
  const request = transaction.objectStore(STORE).index("archivedAt").getAll();
  await transactionDone(transaction);
  return request.result.reverse();
}

export async function archiveTodos(db, todos, archivedAt = new Date()) {
  const transaction = db.transaction(STORE, "readwrite");
  const store = transaction.objectStore(STORE);
  const records = todos.map((todo) => ({
    id: todo.id,
    title: todo.title,
    completed: true,
    archivedAt,
  }));
  for (const record of records) store.put(record);
  await transactionDone(transaction);
  return records;
}

export async function deleteArchived(db, id) {
  const transaction = db.transaction(STORE, "readwrite");
  transaction.objectStore(STORE).delete(id);
  await transactionDone(transaction);
}
