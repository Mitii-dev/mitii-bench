export const LATEST_VERSION = 3;

export function normalizeTitle(title) {
  return String(title ?? "")
    .trim()
    .toLowerCase();
}

function migrateToV1(db) {
  if (!db.objectStoreNames.contains("records")) {
    const records = db.createObjectStore("records", { keyPath: "id" });
    records.createIndex("category", "category", { unique: false });
  }
}

function migrateToV2(db, transaction, done) {
  if (!db.objectStoreNames.contains("settings")) {
    db.createObjectStore("settings", { keyPath: "key" });
  }

  const records = transaction.objectStore("records");

  if (!records.indexNames.contains("status")) {
    records.createIndex("status", "status", { unique: false });
  }

  const request = records.openCursor();

  request.onsuccess = () => {
    const cursor = request.result;

    if (!cursor) {
      done();
      return;
    }

    const record = cursor.value;

    if (!record.status) {
      record.status = "active";
      cursor.update(record);
    }

    cursor.continue();
  };
}

function migrateToV3(db, transaction, done) {
  if (!db.objectStoreNames.contains("audit")) {
    db.createObjectStore("audit", { keyPath: "id" });
  }

  const records = transaction.objectStore("records");

  if (!records.indexNames.contains("updatedAt")) {
    records.createIndex("updatedAt", "updatedAt", { unique: false });
  }

  const request = records.openCursor();

  request.onsuccess = () => {
    const cursor = request.result;

    if (!cursor) {
      done?.();
      return;
    }

    const record = cursor.value;
    record.normalizedTitle = normalizeTitle(record.title);
    cursor.update(record);
    cursor.continue();
  };
}

export function applyMigrations(db, transaction, oldVersion, newVersion) {
  if (oldVersion < 1 && newVersion >= 1) {
    migrateToV1(db);
  }

  const runV3 = () => {
    if (oldVersion < 3 && newVersion >= 3) {
      migrateToV3(db, transaction);
    }
  };

  if (oldVersion < 2 && newVersion >= 2) {
    migrateToV2(db, transaction, runV3);
    return;
  }

  runV3();
}

export function openDatabase(name, version, handlers = {}) {
  return new Promise((resolve, reject) => {
    if (!name.trim()) {
      reject(new Error("Database name is required."));
      return;
    }

    if (!Number.isInteger(version) || version < 1 || version > LATEST_VERSION) {
      reject(new Error("Database version must be 1, 2, or 3."));
      return;
    }

    let migrationError = null;
    let upgradeStarted = false;
    let request;

    try {
      request = indexedDB.open(name, version);
    } catch (error) {
      reject(error);
      return;
    }

    request.onblocked = () => handlers.onBlocked?.();

    request.onupgradeneeded = (event) => {
      upgradeStarted = true;

      const db = request.result;
      const transaction = request.transaction;

      transaction.onabort = () => {
        migrationError =
          transaction.error ||
          migrationError ||
          new Error("The schema upgrade transaction was aborted.");
      };

      try {
        handlers.onMigration?.({
          oldVersion: event.oldVersion,
          newVersion: event.newVersion,
        });

        handlers.beforeMigration?.({
          db,
          transaction,
          oldVersion: event.oldVersion,
          newVersion: event.newVersion,
        });

        applyMigrations(db, transaction, event.oldVersion, event.newVersion);
      } catch (error) {
        migrationError = error;

        try {
          transaction.abort();
        } catch {
          // The transaction may already have aborted.
        }
      }
    };

    request.onerror = () => {
      reject(
        migrationError ||
          request.error ||
          new Error("Unable to open the database."),
      );
    };

    request.onsuccess = () => {
      const db = request.result;

      db.onversionchange = () => {
        db.close();
        handlers.onVersionChange?.();
      };

      db.onclose = () => handlers.onClose?.();

      resolve({ db, upgraded: upgradeStarted });
    };
  });
}

export function addRecord(db, record) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("records", "readwrite");
    const store = transaction.objectStore("records");

    const value = {
      id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      title: record.title.trim(),
      category: record.category.trim(),
    };

    if (db.version >= 2) {
      value.status = "active";
    }

    if (db.version >= 3) {
      value.updatedAt = new Date().toISOString();
      value.normalizedTitle = normalizeTitle(record.title);
    }

    const request = store.add(value);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    transaction.onabort = () =>
      reject(transaction.error || new Error("Record insert aborted."));
  });
}

export function getRecords(db) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("records", "readonly");
    const request = transaction.objectStore("records").getAll();

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
