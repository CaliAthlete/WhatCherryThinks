import type { ParsedMessage } from "./parseWhatsApp";
import { isOmittedMediaMessage } from "./parseWhatsApp";

export type PersonStats = {
  name: string;
  messageCount: number;
  messageShare: number; // 0-100
  wordCount: number;
  initiationCount: number;
  initiationShare: number; // 0-100
  avgResponseMs: number | null;
  avgResponseLabel: string;
  emojiCount: number;
  topEmojis: { emoji: string; count: number }[];
  topWords: { word: string; count: number }[];
  longestMessage: { content: string; timestamp: Date | null; charCount: number } | null;
};

export type DailyCount = { date: string; count: number };

export type ChatStats = {
  totalMessages: number;
  participants: PersonStats[];
  perPerson: Record<string, PersonStats>;
  dateRange: { start: Date; end: Date } | null;
  dailyCounts: DailyCount[];
  mostActiveDay: DailyCount | null;
  longestStreakDays: number;
  longestSilenceMs: number | null;
  longestSilenceLabel: string;
  firstMessages: ParsedMessage[];
  lastMessages: ParsedMessage[];
};

const THREAD_GAP_MS = 6 * 60 * 60 * 1000; // 6 hours

// Match most common emoji ranges (pictographs, symbols, dingbats, flags, etc.)
const EMOJI_RE =
  /(?:\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:\u200D(?:\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?))*)|(?:[\u{1F1E6}-\u{1F1FF}]{2})/gu;

const STOP_WORDS = new Set([
  "the","a","an","and","or","but","if","to","of","in","on","for","with","at","by","from","is","it","its","it's","im","i'm","i","you","u","me","my","we","us","our","your","yours","they","them","their","he","she","his","her","be","am","are","was","were","been","do","did","does","don't","dont","didn't","didnt","can't","cant","won't","wont","not","no","yes","yeah","ya","yup","ok","okay","so","that","this","these","those","then","than","just","like","really","very","too","also","there","here","what","when","where","who","why","how","all","one","two","got","get","go","going","gonna","know","kinda","idk","lol","lmao","haha","hahaha","omg","ur","bro","na","ni","ko","ka","ke","ki","se","hai","haan","nahi","tha","thi","the","mein","aur","toh","bhi","kya","tum","mai","hum","wo","woh",
  "omitted","media","image","video","audio","sticker","gif","document","contact","card"
]);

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

function countWords(text: string): Record<string, number> {
  const counts: Record<string, number> = {};
  const cleaned = text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, " ")
    .replace(/[^\p{L}\p{N}'’]+/gu, " ");
  for (const raw of cleaned.split(/\s+/)) {
    const word = raw.replace(/^['’]+|['’]+$/g, "");
    if (!word || word.length < 2) continue;
    if (/^\d+$/.test(word)) continue;
    if (STOP_WORDS.has(word)) continue;
    counts[word] = (counts[word] || 0) + 1;
  }
  return counts;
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

function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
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

  type Acc = {
    name: string;
    messageCount: number;
    wordCount: number;
    initiationCount: number;
    avgResponseMs: number | null;
    emojiCount: number;
    emojiCounts: Record<string, number>;
    wordCounts: Record<string, number>;
    responseTotalMs: number;
    responseCount: number;
    longestMessage: { content: string; timestamp: Date | null; charCount: number } | null;
  };

  const base = (name: string): Acc => ({
    name,
    messageCount: 0,
    wordCount: 0,
    initiationCount: 0,
    avgResponseMs: null,
    emojiCount: 0,
    emojiCounts: {},
    wordCounts: {},
    responseTotalMs: 0,
    responseCount: 0,
    longestMessage: null,
  });

  const map: Record<string, Acc> = {};
  for (const name of names) map[name] = base(name);

  // Message counts, words, emojis, longest message
  for (const m of messages) {
    const p = map[m.author];
    if (!p) continue;
    p.messageCount++;
    const omittedMedia = isOmittedMediaMessage(m.content);
    const words = m.content.trim().split(/\s+/).filter(Boolean);
    if (!omittedMedia) {
      p.wordCount += words.length;
      const { total, counts } = countEmojis(m.content);
      p.emojiCount += total;
      for (const [emoji, c] of Object.entries(counts)) {
        p.emojiCounts[emoji] = (p.emojiCounts[emoji] || 0) + c;
      }
      const wc = countWords(m.content);
      for (const [w, c] of Object.entries(wc)) {
        p.wordCounts[w] = (p.wordCounts[w] || 0) + c;
      }
      const charCount = m.content.length;
      if (!p.longestMessage || charCount > p.longestMessage.charCount) {
        p.longestMessage = { content: m.content, timestamp: m.timestamp, charCount };
      }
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

  const totalInitiations = names.reduce((s, n) => s + (map[n]?.initiationCount || 0), 0);

  // Build final stats
  const participants: PersonStats[] = names.map((name) => {
    const p = map[name];
    const avgResponseMs = p.responseCount > 0 ? p.responseTotalMs / p.responseCount : null;
    const topEmojis = Object.entries(p.emojiCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([emoji, count]) => ({ emoji, count }));
    const topWords = Object.entries(p.wordCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([word, count]) => ({ word, count }));
    return {
      name: p.name,
      messageCount: p.messageCount,
      messageShare: totalMessages > 0 ? (p.messageCount / totalMessages) * 100 : 0,
      wordCount: p.wordCount,
      initiationCount: p.initiationCount,
      initiationShare: totalInitiations > 0 ? (p.initiationCount / totalInitiations) * 100 : 0,
      avgResponseMs,
      avgResponseLabel: avgResponseMs === null ? "—" : formatDuration(avgResponseMs),
      emojiCount: p.emojiCount,
      topEmojis,
      topWords,
      longestMessage: p.longestMessage,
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

  // Daily counts
  const dailyMap = new Map<string, number>();
  for (const m of messages) {
    if (!m.timestamp) continue;
    const k = dayKey(m.timestamp);
    dailyMap.set(k, (dailyMap.get(k) || 0) + 1);
  }
  const dailyCounts: DailyCount[] = Array.from(dailyMap.entries())
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  let mostActiveDay: DailyCount | null = null;
  for (const d of dailyCounts) {
    if (!mostActiveDay || d.count > mostActiveDay.count) mostActiveDay = d;
  }

  // Longest streak (consecutive calendar days with activity)
  let longestStreakDays = 0;
  let currentStreak = 0;
  let prevDay: Date | null = null;
  for (const d of dailyCounts) {
    const dt = new Date(d.date + "T00:00:00");
    if (prevDay) {
      const diffDays = Math.round((dt.getTime() - prevDay.getTime()) / (24 * 60 * 60 * 1000));
      if (diffDays === 1) currentStreak += 1;
      else currentStreak = 1;
    } else {
      currentStreak = 1;
    }
    if (currentStreak > longestStreakDays) longestStreakDays = currentStreak;
    prevDay = dt;
  }

  // Longest silence
  let longestSilenceMs: number | null = null;
  for (let i = 1; i < messages.length; i++) {
    const prev = messages[i - 1].timestamp;
    const curr = messages[i].timestamp;
    if (!prev || !curr) continue;
    const delta = curr.getTime() - prev.getTime();
    if (delta >= 0 && (longestSilenceMs === null || delta > longestSilenceMs)) {
      longestSilenceMs = delta;
    }
  }

  const perPerson: Record<string, PersonStats> = {};
  for (const p of participants) perPerson[p.name] = p;

  const visibleMessages = messages.filter((m) => !isOmittedMediaMessage(m.content));

  return {
    totalMessages,
    participants,
    perPerson,
    dateRange: start && end ? { start, end } : null,
    dailyCounts,
    mostActiveDay,
    longestStreakDays,
    longestSilenceMs,
    longestSilenceLabel: longestSilenceMs === null ? "—" : formatDuration(longestSilenceMs),
    firstMessages: visibleMessages.slice(0, 5),
    lastMessages: visibleMessages.slice(Math.max(0, visibleMessages.length - 5)),
  };
}

export function formatShare(share: number): string {
  if (share === 0) return "0%";
  if (share === 100) return "100%";
  const rounded = Math.round(share * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}

export function formatShareInt(share: number): string {
  return `${Math.round(share)}%`;
}
