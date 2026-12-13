import { NextResponse } from "next/server";
import { buildSample } from "@/lib/sampleMessages";
import type { ParsedMessage } from "@/lib/parseWhatsApp";
import type { ChatStats } from "@/lib/stats";

export const runtime = "nodejs";

function asObj(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" ? (v as Record<string, unknown>) : null;
}
function s(v: unknown, fallback = ""): string {
  return typeof v === "string" && v.trim() ? v.trim() : fallback;
}
function n(v: unknown, fallback = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}
function arr(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function extractJson(text: string): unknown {
  try { return JSON.parse(text); } catch {
    const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fence ? fence[1].trim() : text;
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try { return JSON.parse(candidate.slice(start, end + 1)); } catch {}
    }
    if (start >= 0) {
      let str = candidate.slice(start).trim().replace(/,\s*$/, "");
      const stack: string[] = [];
      let inStr = false; let esc = false;
      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
        if (ch === '"') inStr = true; else if (ch === "{") stack.push("}"); else if (ch === "[") stack.push("]"); else if (ch === "}" || ch === "]") stack.pop();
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
  relationship: string;
  source: string;
  me: string;
  participants: string[];
  messages: ParsedMessage[];
  stats: ChatStats;
};

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Missing GEMINI_API_KEY on the server." }, { status: 500 });

  let body: Body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (!body?.participants?.length || !body?.me || !body?.messages?.length || !body?.stats) {
    return NextResponse.json({ error: "Missing required report data." }, { status: 400 });
  }

  const messages: ParsedMessage[] = (body.messages || []).map((m) => {
    const ts = (m as unknown as { timestamp?: unknown }).timestamp;
    return {
      ...m,
      timestamp: ts ? new Date(ts as string | number | Date) : null,
    };
  });
  const sample = buildSample(messages);
  const pA = body.me;
  const pB = body.participants.find((p) => p !== pA) || body.participants[1] || "Other";

  const statLines = body.stats.participants.map((p) => {
    const topE = p.topEmojis.slice(0, 3).map((e) => `${e.emoji}(${e.count})`).join(" ") || "none";
    const topW = p.topWords.slice(0, 3).map((w) => `${w.word}(${w.count})`).join(", ") || "none";
    return `- ${p.name}${p.name === body.me ? " (uploader/me)" : ""}: ${p.messageCount} msgs (${Math.round(p.messageShare)}%), initiations ${p.initiationCount} (${Math.round(p.initiationShare)}%), avg reply ${p.avgResponseLabel}, emojis ${p.emojiCount} [${topE}], top words [${topW}], longest msg ${p.longestMessage?.charCount ?? 0} chars`;
  }).join("\n");

  const sampleBlock = (label: string, msgs: { ts: string; author: string; content: string }[]) =>
    `${label}\n${msgs.map((m) => `[${m.ts}] ${m.author}: ${m.content}`).join("\n")}`;

  const prompt = `You are WhatCherryThinks, an intelligent investigative editorial analyst of chat conversations.
Produce a deeply personalised, evidence-based conversation investigation report. Not a generic dashboard summary.

RULES (mandatory):
- Use the provided stats as foundation. Do not calculate basic stats.
- Ground interpretations in actual messages and stats. Never fabricate quotes, timestamps, incidents.
- Every receipt.message MUST be copied verbatim from the excerpts.
- Never automatically side with the uploader (${pA}).
- Be fair to every participant. Note contradictory evidence when relevant.
- Do not diagnose mental health or claim to know private thoughts. Use "may", "seems", "appears" for interpretations.
- Do not equate message count/response speed with love or interest.
- If evidence is insufficient, say so.
- Make it witty, insightful, human, occasionally funny, but honest and specific.
- Each profile must feel distinct.

CONTEXT:
- Source: ${body.source}
- Relationship: ${body.relationship}
- Participants: ${body.participants.join(", ")}
- Uploader (me): ${pA}
- Other main participant: ${pB}
- Total messages: ${body.stats.totalMessages}
- Date range: ${body.stats.dateRange ? `${String(body.stats.dateRange.start)} to ${String(body.stats.dateRange.end)}` : "unknown"}
- Most active day: ${body.stats.mostActiveDay ? `${body.stats.mostActiveDay.date} (${body.stats.mostActiveDay.count} msgs)` : "unknown"}
- Longest streak: ${body.stats.longestStreakDays} days
- Longest silence: ${body.stats.longestSilenceLabel}
- ${sample.windowNote}

STATS:
${statLines}

${sampleBlock("=== EXCERPT: FIRST 80 MESSAGES ===", sample.first)}
${sampleBlock("=== EXCERPT: BUSIEST WEEK ===", sample.busiestWeek)}
${sampleBlock("=== EXCERPT: LAST 120 MESSAGES ===", sample.last)}

Return ONLY valid JSON with this shape:
{
  "report_title": "creative documentary-style title (max 14 words)",
  "report_subtitle": "one intriguing sentence",
  "headline_verdict": "one line verdict",
  "vibe_score": 0-100,
  "vibe_score_explanation": "one sentence (interpretive, not scientific)",
  "executive_summary": "2-4 sentences",
  "major_findings": [{"finding":"...","confidence":"High|Medium|Low"}],
  "biggest_green_flag": "...",
  "biggest_red_flag": "...",
  "most_surprising_discovery": "...",
  "judge": {"intro":"...","case_summary":"...","argument_for_a":"...","argument_against_a":"...","argument_for_b":"...","argument_against_b":"...","most_significant_evidence":"...","contradictory_evidence":"...","final_ruling":"...","closing_statement":"..."},
  "participant_profiles": [{"participant_id":"name","name":"name","character_title":"...","character_tagline":"...","personality_portrait":"250-350 words","strengths":["..."],"weaknesses":["..."],"contradictions":["..."],"relationship_role":"...","self_awareness_insights":["..."],"character_scorecard":{"communication":0-10,"expressiveness":0-10,"emotional_attentiveness":0-10,"humour":0-10,"consistency":0-10,"conflict_handling":0-10,"initiative":0-10,"accountability":0-10,"notes":"..."},"defining_trait":"...","biggest_green_flag":"...","biggest_red_flag":"...","biggest_misconception":"...","final_character_verdict":"..."}],
  "relationship_dynamics": {"summary":"...","who_drives":"...","emotional_availability":"...","communication_style":"...","reciprocity":"...","key_observations":["..."]},
  "behavioural_patterns": [{"pattern":"...","who":"...","evidence":"...","why_it_matters":"...","confidence":"High|Medium|Low"}],
  "timeline": [{"period":"...","date_range":"...","atmosphere":"...","what_happened":"...","turning_point":false}],
  "conflict_analyses": [{"title":"...","what_triggered_it":"...","participant_a_perspective":"...","participant_b_perspective":"...","misunderstanding":"...","escalation":"...","accountability":"...","resolution":"...","judge_opinion":"...","responsibility":[{"name":"${pA}","percent":50,"reason":"..."},{"name":"${pB}","percent":50,"reason":"..."}],"confidence":"High|Medium|Low"}],
  "receipts": [{"receipt_number":1,"category":"Green Flag|Red Flag|Unexpected|Contradiction|Affection|Conflict|Accountability","participant":"exact name","message":"EXACT quote from excerpt","timestamp":"timestamp from excerpt","context":"brief context","observation":"...","why_it_matters":"...","confidence":"High|Medium|Low"}],
  "unexpected_discoveries": [{"discovery":"...","evidence":"...","confidence":"High|Medium|Low"}],
  "superlative_awards": [{"award":"...","winner":"exact name","reason":"...","evidence":"...","interpretive":true}],
  "final_verdict": {"participant_a_takeaway":{"name":"${pA}","takeaway":"..."},"participant_b_takeaway":{"name":"${pB}","takeaway":"..."},"relationship_assessment":"...","biggest_takeaway":"..."}
}
Include one profile per participant (${body.participants.join(", ")}). 3-5 findings, 3-5 patterns, 3-5 timeline periods, 1-3 conflicts, 4-6 receipts, 3-5 discoveries, 4-6 awards.`;

  const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let geminiRes: Response;
  try {
    geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.9, topP: 0.95, maxOutputTokens: 8192, responseMimeType: "application/json" },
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
  const text = parts.map((p) => { const po = asObj(p); return typeof po?.text === "string" ? po.text : ""; }).join("");
  const finishReason = typeof first?.finishReason === "string" ? first.finishReason : null;
  if (!text) return NextResponse.json({ error: "Gemini returned an empty response.", finishReason }, { status: 502 });

  let parsed: unknown;
  try { parsed = extractJson(text); } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: "Failed to parse Gemini response as JSON.", detail, finishReason, hint: finishReason === "MAX_TOKENS" ? "The model output was cut off. Try again." : undefined }, { status: 502 });
  }

  const r = asObj(parsed) ?? {};
  const report = {
    report_title: s(r.report_title, "The Conversation Investigation"),
    report_subtitle: s(r.report_subtitle, "A closer look at what was really said."),
    headline_verdict: s(r.headline_verdict, "The pattern is clearer than it looks."),
    vibe_score: Math.max(0, Math.min(100, Math.round(n(r.vibe_score, 50)))),
    vibe_score_explanation: s(r.vibe_score_explanation, "An interpretive score based on observed patterns, not a scientific measurement."),
    executive_summary: s(r.executive_summary),
    major_findings: arr(r.major_findings).map((x) => { const o = asObj(x); return { finding: s(o?.finding), confidence: s(o?.confidence, "Medium") }; }).filter((x) => x.finding),
    biggest_green_flag: s(r.biggest_green_flag),
    biggest_red_flag: s(r.biggest_red_flag),
    most_surprising_discovery: s(r.most_surprising_discovery),
    judge: (() => { const j = asObj(r.judge) ?? {}; return { intro: s(j.intro), case_summary: s(j.case_summary), argument_for_a: s(j.argument_for_a), argument_against_a: s(j.argument_against_a), argument_for_b: s(j.argument_for_b), argument_against_b: s(j.argument_against_b), most_significant_evidence: s(j.most_significant_evidence), contradictory_evidence: s(j.contradictory_evidence), final_ruling: s(j.final_ruling), closing_statement: s(j.closing_statement) }; })(),
    participant_profiles: arr(r.participant_profiles).map((x) => { const o = asObj(x) ?? {}; const sc = asObj(o.character_scorecard) ?? {}; return { participant_id: s(o.participant_id, s(o.name)), name: s(o.name, s(o.participant_id)), character_title: s(o.character_title, "The Unnamed Character"), character_tagline: s(o.character_tagline), personality_portrait: s(o.personality_portrait), strengths: arr(o.strengths).map((v) => s(v)).filter(Boolean), weaknesses: arr(o.weaknesses).map((v) => s(v)).filter(Boolean), contradictions: arr(o.contradictions).map((v) => s(v)).filter(Boolean), relationship_role: s(o.relationship_role), self_awareness_insights: arr(o.self_awareness_insights).map((v) => s(v)).filter(Boolean), character_scorecard: { communication: n(sc.communication, 5), expressiveness: n(sc.expressiveness, 5), emotional_attentiveness: n(sc.emotional_attentiveness, 5), humour: n(sc.humour, 5), consistency: n(sc.consistency, 5), conflict_handling: n(sc.conflict_handling, 5), initiative: n(sc.initiative, 5), accountability: n(sc.accountability, 5), notes: s(sc.notes) }, defining_trait: s(o.defining_trait), biggest_green_flag: s(o.biggest_green_flag), biggest_red_flag: s(o.biggest_red_flag), biggest_misconception: s(o.biggest_misconception), final_character_verdict: s(o.final_character_verdict) }; }),
    relationship_dynamics: (() => { const d = asObj(r.relationship_dynamics) ?? {}; return { summary: s(d.summary), who_drives: s(d.who_drives), emotional_availability: s(d.emotional_availability), communication_style: s(d.communication_style), reciprocity: s(d.reciprocity), key_observations: arr(d.key_observations).map((v) => s(v)).filter(Boolean) }; })(),
    behavioural_patterns: arr(r.behavioural_patterns).map((x) => { const o = asObj(x) ?? {}; return { pattern: s(o.pattern), who: s(o.who), evidence: s(o.evidence), why_it_matters: s(o.why_it_matters), confidence: s(o.confidence, "Medium") }; }).filter((x) => x.pattern),
    timeline: arr(r.timeline).map((x) => { const o = asObj(x) ?? {}; return { period: s(o.period), date_range: s(o.date_range), atmosphere: s(o.atmosphere), what_happened: s(o.what_happened), turning_point: Boolean(o.turning_point) }; }).filter((x) => x.period || x.what_happened),
    conflict_analyses: arr(r.conflict_analyses).map((x) => { const o = asObj(x) ?? {}; return { title: s(o.title), what_triggered_it: s(o.what_triggered_it), participant_a_perspective: s(o.participant_a_perspective), participant_b_perspective: s(o.participant_b_perspective), misunderstanding: s(o.misunderstanding), escalation: s(o.escalation), accountability: s(o.accountability), resolution: s(o.resolution), judge_opinion: s(o.judge_opinion), responsibility: arr(o.responsibility).map((z) => { const y = asObj(z) ?? {}; return { name: s(y.name), percent: Math.round(n(y.percent, 50)), reason: s(y.reason) }; }), confidence: s(o.confidence, "Medium") }; }),
    receipts: arr(r.receipts).map((x, i) => { const o = asObj(x) ?? {}; return { receipt_number: Number(o.receipt_number) || i + 1, category: s(o.category, "Receipt"), participant: s(o.participant), message: s(o.message), timestamp: s(o.timestamp), context: s(o.context), observation: s(o.observation), why_it_matters: s(o.why_it_matters), confidence: s(o.confidence, "Medium") }; }).filter((x) => x.message),
    unexpected_discoveries: arr(r.unexpected_discoveries).map((x) => { const o = asObj(x) ?? {}; return { discovery: s(o.discovery), evidence: s(o.evidence), confidence: s(o.confidence, "Medium") }; }).filter((x) => x.discovery),
    superlative_awards: arr(r.superlative_awards).map((x) => { const o = asObj(x) ?? {}; return { award: s(o.award), winner: s(o.winner), reason: s(o.reason), evidence: s(o.evidence), interpretive: Boolean(o.interpretive) }; }).filter((x) => x.award),
    final_verdict: (() => { const fv = asObj(r.final_verdict) ?? {}; const a = asObj(fv.participant_a_takeaway) ?? {}; const b = asObj(fv.participant_b_takeaway) ?? {}; return { participant_a_takeaway: { name: s(a.name, pA), takeaway: s(a.takeaway) }, participant_b_takeaway: { name: s(b.name, pB), takeaway: s(b.takeaway) }, relationship_assessment: s(fv.relationship_assessment), biggest_takeaway: s(fv.biggest_takeaway) }; })(),
    meta: { relationship: body.relationship, source: body.source, participants: body.participants, me: body.me, dateRange: body.stats.dateRange ? `${new Date(body.stats.dateRange.start).toLocaleDateString("en-GB")} – ${new Date(body.stats.dateRange.end).toLocaleDateString("en-GB")}` : "Unknown range", totalMessages: body.stats.totalMessages },
  };

  return NextResponse.json({ report });
}
