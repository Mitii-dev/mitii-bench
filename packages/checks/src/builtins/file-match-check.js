import { runFileMatchCheck } from "./file-match.js";
import { Check, bindCheck } from "../interfaces/check.js";

export class FileMatchCheck extends Check {
  yamlKey = "fileMatch";
  type = "file_match";

  tryCompile(item) {
    if (!item.fileMatch) return null;
    const paths =
      item.fileMatch.files ?? (item.fileMatch.file ? [item.fileMatch.file] : []);
    return {
      type: this.type,
      paths,
      patterns: item.fileMatch.patterns,
      mode: item.fileMatch.mode ?? "all",
    };
  }

  async verify(check, context) {
    return runFileMatchCheck(check, context.workspace);
  }
}

const bound = bindCheck(new FileMatchCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;
