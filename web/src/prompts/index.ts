import { getConversationTypeConfig, RELATIONSHIP_TO_ID } from "@/config/conversationTypes";
import type { RelationshipCategory } from "@/lib/flow";
import type { ChatStats } from "@/lib/stats";
import type { SamplePayload } from "@/lib/analyzeTypes";
import { SHARED_SYSTEM_PROMPT, buildNsfwInstruction } from "./shared";
import { buildSchemaInstruction } from "./schema";
import { TYPE_PROMPTS } from "./types";

export type PromptInput = {
  relationship: RelationshipCategory;
  source: "whatsapp" | "instagram";
  me: string;
  participants: string[];
  stats: ChatStats;
  sample: SamplePayload;
};

function formatStats(stats: ChatStats, me: string): string {
  return stats.participants
    .map((p) => {
      const topE = p.topEmojis.slice(0, 5).map((e) => `${e.emoji}(${e.count})`).join(" ") || "none";
      const topW = p.topWords.slice(0, 8).map((w) => `${w.word}(${w.count})`).join(", ") || "none";
      const longest = p.longestMessage ? `${p.longestMessage.charCount} chars` : "0 chars";
      return `- ${p.name}${p.name === me ? " (uploader/me)" : ""}: ${p.messageCount} msgs (${Math.round(p.messageShare)}%), words ${p.wordCount}, initiations ${p.initiationCount} (${Math.round(p.initiationShare)}%), avg reply ${p.avgResponseLabel}, emojis ${p.emojiCount} [${topE}], top words [${topW}], longest message ${longest}`;
    })
    .join("\n");
}

function sampleBlock(label: string, msgs: { ts: string; author: string; content: string }[]): string {
  if (!msgs || msgs.length === 0) return `${label}\n(none)`;
  const lines = msgs.map((m) => `[${m.ts}] ${m.author}: ${m.content}`).join("\n");
  return `${label}\n${lines}`;
}

export function buildReportPrompt(input: PromptInput): { system: string; prompt: string; config: ReturnType<typeof getConversationTypeConfig> } {
  const config = getConversationTypeConfig(input.relationship);
  const typeId = RELATIONSHIP_TO_ID[input.relationship] ?? "other";
  const typePrompt = TYPE_PROMPTS[typeId];
  const nsfwInstruction = buildNsfwInstruction(config);
  const schemaInstruction = buildSchemaInstruction(config);
  const otherNames = input.participants.filter((p) => p !== input.me);
  const statLines = formatStats(input.stats, input.me);

  const system = `${SHARED_SYSTEM_PROMPT}\n\n${nsfwInstruction}`;

  const prompt = `${typePrompt}

CONTEXT:
- Conversation type selected by user: ${config.label} (${config.relationship})
- Source: ${input.source}
- Participants (${input.participants.length}): ${input.participants.join(", ")}
- Uploader ("me"): ${input.me}
- Other main participant(s): ${otherNames.join(", ") || "(none)"}
- Total messages (full chat): ${input.stats.totalMessages}
- Date range: ${input.stats.dateRange ? `${new Date(input.stats.dateRange.start).toLocaleDateString("en-GB")} to ${new Date(input.stats.dateRange.end).toLocaleDateString("en-GB")}` : "unknown"}
- Most active day: ${input.stats.mostActiveDay ? `${input.stats.mostActiveDay.date} (${input.stats.mostActiveDay.count} msgs)` : "unknown"}
- Longest streak: ${input.stats.longestStreakDays} days
- Longest silence: ${input.stats.longestSilenceLabel}
- ${input.sample.windowNote}

STATS (computed from the full chat, use as foundation; do not recalculate):
${statLines}

IMPORTANT EVIDENCE NOTE:
- You are given sampled excerpts (first messages, busiest-week window, last messages). They may overlap.
- Base your analysis on these excerpts AND the stats.
- Weave 1–2 verbatim chat quotes directly into the narrative paragraphs of EVERY section using the [[QUOTE|author|timestamp|exact message text]] token so they render inline as WhatsApp chat bubbles.
- When citing receipts, you MUST quote exact messages that appear in the excerpts (copy the quote text verbatim) and attribute the correct author and timestamp.
- Never use plain-text "EVIDENCE" blocks for cited messages; use the inline quote token instead.
- If an important pattern is suggested by stats but not visible in excerpts, say "based on overall stats / pattern in the chat" rather than inventing a quote.

${sampleBlock("=== EXCERPT: FIRST 80 MESSAGES ===", input.sample.first)}
${sampleBlock("=== EXCERPT: BUSIEST WEEK (around peak activity) ===", input.sample.busiestWeek)}
${sampleBlock("=== EXCERPT: LAST 120 MESSAGES ===", input.sample.last)}

${schemaInstruction}`;

  return { system, prompt, config };
}

export { getConversationTypeConfig };
