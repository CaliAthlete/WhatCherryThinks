export type ChatQuote = {
  author: string;
  timestamp: string;
  content: string;
};

export type EditorialSegment =
  | { type: "text"; text: string }
  | { type: "quote"; quote: ChatQuote };

export type EditorialBlock = EditorialSegment[];

const TOKEN_RE = /\[\[QUOTE\|([^|\]]+)\|([^|\]]*)\|([\s\S]*?)\]\]/g;

const TIMESTAMP = "\\[(\\d{1,2}[\\/.-]\\d{1,2}[\\/.-]\\d{2,4}(?:,\\s*)?\\s+\\d{1,2}:\\d{2}(?::\\d{2})?(?:\\s?[APap][Mm])?)\\]";
const AUTHOR = "([^:\\n]{1,80})";

// Matches citations such as [06/08/2026 04:53] Soumaey: 'some exact message'
const LEGACY_QUOTED_RE = new RegExp(`${TIMESTAMP}\\s*${AUTHOR}:\\s*(['“"])([\\s\\S]*?)\\3`, "g");
// Also handles the raw excerpt format [06/08/2026 04:53] Soumaey: some exact message
const LEGACY_UNQUOTED_RE = new RegExp(`${TIMESTAMP}\\s*${AUTHOR}:\\s*([^\\n]+)`, "g");

function toToken(ts: string, author: string, content: string): string {
  const safeAuthor = author.replace(/\|/g, "/").trim();
  const safeTs = ts.trim();
  const safeContent = content.replace(/\]\]/g, "] ]").trim();
  return `[[QUOTE|${safeAuthor}|${safeTs}|${safeContent}]]`;
}

/**
 * Normalize plain-text chat citations (and LLM-emitted [[QUOTE|...]] tokens)
 * into a single canonical token form for inline WhatsApp bubbles.
 */
export function normalizeInlineQuotes(text: string): string {
  return text
    .replace(LEGACY_QUOTED_RE, (_match, ts: string, author: string, _q: string, content: string) =>
      toToken(ts, author, content)
    )
    .replace(LEGACY_UNQUOTED_RE, (_match, ts: string, author: string, content: string) =>
      toToken(ts, author, content)
    );
}

export function parseEditorialSegments(text: string): EditorialSegment[] {
  const normalized = normalizeInlineQuotes(text || "");
  const segments: EditorialSegment[] = [];
  let cursor = 0;
  TOKEN_RE.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = TOKEN_RE.exec(normalized)) !== null) {
    if (match.index > cursor) {
      segments.push({ type: "text", text: normalized.slice(cursor, match.index) });
    }
    const author = match[1].trim();
    const timestamp = match[2].trim();
    const content = match[3].trim();
    if (author || content) {
      segments.push({ type: "quote", quote: { author: author || "Unknown", timestamp, content } });
    }
    cursor = match.index + match[0].length;
  }
  if (cursor < normalized.length) {
    segments.push({ type: "text", text: normalized.slice(cursor) });
  }
  return segments;
}

export function splitEditorialParagraphs(text: string | null | undefined): EditorialBlock[] {
  if (!text || !text.trim()) return [];
  return text
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(parseEditorialSegments);
}
