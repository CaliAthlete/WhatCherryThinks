import type { ParseResult, ParsedMessage } from "./parseWhatsApp";

function fixMojibake(str: string): string {
  // Instagram exports sometimes encode UTF-8 bytes as latin1 codepoints.
  try {
    if (!/[\u00C2-\u00F4]/.test(str)) return str;
    const bytes = Uint8Array.from(Array.from(str).map((ch) => ch.charCodeAt(0)));
    const decoded = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    // If decoding produced replacement chars everywhere, keep original
    if (decoded && !/\uFFFD{3,}/.test(decoded)) return decoded;
    return str;
  } catch {
    return str;
  }
}

type InstaMessage = {
  sender_name?: string;
  timestamp_ms?: number;
  content?: string;
  type?: string;
  is_geoblocked_for_viewer?: boolean;
};

type InstaExport = {
  participants?: { name?: string }[];
  messages?: InstaMessage[];
  title?: string;
};

export function parseInstagram(text: string): ParseResult {
  let data: InstaExport;
  try {
    data = JSON.parse(text) as InstaExport;
  } catch {
    return { messages: [], participants: [], format: "unknown" };
  }

  const rawMessages = Array.isArray(data.messages) ? data.messages : [];
  const messages: ParsedMessage[] = [];

  for (const m of rawMessages) {
    const author = fixMojibake((m.sender_name || "").trim());
    if (!author) continue;
    // Skip non-text system-like items with no content
    const contentRaw = typeof m.content === "string" ? fixMojibake(m.content) : "";
    const content = contentRaw.trim();
    if (!content) {
      // Skip likes/photos-only messages with no textual content
      continue;
    }
    // Skip "Liked a message" style reactions if they appear as content
    const lower = content.toLowerCase();
    if (lower === "liked a message" || lower.endsWith("liked a message")) continue;

    const ts =
      typeof m.timestamp_ms === "number" ? new Date(m.timestamp_ms) : null;
    messages.push({
      timestamp: ts && !Number.isNaN(ts.getTime()) ? ts : null,
      author,
      content,
    });
  }

  // Instagram exports are reverse chronological; sort ascending.
  messages.sort((a, b) => {
    const ta = a.timestamp ? a.timestamp.getTime() : 0;
    const tb = b.timestamp ? b.timestamp.getTime() : 0;
    return ta - tb;
  });

  const seen = new Set<string>();
  const participants: string[] = [];
  // Prefer participants list if present
  if (Array.isArray(data.participants)) {
    for (const p of data.participants) {
      const name = fixMojibake((p.name || "").trim());
      if (name && !seen.has(name)) {
        seen.add(name);
        participants.push(name);
      }
    }
  }
  for (const m of messages) {
    if (!seen.has(m.author)) {
      seen.add(m.author);
      participants.push(m.author);
    }
  }

  return { messages, participants, format: "instagram" };
}
