import type { ParsedMessage } from "./parseWhatsApp";

export type PersonStats = {
  name: string;
  messageCount: number;
  messageShare: number; // 0-100
  wordCount: number;
  initiationCount: number;
  avgResponseMs: number | null;
  avgResponseLabel: string;
  emojiCount: number;
  topEmojis: { emoji: string; count: number }[];
};

export type ChatStats = {
  totalMessages: number;
  participants: PersonStats[];
  perPerson: Record<string, PersonStats>;
  dateRange: { start: Date; end: Date } | null;
};

const THREAD_GAP_MS = 6 * 60 * 60 * 1000; // 6 hours

// Match most common emoji ranges (pictographs, symbols, dingbats, flags, etc.)
const EMOJI_RE =
  /(?:\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:\u200D(?:\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?))*)|(?:[\u{1F1E6}-\u{1F1FF}]{2})/gu;

function countEmojis(text: string): { total: number; counts: Record<string, number> } {
  const counts: Record<string, number> = {};
  let total = 0;
  const matches = text.match(EMOJI_RE);
  if (!matches) return { total, counts };
  for (const m of matches) {
    total++;
    counts[m] = (counts[m] || 0) + 1;
  }
  return { total, counts };
}

function formatDuration(ms: number): string {
  if (ms < 0 || !Number.isFinite(ms)) return "—";
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const hours = Math.floor(minutes / 60);
  const remMinutes = minutes % 60;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;

  if (days > 0) {
    return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
  }
  if (hours > 0) {
    return remMinutes > 0 ? `${hours}h ${remMinutes}m` : `${hours}h`;
  }
  if (minutes > 0) {
    return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
  }
  return `${seconds}s`;
}

export function computeStats(messages: ParsedMessage[]): ChatStats {
  const totalMessages = messages.length;
  const names: string[] = [];
  const seen = new Set<string>();
  for (const m of messages) {
    if (!seen.has(m.author)) {
      seen.add(m.author);
      names.push(m.author);
    }
  }

  const base = (): Omit<
    PersonStats,
    "messageShare" | "avgResponseLabel" | "topEmojis"
  > & { emojiCounts: Record<string, number>; responseTotalMs: number; responseCount: number } => ({
    name: "",
    messageCount: 0,
    wordCount: 0,
    initiationCount: 0,
    avgResponseMs: null,
    emojiCount: 0,
    emojiCounts: {},
    responseTotalMs: 0,
    responseCount: 0,
  });

  const map: Record<string, ReturnType<typeof base>> = {};
  for (const name of names) {
    map[name] = { ...base(), name, emojiCounts: {} };
  }

  // Message counts, words, emojis
  for (const m of messages) {
    const p = map[m.author];
    if (!p) continue;
    p.messageCount++;
    const words = m.content.trim().split(/\s+/).filter(Boolean);
    p.wordCount += words.length;
    const { total, counts } = countEmojis(m.content);
    p.emojiCount += total;
    for (const [emoji, c] of Object.entries(counts)) {
      p.emojiCounts[emoji] = (p.emojiCounts[emoji] || 0) + c;
    }
  }

  // Initiations and response times
  for (let i = 0; i < messages.length; i++) {
    const curr = messages[i];
    const prev = i > 0 ? messages[i - 1] : null;
    const currTime = curr.timestamp ? curr.timestamp.getTime() : null;
    const prevTime = prev?.timestamp ? prev.timestamp.getTime() : null;

    const isNewThread =
      !prev ||
      currTime === null ||
      prevTime === null ||
      currTime - prevTime >= THREAD_GAP_MS;

    if (isNewThread) {
      const p = map[curr.author];
      if (p) p.initiationCount++;
      continue;
    }

    // Response: different author than previous, within the same thread
    if (prev && prev.author !== curr.author && currTime !== null && prevTime !== null) {
      const delta = currTime - prevTime;
      if (delta >= 0) {
        const p = map[curr.author];
        if (p) {
          p.responseTotalMs += delta;
          p.responseCount++;
        }
      }
    }
  }

  // Build final stats
  const participants: PersonStats[] = names.map((name) => {
    const p = map[name];
    const avgResponseMs = p.responseCount > 0 ? p.responseTotalMs / p.responseCount : null;
    const topEmojis = Object.entries(p.emojiCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([emoji, count]) => ({ emoji, count }));
    return {
      name: p.name,
      messageCount: p.messageCount,
      messageShare: totalMessages > 0 ? (p.messageCount / totalMessages) * 100 : 0,
      wordCount: p.wordCount,
      initiationCount: p.initiationCount,
      avgResponseMs,
      avgResponseLabel: avgResponseMs === null ? "—" : formatDuration(avgResponseMs),
      emojiCount: p.emojiCount,
      topEmojis,
    };
  });

  // Date range
  let start: Date | null = null;
  let end: Date | null = null;
  for (const m of messages) {
    if (!m.timestamp) continue;
    if (!start || m.timestamp < start) start = m.timestamp;
    if (!end || m.timestamp > end) end = m.timestamp;
  }

  const perPerson: Record<string, PersonStats> = {};
  for (const p of participants) perPerson[p.name] = p;

  return {
    totalMessages,
    participants,
    perPerson,
    dateRange: start && end ? { start, end } : null,
  };
}

export function formatShare(share: number): string {
  if (share === 0) return "0%";
  if (share === 100) return "100%";
  // one decimal, but drop .0
  const rounded = Math.round(share * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}
