import { result } from "../shared/result.js";
import { Check, bindCheck } from "../interfaces/check.js";

export class AgentExitCheck extends Check {
  yamlKey = "agent_exit";
  type = "agent_exit";

  async verify(check, context) {
    return result(context.agentExitCode === check.equals, `exit ${context.agentExitCode}`);
  }
}

const bound = bindCheck(new AgentExitCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;
