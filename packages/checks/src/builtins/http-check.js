import { runHttpCheck } from "./http.js";
import { Check, bindCheck } from "../interfaces/check.js";

export class HttpCheck extends Check {
  yamlKey = "http";
  type = "http";

  tryCompile(item) {
    if (!item.http) return null;
    return { type: this.type, ...item.http };
  }

  async verify(check, context) {
    return runHttpCheck(check, context.workspace, context);
  }
}

const bound = bindCheck(new HttpCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;
