export function derLength(length: number): Buffer {
  if (length < 0x80) return Buffer.from([length]);
  const bytes: number[] = [];
  let left = length;
  while (left > 0) {
    bytes.unshift(left & 0xff);
    left = Math.floor(left / 256);
  }
  return Buffer.from([0x80 | bytes.length, ...bytes]);
}

export function tlv(tag: number, content: Buffer): Buffer {
  return Buffer.concat([Buffer.from([tag]), derLength(content.length), content]);
}

export function sequence(...parts: Buffer[]): Buffer {
  return tlv(0x30, Buffer.concat(parts));
}

export function setOf(...parts: Buffer[]): Buffer {
  return tlv(0x31, Buffer.concat(parts));
}

export function integer(value: Buffer): Buffer {
  const body = value[0] !== undefined && (value[0] & 0x80) !== 0 ? Buffer.concat([Buffer.from([0]), value]) : value;
  return tlv(0x02, body);
}

export function smallInteger(value: number): Buffer {
  const bytes: number[] = [];
  let left = value;
  do {
    bytes.unshift(left & 0xff);
    left = Math.floor(left / 256);
  } while (left > 0);
  return integer(Buffer.from(bytes));
}

export function oid(dotted: string): Buffer {
  const parts = dotted.split('.').map((part) => Number(part));
  const first = parts[0] ?? 0;
  const second = parts[1] ?? 0;
  const body: number[] = [first * 40 + second];
  for (const value of parts.slice(2)) {
    const group: number[] = [value & 0x7f];
    let left = Math.floor(value / 128);
    while (left > 0) {
      group.unshift((left & 0x7f) | 0x80);
      left = Math.floor(left / 128);
    }
    body.push(...group);
  }
  return tlv(0x06, Buffer.from(body));
}

export function utf8String(text: string): Buffer {
  return tlv(0x0c, Buffer.from(text, 'utf8'));
}

export function boolean(value: boolean): Buffer {
  return tlv(0x01, Buffer.from([value ? 0xff : 0x00]));
}

export function octetString(bytes: Buffer): Buffer {
  return tlv(0x04, bytes);
}

export function bitString(bytes: Buffer): Buffer {
  return tlv(0x03, Buffer.concat([Buffer.from([0]), bytes]));
}

export function explicit(tagNumber: number, content: Buffer): Buffer {
  return tlv(0xa0 | tagNumber, content);
}

export function utcTime(date: Date): Buffer {
  const text = date.toISOString().replace(/[-:T]/g, '').slice(2, 14);
  return tlv(0x17, Buffer.from(`${text}Z`, 'ascii'));
}
