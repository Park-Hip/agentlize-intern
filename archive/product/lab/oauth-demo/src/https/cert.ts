import { createHash, generateKeyPairSync, randomBytes, sign, type KeyObject } from 'node:crypto';
import {
  bitString,
  boolean,
  explicit,
  integer,
  octetString,
  oid,
  sequence,
  setOf,
  smallInteger,
  tlv,
  utcTime,
  utf8String,
} from './asn1.js';

export const DEMO_HOSTNAMES = ['localhost', 'gateway.localhost', 'app-a.localhost', 'app-b.localhost'] as const;

export const DEMO_IP_ADDRESSES = ['127.0.0.1'] as const;

const OID_COMMON_NAME = '2.5.4.3';
const OID_ORGANIZATION = '2.5.4.10';
const OID_ORGANIZATIONAL_UNIT = '2.5.4.11';
const OID_BASIC_CONSTRAINTS = '2.5.29.19';
const OID_KEY_USAGE = '2.5.29.15';
const OID_SUBJECT_ALT_NAME = '2.5.29.17';
const OID_EXTENDED_KEY_USAGE = '2.5.29.37';
const OID_SERVER_AUTH = '1.3.6.1.5.5.7.3.1';
const OID_ECDSA_WITH_SHA256 = '1.2.840.10045.4.3.2';

export interface DemoCertificate {
  readonly cert: string;
  readonly key: string;
  readonly ca: string;
  readonly spkiSha256: string;
  readonly hostnames: readonly string[];
}

export interface DemoCertificateOptions {
  readonly hostnames?: readonly string[];
  readonly ipAddresses?: readonly string[];
}

function subjectName(commonName: string): Buffer {
  return sequence(
    setOf(sequence(oid(OID_ORGANIZATION), utf8String('Lab'))),
    setOf(sequence(oid(OID_ORGANIZATIONAL_UNIT), utf8String('OAuth demo'))),
    setOf(sequence(oid(OID_COMMON_NAME), utf8String(commonName))),
  );
}

function sanValue(hostnames: readonly string[], addresses: readonly string[]): Buffer {
  const names: Buffer[] = hostnames.map((hostname) => tlv(0x82, Buffer.from(hostname, 'ascii')));
  for (const address of addresses) names.push(tlv(0x87, Buffer.from(address.split('.').map((part) => Number(part)))));
  return sequence(...names);
}

function extension(id: string, critical: boolean, value: Buffer): Buffer {
  return sequence(...[oid(id), ...(critical ? [boolean(true)] : []), octetString(value)]);
}

const KEY_USAGE = tlv(0x03, Buffer.from([1, 0x86]));

export function createDemoCertificate(
  now: Date = new Date(),
  validDays = 30,
  options: DemoCertificateOptions = {},
): DemoCertificate {
  const hostnames = options.hostnames ?? DEMO_HOSTNAMES;
  const ipAddresses = options.ipAddresses ?? DEMO_IP_ADDRESSES;
  const commonName = hostnames[0] ?? 'Lab OAuth demo';
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const spki = publicKey.export({ type: 'spki', format: 'der' });
  const serial = randomBytes(16);

  const notBefore = new Date(now.getTime() - 60 * 60 * 1000);
  const notAfter = new Date(now.getTime() + validDays * 24 * 60 * 60 * 1000);
  const algorithm = sequence(oid(OID_ECDSA_WITH_SHA256));

  const extensions = sequence(
    extension(OID_BASIC_CONSTRAINTS, true, sequence(boolean(true))),
    extension(OID_KEY_USAGE, true, KEY_USAGE),
    extension(OID_SUBJECT_ALT_NAME, false, sanValue(hostnames, ipAddresses)),
    extension(OID_EXTENDED_KEY_USAGE, false, sequence(oid(OID_SERVER_AUTH))),
  );

  const subject = subjectName(commonName);
  const tbs = sequence(
    explicit(0, smallInteger(2)),
    integer(serial),
    algorithm,
    subject,
    sequence(utcTime(notBefore), utcTime(notAfter)),
    subject,
    spki as Buffer,
    explicit(3, extensions),
  );

  const signature = sign('sha256', tbs, privateKey as KeyObject);
  const certificate = sequence(tbs, algorithm, bitString(signature));

  return {
    cert: toPem('CERTIFICATE', certificate),
    key: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
    ca: toPem('CERTIFICATE', certificate),
    spkiSha256: createHash('sha256').update(spki).digest('base64'),
    hostnames,
  };
}

export function toPem(label: string, der: Buffer): string {
  const lines = der.toString('base64').match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----\n`;
}
