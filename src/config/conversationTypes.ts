import type { RelationshipCategory } from "@/lib/flow";

export type ConversationTypeId =
  | "romantic"
  | "friends_group"
  | "any_friend"
  | "family"
  | "work_team"
  | "other";

export type NsfwLevel = "none" | "mild" | "spicy" | "unhinged";

export type SectionId =
  | "judge"
  | "summary"
  | "love_dynamics"
  | "fight_files"
  | "cringe_meter"
  | "flirting_investigation"
  | "emotional_investment"
  | "memorable_moments"
  | "group_hierarchy"
  | "roast_hall_of_fame"
  | "chaos_files"
  | "nsfw_moments"
  | "friendship_dynamics"
  | "friendship_balance"
  | "disagreement_files"
  | "personality_dynamics"
  | "friendship_evolution"
  | "support_system"
  | "family_roles"
  | "who_talks_about_what"
  | "family_personalities"
  | "wholesome_moments"
  | "family_connection"
  | "workplace_hierarchy"
  | "team_activity"
  | "productivity_patterns"
  | "office_personalities"
  | "resignation_radar"
  | "project_coordination"
  | "conversation_identity"
  | "participant_dossiers"
  | "interaction_patterns"
  | "custom_categories"
  | "characters"
  | "timeline"
  | "receipts"
  | "awards"
  | "verdict";

export type SectionDef = {
  id: SectionId;
  nav: string;
  eyebrow: string;
  title: string;
  description?: string;
};

export type ConversationTypeConfig = {
  id: ConversationTypeId;
  relationship: RelationshipCategory;
  label: string;
  emoji: string;
  step1Description: string;
  tone: string;
  nsfwLevel: NsfwLevel;
  reportTitleFallback: string;
  reportSubtitleFallback: string;
  sections: SectionDef[];
  awardsLabel: string;
  awardsEyebrow: string;
  awardsTitle: string;
};

export const CONVERSATION_TYPE_CONFIGS: Record<ConversationTypeId, ConversationTypeConfig> = {
  romantic: {
    id: "romantic",
    relationship: "Romantic",
    label: "Romantic",
    emoji: "💌",
    step1Description: "Love, fights, flirting, red flags and embarrassing levels of affection.",
    tone: "Spicy, cheeky, emotionally intelligent, dramatic, witty and occasionally savage.",
    nsfwLevel: "spicy",
    reportTitleFallback: "The Romance Files",
    reportSubtitleFallback: "A forensic read of the flirting, the fights, and the feelings.",
    awardsLabel: "Awards",
    awardsEyebrow: "Relationship awards",
    awardsTitle: "Petty, romantic, and painfully accurate",
    sections: [
      { id: "judge", nav: "The Judge", eyebrow: "The Judge", title: "The relationship court is in session" },
      { id: "summary", nav: "Overview", eyebrow: "Conversation overview", title: "What is actually going on here?" },
      { id: "love_dynamics", nav: "Love Dynamics", eyebrow: "Love dynamics", title: "Who loves louder?" },
      { id: "fight_files", nav: "Fight Files", eyebrow: "Fight files", title: "The arguments, the triggers, the damage" },
      { id: "cringe_meter", nav: "Cringe Meter", eyebrow: "Cringe meter", title: "Moments that made the chat blush" },
      { id: "flirting_investigation", nav: "Flirting", eyebrow: "Flirting investigation", title: "The flirting report (with receipts)" },
      { id: "emotional_investment", nav: "Emotional Investment", eyebrow: "Emotional investment", title: "Who is carrying the emotional weight?" },
      { id: "memorable_moments", nav: "Memorable Moments", eyebrow: "Memorable moments", title: "The moments that defined this chat" },
      { id: "timeline", nav: "Timeline", eyebrow: "Timeline & evolution", title: "How this conversation changed over time" },
      { id: "characters", nav: "Character Profiles", eyebrow: "Participant character profiles", title: "The cast of this love story" },
      { id: "receipts", nav: "Receipts", eyebrow: "Receipts", title: "Real messages. Real evidence." },
      { id: "awards", nav: "Awards", eyebrow: "Relationship awards", title: "Petty, romantic, and painfully accurate" },
      { id: "verdict", nav: "Final Verdict", eyebrow: "Final verdict", title: "The last word on this romance" },
    ],
  },
  friends_group: {
    id: "friends_group",
    relationship: "Friends group",
    label: "Friends group",
    emoji: "😂",
    step1Description: "Unfiltered roasts, NSFW jokes, chaos and group-chat criminals.",
    tone: "Extremely entertaining, chaotic, sarcastic, unfiltered, savage, and witty. Adult humour allowed when it fits the actual chat.",
    nsfwLevel: "unhinged",
    reportTitleFallback: "The Group Chat Crime Scene",
    reportSubtitleFallback: "An unfiltered investigation into the chaos, the roasts, and the criminals.",
    awardsLabel: "Group Awards",
    awardsEyebrow: "Group awards",
    awardsTitle: "The honours nobody asked for",
    sections: [
      { id: "judge", nav: "The Judge", eyebrow: "The Judge", title: "Court is in session, degenerates" },
      { id: "summary", nav: "Overview", eyebrow: "Conversation overview", title: "What kind of chaos is this?" },
      { id: "group_hierarchy", nav: "Group Hierarchy", eyebrow: "Group hierarchy", title: "Who actually runs this circus?" },
      { id: "roast_hall_of_fame", nav: "Roast Hall of Fame", eyebrow: "The roasting department", title: "The best hits, the worst victims" },
      { id: "chaos_files", nav: "Chaos Files", eyebrow: "Chaos and controversy", title: "Arguments, disasters, and unnecessary drama" },
      { id: "nsfw_moments", nav: "NSFW Moments", eyebrow: "NSFW and unhinged moments", title: "The messages that should've stayed in drafts" },
      { id: "friendship_dynamics", nav: "Friendship Dynamics", eyebrow: "Friendship dynamics", title: "Who actually shows up for the group?" },
      { id: "timeline", nav: "Timeline", eyebrow: "Timeline & evolution", title: "How this conversation changed over time" },
      { id: "characters", nav: "Character Profiles", eyebrow: "Participant character profiles", title: "Meet the suspects" },
      { id: "receipts", nav: "Receipts", eyebrow: "Receipts", title: "The evidence speaks for itself" },
      { id: "awards", nav: "Group Awards", eyebrow: "Group awards", title: "The honours nobody asked for" },
      { id: "verdict", nav: "Final Verdict", eyebrow: "Final verdict", title: "The Judge's final ruling on this group" },
    ],
  },
  any_friend: {
    id: "any_friend",
    relationship: "Any friend",
    label: "Any friend",
    emoji: "🫶",
    step1Description: "Friendship dynamics, disagreements, loyalty and memorable moments.",
    tone: "Funny, insightful, honest, observant, slightly sarcastic and emotionally intelligent.",
    nsfwLevel: "mild",
    reportTitleFallback: "The Friendship Files",
    reportSubtitleFallback: "A honest read of the loyalty, the chaos, and the receipts.",
    awardsLabel: "Awards",
    awardsEyebrow: "Friendship awards",
    awardsTitle: "Awards this friendship definitely earned",
    sections: [
      { id: "judge", nav: "The Judge", eyebrow: "The Judge", title: "A fair read of this friendship" },
      { id: "summary", nav: "Overview", eyebrow: "Conversation overview", title: "What kind of friendship is this?" },
      { id: "friendship_balance", nav: "Friendship Balance", eyebrow: "Friendship balance", title: "Who carries the chat?" },
      { id: "disagreement_files", nav: "Disagreements", eyebrow: "Disagreement files", title: "When things got weird" },
      { id: "personality_dynamics", nav: "Personality Dynamics", eyebrow: "Personality dynamics", title: "How your personalities collide" },
      { id: "friendship_evolution", nav: "Friendship Evolution", eyebrow: "Friendship history", title: "How this friendship changed over time" },
      { id: "support_system", nav: "Support System", eyebrow: "Support & memorable moments", title: "The moments that mattered" },
      { id: "timeline", nav: "Timeline", eyebrow: "Timeline & evolution", title: "How this conversation changed over time" },
      { id: "characters", nav: "Character Profiles", eyebrow: "Participant character profiles", title: "The people behind the messages" },
      { id: "receipts", nav: "Receipts", eyebrow: "Receipts", title: "The messages that prove it" },
      { id: "awards", nav: "Awards", eyebrow: "Friendship awards", title: "Awards this friendship definitely earned" },
      { id: "verdict", nav: "Final Verdict", eyebrow: "Final verdict", title: "The friendship verdict" },
    ],
  },
  family: {
    id: "family",
    relationship: "Family",
    label: "Family",
    emoji: "🏠",
    step1Description: "Who talks about what, family personalities and wholesome moments.",
    tone: "Warm, simple, wholesome, respectful and easy to understand.",
    nsfwLevel: "none",
    reportTitleFallback: "The Family Group Chat Report",
    reportSubtitleFallback: "A warm look at who keeps the family connected.",
    awardsLabel: "Family Awards",
    awardsEyebrow: "Family awards",
    awardsTitle: "Family honours, lovingly awarded",
    sections: [
      { id: "summary", nav: "Overview", eyebrow: "Conversation overview", title: "What this family chat is really like" },
      { id: "family_roles", nav: "Family Roles", eyebrow: "Family participants", title: "Who does what in this family chat" },
      { id: "who_talks_about_what", nav: "Who Talks About What", eyebrow: "Common topics", title: "What everyone brings to the chat" },
      { id: "family_personalities", nav: "Family Personalities", eyebrow: "Family personalities", title: "The personalities that make this family work" },
      { id: "wholesome_moments", nav: "Wholesome Moments", eyebrow: "Memorable moments", title: "The moments worth keeping" },
      { id: "family_connection", nav: "Family Connection", eyebrow: "Family connection", title: "What keeps everyone close" },
      { id: "timeline", nav: "Timeline", eyebrow: "Timeline & evolution", title: "How this conversation changed over time" },
      { id: "characters", nav: "Character Profiles", eyebrow: "Participant character profiles", title: "Meet the family" },
      { id: "receipts", nav: "Receipts", eyebrow: "Receipts", title: "Messages that capture the family vibe" },
      { id: "awards", nav: "Family Awards", eyebrow: "Family awards", title: "Family honours, lovingly awarded" },
      { id: "verdict", nav: "Final Verdict", eyebrow: "Final verdict", title: "What makes this family chat special" },
    ],
  },
  work_team: {
    id: "work_team",
    relationship: "Work / team",
    label: "Work / team",
    emoji: "📋",
    step1Description: "Workplace hierarchy, workaholics, professional ghosts and resignation energy.",
    tone: "Professional, intelligent, witty, observational and mildly sarcastic.",
    nsfwLevel: "none",
    reportTitleFallback: "The Workplace Chat Audit",
    reportSubtitleFallback: "An observational report on who works, who ghosts, and who sends the follow-ups.",
    awardsLabel: "Office Awards",
    awardsEyebrow: "Office awards",
    awardsTitle: "Office honours, no HR approval required",
    sections: [
      { id: "judge", nav: "The Judge", eyebrow: "The Judge", title: "An impartial workplace read" },
      { id: "summary", nav: "Overview", eyebrow: "Conversation overview", title: "What this team chat reveals" },
      { id: "workplace_hierarchy", nav: "Workplace Hierarchy", eyebrow: "Team hierarchy", title: "Who actually runs this chat?" },
      { id: "team_activity", nav: "Team Activity", eyebrow: "Team activity", title: "Who shows up and who vanishes" },
      { id: "productivity_patterns", nav: "Productivity Patterns", eyebrow: "Work ethic patterns", title: "Signals, not verdicts" },
      { id: "office_personalities", nav: "Office Personalities", eyebrow: "Office personalities", title: "The characters in this workplace" },
      { id: "resignation_radar", nav: "Resignation Radar", eyebrow: "Job satisfaction & resignation radar", title: "Stress signals, jokes, and real talk" },
      { id: "project_coordination", nav: "Project Coordination", eyebrow: "Project and coordination", title: "How work actually gets done (or doesn't)" },
      { id: "timeline", nav: "Timeline", eyebrow: "Timeline & evolution", title: "How this conversation changed over time" },
      { id: "characters", nav: "Character Profiles", eyebrow: "Participant character profiles", title: "The team, unfiltered (professionally)" },
      { id: "receipts", nav: "Receipts", eyebrow: "Receipts", title: "The messages that tell the real story" },
      { id: "awards", nav: "Office Awards", eyebrow: "Office awards", title: "Office honours, no HR approval required" },
      { id: "verdict", nav: "Final Verdict", eyebrow: "Final verdict", title: "The workplace verdict" },
    ],
  },
  other: {
    id: "other",
    relationship: "Other",
    label: "Other",
    emoji: "🤷‍♂️",
    step1Description: "An adaptive analysis that figures out the conversation's personality.",
    tone: "Adaptive, entertaining, intelligent and insightful.",
    nsfwLevel: "mild",
    reportTitleFallback: "The Conversation Investigation",
    reportSubtitleFallback: "An adaptive read of a chat that refuses to be labelled.",
    awardsLabel: "Awards",
    awardsEyebrow: "Awards",
    awardsTitle: "Awards based on what actually happened",
    sections: [
      { id: "judge", nav: "The Judge", eyebrow: "The Judge", title: "An impartial read of this conversation" },
      { id: "summary", nav: "Overview", eyebrow: "Conversation overview", title: "What is this conversation, really?" },
      { id: "conversation_identity", nav: "Conversation Identity", eyebrow: "Conversation identity", title: "What kind of chat is this?" },
      { id: "participant_dossiers", nav: "Participants", eyebrow: "Participant dossiers", title: "Who is doing what in this chat" },
      { id: "interaction_patterns", nav: "Interaction Patterns", eyebrow: "Interaction patterns", title: "How this conversation actually works" },
      { id: "memorable_moments", nav: "Memorable Moments", eyebrow: "Memorable moments", title: "The moments that stood out" },
      { id: "custom_categories", nav: "Custom Categories", eyebrow: "What makes this chat unique", title: "Categories this conversation invented on its own" },
      { id: "timeline", nav: "Timeline", eyebrow: "Timeline & evolution", title: "How this conversation changed over time" },
      { id: "characters", nav: "Character Profiles", eyebrow: "Participant character profiles", title: "The people in this conversation" },
      { id: "receipts", nav: "Receipts", eyebrow: "Receipts", title: "The evidence" },
      { id: "awards", nav: "Awards", eyebrow: "Awards", title: "Awards based on what actually happened" },
      { id: "verdict", nav: "Final Verdict", eyebrow: "Final verdict", title: "The final read" },
    ],
  },
};

export function getConversationTypeConfig(relationship: string): ConversationTypeConfig {
  const found = Object.values(CONVERSATION_TYPE_CONFIGS).find(
    (c) => c.relationship === relationship || c.id === relationship
  );
  return found ?? CONVERSATION_TYPE_CONFIGS.other;
}

export function getConfigById(id: ConversationTypeId): ConversationTypeConfig {
  return CONVERSATION_TYPE_CONFIGS[id];
}

export const RELATIONSHIP_TO_ID: Record<RelationshipCategory, ConversationTypeId> = {
  Romantic: "romantic",
  "Friends group": "friends_group",
  "Any friend": "any_friend",
  Family: "family",
  "Work / team": "work_team",
  Other: "other",
};
