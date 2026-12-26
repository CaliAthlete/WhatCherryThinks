import { NextResponse } from "next/server";
import { buildSample } from "@/lib/sampleMessages";
import type { ParsedMessage } from "@/lib/parseWhatsApp";
import { computeStats, type ChatStats } from "@/lib/stats";
import { normalizeInlineQuotes } from "@/lib/quoteParser";
import { buildReportPrompt } from "@/prompts";
import { getConversationTypeConfig, RELATIONSHIP_TO_ID } from "@/config/conversationTypes";
import type { RelationshipCategory } from "@/lib/flow";

export const runtime = "nodejs";

function asObj(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}
function s(v: unknown, fallback = ""): string {
  return typeof v === "string" && v.trim() ? v.trim() : fallback;
}
function n(v: unknown, fallback = 0): number {
  const num = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(num) ? num : fallback;
}
function arr(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function extractJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = (fence ? fence[1] : text).trim();
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1));
      } catch {
        // fall through to repair
      }
    }
    if (start >= 0) {
      let str = candidate.slice(start).trim().replace(/,\s*$/, "");
      const stack: string[] = [];
      let inStr = false;
      let esc = false;
      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        if (inStr) {
          if (esc) esc = false;
          else if (ch === "\\") esc = true;
          else if (ch === '"') inStr = false;
          continue;
        }
        if (ch === '"') inStr = true;
        else if (ch === "{") stack.push("}");
        else if (ch === "[") stack.push("]");
        else if (ch === "}" || ch === "]") stack.pop();
      }
      if (inStr) str += '"';
      str = str.replace(/,\s*$/, "");
      while (stack.length) str += stack.pop();
      return JSON.parse(str);
    }
    throw new Error("Model did not return valid JSON");
  }
}

type Body = {
  relationship: RelationshipCategory | string;
  source: "whatsapp" | "instagram";
  me: string;
  participants: string[];
  messages: ParsedMessage[];
  stats: ChatStats;
};

const VALID_RELATIONSHIPS = new Set(["Romantic", "Friends group", "Any friend", "Family", "Work / team", "Other"]);

function normalizeRelationship(value: unknown): RelationshipCategory {
  if (typeof value === "string" && VALID_RELATIONSHIPS.has(value)) return value as RelationshipCategory;
  return "Other";
}

function normalizeReport(raw: unknown, body: { relationship: RelationshipCategory; source: "whatsapp" | "instagram"; me: string; participants: string[]; stats: ChatStats }) {
  const r = asObj(raw) ?? {};
  const config = getConversationTypeConfig(body.relationship);
  const pA = body.me;
  const pB = body.participants.find((p) => p !== pA) || body.participants[1] || "Other";

  const participantProfiles = arr(r.participant_profiles).map((x) => {
    const o = asObj(x) ?? {};
    const sc = asObj(o.character_scorecard) ?? {};
    return {
      participant_id: s(o.participant_id, s(o.name)),
      name: s(o.name, s(o.participant_id, "Unknown")),
      character_title: s(o.character_title, "The Unnamed Character"),
      character_tagline: s(o.character_tagline),
      personality_portrait: s(o.personality_portrait),
      strengths: arr(o.strengths).map((v) => s(v)).filter(Boolean),
      weaknesses: arr(o.weaknesses).map((v) => s(v)).filter(Boolean),
      contradictions: arr(o.contradictions).map((v) => s(v)).filter(Boolean),
      relationship_role: s(o.relationship_role),
      self_awareness_insights: arr(o.self_awareness_insights).map((v) => s(v)).filter(Boolean),
      character_scorecard: {
        communication: Math.max(0, Math.min(10, Math.round(n(sc.communication, 5)))),
        expressiveness: Math.max(0, Math.min(10, Math.round(n(sc.expressiveness, 5)))),
        emotional_attentiveness: Math.max(0, Math.min(10, Math.round(n(sc.emotional_attentiveness, 5)))),
        humour: Math.max(0, Math.min(10, Math.round(n(sc.humour, 5)))),
        consistency: Math.max(0, Math.min(10, Math.round(n(sc.consistency, 5)))),
        conflict_handling: Math.max(0, Math.min(10, Math.round(n(sc.conflict_handling, 5)))),
        initiative: Math.max(0, Math.min(10, Math.round(n(sc.initiative, 5)))),
        accountability: Math.max(0, Math.min(10, Math.round(n(sc.accountability, 5)))),
        notes: s(sc.notes),
      },
      defining_trait: s(o.defining_trait),
      biggest_green_flag: s(o.biggest_green_flag),
      biggest_red_flag: s(o.biggest_red_flag),
      biggest_misconception: s(o.biggest_misconception),
      final_character_verdict: s(o.final_character_verdict),
    };
  });

  // Ensure every participant has a profile
  for (const name of body.participants) {
    if (!participantProfiles.find((p) => p.name === name)) {
      participantProfiles.push({
        participant_id: name,
        name,
        character_title: "The Mystery Guest",
        character_tagline: "Not enough signal for a full read.",
        personality_portrait: "There wasn't enough clear evidence in the sampled excerpts to build a full personality portrait for this participant. The stats still show their activity in the conversation.",
        strengths: [],
        weaknesses: [],
        contradictions: [],
        relationship_role: "Participant",
        self_awareness_insights: [],
        character_scorecard: { communication: 5, expressiveness: 5, emotional_attentiveness: 5, humour: 5, consistency: 5, conflict_handling: 5, initiative: 5, accountability: 5, notes: "Insufficient evidence for a confident score." },
        defining_trait: "Hard to read from the available sample",
        biggest_green_flag: "Insufficient evidence",
        biggest_red_flag: "Insufficient evidence",
        biggest_misconception: "Low visibility in the sample does not equal low importance.",
        final_character_verdict: "More evidence would be needed for a sharper character read.",
      });
    }
  }

  const specialSections = arr(r.special_sections).map((x) => {
    const o = asObj(x) ?? {};
    const items = arr(o.items).map((it) => {
      const oi = asObj(it) ?? {};
      return {
        heading: s(oi.heading),
        who: s(oi.who),
        body: s(oi.body),
        evidence: s(oi.evidence),
        confidence: s(oi.confidence, "Medium"),
        tone_tag: s(oi.tone_tag),
      };
    }).filter((it) => it.body || it.heading || it.evidence);
    return {
      id: s(o.id),
      eyebrow: s(o.eyebrow),
      title: s(o.title),
      summary: s(o.summary),
      items,
    };
  }).filter((sec) => sec.id && (sec.title || sec.items.length > 0));

  const receipts = arr(r.receipts)
    .map((x, i) => {
      const o = asObj(x) ?? {};
      return {
        receipt_number: Number(o.receipt_number) || i + 1,
        category: s(o.category, "Receipt"),
        participant: s(o.participant),
        message: s(o.message),
        timestamp: s(o.timestamp),
        context: s(o.context),
        observation: s(o.observation),
        why_it_matters: s(o.why_it_matters),
        confidence: s(o.confidence, "Medium"),
      };
    })
    .filter((x) => x.message);

  const awards = arr(r.superlative_awards)
    .map((x) => {
      const o = asObj(x) ?? {};
      return {
        award: s(o.award),
        winner: s(o.winner),
        reason: s(o.reason),
        evidence: s(o.evidence),
        interpretive: Boolean(o.interpretive ?? true),
      };
    })
    .filter((x) => x.award && x.winner);

  const fv = asObj(r.final_verdict) ?? {};
  const aTake = asObj(fv.participant_a_takeaway) ?? {};
  const bTake = asObj(fv.participant_b_takeaway) ?? {};

  const timeline = arr(r.timeline)
    .map((x) => {
      const o = asObj(x) ?? {};
      return {
        period: s(o.period),
        date_range: s(o.date_range),
        atmosphere: s(o.atmosphere),
        what_happened: s(o.what_happened),
        turning_point: Boolean(o.turning_point),
      };
    })
    .filter((x) => x.period || x.what_happened);

  const judge = asObj(r.judge) ?? {};

  return {
    report_title: s(r.report_title, config.reportTitleFallback),
    report_subtitle: s(r.report_subtitle, config.reportSubtitleFallback),
    headline_verdict: s(r.headline_verdict, "The receipts have opinions."),
    vibe_score: Math.max(0, Math.min(100, Math.round(n(r.vibe_score, 50)))),
    vibe_score_explanation: s(r.vibe_score_explanation, "An interpretive score based on observed patterns, not a scientific measurement."),
    executive_summary: s(r.executive_summary),
    major_findings: arr(r.major_findings)
      .map((x) => {
        const o = asObj(x) ?? {};
        return { finding: s(o.finding), confidence: s(o.confidence, "Medium") };
      })
      .filter((x) => x.finding),
    biggest_green_flag: s(r.biggest_green_flag),
    biggest_red_flag: s(r.biggest_red_flag),
    most_surprising_discovery: s(r.most_surprising_discovery),
    judge: {
      intro: s(judge.intro),
      case_summary: s(judge.case_summary),
      argument_for_a: s(judge.argument_for_a),
      argument_against_a: s(judge.argument_against_a),
      argument_for_b: s(judge.argument_for_b),
      argument_against_b: s(judge.argument_against_b),
      most_significant_evidence: s(judge.most_significant_evidence),
      contradictory_evidence: s(judge.contradictory_evidence),
      final_ruling: s(judge.final_ruling),
      closing_statement: s(judge.closing_statement),
    },
    participant_profiles: participantProfiles,
    special_sections: specialSections,
    timeline,
    receipts,
    superlative_awards: awards,
    final_verdict: {
      participant_a_takeaway: { name: s(aTake.name, pA), takeaway: s(aTake.takeaway) },
      participant_b_takeaway: { name: s(bTake.name, pB), takeaway: s(bTake.takeaway) },
      relationship_assessment: s(fv.relationship_assessment),
      biggest_takeaway: s(fv.biggest_takeaway),
    },
    meta: {
      relationship: body.relationship,
      conversation_type_id: RELATIONSHIP_TO_ID[body.relationship] ?? "other",
      source: body.source,
      participants: body.participants,
      me: body.me,
      dateRange: body.stats.dateRange
        ? `${new Date(body.stats.dateRange.start).toLocaleDateString("en-GB")} – ${new Date(body.stats.dateRange.end).toLocaleDateString("en-GB")}`
        : "Unknown range",
      totalMessages: body.stats.totalMessages,
    },
  };
}

// Convert any plain-text "[06/08/2026 04:53] Name: '...'" citations emitted by
// the model into inline quote tokens so the UI renders them as WhatsApp bubbles.
const NON_NARRATIVE_KEYS = new Set([
  "name", "participant_id", "participant", "winner", "timestamp", "report_title",
  "period", "date_range", "category", "confidence", "tone_tag", "who", "heading",
  "title", "eyebrow", "id", "relationship", "conversation_type_id", "source",
  "me", "participants", "dateRange", "interpretive", "vibe_score", "totalMessages",
]);

function normalizeReportQuotes(value: unknown, key = ""): unknown {
  if (typeof value === "string") {
    return NON_NARRATIVE_KEYS.has(key) ? value : normalizeInlineQuotes(value);
  }
  if (Array.isArray(value)) return value.map((item) => normalizeReportQuotes(item, key));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = normalizeReportQuotes(v, k);
    }
    return out;
  }
  return value;
}

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Missing GEMINI_API_KEY on the server." }, { status: 500 });

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const relationship = normalizeRelationship(body?.relationship);
  if (!body?.participants?.length || !body?.me || !body?.messages?.length || !body?.stats) {
    return NextResponse.json({ error: "Missing required report data." }, { status: 400 });
  }
  if (!body.participants.includes(body.me)) {
    return NextResponse.json({ error: "The selected 'me' participant was not found." }, { status: 400 });
  }

  // Normalize timestamps (may arrive as strings after JSON transport) and ensure
  // only user-selected participants ever reach the AI model or stats.
  const allowed = new Set(body.participants);
  const messages: ParsedMessage[] = (body.messages || [])
    .filter((m) => allowed.has(m.author))
    .map((m) => {
      const ts = (m as unknown as { timestamp?: unknown }).timestamp;
      return {
        ...m,
        timestamp: ts ? new Date(ts as string | number | Date) : null,
      };
    });

  // Recompute if the client stats don't match the filtered message set.
  const stats = body.stats.totalMessages === messages.length ? body.stats : computeStats(messages);

  // Guardrail: cap extremely large payloads by sampling messages for prompt context.
  const MAX_MESSAGES_FOR_SAMPLE = 12000;
  const sampleMessages = messages.length > MAX_MESSAGES_FOR_SAMPLE
    ? [...messages.slice(0, 4000), ...messages.slice(Math.floor(messages.length / 2) - 2000, Math.floor(messages.length / 2) + 2000), ...messages.slice(-4000)]
    : messages;
  const sample = buildSample(sampleMessages);

  const { system, prompt } = buildReportPrompt({
    relationship,
    source: body.source,
    me: body.me,
    participants: body.participants,
    stats,
    sample,
  });

  const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let geminiRes: Response;
  try {
    geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.9,
          topP: 0.95,
          maxOutputTokens: 8192,
          responseMimeType: "application/json",
        },
      }),
    });
  } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: "Failed to reach Gemini API.", detail }, { status: 502 });
  }

  if (!geminiRes.ok) {
    const errText = await geminiRes.text().catch(() => "");
    return NextResponse.json({ error: "Gemini API error.", status: geminiRes.status, detail: errText.slice(0, 800) }, { status: 502 });
  }

  const geminiData: unknown = await geminiRes.json();
  const dataObj = asObj(geminiData);
  const candidates = Array.isArray(dataObj?.candidates) ? (dataObj.candidates as unknown[]) : [];
  const first = asObj(candidates[0]);
  const content = asObj(first?.content);
  const parts = Array.isArray(content?.parts) ? (content.parts as unknown[]) : [];
  const text = parts.map((p) => {
    const po = asObj(p);
    return typeof po?.text === "string" ? po.text : "";
  }).join("");
  const finishReason = typeof first?.finishReason === "string" ? first.finishReason : null;
  if (!text) {
    return NextResponse.json({ error: "Gemini returned an empty response.", finishReason }, { status: 502 });
  }

  let parsed: unknown;
  try {
    parsed = extractJson(text);
  } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : String(err);
    return NextResponse.json({
      error: "Failed to parse Gemini response as JSON.",
      detail,
      finishReason,
      hint: finishReason === "MAX_TOKENS" ? "The model output was cut off. Try again." : undefined,
    }, { status: 502 });
  }

  const report = normalizeReport(parsed, { relationship, source: body.source, me: body.me, participants: body.participants, stats });
  return NextResponse.json({ report: normalizeReportQuotes(report) });
}
