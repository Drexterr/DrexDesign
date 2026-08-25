import { DatabaseSync } from 'node:sqlite';
import * as path from 'path';
import * as fs from 'fs';
import { DesignDocument } from '../../scene-graph/src/types.js';

export interface VersionRecord {
  version: number;
  doc: DesignDocument;
  imagePath: string;
  changeSummary: string;
  createdBy: 'ai' | 'user';
  createdAt: string;
}

export interface DesignSession {
  id: string;
  brief: string;
  currentDoc: DesignDocument;
  versions: VersionRecord[];
  brandKitId: string;
}

/**
 * Real, on-disk persistence via Node's built-in `node:sqlite` (stable since
 * Node 22, no native build step / node-gyp dependency — unlike better-sqlite3).
 * Replaces the previous static in-memory object, which lost every session on
 * a server restart. Public API is unchanged from the in-memory version so no
 * caller needed to change.
 */
const dataDir = path.resolve(process.cwd(), 'output');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
const db = new DatabaseSync(path.join(dataDir, 'drexdesign.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    brief TEXT NOT NULL,
    brand_kit_id TEXT NOT NULL,
    current_doc TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS versions (
    session_id TEXT NOT NULL,
    version INTEGER NOT NULL,
    doc TEXT NOT NULL,
    image_path TEXT NOT NULL DEFAULT '',
    change_summary TEXT NOT NULL,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (session_id, version)
  );
  CREATE TABLE IF NOT EXISTS brand_kits (
    id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'seed',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`);

function rowToVersion(row: any): VersionRecord {
  return {
    version: row.version,
    doc: JSON.parse(row.doc),
    imagePath: row.image_path,
    changeSummary: row.change_summary,
    createdBy: row.created_by,
    createdAt: row.created_at
  };
}

export class DocumentDatabase {
  public static createSession(
    id: string,
    brief: string,
    initialDoc: DesignDocument,
    brandKitId = 'atelier_calm',
    initialImagePath = ''
  ): DesignSession {
    const now = new Date().toISOString();
    const docJson = JSON.stringify(initialDoc);

    db.prepare(
      `INSERT INTO sessions (id, brief, brand_kit_id, current_doc, created_at) VALUES (?, ?, ?, ?, ?)`
    ).run(id, brief, brandKitId, docJson, now);

    db.prepare(
      `INSERT INTO versions (session_id, version, doc, image_path, change_summary, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(id, initialDoc.version || 1, docJson, initialImagePath, 'Initial AI Generation', 'ai', now);

    return this.getSession(id)!;
  }

  public static getSession(id: string): DesignSession | undefined {
    const sessionRow = db.prepare(`SELECT * FROM sessions WHERE id = ?`).get(id) as any;
    if (!sessionRow) return undefined;

    const versionRows = db.prepare(`SELECT * FROM versions WHERE session_id = ? ORDER BY version ASC`).all(id) as any[];

    return {
      id: sessionRow.id,
      brief: sessionRow.brief,
      brandKitId: sessionRow.brand_kit_id,
      currentDoc: JSON.parse(sessionRow.current_doc),
      versions: versionRows.map(rowToVersion)
    };
  }

  public static getDocument(id: string): DesignDocument | undefined {
    const row = db.prepare(`SELECT current_doc FROM sessions WHERE id = ?`).get(id) as any;
    return row ? JSON.parse(row.current_doc) : undefined;
  }

  public static saveVersion(
    id: string,
    doc: DesignDocument,
    changeSummary: string,
    createdBy: 'ai' | 'user',
    imagePath = ''
  ): void {
    const exists = db.prepare(`SELECT 1 FROM sessions WHERE id = ?`).get(id);
    if (!exists) return;

    const now = new Date().toISOString();
    const docJson = JSON.stringify(doc);

    db.prepare(`UPDATE sessions SET current_doc = ? WHERE id = ?`).run(docJson, id);

    const existingVersion = db.prepare(`SELECT image_path FROM versions WHERE session_id = ? AND version = ?`).get(id, doc.version) as any;
    if (existingVersion) {
      db.prepare(
        `UPDATE versions SET doc = ?, image_path = ?, change_summary = ?, created_by = ?, created_at = ? WHERE session_id = ? AND version = ?`
      ).run(docJson, imagePath || existingVersion.image_path, changeSummary, createdBy, now, id, doc.version);
    } else {
      db.prepare(
        `INSERT INTO versions (session_id, version, doc, image_path, change_summary, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(id, doc.version, docJson, imagePath, changeSummary, createdBy, now);
    }
  }

  public static restoreVersion(id: string, targetVersion: number): DesignDocument | undefined {
    const session = this.getSession(id);
    if (!session) return undefined;

    const record = session.versions.find(v => v.version === targetVersion);
    if (!record) return undefined;

    const restoredDoc: DesignDocument = JSON.parse(JSON.stringify(record.doc));
    restoredDoc.version = session.currentDoc.version + 1;
    this.saveVersion(id, restoredDoc, `Restored version ${targetVersion}`, 'user', record.imagePath);
    return restoredDoc;
  }
}

export interface BrandKitRecord<T = any> {
  id: string;
  data: T;
  /** 'seed' = one of the two built-in starting presets, never user-created.
   *  'user' = created by a real user/agent session — 'seed' kits are safe
   *  defaults to fall back on, 'user' kits are what discovery should prefer. */
  source: 'seed' | 'user';
  createdAt: string;
  updatedAt: string;
}

/**
 * Real, on-disk, persistent brand kit store — shares the same SQLite
 * connection/file as DocumentDatabase above. Generic over the stored shape
 * so this file doesn't need to import ParsedBrandGuidelines (avoids a
 * circular import; brand-guidelines-parser.ts imports this store, not the
 * other way around).
 */
export class BrandKitStore {
  public static save<T>(id: string, data: T, source: 'seed' | 'user' = 'user'): void {
    const now = new Date().toISOString();
    const dataJson = JSON.stringify(data);
    const existing = db.prepare(`SELECT id FROM brand_kits WHERE id = ?`).get(id);
    if (existing) {
      db.prepare(`UPDATE brand_kits SET data = ?, source = ?, updated_at = ? WHERE id = ?`).run(dataJson, source, now, id);
    } else {
      db.prepare(`INSERT INTO brand_kits (id, data, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`).run(id, dataJson, source, now, now);
    }
  }

  public static get<T>(id: string): BrandKitRecord<T> | undefined {
    const row = db.prepare(`SELECT * FROM brand_kits WHERE id = ?`).get(id) as any;
    if (!row) return undefined;
    return { id: row.id, data: JSON.parse(row.data), source: row.source, createdAt: row.created_at, updatedAt: row.updated_at };
  }

  public static list<T>(): BrandKitRecord<T>[] {
    const rows = db.prepare(`SELECT * FROM brand_kits ORDER BY updated_at DESC`).all() as any[];
    return rows.map(row => ({ id: row.id, data: JSON.parse(row.data), source: row.source, createdAt: row.created_at, updatedAt: row.updated_at }));
  }

  public static has(id: string): boolean {
    return !!db.prepare(`SELECT 1 FROM brand_kits WHERE id = ?`).get(id);
  }

  public static delete(id: string): void {
    db.prepare(`DELETE FROM brand_kits WHERE id = ?`).run(id);
  }
}
