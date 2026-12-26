import type { ConversationTypeConfig } from "@/config/conversationTypes";

export function buildSchemaInstruction(config: ConversationTypeConfig): string {
  const sectionIds = config.sections
    .filter((s) => !["judge", "summary", "characters", "receipts", "awards", "verdict", "timeline"].includes(s.id))
    .map((s) => `- ${s.id} ("${s.title}")`)
    .join("\n");

  return `OUTPUT JSON SCHEMA (return ONLY valid JSON, no markdown fences):
{
  "report_title": "creative, specific title (max 14 words)",
  "report_subtitle": "one intriguing sentence",
  "headline_verdict": "one line verdict",
  "vibe_score": 0-100,
  "vibe_score_explanation": "one sentence (interpretive, not scientific)",
  "executive_summary": "2-4 sentences, specific to this chat",
  "major_findings": [{"finding":"...","confidence":"High|Medium|Low"}],
  "biggest_green_flag": "...",
  "biggest_red_flag": "...",
  "most_surprising_discovery": "...",
  "judge": {
    "intro": "1-2 sentence judge persona intro matching the vibe",
    "case_summary": "...",
    "argument_for_a": "...",
    "argument_against_a": "...",
    "argument_for_b": "...",
    "argument_against_b": "...",
    "most_significant_evidence": "...",
    "contradictory_evidence": "...",
    "final_ruling": "...",
    "closing_statement": "memorable closing line in the vibe's tone"
  },
  "participant_profiles": [
    {
      "participant_id": "exact name",
      "name": "exact name",
      "character_title": "creative memorable title (specific to this chat)",
      "character_tagline": "one line",
      "personality_portrait": "180-280 words, specific and evidence-based",
      "strengths": ["..."],
      "weaknesses": ["..."],
      "contradictions": ["..."],
      "relationship_role": "their role in THIS conversation",
      "self_awareness_insights": ["what this person might notice about themselves from this chat"],
      "character_scorecard": {"communication":0-10,"expressiveness":0-10,"emotional_attentiveness":0-10,"humour":0-10,"consistency":0-10,"conflict_handling":0-10,"initiative":0-10,"accountability":0-10,"notes":"short note"},
      "defining_trait": "...",
      "biggest_green_flag": "...",
      "biggest_red_flag": "...",
      "biggest_misconception": "...",
      "final_character_verdict": "..."
    }
  ],
  "special_sections": [
    {
      "id": "one of the allowed section ids below",
      "eyebrow": "short eyebrow",
      "title": "section title",
      "summary": "1-2 sentence intro (optional but recommended)",
      "items": [
        {
          "heading": "short label",
          "who": "participant name, 'Both', 'Group', or 'Unknown' (optional)",
          "body": "2-5 sentences of specific analysis, weaving in 1–2 [[QUOTE|author|timestamp|exact message]] tokens",
          "evidence": "optional [[QUOTE|author|timestamp|exact message]] token (rendered as a chat bubble, never a plain-text EVIDENCE block)",
          "confidence": "High|Medium|Low"
        }
      ]
    }
  ],
  "timeline": [
    {"period":"...","date_range":"...","atmosphere":"...","what_happened":"...","turning_point":false}
  ],
  "receipts": [
    {
      "receipt_number": 1,
      "category": "category name matching the vibe",
      "participant": "exact sender name",
      "message": "EXACT message text copied verbatim from an excerpt",
      "timestamp": "timestamp as shown in excerpt",
      "context": "brief context",
      "observation": "what this shows",
      "why_it_matters": "why it matters",
      "confidence": "High|Medium|Low"
    }
  ],
  "superlative_awards": [
    {"award":"fun creative award name","winner":"exact participant name","reason":"specific reason","evidence":"short evidence reference","interpretive":true}
  ],
  "final_verdict": {
    "participant_a_takeaway": {"name":"exact name","takeaway":"..."},
    "participant_b_takeaway": {"name":"exact name","takeaway":"..."},
    "relationship_assessment": "overall assessment in the vibe's tone",
    "biggest_takeaway": "one memorable line"
  }
}

SPECIAL SECTION IDS TO USE (generate these, in this order when relevant):
${sectionIds}

RULES FOR THIS SCHEMA:
- Write the report as a continuous editorial essay: weave 1–2 verbatim chat quotes into the narrative paragraphs of EACH section using [[QUOTE|exact author|timestamp as shown|exact message text]], so they appear as inline WhatsApp bubbles between paragraphs.
- Never write plain-text "[timestamp] Author: '...'" citations or "EVIDENCE:" blocks; use the [[QUOTE|...]] token instead.
- Include one participant_profile per participant.
- Generate 3-6 major_findings.
- Generate the special_sections listed above (use the exact ids). Each special section should have 2-5 items. Skip a section only if there is truly no evidence; if skipped, still include it with summary saying evidence was limited and an empty items array.
- Generate 3-6 timeline entries.
- Generate 4-8 receipts. Receipts MUST quote exact messages from the excerpts.
- Generate 4-8 superlative_awards. Awards must fit the vibe and be evidence-based.
- For group chats with more than 2 participants, still fill judge.argument_for_a/against_a for the uploader and judge.argument_for_b/against_b for "the rest of the group" (name it appropriately) OR adapt to the group context.
- participant_a_takeaway must be for the uploader. participant_b_takeaway must be for the other main participant (or the group collectively if many participants).`;
}
