import { existsSync } from "node:fs";
import { join } from "node:path";
import { openReadonlyDatabase } from "./sqlite-db.js";
import { result } from "../shared/result.js";
import { Check, bindCheck } from "../interfaces/check.js";

export function compileDatabaseCheck(opts, type) {
  return { type, ...opts };
}

export function runDatabaseCheck(check, workspace) {
  const dbPath = join(workspace, check.dbPath);
  if (!existsSync(dbPath)) return result(false, `sqlite db not found: ${check.dbPath}`);
  const db = openReadonlyDatabase(dbPath);
  try {
    const rows = db.prepare(check.sql).all();
    if (check.count !== undefined) {
      return result(rows.length === check.count, `${rows.length} rows`);
    }
    if (check.minRows !== undefined) {
      return result(rows.length >= check.minRows, `${rows.length} rows`);
    }
    const row = rows[check.row ?? 0];
    const actual = row ? row[check.column] : undefined;
    if (check.equals !== undefined) {
      return result(
        row !== undefined && String(actual) === String(check.equals),
        `row ${check.row ?? 0}.${check.column} = ${actual}`,
      );
    }
    if (check.minimum !== undefined) {
      return result(
        row !== undefined && Number(actual) >= check.minimum,
        `row ${check.row ?? 0}.${check.column} = ${actual}`,
      );
    }
    return result(rows.length > 0, `${rows.length} rows`);
  } finally {
    db.close();
  }
}

export class SqliteQueryCheck extends Check {
  yamlKey = "sqlite_query";
  type = "sqlite_query";

  tryCompile(item) {
    if (!item.sqlite_query) return null;
    return compileDatabaseCheck(item.sqlite_query, this.type);
  }

  async verify(check, context) {
    return runDatabaseCheck(check, context.workspace);
  }
}

const bound = bindCheck(new SqliteQueryCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;
