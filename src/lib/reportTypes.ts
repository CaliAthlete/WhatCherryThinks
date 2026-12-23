import type { ChatSource, RelationshipCategory } from "./flow";

export type EvidenceConfidence = "High" | "Medium" | "Low";

export type Receipt = {
  receipt_number: number;
  category: string;
  participant: string;
  message: string;
  timestamp: string;
  context: string;
  observation: string;
  why_it_matters: string;
  confidence: EvidenceConfidence;
};

export type SpecialSectionItem = {
  heading?: string;
  who?: string;
  body: string;
  evidence?: string;
  confidence?: EvidenceConfidence | string;
  tone_tag?: string;
};

export type SpecialSection = {
  id: string;
  eyebrow: string;
  title: string;
  summary?: string;
  items: SpecialSectionItem[];
};

export type CharacterScorecard = {
  communication: number;
  expressiveness: number;
  emotional_attentiveness: number;
  humour: number;
  consistency: number;
  conflict_handling: number;
  initiative: number;
  accountability: number;
  notes: string;
};

export type CharacterProfile = {
  participant_id: string;
  name: string;
  character_title: string;
  character_tagline: string;
  personality_portrait: string;
  strengths: string[];
  weaknesses: string[];
  contradictions: string[];
  relationship_role: string;
  self_awareness_insights: string[];
  character_scorecard: CharacterScorecard;
  defining_trait: string;
  biggest_green_flag: string;
  biggest_red_flag: string;
  biggest_misconception: string;
  final_character_verdict: string;
};

export type ConflictAnalysis = {
  title: string;
  what_triggered_it: string;
  participant_a_perspective: string;
  participant_b_perspective: string;
  misunderstanding: string;
  escalation: string;
  accountability: string;
  resolution: string;
  judge_opinion: string;
  responsibility: { name: string; percent: number; reason: string }[];
  confidence: EvidenceConfidence;
};

export type TimelinePeriod = {
  period: string;
  date_range: string;
  atmosphere: string;
  what_happened: string;
  turning_point: boolean;
};

export type FinalReport = {
  report_title: string;
  report_subtitle: string;
  headline_verdict: string;
  vibe_score: number;
  vibe_score_explanation: string;
  executive_summary: string;
  major_findings: { finding: string; confidence: EvidenceConfidence | string }[];
  biggest_green_flag: string;
  biggest_red_flag: string;
  most_surprising_discovery: string;
  judge: {
    intro: string;
    case_summary: string;
    argument_for_a: string;
    argument_against_a: string;
    argument_for_b: string;
    argument_against_b: string;
    most_significant_evidence: string;
    contradictory_evidence: string;
    final_ruling: string;
    closing_statement: string;
  };
  participant_profiles: CharacterProfile[];
  relationship_dynamics?: {
    summary: string;
    who_drives: string;
    emotional_availability: string;
    communication_style: string;
    reciprocity: string;
    key_observations: string[];
  };
  behavioural_patterns?: { pattern: string; who: string; evidence: string; why_it_matters: string; confidence: EvidenceConfidence | string }[];
  timeline?: TimelinePeriod[];
  conflict_analyses?: ConflictAnalysis[];
  special_sections?: SpecialSection[];
  receipts: Receipt[];
  unexpected_discoveries?: { discovery: string; evidence: string; confidence: EvidenceConfidence | string }[];
  superlative_awards: { award: string; winner: string; reason: string; evidence: string; interpretive: boolean }[];
  final_verdict: {
    participant_a_takeaway: { name: string; takeaway: string };
    participant_b_takeaway: { name: string; takeaway: string };
    relationship_assessment: string;
    biggest_takeaway: string;
  };
  meta: {
    relationship: RelationshipCategory;
    conversation_type_id?: string;
    source: ChatSource;
    participants: string[];
    me: string;
    dateRange: string;
    totalMessages: number;
  };
};
