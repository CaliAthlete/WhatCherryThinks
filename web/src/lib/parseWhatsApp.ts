export type ParsedMessage = {
  timestamp: Date | null;
  author: string;
  content: string;
};

export type ParseResult = {
  messages: ParsedMessage[];
  participants: string[];
  format: "ios" | "android" | "instagram" | "unknown";
};

const IOS_LINE =
  /^\[(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s?[APap][Mm])?)\]\s([^:]+?):\s([\s\S]*)$/;

const ANDROID_LINE =
  /^(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s?[APap][Mm])?)\s[-\u2013\u2014]\s([^:]+?):\s([\s\S]*)$/;

const IOS_HEADER =
  /^\[(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s?[APap][Mm])?)\]\s/;

const ANDROID_HEADER =
  /^(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s?[APap][Mm])?)\s[-\u2013\u2014]\s/;

function parseDate(dateStr: string, timeStr: string): Date | null {
  // Normalize separators
  const parts = dateStr.split(/[\/.-]/).map((p) => parseInt(p, 10));
  if (parts.length !== 3) return null;
  const [a, b, c] = parts;
  // Determine day/month/year. WhatsApp exports are usually DD/MM/YY or DD/MM/YYYY.
  // If first > 12 it's definitely day-first. If second > 12, it's month-first (US).
  // Default to day-first which matches the spec.
  let day: number;
  let month: number;
  if (a > 12 && b <= 12) {
    day = a;
    month = b;
  } else if (b > 12 && a <= 12) {
    month = a;
    day = b;
  } else {
    // Ambiguous: assume DD/MM/YY per spec
    day = a;
    month = b;
  }
  const year = c < 100 ? 2000 + c : c;

  // Time
  const time = timeStr.trim();
  let hours = 0;
  let minutes = 0;
  let seconds = 0;
  const ampmMatch = time.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s?([APap][Mm])$/);
  if (ampmMatch) {
    hours = parseInt(ampmMatch[1], 10);
    minutes = parseInt(ampmMatch[2], 10);
    seconds = ampmMatch[3] ? parseInt(ampmMatch[3], 10) : 0;
    const meridiem = ampmMatch[4].toUpperCase();
    if (meridiem === "PM" && hours < 12) hours += 12;
    if (meridiem === "AM" && hours === 12) hours = 0;
  } else {
    const plainMatch = time.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!plainMatch) return null;
    hours = parseInt(plainMatch[1], 10);
    minutes = parseInt(plainMatch[2], 10);
    seconds = plainMatch[3] ? parseInt(plainMatch[3], 10) : 0;
  }

  const d = new Date(year, month - 1, day, hours, minutes, seconds);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

const OMITTED_MEDIA_RE =
  /^(?:<\s*)?(?:media|image|video|audio|sticker|gif|document|contact card|contact)\s+omitted(?:\s*>)?$/i;

export function isOmittedMediaMessage(content: string): boolean {
  const normalized = content
    .trim()
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "")
    .trim();
  return OMITTED_MEDIA_RE.test(normalized);
}

function isSystemMessage(author: string, content: string): boolean {
  const lower = content.toLowerCase();
  const authorLower = author.toLowerCase();
  // Common WhatsApp system notices show up as lines without the standard "Name: msg"
  // but sometimes they sneak through; filter obvious ones.
  if (authorLower.includes("end-to-end encrypted")) return true;
  if (lower.includes("messages and calls are end-to-end encrypted")) return true;
  if (lower.includes("created group")) return true;
  if (lower.includes("added you")) return true;
  if (isOmittedMediaMessage(content)) {
    // keep as content but it's a real message; don't filter
    return false;
  }
  return false;
}

export function parseWhatsApp(text: string): ParseResult {
  // Normalize line endings and strip invisible direction chars WhatsApp sometimes inserts
  const normalized = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "");

  const lines = normalized.split("\n");
  const messages: ParsedMessage[] = [];
  let format: ParseResult["format"] = "unknown";

  for (const line of lines) {
    if (!line.trim()) continue;

    const iosMatch = line.match(IOS_LINE);
    if (iosMatch) {
      if (format === "unknown") format = "ios";
      const [, dateStr, timeStr, author, content] = iosMatch;
      if (isSystemMessage(author, content)) continue;
      messages.push({
        timestamp: parseDate(dateStr, timeStr),
        author: author.trim(),
        content: content.trim(),
      });
      continue;
    }

    const androidMatch = line.match(ANDROID_LINE);
    if (androidMatch) {
      if (format === "unknown") format = "android";
      const [, dateStr, timeStr, author, content] = androidMatch;
      if (isSystemMessage(author, content)) continue;
      messages.push({
        timestamp: parseDate(dateStr, timeStr),
        author: author.trim(),
        content: content.trim(),
      });
      continue;
    }

    // Check if this is a system/header line (starts with a timestamp but no "author: content")
    // e.g. "[12/03/24, 21:10:05] Messages and calls are end-to-end encrypted..."
    if (IOS_HEADER.test(line) || ANDROID_HEADER.test(line)) {
      // It's a timestamped system message; skip it.
      if (format === "unknown") format = IOS_HEADER.test(line) ? "ios" : "android";
      continue;
    }

    // Continuation of previous message (multi-line)
    if (messages.length > 0) {
      messages[messages.length - 1].content += "\n" + line;
    }
    // else: orphan line before any message, ignore
  }

  const seen = new Set<string>();
  const participants: string[] = [];
  for (const m of messages) {
    if (!seen.has(m.author)) {
      seen.add(m.author);
      participants.push(m.author);
    }
  }

  return { messages, participants, format };
}
