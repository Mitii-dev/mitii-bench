import { result } from "../shared/result.js";
import { Check, bindCheck } from "../interfaces/check.js";

export class OutputNotEmptyCheck extends Check {
  yamlKey = "output_not_empty";
  type = "output_not_empty";

  async verify(check, context) {
    const length = String(context.output ?? "").trim().length;
    return result(length > 0, `${length} characters`);
  }
}

const bound = bindCheck(new OutputNotEmptyCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;
