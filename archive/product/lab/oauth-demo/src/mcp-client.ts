import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { scopedCaFetch } from './ca-fetch.js';

export interface McpReply {
  readonly status: number;
  readonly text: string;
  readonly reasonCode: string | null;
  readonly traceId: string | null;
  readonly isError: boolean;
  readonly refused: boolean;
}

export interface McpCall {
  readonly resource: string;
  readonly accessToken: string;
  readonly tool: string;
  readonly args: Readonly<Record<string, unknown>>;
  readonly ca: string;
}

function metaString(meta: Readonly<Record<string, unknown>> | undefined, key: string): string | null {
  const value = meta?.[key];
  return typeof value === 'string' ? value : null;
}

export async function callToolWithToken(call: McpCall): Promise<McpReply> {
  const scoped = scopedCaFetch(call.ca);
  const transport = new StreamableHTTPClientTransport(new URL(call.resource), {
    fetch: scoped.fetch,
    requestInit: { headers: { authorization: `Bearer ${call.accessToken}` } },
  });
  const client = new Client({ name: 'lab-oauth-demo', version: '0.0.0' }, { capabilities: {} });
  try {
    await client.connect(transport);
  } catch (cause) {
    await client.close().catch(() => undefined);
    await scoped.close();
    const status = statusOf(cause);
    if (status !== undefined) return refusal(status);
    throw cause;
  }

  try {
    const answer = await client.callTool({ name: call.tool, arguments: call.args }, undefined, { timeout: 60_000 });
    const meta = answer._meta as Record<string, unknown> | undefined;
    return {
      status: 200,
      text: textOf(answer.content),
      reasonCode: metaString(meta, 'reason_code'),
      traceId: metaString(meta, 'trace_id'),
      isError: answer.isError === true,
      refused: false,
    };
  } finally {
    await client.close().catch(() => undefined);
    await scoped.close();
  }
}

function refusal(status: number): McpReply {
  return {
    status,
    text: `Cổng từ chối thẻ truy cập (HTTP ${status}). Có thể thẻ đã hết hạn hoặc kết nối đã bị ngắt.`,
    reasonCode: 'KEY_INVALID',
    traceId: null,
    isError: true,
    refused: true,
  };
}

function textOf(content: unknown): string {
  if (!Array.isArray(content)) return '';
  for (const part of content) {
    if (typeof part !== 'object' || part === null) continue;
    const { type, text } = part as { readonly type?: unknown; readonly text?: unknown };
    if (type === 'text' && typeof text === 'string') return text;
  }
  return '';
}

function statusOf(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const code = (error as { readonly code?: unknown }).code;
  return typeof code === 'number' ? code : undefined;
}
