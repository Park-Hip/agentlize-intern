const port = Number(process.argv[2] ?? process.env['DEPLOY_HEALTH_PORT'] ?? '8790');
const serviceKey = process.env['LAB_SERVICE_KEY'] ?? '';

if (!Number.isInteger(port) || port < 1 || port > 65535 || serviceKey.trim().length < 16) {
  process.exit(1);
}

try {
  const response = await fetch(`http://127.0.0.1:${port}/health`, {
    headers: { authorization: `Bearer ${serviceKey}` },
    signal: AbortSignal.timeout(2_000),
  });
  if (!response.ok) process.exit(1);
  const body = await response.json();
  if (typeof body !== 'object' || body === null || body['status'] !== 'ok') {
    process.exit(1);
  }
  process.exit(0);
} catch {
  process.exit(1);
}
