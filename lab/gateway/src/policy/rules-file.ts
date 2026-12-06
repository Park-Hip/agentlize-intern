import { randomBytes } from 'node:crypto';
import {
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { RULES_PATH_ENV } from '@lab/shared';
import { DEFAULT_RULES_PATH } from './engine.js';
import { rulesSchema, type Rules } from './schema.js';

export const RULES_FILE = 'rules.json';
export const RULES_HISTORY_DIR = 'rules-history';

const HISTORY_FILE = /^v([1-9][0-9]*)\.json$/;

export type LoadedRules =
  | { readonly ok: true; readonly rules: Rules }
  | { readonly ok: false; readonly detail: string };

export function resolveRulesPath(dataDir: string, env: NodeJS.ProcessEnv = process.env): string {
  const configured = env[RULES_PATH_ENV];
  if (configured !== undefined && configured.trim() !== '') {
    return resolve(configured);
  }
  return join(dataDir, RULES_FILE);
}

export function seedRulesFile(rulesPath: string, sourcePath: string = DEFAULT_RULES_PATH): boolean {
  mkdirSync(dirname(rulesPath), { recursive: true });
  try {
    copyFileSync(sourcePath, rulesPath, constants.COPYFILE_EXCL);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') return false;
    throw error;
  }
}

export function loadRules(rulesPath: string): LoadedRules {
  try {
    const text = readFileSync(rulesPath, 'utf8').replace(/^\uFEFF/, '');
    return { ok: true, rules: rulesSchema.parse(JSON.parse(text) as unknown) };
  } catch (error) {
    const missing = (error as NodeJS.ErrnoException).code === 'ENOENT';
    return {
      ok: false,
      detail: missing ? 'Chưa có file luật' : 'File luật không đọc được hoặc không đúng schema',
    };
  }
}

export function historyVersions(rulesPath: string): readonly number[] {
  let entries: readonly string[];
  try {
    entries = readdirSync(join(dirname(rulesPath), RULES_HISTORY_DIR));
  } catch {
    return [];
  }

  const versions: number[] = [];
  for (const entry of entries) {
    const match = HISTORY_FILE.exec(entry);
    if (match !== null) versions.push(Number(match[1]));
  }
  return versions;
}

export function writeRules(rulesPath: string, rules: Rules): void {
  const checked = rulesSchema.parse(rules);
  const text = `${JSON.stringify(checked, null, 2)}\n`;

  const folder = dirname(rulesPath);
  const historyFolder = join(folder, RULES_HISTORY_DIR);
  mkdirSync(historyFolder, { recursive: true });

  const stamp = `${process.pid}-${randomBytes(6).toString('hex')}`;
  const nextPath = join(folder, `.rules-${stamp}.tmp`);
  const historyNext = join(historyFolder, `.v${checked.version}-${stamp}.tmp`);
  const historyPath = join(historyFolder, `v${checked.version}.json`);
  const historyExisted = existsSync(historyPath);

  writeFileSync(nextPath, text, 'utf8');
  try {
    writeFileSync(historyNext, text, 'utf8');
    renameSync(historyNext, historyPath);
  } catch (error) {
    rmSync(nextPath, { force: true });
    rmSync(historyNext, { force: true });
    throw error;
  }

  try {
    renameSync(nextPath, rulesPath);
  } catch (error) {
    rmSync(nextPath, { force: true });
    if (!historyExisted) rmSync(historyPath, { force: true });
    throw error;
  }
}

export function resetRulesFile(rulesPath: string, sourcePath: string = DEFAULT_RULES_PATH): Rules {
  const loaded = loadRules(sourcePath);
  if (!loaded.ok) {
    throw new Error(`Cannot load base rules from ${sourcePath}: ${loaded.detail}`);
  }
  const folder = dirname(rulesPath);
  mkdirSync(folder, { recursive: true });
  const stamp = `${process.pid}-${randomBytes(6).toString('hex')}`;
  const nextPath = join(folder, `.rules-reset-${stamp}.tmp`);
  const text = `${JSON.stringify(loaded.rules, null, 2)}\n`;
  writeFileSync(nextPath, text, 'utf8');
  try {
    renameSync(nextPath, rulesPath);
  } catch (error) {
    rmSync(nextPath, { force: true });
    throw error;
  }
  rmSync(join(folder, RULES_HISTORY_DIR), { recursive: true, force: true });
  return loaded.rules;
}
