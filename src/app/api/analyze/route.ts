import { NextResponse } from "next/server";
import type {
  AnalyzeRequest,
  AnalysisReport,
  RelationshipCategory,
  ToneMode,
} from "@/lib/analyzeTypes";

export const runtime = "nodejs";

const RELATIONSHIPS: RelationshipCategory[] = [
  "Romantic",
  "Friend Group",
  "Ex",
  "Situationship",
  "Work",
];

const TONES: ToneMode[] = ["Classic Roast", "Deep Read", "The Mirror"];

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

function buildPrompt(body: AnalyzeRequest): string {
  const { stats, participants, me, relationship, tone, sample } = body;
  const otherNames = participants.filter((p) => p !== me);

  const statLines = stats.participants
    .map((p) => {
      const top = p.topEmojis.map((e) => `${e.emoji}(${e.count})`).join(" ") || "none";
      return `- ${p.name}${p.name === me ? " (the person asking)" : ""}: ${p.messageCount} msgs (${p.messageShare.toFixed(1)}%), initiations=${p.initiationCount}, avg reply=${p.avgResponseLabel}, emojis=${p.emojiCount} [${top}]`;
    })
    .join("\n");

  const sampleBlock = (label: string, msgs: { ts: string; author: string; content: string }[]) => {
    if (msgs.length === 0) return `${label}: (none)`;
    const lines = msgs
      .map((m) => `[${m.ts}] ${m.author}: ${m.content}`)
      .join("\n");
    return `${label}\n${lines}`;
  };

  const toneDirection: Record<ToneMode, string> = {
    "Classic Roast":
      "Tone: witty, sharp, playful roast. Funny but not cruel. Punchy lines. You can tease patterns, but stay grounded in evidence.",
    "Deep Read":
      "Tone: perceptive, emotionally intelligent, editorial. Like a smart magazine columnist who notices the subtext. Honest but humane.",
    "The Mirror":
      "Tone: direct, reflective, gently confronting. Hold up a mirror to the dynamics. Name patterns clearly, including what the person asking may be doing.",
  };

  return `You are WhatCherryThinks, an editorial AI that reads WhatsApp chat dynamics and writes sharp, human, evidence-based reports.

${toneDirection[tone]}

Context:
- Relationship category: ${relationship}
- Participants: ${participants.join(", ")}
- Person asking ("me"): ${me}
- Other participant(s): ${otherNames.join(", ") || "(none)"}
- Total messages in full chat: ${sample.totalMessages}
- ${sample.windowNote}

Per-person stats (computed from the full chat):
${statLines}

You will be given sampled excerpts from the chat (first messages, busiest-week window, last messages). They may overlap. Base your analysis on these excerpts AND the stats. Weave 1–2 verbatim chat quotes into each narrative paragraph using [[QUOTE|exact author|timestamp as shown|exact message text]] so they render inline as WhatsApp bubbles. When citing receipts, you MUST quote exact messages that appear in the excerpts (copy the quote text verbatim) and attribute the correct author and timestamp. Never write plain-text "EVIDENCE: [timestamp] Name: '...'" blocks.

${sampleBlock("=== EXCERPT: FIRST 80 MESSAGES ===", sample.first)}

${sampleBlock("=== EXCERPT: BUSIEST WEEK (around peak activity) ===", sample.busiestWeek)}

${sampleBlock("=== EXCERPT: LAST 120 MESSAGES ===", sample.last)}

Return a JSON object with exactly this shape:
{
  "headline": "A short magazine-style headline for this chat (max 10 words)",
  "executiveVerdict": "2-4 sentence editorial verdict summarizing the dynamic. Specific, not generic.",
  "personTakes": [
    {
      "name": "exact participant name",
      "title": "a playful archetype/title for this person (3-6 words)",
      "take": "2-3 sentence psychological take grounded in the stats and excerpts"
    }
  ],
  "receipts": [
    {
      "quote": "exact message text copied from an excerpt",
      "author": "exact author name",
      "timestamp": "timestamp as shown in excerpt",
      "whyItMatters": "1-2 sentences on what this reveals"
    }
  ],
  "groupAwards": [
    {
      "award": "playful award name",
      "winner": "exact participant name",
      "reason": "one sentence reason grounded in evidence"
    }
  ]
}

Rules:
- Provide one personTake per participant (${participants.length} people).
- Provide exactly 3 receipts. Each receipt must quote a real message from the excerpts.
- Provide 2 to 4 groupAwards. Make them fun but pointed.
- Do not invent messages that are not in the excerpts.
- Keep it insightful, specific, and readable. No therapy-speak clichés.`;
}

function repairTruncatedJson(text: string): string {
  let s = text.trim();
  s = s.replace(/,\s*([}\]])/g, "$1");
  s = s.replace(/,\s*$/, "");
  const stack: string[] = [];
  let inStr = false;
  let esc = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      if (esc) {
        esc = false;
      } else if (ch === "\\") {
        esc = true;
      } else if (ch === '"') {
        inStr = false;
      }
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "{") stack.push("}");
    else if (ch === "[") stack.push("]");
    else if (ch === "}" || ch === "]") stack.pop();
  }
  if (inStr) s += '"';
  s = s.replace(/,\s*$/, "");
  while (stack.length) s += stack.pop();
  return s;
}

function extractJson(text: string): unknown {
  // Try direct parse first
  try {
    return JSON.parse(text);
  } catch {
    // strip fences
    const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fence ? fence[1].trim() : text;
    try {
      return JSON.parse(candidate);
    } catch {
      // try to find object
      const start = candidate.indexOf("{");
      const end = candidate.lastIndexOf("}");
      if (start >= 0 && end > start) {
        try {
          return JSON.parse(candidate.slice(start, end + 1));
        } catch {
          // fall through
        }
      }
      // last resort: repair truncated JSON
      if (start >= 0) {
        return JSON.parse(repairTruncatedJson(candidate.slice(start)));
      }
      throw new Error("Model did not return valid JSON");
    }
  }
}

function asObj(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" ? (v as Record<string, unknown>) : null;
}

function normalizeReport(raw: unknown, body: AnalyzeRequest): AnalysisReport {
  const obj = asObj(raw) ?? {};
  const safeString = (v: unknown, fallback: string) =>
    typeof v === "string" && v.trim() ? v.trim() : fallback;

  const personTakes = Array.isArray(obj.personTakes)
    ? obj.personTakes
        .map((p) => asObj(p))
        .filter((p): p is Record<string, unknown> => p !== null)
        .map((p) => ({
          name: safeString(p.name, "Unknown"),
          title: safeString(p.title, "The Mystery"),
          take: safeString(p.take, "No take available."),
        }))
    : [];

  // Ensure each participant has a take
  for (const name of body.participants) {
    if (!personTakes.find((p) => p.name === name)) {
      personTakes.push({
        name,
        title: "The Wild Card",
        take: "Not enough signal in the sampled excerpts to pin this one down — but the stats tell their own story.",
      });
    }
  }

  const receipts = Array.isArray(obj.receipts)
    ? obj.receipts
        .map((r) => asObj(r))
        .filter((r): r is Record<string, unknown> => r !== null)
        .slice(0, 3)
        .map((r) => ({
          quote: safeString(r.quote, ""),
          author: safeString(r.author, "Unknown"),
          timestamp: safeString(r.timestamp, ""),
          whyItMatters: safeString(r.whyItMatters, ""),
        }))
        .filter((r) => r.quote)
    : [];

  const groupAwards = Array.isArray(obj.groupAwards)
    ? obj.groupAwards
        .map((a) => asObj(a))
        .filter((a): a is Record<string, unknown> => a !== null)
        .slice(0, 4)
        .map((a) => ({
          award: safeString(a.award, "Award"),
          winner: safeString(a.winner, "Unknown"),
          reason: safeString(a.reason, ""),
        }))
    : [];

  return {
    headline: safeString(obj.headline, "The Receipts Are In"),
    executiveVerdict: safeString(
      obj.executiveVerdict,
      "The chat has a pattern — but the model couldn't quite name it this time."
    ),
    personTakes,
    receipts,
    groupAwards,
    tone: body.tone,
    relationship: body.relationship,
  };
}

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing GEMINI_API_KEY on the server." },
      { status: 500 }
    );
  }

  let body: AnalyzeRequest;
  try {
    body = (await req.json()) as AnalyzeRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Basic validation
  if (!body || !Array.isArray(body.participants) || body.participants.length < 2) {
    return NextResponse.json({ error: "participants are required." }, { status: 400 });
  }
  if (!isNonEmptyString(body.me) || !body.participants.includes(body.me)) {
    return NextResponse.json({ error: "A valid 'me' participant is required." }, { status: 400 });
  }
  if (!RELATIONSHIPS.includes(body.relationship)) {
    return NextResponse.json({ error: "Invalid relationship category." }, { status: 400 });
  }
  if (!TONES.includes(body.tone)) {
    return NextResponse.json({ error: "Invalid tone mode." }, { status: 400 });
  }
  if (!body.stats || !body.sample || !Array.isArray(body.sample.first)) {
    return NextResponse.json({ error: "stats and sample are required." }, { status: 400 });
  }

  const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const prompt = buildPrompt(body);

  const geminiBody = {
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.9,
      topP: 0.95,
      maxOutputTokens: 8192,
      responseMimeType: "application/json",
      responseSchema: {
        type: "object",
        properties: {
          headline: { type: "string" },
          executiveVerdict: { type: "string" },
          personTakes: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                title: { type: "string" },
                take: { type: "string" },
              },
              required: ["name", "title", "take"],
            },
          },
          receipts: {
            type: "array",
            items: {
              type: "object",
              properties: {
                quote: { type: "string" },
                author: { type: "string" },
                timestamp: { type: "string" },
                whyItMatters: { type: "string" },
              },
              required: ["quote", "author", "timestamp", "whyItMatters"],
            },
          },
          groupAwards: {
            type: "array",
            items: {
              type: "object",
              properties: {
                award: { type: "string" },
                winner: { type: "string" },
                reason: { type: "string" },
              },
              required: ["award", "winner", "reason"],
            },
          },
        },
        required: ["headline", "executiveVerdict", "personTakes", "receipts", "groupAwards"],
      },
    },
  };

  let geminiRes: Response;
  try {
    geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(geminiBody),
    });
  } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: "Failed to reach Gemini API.", detail },
      { status: 502 }
    );
  }

  if (!geminiRes.ok) {
    const errText = await geminiRes.text().catch(() => "");
    return NextResponse.json(
      { error: "Gemini API error.", status: geminiRes.status, detail: errText.slice(0, 500) },
      { status: 502 }
    );
  }

  const geminiData: unknown = await geminiRes.json();
  const dataObj = asObj(geminiData);
  const candidates = Array.isArray(dataObj?.candidates) ? (dataObj?.candidates as unknown[]) : [];
  const first = asObj(candidates[0]);
  const content = asObj(first?.content);
  const parts = Array.isArray(content?.parts) ? (content?.parts as unknown[]) : [];
  const text = parts
    .map((p) => {
      const po = asObj(p);
      return typeof po?.text === "string" ? po.text : "";
    })
    .join("");

  const finishReason = typeof first?.finishReason === "string" ? first.finishReason : null;

  if (!text) {
    return NextResponse.json(
      { error: "Gemini returned an empty response.", raw: finishReason },
      { status: 502 }
    );
  }

  let parsed: unknown;
  try {
    parsed = extractJson(text);
  } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      {
        error: "Failed to parse Gemini response as JSON.",
        detail,
        finishReason,
        hint: finishReason === "MAX_TOKENS"
          ? "The model output was cut off. Try again, or use a shorter chat / different model."
          : undefined,
      },
      { status: 502 }
    );
  }

  const report = normalizeReport(parsed, body);
  return NextResponse.json({ report });
}
