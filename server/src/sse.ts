import type { Request, Response } from 'express';
import type { SseEventName, SseEventPayload } from './types.js';

const HEARTBEAT_INTERVAL_MS = 25_000;

export class SseHub {
  private readonly clients = new Set<Response>();
  private readonly heartbeatTimer: NodeJS.Timeout;

  constructor(heartbeatIntervalMs: number = HEARTBEAT_INTERVAL_MS) {
    this.heartbeatTimer = setInterval(() => {
      for (const client of this.clients) {
        try {
          client.write(': heartbeat\n\n');
        } catch {
          this.clients.delete(client);
        }
      }
    }, heartbeatIntervalMs);
    this.heartbeatTimer.unref();
  }

  addClient(req: Request, res: Response, baseCodeDir: string): void {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    this.clients.add(res);

    const connectedPayload: SseEventPayload = {
      baseCodeDir,
      timestamp: new Date().toISOString(),
    };
    this.writeEvent(res, 'connected', connectedPayload);

    req.on('close', () => {
      this.clients.delete(res);
    });
  }

  broadcast(eventName: SseEventName, payload: SseEventPayload): void {
    for (const client of this.clients) {
      try {
        this.writeEvent(client, eventName, payload);
      } catch {
        this.clients.delete(client);
      }
    }
  }

  get clientCount(): number {
    return this.clients.size;
  }

  close(): void {
    clearInterval(this.heartbeatTimer);
    for (const client of this.clients) {
      try {
        client.end();
      } catch {
        // Ignore already-closed responses.
      }
    }
    this.clients.clear();
  }

  private writeEvent(res: Response, eventName: SseEventName, payload: SseEventPayload): void {
    res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
  }
}
