import { readFileSync } from 'node:fs';
import { PERSONAS } from '@lab/shared';
import { KeyStore, PagePasswordStore, openGatewayDatabase } from '@lab/gateway';
import { DEMO_CLIENTS } from './config.js';

export function readClientSecrets(
  keyFile: string,
  clientIds: readonly string[] = Object.values(DEMO_CLIENTS).map((client) => client.clientId),
): Readonly<Record<string, string>> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(keyFile, 'utf8')) as unknown;
  } catch (cause) {
    throw new Error(`không đọc được tệp khoá OAuth ${keyFile}: ${cause instanceof Error ? cause.message : String(cause)}`);
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`tệp khoá OAuth ${keyFile} không phải một đối tượng JSON`);
  }
  const secrets = (parsed as { readonly clientSecrets?: unknown }).clientSecrets;
  if (typeof secrets !== 'object' || secrets === null || Array.isArray(secrets)) {
    throw new Error(`tệp khoá OAuth ${keyFile} không có clientSecrets`);
  }
  const map = secrets as Record<string, unknown>;
  const result: Record<string, string> = {};
  for (const clientId of clientIds) {
    const value = map[clientId];
    if (typeof value !== 'string' || value === '') {
      throw new Error(`tệp khoá OAuth ${keyFile} không có bí mật cho ${clientId}`);
    }
    result[clientId] = value;
  }
  return result;
}

export interface SeededPasswords {
  readonly byEmployee: Readonly<Record<string, string>>;
  readonly rows: readonly { readonly employeeId: string; readonly fullName: string; readonly password: string }[];
}

export function seedPagePasswords(dataDir: string): SeededPasswords {
  const db = openGatewayDatabase(dataDir);
  const rows: { employeeId: string; fullName: string; password: string }[] = [];
  const byEmployee: Record<string, string> = {};
  try {
    const pagePasswords = new PagePasswordStore(db);
    void new KeyStore(db);
    for (const persona of Object.values(PERSONAS)) {
      pagePasswords.revokeActiveForEmployee(persona.employeeId);
      const issued = pagePasswords.issue({ employeeId: persona.employeeId });
      byEmployee[persona.employeeId] = issued.rawPassword;
      rows.push({ employeeId: persona.employeeId, fullName: persona.fullName, password: issued.rawPassword });
    }
  } finally {
    db.close();
  }
  return { byEmployee, rows };
}
