import type { ParsedMessage } from "./parseWhatsApp";

export type DetectedSender = {
  name: string;
  messageCount: number;
  checked: boolean;
  isMe: boolean;
};

const SYSTEM_LIKE_NAME = /^(?:you|system|admin|group|notification|whatsapp|unknown)$/i;

/**
 * Extract every detected sender from parsed messages, sorted by message count
 * (highest first). System messages are expected to be filtered out at parse time,
 * but obvious system-like names are unchecked by default so the user stays in control.
 */
export function getDetectedSenders(
  messages: ParsedMessage[],
  me?: string | null
): DetectedSender[] {
  const counts = new Map<string, number>();
  for (const m of messages) {
    counts.set(m.author, (counts.get(m.author) || 0) + 1);
  }

  const senders = Array.from(counts.entries())
    .map(([name, messageCount]) => ({
      name,
      messageCount,
      checked: messageCount > 10 && !SYSTEM_LIKE_NAME.test(name.trim()),
      isMe: me ? name === me : false,
    }))
    .sort((a, b) => b.messageCount - a.messageCount || a.name.localeCompare(b.name));

  // Default "This is me" to the most active sender when no match was provided.
  if (senders.length > 0 && !senders.some((s) => s.isMe)) {
    senders[0].isMe = true;
  }

  return senders;
}

export function filterMessagesBySenders(
  messages: ParsedMessage[],
  selectedNames: Iterable<string>
): ParsedMessage[] {
  const allowed = new Set(selectedNames);
  return messages.filter((m) => allowed.has(m.author));
}
