import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SECRET_KEYS = new Set(['LAB_SERVICE_KEY', 'CONSOLE_PASSWORD']);
const deployDir = dirname(fileURLToPath(import.meta.url));

export function parseEnvLines(text) {
  const entries = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    const eq = rawLine.indexOf('=');
    if (eq <= 0) continue;
    const key = rawLine.slice(0, eq).trim();
    const value = rawLine.slice(eq + 1).trim();
    entries.push({ key, value });
  }
  return entries;
}

export function generateSecret() {
  return randomBytes(32).toString('base64url');
}

export function generateEnvContent(templateText, existingText = '', rotateSecrets = false) {
  const existingMap = new Map();
  if (existingText !== '') {
    for (const item of parseEnvLines(existingText)) {
      existingMap.set(item.key, item.value);
    }
  }

  const lines = [];
  for (const item of parseEnvLines(templateText)) {
    if (SECRET_KEYS.has(item.key)) {
      const prev = existingMap.get(item.key) ?? '';
      const chosen = !rotateSecrets && prev.length >= 16 ? prev : generateSecret();
      lines.push(`${item.key}=${chosen}`);
    } else {
      const prev = existingMap.get(item.key);
      const chosen = prev !== undefined && prev !== '' ? prev : item.value;
      lines.push(`${item.key}=${chosen}`);
    }
  }
  return `${lines.join('\n')}\n`;
}

export function setupEnvFile(options = {}) {
  const targetDir = resolve(options.dir ?? deployDir);
  const examplePath = join(targetDir, '.env.example');
  const envPath = join(targetDir, '.env');
  const force = options.force === true;
  const rotate = options.rotate === true;

  if (!existsSync(examplePath)) {
    throw new Error(`missing template ${examplePath}`);
  }
  if (existsSync(envPath) && !force && !rotate) {
    return { created: false, envPath };
  }

  const templateText = readFileSync(examplePath, 'utf8');
  const existingText = existsSync(envPath) && rotate ? readFileSync(envPath, 'utf8') : '';
  const content = generateEnvContent(templateText, existingText, force || rotate);

  const tmpPath = `${envPath}.${randomBytes(6).toString('hex')}.tmp`;
  try {
    writeFileSync(tmpPath, content, { encoding: 'utf8', mode: 0o600 });
    renameSync(tmpPath, envPath);
  } catch (error) {
    rmSync(tmpPath, { force: true });
    throw error;
  }

  return { created: true, envPath };
}

const isMain = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const args = new Set(process.argv.slice(2));
  const force = args.has('--force');
  const rotate = args.has('--rotate');
  const result = setupEnvFile({ force, rotate });
  if (!result.created) {
    process.stdout.write(`Đã có sẵn tệp ${result.envPath}; giữ nguyên. Chạy kèm --rotate để xoay khoá bí mật hoặc --force để tạo lại từ mẫu.\n`);
  } else {
    process.stdout.write(`Đã ghi khoá dịch vụ và mật khẩu trang điều khiển mới vào ${result.envPath} (quyền 0600, git bỏ qua).\n`);
  }
}
