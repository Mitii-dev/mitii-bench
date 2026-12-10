import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { parse } from "@babel/parser";
import { result } from "../shared/result.js";
import { Check, bindCheck } from "../interfaces/check.js";

export class AstCheck extends Check {
  yamlKey = "ast";
  type = "ast";

  tryCompile(item) {
    if (!item.ast) return null;
    const opts = item.ast;
    if (!opts.file) throw new Error("ast check requires file");
    return {
      type: this.type,
      label: "ast",
      file: opts.file,
      assertions: opts.assertions ?? [{ syntaxValid: true }],
    };
  }

  async verify(check, context) {
    return runAstCheck(check, context.workspace);
  }
}

const bound = bindCheck(new AstCheck());
export const type = bound.type;
export const yamlKey = bound.yamlKey;
export const tryCompile = bound.tryCompile;
export const verify = bound.verify;
export const instance = bound.instance;

export function runAstCheck(check, workspace) {
  const path = join(workspace, check.file);
  if (!existsSync(path)) return result(false, `ast file not found: ${check.file}`);
  const source = readFileSync(path, "utf8");

  let ast;
  try {
    ast = parse(source, {
      sourceType: "module",
      plugins: ["jsx", "typescript"],
      errorRecovery: false,
    });
  } catch (error) {
    const wantsSyntax = (check.assertions ?? []).some((item) => item.syntaxValid);
    if (wantsSyntax || (check.assertions ?? []).length === 0) {
      return result(false, `syntax error in ${check.file}: ${error.message}`);
    }
    return result(false, `syntax error in ${check.file}: ${error.message}`);
  }

  const imports = new Set();
  const exports = new Set();
  for (const node of ast.program.body) {
    if (node.type === "ImportDeclaration") imports.add(node.source.value);
    if (node.type === "ExportDefaultDeclaration") exports.add("default");
    if (node.type === "ExportNamedDeclaration") {
      if (node.declaration?.id?.name) exports.add(node.declaration.id.name);
      if (node.declaration?.declarations) {
        for (const decl of node.declaration.declarations) {
          if (decl.id?.name) exports.add(decl.id.name);
        }
      }
      for (const spec of node.specifiers ?? []) {
        if (spec.exported?.name) exports.add(spec.exported.name);
      }
    }
  }

  for (const assertion of check.assertions ?? []) {
    if (assertion.syntaxValid === false) continue;
    if (assertion.hasImport && !imports.has(assertion.hasImport)) {
      return result(false, `${check.file} does not import ${assertion.hasImport}`);
    }
    if (assertion.hasExport && !exports.has(assertion.hasExport)) {
      return result(false, `${check.file} does not export ${assertion.hasExport}`);
    }
  }

  return result(true, `ast ok: ${check.file}`);
}
