import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

// Load authored TypeScript without adding a test framework or emitting files.
const cache = new Map();
export function load(file) {
  const path = resolve(file);
  if (cache.has(path)) return cache.get(path);
  const module = { exports: {} };
  cache.set(path, module.exports);
  const source = ts.transpileModule(readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  runInNewContext(source, { module, exports: module.exports, URL, require: name => {
    assert(name.startsWith('.'), `${file} must not depend on runtime services`);
    return load(resolve(dirname(path), `${name}.ts`));
  } }, { filename: path });
  return module.exports;
}
