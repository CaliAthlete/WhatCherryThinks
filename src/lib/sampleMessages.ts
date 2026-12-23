import type { ParsedMessage } from "./parseWhatsApp";
import { isOmittedMediaMessage } from "./parseWhatsApp";
import type { SampleMessage, SamplePayload } from "./analyzeTypes";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

function fmtTs(d: Date | null): string {
  if (!d) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toSample(m: ParsedMessage): SampleMessage {
  return {
    ts: fmtTs(m.timestamp),
    author: m.author,
    content: m.content,
  };
}

function findBusiestWeekStart(messages: ParsedMessage[]): number {
  // Return index of the message that starts the busiest 7-day window.
  if (messages.length === 0) return 0;
  let bestStart = 0;
  let bestCount = 0;
  let j = 0;
  for (let i = 0; i < messages.length; i++) {
    const t = messages[i].timestamp?.getTime();
    if (t == null) continue;
    while (j < messages.length) {
      const tj = messages[j].timestamp?.getTime();
      if (tj == null) {
        j++;
        continue;
      }
      if (tj - t <= WEEK_MS) j++;
      else break;
    }
    const count = j - i;
    if (count > bestCount) {
      bestCount = count;
      bestStart = i;
    }
  }
  return bestStart;
}

function takeCenteredWindow(
  messages: ParsedMessage[],
  centerStart: number,
  windowSize: number
): ParsedMessage[] {
  if (messages.length <= windowSize) return [...messages];
  // Find the end of the busiest week from centerStart
  const startTime = messages[centerStart].timestamp?.getTime();
  let weekEnd = centerStart;
  if (startTime != null) {
    for (let i = centerStart; i < messages.length; i++) {
      const t = messages[i].timestamp?.getTime();
      if (t != null && t - startTime <= WEEK_MS) weekEnd = i;
      else if (t != null) break;
    }
  } else {
    weekEnd = Math.min(messages.length - 1, centerStart + windowSize);
  }

  const weekMid = Math.floor((centerStart + weekEnd) / 2);
  let start = Math.max(0, weekMid - Math.floor(windowSize / 2));
  let end = start + windowSize;
  if (end > messages.length) {
    end = messages.length;
    start = Math.max(0, end - windowSize);
  }
  return messages.slice(start, end);
}

export function buildSample(messages: ParsedMessage[]): SamplePayload {
  const meaningful = messages.filter((m) => !isOmittedMediaMessage(m.content));
  const source = meaningful.length > 0 ? meaningful : messages;
  const totalMessages = messages.length;
  const first = source.slice(0, 80).map(toSample);
  const last = source.slice(Math.max(0, source.length - 120)).map(toSample);

  const busiestStart = findBusiestWeekStart(source);
  const busiestSlice = takeCenteredWindow(source, busiestStart, 80);
  const busiestWeek = busiestSlice.map(toSample);

  // Build a note about the busiest week window
  let windowNote = "Busiest week window (80 messages around peak activity).";
  const bStart = busiestSlice[0]?.timestamp;
  const bEnd = busiestSlice[busiestSlice.length - 1]?.timestamp;
  if (bStart && bEnd) {
    windowNote = `Busiest week window: ${fmtTs(bStart)} – ${fmtTs(bEnd)}.`;
  }

  return {
    first,
    busiestWeek,
    last,
    totalMessages,
    windowNote,
  };
}
