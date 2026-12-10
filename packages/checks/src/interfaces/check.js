/**
 * Base class for one check type.
 *
 * A library integration should extend this class in its own file,
 * then register the class with registerCheckClass().
 */
export class Check {
  /** Author-facing YAML key, such as "ui" or "http". */
  yamlKey = "";

  /**
   * Internal verifier key.
   * Leave null when this check compiles into another type, such as command.
   */
  type = null;

  /**
   * @param {object} _item
   * @returns {object|object[]|null}
   */
  tryCompile(_item) {
    return null;
  }

  /**
   * @param {object} _check
   * @param {object} _context
   * @returns {Promise<object>|object}
   */
  async verify(_check, _context) {
    throw new Error(`${this.constructor.name} does not implement verify()`);
  }
}

/** Turn a class instance into the module shape the compiler and verifier already use. */
export function bindCheck(instance) {
  if (!(instance instanceof Check)) {
    throw new Error("check implementation must extend Check");
  }
  if (typeof instance.yamlKey !== "string" || instance.yamlKey.length === 0) {
    throw new Error(`${instance.constructor.name} must set yamlKey`);
  }
  const mod = {
    yamlKey: instance.yamlKey,
    type: instance.type ?? undefined,
    tryCompile: (item) => instance.tryCompile(item),
    instance,
  };
  if (instance.type) {
    mod.verify = (check, context) => instance.verify(check, context);
  }
  return mod;
}

export function assertCheckInstance(instance, name = "check") {
  if (!(instance instanceof Check)) {
    throw new Error(`${name} must extend Check`);
  }
  bindCheck(instance);
  if (instance.type != null && typeof instance.verify !== "function") {
    throw new Error(`${name} must implement verify(check, context)`);
  }
  return true;
}
