import type { ChatStats } from "./stats";

export type RelationshipCategory =
  | "Romantic"
  | "Friend Group"
  | "Ex"
  | "Situationship"
  | "Work";

export type ToneMode = "Classic Roast" | "Deep Read" | "The Mirror";

export type AnalyzeRequest = {
  stats: ChatStats;
  participants: string[];
  me: string;
  relationship: RelationshipCategory;
  tone: ToneMode;
  sample: SamplePayload;
};

export type SampleMessage = {
  ts: string;
  author: string;
  content: string;
};

export type SamplePayload = {
  first: SampleMessage[];
  busiestWeek: SampleMessage[];
  last: SampleMessage[];
  totalMessages: number;
  windowNote: string;
};

export type Receipt = {
  quote: string;
  author: string;
  timestamp: string;
  whyItMatters: string;
};

export type PersonTake = {
  name: string;
  title: string;
  take: string;
};

export type GroupAward = {
  award: string;
  winner: string;
  reason: string;
};

export type AnalysisReport = {
  headline: string;
  executiveVerdict: string;
  personTakes: PersonTake[];
  receipts: Receipt[];
  groupAwards: GroupAward[];
  tone: ToneMode;
  relationship: RelationshipCategory;
};
