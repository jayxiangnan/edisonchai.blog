import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

type DatabaseGlobal = typeof globalThis & { edisonDatabase?: DatabaseSync };

export function databasePath() {
  return process.env.DATABASE_PATH || path.join(process.cwd(), ".data", "edisonchai.sqlite");
}

export function database(): DatabaseSync {
  const global = globalThis as DatabaseGlobal;
  if (global.edisonDatabase) return global.edisonDatabase;
  const file = databasePath();
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  fs.chmodSync(file, 0o600);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS documents (
      kind TEXT NOT NULL, key TEXT NOT NULL, parent TEXT NOT NULL DEFAULT '',
      data TEXT NOT NULL, updated_at TEXT NOT NULL,
      PRIMARY KEY (kind, key, parent)
    );
    CREATE INDEX IF NOT EXISTS documents_parent ON documents(kind, parent);
    CREATE TABLE IF NOT EXISTS revisions (
      id INTEGER PRIMARY KEY, kind TEXT NOT NULL, key TEXT NOT NULL,
      parent TEXT NOT NULL, data TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS media_blobs (
      key TEXT PRIMARY KEY, mime TEXT NOT NULL, bytes BLOB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS page_views (
      kind TEXT NOT NULL, key TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (kind, key)
    );
  `);
  global.edisonDatabase = db;
  return db;
}

export function getDocument<T>(kind: string, key: string, parent = ""): T | undefined {
  const row = database()
    .prepare("SELECT data FROM documents WHERE kind=? AND key=? AND parent=?")
    .get(kind, key, parent);
  return row ? (JSON.parse(String(row.data)) as T) : undefined;
}

export function listDocuments<T>(kind: string, parent = ""): T[] {
  return database()
    .prepare("SELECT data FROM documents WHERE kind=? AND parent=? ORDER BY key")
    .all(kind, parent)
    .map((row) => JSON.parse(String(row.data)) as T);
}

let transactionDepth = 0;

export function transaction<T>(work: () => T): T {
  const db = database();
  const depth = transactionDepth;
  const savepoint = `nested_${depth}`;
  db.exec(depth ? `SAVEPOINT ${savepoint}` : "BEGIN IMMEDIATE");
  transactionDepth++;
  try {
    const result = work();
    db.exec(depth ? `RELEASE ${savepoint}` : "COMMIT");
    return result;
  } catch (error) {
    db.exec(depth ? `ROLLBACK TO ${savepoint}; RELEASE ${savepoint}` : "ROLLBACK");
    throw error;
  } finally {
    transactionDepth--;
  }
}

function saveRevision(kind: string, key: string, parent: string) {
  database()
    .prepare(
      `INSERT INTO revisions(kind,key,parent,data,created_at)
    SELECT kind,key,parent,data,? FROM documents WHERE kind=? AND key=? AND parent=?`,
    )
    .run(new Date().toISOString(), kind, key, parent);
}

export function putDocument<T>(kind: string, key: string, data: T, parent = "") {
  transaction(() => {
    saveRevision(kind, key, parent);
    database()
      .prepare(
        `INSERT INTO documents(kind,key,parent,data,updated_at) VALUES(?,?,?,?,?)
      ON CONFLICT(kind,key,parent) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at`,
      )
      .run(kind, key, parent, JSON.stringify(data), new Date().toISOString());
  });
}

export function deleteDocument(kind: string, key: string, parent = "") {
  transaction(() => {
    saveRevision(kind, key, parent);
    database()
      .prepare("DELETE FROM documents WHERE kind=? AND key=? AND parent=?")
      .run(kind, key, parent);
  });
}

export function putMedia(key: string, mime: string, bytes: Uint8Array) {
  database()
    .prepare(
      "INSERT INTO media_blobs(key,mime,bytes) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET mime=excluded.mime,bytes=excluded.bytes",
    )
    .run(key, mime, bytes);
}

export function getMedia(key: string) {
  const row = database().prepare("SELECT mime,bytes FROM media_blobs WHERE key=?").get(key);
  return row ? { mime: String(row.mime), bytes: row.bytes as Uint8Array } : undefined;
}

export function deleteMedia(key: string) {
  database().prepare("DELETE FROM media_blobs WHERE key=?").run(key);
}

export function allDocuments<T>(kind: string): T[] {
  return database()
    .prepare("SELECT data FROM documents WHERE kind=? ORDER BY parent,key")
    .all(kind)
    .map((row) => JSON.parse(String(row.data)) as T);
}

export function mediaInfo(key: string) {
  const row = database()
    .prepare("SELECT mime, length(bytes) AS size FROM media_blobs WHERE key=?")
    .get(key);
  return row ? { mime: String(row.mime), size: Number(row.size) } : undefined;
}

export function mediaSlice(key: string, start: number, length: number) {
  const row = database()
    .prepare("SELECT substr(bytes, ?, ?) AS bytes FROM media_blobs WHERE key=?")
    .get(start + 1, length, key);
  return row?.bytes as Uint8Array | undefined;
}
