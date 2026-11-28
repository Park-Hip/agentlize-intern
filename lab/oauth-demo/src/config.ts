export const GATEWAY_HOST = 'gateway.localhost';
export const APP_HOST_A = 'app-a.localhost';
export const APP_HOST_B = 'app-b.localhost';

export const APP_PORT_A = 8795;
export const APP_PORT_B = 8796;

export const DEFAULT_GATEWAY_PORT = 8790;

export const DEMO_CLIENTS = {
  a: {
    clientId: 'lab-demo-a',
    clientName: 'Lab demo client A',
    redirectUri: `https://${APP_HOST_A}:${APP_PORT_A}/callback`,
  },
  b: {
    clientId: 'lab-demo-b',
    clientName: 'Lab demo client B',
    redirectUri: `https://${APP_HOST_B}:${APP_PORT_B}/callback`,
  },
} as const;

export type DemoClientKey = keyof typeof DEMO_CLIENTS;

export const DEMO_SCOPE = 'openid mcp:read mcp:propose';

export const PENDING_LINK_TTL_MS = 10 * 60 * 1000;

export const APP_SESSION_TTL_MS = 8 * 60 * 60 * 1000;

export interface DemoConfig {
  readonly gatewayPort?: number;
  readonly appPortA?: number;
  readonly appPortB?: number;
}

export interface DemoEndpoints {
  readonly gatewayHost: string;
  readonly gatewayPort: number;
  readonly issuer: string;
  readonly resource: string;
  readonly resourceMetadataUrl: string;
  readonly appAOrigin: string;
  readonly appBOrigin: string;
  readonly appPortA: number;
  readonly appPortB: number;
}

export function demoEndpoints(config: DemoConfig = {}): DemoEndpoints {
  const gatewayPort = config.gatewayPort ?? DEFAULT_GATEWAY_PORT;
  const appPortA = config.appPortA ?? APP_PORT_A;
  const appPortB = config.appPortB ?? APP_PORT_B;
  const issuer = `https://${GATEWAY_HOST}:${gatewayPort}`;
  return {
    gatewayHost: GATEWAY_HOST,
    gatewayPort,
    issuer,
    resource: `${issuer}/mcp`,
    resourceMetadataUrl: `${issuer}/.well-known/oauth-protected-resource/mcp`,
    appAOrigin: `https://${APP_HOST_A}:${appPortA}`,
    appBOrigin: `https://${APP_HOST_B}:${appPortB}`,
    appPortA,
    appPortB,
  };
}

export function appOriginOf(endpoints: DemoEndpoints, client: DemoClientKey): string {
  return client === 'a' ? endpoints.appAOrigin : endpoints.appBOrigin;
}

export function redirectUriOf(endpoints: DemoEndpoints, client: DemoClientKey): string {
  const path = client === 'a' ? '/callback' : '/callback';
  return `${appOriginOf(endpoints, client)}${path}`;
}
