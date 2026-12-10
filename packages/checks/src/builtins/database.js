import { Check, bindCheck } from "../interfaces/check.js";
import { compileDatabaseCheck, runDatabaseCheck } from "./sqlite-query.js";

/** Database checks use the same SQLite assertions as sqlite_query. */
export class DatabaseCheck extends Check {
  yamlKey = "database";
  type = "sqlite_query";

  tryCompile(item) {
    if (!item.database) return null;
    return compileDatabaseCheck(item.database, this.type);
  }

  async verify(check, context) {
    return runDatabaseCheck(check, context.workspace);
  }
}

const bound = bindCheck(new DatabaseCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;
