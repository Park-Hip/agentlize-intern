import { Agent, fetch as undiciFetch } from 'undici';

export interface ScopedFetch {
  readonly fetch: typeof fetch;
  close(): Promise<void>;
}

export function scopedCaFetch(ca: string): ScopedFetch {
  const agent = new Agent({ connect: { ca } });
  const bound = undiciFetch as unknown as (input: string | URL, init?: Record<string, unknown>) => Promise<Response>;
  const fetchImpl = ((input: string | URL | Request, init?: RequestInit) =>
    bound(input as string | URL, { ...(init as Record<string, unknown>), dispatcher: agent })) as typeof fetch;
  return {
    fetch: fetchImpl,
    close: () => agent.close(),
  };
}
