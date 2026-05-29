/**
 * Status events are now handled in events/messages.ts
 * This file is kept as a no-op to avoid import errors.
 * EDUCATIONAL PURPOSE ONLY.
 */
import type { WASocket } from "@whiskeysockets/baileys";

export function registerStatusEvents(_sock: WASocket) {
  // Auto-view and auto-like status are handled in events/messages.ts
}
