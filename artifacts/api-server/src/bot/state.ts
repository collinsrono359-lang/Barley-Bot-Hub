/**
 * Global bot state — shared between bot/index.ts and the dashboard API.
 * EDUCATIONAL PURPOSE ONLY.
 */
import type { WASocket } from "@whiskeysockets/baileys";

interface BotState {
  sock: WASocket | null;
  connected: boolean;
  phoneNumber: string;
  userName: string;
  qrCode: string;          // base64 PNG of current QR
  connectedAt: number | null;
  startedAt: number;
  groupCount: number;
  sseClients: Set<NodeJS.WritableStream>;
}

export const botState: BotState = {
  sock: null,
  connected: false,
  phoneNumber: "",
  userName: "",
  qrCode: "",
  connectedAt: null,
  startedAt: Date.now(),
  groupCount: 0,
  sseClients: new Set(),
};

/** Push an event to all SSE dashboard clients */
export function pushSSE(event: string, data: unknown) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of botState.sseClients) {
    try {
      (client as any).write(payload);
    } catch {
      botState.sseClients.delete(client);
    }
  }
}
