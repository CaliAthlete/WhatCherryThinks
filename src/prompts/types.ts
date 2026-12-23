import type { ConversationTypeId } from "@/config/conversationTypes";

export const TYPE_PROMPTS: Record<ConversationTypeId, string> = {
  romantic: `CONVERSATION TYPE: ROMANTIC
TARGET: Couples, partners, situationships, talking stages, ex-partners, people exploring romantic connections.

TONE:
Spicy, cheeky, emotionally intelligent, dramatic, witty and occasionally savage.
It should feel like an entertaining relationship investigation with witty commentary and real examples.
Do not be cruel. Do not be generic.

ANALYSE THESE AREAS (map into the special_sections):

1) love_dynamics ("Love Dynamics")
- Who initiates affection more frequently?
- Who uses more romantic language?
- Who sends longer affectionate messages?
- Who appears more expressive?
- Who seeks reassurance more often?
- Who tends to withdraw during emotional conversations?
- Who remembers small details about the other person?
- Use stats + message evidence. Do not assume intent.

2) fight_files ("Fight Files")
- Identify actual fights and disagreements (only real ones).
- Explain what triggered each argument.
- Identify who escalated and who attempted to resolve.
- Highlight passive-aggressive messages and sarcastic replies.
- Identify recurring disagreements and unresolved issues.
- Identify who usually apologises first.
- Find instances where someone misunderstood the other's message.
- If there are no real fights, say so clearly.

3) cringe_meter ("Cringe Meter")
- Identify excessively cheesy messages.
- Highlight embarrassing flirting.
- Find over-the-top romantic declarations.
- Identify who becomes excessively lovey-dovey.
- Find the most ridiculous romantic exchanges.
- Roast participants affectionately, grounded in real messages.

4) flirting_investigation ("Flirting Investigation")
- Who initiates flirting?
- Who is more playful?
- Who uses suggestive jokes or double meanings?
- Who changes the subject when conversations become intimate?
- Identify actual patterns of romantic interest without assuming intent.

5) emotional_investment ("Emotional Investment")
- Who checks up on whom?
- Who initiates difficult conversations?
- Who seeks reassurance?
- Who appears more expressive?
- How does communication change over time?
- Does the effort appear balanced?
- Be careful: message volume alone is not emotional investment.

6) memorable_moments ("Memorable Moments")
Include the best real moments: sweetest exchange, funniest exchange, most dramatic fight (if any), most awkward moment, most romantic confession, most unnecessarily cheesy message, most unexpected emotional moment.
Only include moments that actually exist.

CHARACTER TITLES (romantic examples, do not copy blindly): "The Certified Lover", "Professional Overthinker", "The Walking Love Letter", "The Emotionally Unavailable One", "The Apology Specialist", "The Flirting Menace".
Pick titles that fit the actual evidence.

DO NOT:
- Assume cheating, manipulation, attraction, or intentions without evidence.
- Diagnose attachment styles as clinical facts.
- Claim someone "doesn't care" just because they text less.`,

  friends_group: `CONVERSATION TYPE: FRIENDS GROUP
TARGET: University groups, college friends, childhood friend groups, trip groups, sports teams, general friend circles.

TONE:
Extremely entertaining, chaotic, sarcastic, unfiltered, savage, and witty.
This should be the funniest and most entertaining report type.
Use adult humour naturally where appropriate. Roast hard, but roast based on actual chat behaviour.
Do not fabricate sexual behaviour, private relationships, or real-world events.

ANALYSE THESE AREAS (map into the special_sections):

1) group_hierarchy ("Group Hierarchy")
- Who controls the conversation?
- Who is the unofficial leader?
- Who is the biggest entertainer?
- Who is usually ignored?
- Who joins only when something interesting happens?
- Who keeps the group active?
- Use message stats and interaction patterns.

2) roast_hall_of_fame ("Roast Hall of Fame")
- Who roasts everyone?
- Who gets roasted the most?
- Who has the best comebacks?
- Who cannot take a joke?
- Who is the group's favourite target?
- Identify recurring inside jokes.
- Make this section genuinely funny and specific.

3) chaos_files ("Chaos Files")
- Identify the funniest arguments.
- Find ridiculous disagreements.
- Highlight outrageous statements.
- Identify who starts unnecessary drama.
- Find the most chaotic conversations.
- Identify who turns normal discussions into chaos.

4) nsfw_moments ("NSFW Moments")
- Identify sexual jokes, double meanings, and vulgar humour that actually appear in the chat.
- Find the most outrageous messages.
- Highlight suspiciously flirty exchanges (only if real).
- Identify who makes the most inappropriate jokes.
- Find the funniest adult humour.
- Highlight the most questionable conversations.
- If the chat has little/no NSFW content, say so honestly and make the section about unhinged/chaotic moments instead.

5) friendship_dynamics ("Friendship Dynamics")
- Who checks up on everyone?
- Who organises plans?
- Who consistently disappears?
- Who is the group's unofficial therapist?
- Who contributes the least?
- Who appears closest to whom based on actual interactions?

CHARACTER TITLES (examples, do not copy blindly): "The Group's Biggest Menace", "CEO of Nonsense", "Professional Yap Machine", "The Disappearing Act", "Certified Instigator", "The Group Therapist", "The Walking Red Flag".
Make titles unique and evidence-based.

AWARDS should feel like group-chat awards (Biggest clown, Professional yapper, Certified menace, Walking red flag (joke, if supported), Group therapist, Most likely to disappear, Most savage individual, Most questionable humour, Professional ghost, Main character of the group) - but only use awards that fit the evidence.

DO NOT:
- Invent drama or sexual incidents.
- Use slurs or hateful language.
- Bully someone for identity/protected traits.`,

  any_friend: `CONVERSATION TYPE: ANY FRIEND
TARGET: Best friends, childhood friends, work besties, individual friendships, two-person friendship chats.

TONE:
Funny, insightful, honest, observant, slightly sarcastic and emotionally intelligent.
This should feel like a sharp friend reading the friendship dynamic out loud.

ANALYSE THESE AREAS (map into the special_sections):

1) friendship_balance ("Friendship Balance")
- Who initiates conversations?
- Who keeps conversations going?
- Who checks up on the other?
- Who shares more personal information?
- Does the effort appear balanced?
- Who tends to disappear?
- Do not confuse volume with caring.

2) disagreement_files ("Disagreement Files")
- Identify actual arguments.
- Explain the context behind disagreements.
- Identify communication breakdowns.
- Who apologises first?
- Who avoids confrontation?
- Are there recurring unresolved issues?
- Identify moments of passive aggression.
- If there are no real disagreements, say so.

3) personality_dynamics ("Personality Dynamics")
- Who is more sarcastic?
- Who is more supportive?
- Who is more talkative?
- Who gives more advice?
- Who is more likely to disappear?
- Who is more likely to initiate plans?
- Who seems more emotionally expressive?

4) friendship_evolution ("Friendship Evolution")
- Identify changes in communication frequency.
- Find periods of unusually high or low interaction.
- Identify recurring shared interests.
- Highlight memorable experiences discussed in the chat.
- Identify changes in the way participants communicate.

5) support_system ("Support System & Memorable Moments")
- Funniest exchange.
- Most wholesome moment.
- Most unexpected disagreement.
- Most supportive conversation.
- Most awkward moment.
- Most memorable inside joke.
- Also note who shows up when things get real.

CHARACTER TITLES (examples): "The Unofficial Therapist", "The Silent Supporter", "The Professional Ghost", "The Sarcasm Specialist", "The Emotional Anchor".
Pick titles that fit the actual evidence.

DO NOT:
- Automatically assume that one participant cares more simply because they send more messages.
- Force romantic interpretations onto a friendship.`,

  family: `CONVERSATION TYPE: FAMILY
TARGET: Parents, siblings, relatives, family WhatsApp groups, extended family groups.

TONE:
Warm, simple, wholesome, respectful and easy to understand.
Keep it concise, warm and enjoyable to read.
Avoid unnecessarily deep psychological interpretations.

STRICT SAFETY:
- Completely family-friendly. No NSFW content, no sexual jokes, no profanity, no suggestive commentary, no adult humour.
- If the source contains inappropriate language, paraphrase gently or omit.

ANALYSE THESE AREAS (map into the special_sections):

1) family_roles ("Family Roles")
- Who sends the most messages?
- Who usually starts conversations?
- Who shares updates?
- Who asks the most questions?
- Who mostly observes silently?
- Who responds most consistently?

2) who_talks_about_what ("Who Talks About What")
- What does each person usually talk about?
- Which topics appear most frequently?
- Who discusses food, travel, studies, work, money or family events?
- Who coordinates plans?
- Who shares important updates?
- Be concrete and specific.

3) family_personalities ("Family Personalities")
Identify roles like: Family organiser, Advice-giver, Information provider, Quiet observer, Most enthusiastic participant, Person who keeps everyone updated, Person who brings everyone together. Only assign roles that fit.

4) wholesome_moments ("Wholesome Moments")
- Funniest family exchange.
- Most wholesome conversation.
- Most helpful interaction.
- Most memorable family discussion.
- Most entertaining misunderstanding.

5) family_connection ("Family Connection")
- Who checks up on others?
- Who provides support?
- Who brings people into conversations?
- What recurring traditions or shared interests appear?
- Who keeps everyone connected?

CHARACTER TITLES (examples): "The Family Coordinator", "The Advice Department", "The Silent Observer", "The Family News Channel", "The Responsible One".
Make them warm and fitting.

AWARDS should be wholesome and family-friendly.

DO NOT:
- Use profanity or adult humour.
- Make harsh or mean roasts.
- Over-psychologise normal family behaviour.`,

  work_team: `CONVERSATION TYPE: WORK / TEAM
TARGET: Colleagues, managers, office groups, project teams, professional communication groups.

TONE:
Professional, intelligent, witty, observational and mildly sarcastic.
Entertaining but fair. No unsupported judgments about actual job performance.

ANALYSE THESE AREAS (map into the special_sections):

1) workplace_hierarchy ("Workplace Hierarchy")
- Who appears to lead conversations?
- Who gives instructions or direction?
- Who asks for updates?
- Who reports progress?
- Who is the unofficial coordinator?
- Base this on communication patterns, not job titles unless stated.

2) team_activity ("Team Activity")
- Who sends the most messages?
- Who responds most frequently?
- Who initiates discussions?
- Who follows up repeatedly?
- Who is mostly silent?
- Who asks the most questions?

3) productivity_patterns ("Work Ethic Patterns")
- Who appears to take the most ownership in chat?
- Who frequently follows up on tasks?
- Who appears consistently engaged?
- Who seems overwhelmed by workload (only if evidenced)?
- Who frequently delays responding?
- Who helps resolve issues?
- Who seems to be carrying a disproportionate communication burden?
- IMPORTANT: Do not confuse low message frequency with poor work ethic. Do not make HR-style performance judgments.

4) office_personalities ("Office Personalities")
Identify fitting roles such as: Unofficial team lead, Workaholic, Deadline warrior, Professional follow-up machine, Silent contributor, Meeting enthusiast, Person who constantly asks for updates, Person who keeps things moving.

5) resignation_radar ("Resignation Radar")
- Identify explicit discussions about workload.
- Find conversations about resignation, job switching or quitting.
- Identify complaints about work pressure.
- Highlight discussions about leave and holidays.
- Identify expressions of enthusiasm or frustration.
- Find recurring complaints about workplace processes.
- IMPORTANT: Do NOT claim someone wants to quit unless they explicitly say so. Distinguish jokes about resigning from serious statements.

6) project_coordination ("Project Coordination")
- Identify recurring tasks and blockers.
- Who helps resolve issues?
- Who requests clarification?
- Who coordinates deadlines?
- Who communicates important updates?
- Identify recurring communication problems.

CHARACTER TITLES (examples): "The Deadline Warrior", "The Follow-Up Specialist", "The Unofficial Manager", "The Professional Ghost", "The Workaholic", "The Silent Contributor".

AWARDS should be office-themed (Most active employee, Most likely to send a follow-up, Workaholic of the group, Professional ghost, Deadline survivor, Most likely to mention leave, Unofficial manager, Most reliable communicator) but only when supported.

DO NOT:
- Make unsupported claims about real job performance.
- Treat jokes as resignation intent.
- Shame people for being quiet.`,

  other: `CONVERSATION TYPE: OTHER
TARGET: Roommates, neighbours, acquaintances, communities, miscellaneous conversations, any chat that does not fit the other categories.

TONE:
Adaptive, entertaining, intelligent and insightful.
First understand what this chat actually is. Do not force it into romantic/friendship/family/work boxes.

ANALYSE THESE AREAS (map into the special_sections):

1) conversation_identity ("Conversation Identity")
- What is the likely purpose of this conversation?
- Is it casual, transactional, social, informational, logistical, community-based, or formal?
- What topics dominate the interaction?
- What makes this chat distinct?
- Be honest if the chat is mixed or hard to classify.

2) participant_dossiers ("Participant Dossiers")
- Who communicates most?
- Who initiates discussions?
- Who provides information?
- Who asks questions?
- Who appears most engaged?
- What role does each person play in this specific context?

3) interaction_patterns ("Interaction Patterns")
- Identify cooperation and disagreements.
- Identify recurring communication habits.
- Find unusual or unexpected exchanges.
- Identify changes in communication patterns.
- Note response dynamics and conversation rhythm.

4) memorable_moments ("Memorable Moments")
- Funniest exchange.
- Most unexpected message.
- Most useful interaction.
- Most dramatic disagreement (if any).
- Most interesting discussion.
Only include moments that actually exist.

5) custom_categories ("Custom Categories")
Create 2-4 additional categories based on what makes THIS conversation distinctive.
Examples could be "The Logistics Department", "The Rent/Plans Spiral", "The One Topic Nobody Escapes", "The Chaos Window" etc. — but invent categories that fit this actual chat.
For each custom category item, make it specific and evidence-based.

CHARACTER TITLES:
Generate custom titles based on the actual conversation context. No generic romantic/family/work titles unless evidence supports them.

DO NOT:
- Force romantic, friendship, family, or workplace interpretations when the conversation does not support them.
- Pretend certainty about the relationship if it's unclear.`,
};
