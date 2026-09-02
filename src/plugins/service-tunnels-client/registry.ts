import type { Observable } from "@bsb/base";
import type { WebSocket } from "ws";

export interface ActiveTunnel {
  id: string;
  subdomain: string;
  targetHost: string;
  targetPort: number;
  authenticated: boolean;
  expiresAt?: Date;
  ws: WebSocket;
  expiryTimer?: NodeJS.Timeout;
  pending: Map<string, PendingRequest>;
  sessionObs: Observable;
}

export interface PendingRequest {
  resolve: (response: {
    requestId: string;
    ownerServerId: string;
    status: number;
    headers: Record<string, string>;
    webStartedAt: number;
    clientApiRoundtripMs: number;
  }) => void;
  reject: (error: Error) => void;
  publicServerId: string;
  publicRequestId: string;
  started: boolean;
  delivery: Promise<void>;
  requestObs: Observable;
  status?: number;
  webStartedAt: number;
  clientApiSentAt: number;
  totalTimer: NodeJS.Timeout;
  idleTimer?: NodeJS.Timeout;
  idleTimeoutMs: number;
}

export class TunnelRegistry {
  private readonly tunnels = new Map<string, ActiveTunnel>();

  set(tunnel: ActiveTunnel): void {
    this.tunnels.set(tunnel.subdomain, tunnel);
  }

  get(hostname: string): ActiveTunnel | undefined {
    const subdomain = hostname.split(".")[0] ?? "";
    return this.tunnels.get(subdomain);
  }

  delete(subdomain: string): void {
    this.tunnels.delete(subdomain);
  }

  values(): IterableIterator<ActiveTunnel> {
    return this.tunnels.values();
  }
}

export function tunnelStatusAfterDisconnect(expiresAt: Date | undefined, now = new Date()): "expired" | "disconnected" {
  return expiresAt && expiresAt <= now ? "expired" : "disconnected";
}
