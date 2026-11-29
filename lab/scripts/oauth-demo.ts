import { join } from 'node:path';
import { resolveDataDir } from '@lab/shared';
import { startDemo } from '@lab/oauth-demo';

let stop: (() => Promise<void>) | undefined;
let stopping = false;

async function shutdown(exitCode: number): Promise<void> {
  if (stopping) return;
  stopping = true;
  if (exitCode === 0) console.log('[oauth-demo] đang dừng');
  try {
    await stop?.();
  } finally {
    process.exit(exitCode);
  }
}

process.once('SIGINT', () => void shutdown(0));
process.once('SIGTERM', () => void shutdown(0));

try {
  const demo = await startDemo({ dataDir: join(resolveDataDir(process.env), 'oauth-demo') });
  stop = demo.stop;
  console.log('[oauth-demo] đang chạy, bấm Ctrl+C để dừng');
} catch (error) {
  console.error(`[oauth-demo] lỗi: ${error instanceof Error ? error.message : String(error)}`);
  await stop?.().catch(() => undefined);
  process.exit(1);
}
