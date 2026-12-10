import { stopSuiteServer } from "../shared/suite.js";
import { result } from "../shared/result.js";
import { Check, bindCheck } from "../interfaces/check.js";

export class StopCheck extends Check {
  yamlKey = "stop";
  type = "stop";

  tryCompile(item) {
    if (item.stop !== true && !(item.stop && typeof item.stop === "object")) return null;
    return { type: this.type, label: "stop" };
  }

  async verify(check, context) {
    if (!context.suite) {
      return result(false, "suite context missing");
    }
    const out = await stopSuiteServer(context.suite);
    return result(true, out.details);
  }
}

const bound = bindCheck(new StopCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;
