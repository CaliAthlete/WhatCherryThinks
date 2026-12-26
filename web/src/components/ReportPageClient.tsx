"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { readFlowData } from "@/lib/flow";
import type { ChatStats } from "@/lib/stats";
import type { ParsedMessage } from "@/lib/parseWhatsApp";
import type { FinalReport, SpecialSection } from "@/lib/reportTypes";
import type { ChatQuote } from "@/lib/quoteParser";
import { getConversationTypeConfig, type SectionDef } from "@/config/conversationTypes";
import EditorialText, { WhatsAppBubble } from "@/components/EditorialText";

type Stored = {
  relationship: string;
  source: "whatsapp" | "instagram";
  me: string;
  participants: string[];
  messages: ParsedMessage[];
  stats: ChatStats;
  fileName?: string;
};

const SECTION_ICONS: Record<string, string> = {
  judge: "⚖",
  summary: "✦",
  characters: "☺",
  receipts: "❞",
  awards: "★",
  verdict: "✧",
  timeline: "◷",
  love_dynamics: "♡",
  fight_files: "⚡",
  cringe_meter: "◕",
  flirting_investigation: "♥",
  emotional_investment: "◐",
  memorable_moments: "✺",
  group_hierarchy: "♛",
  roast_hall_of_fame: "✹",
  chaos_files: "✺",
  nsfw_moments: "♨",
  friendship_dynamics: "∞",
  friendship_balance: "⚖",
  disagreement_files: "⚡",
  personality_dynamics: "◑",
  friendship_evolution: "◷",
  support_system: "♡",
  family_roles: "⌂",
  who_talks_about_what: "✎",
  family_personalities: "☺",
  wholesome_moments: "✿",
  family_connection: "⌂",
  workplace_hierarchy: "♛",
  team_activity: "◷",
  productivity_patterns: "◈",
  office_personalities: "☺",
  resignation_radar: "◎",
  project_coordination: "⌘",
  conversation_identity: "✦",
  participant_dossiers: "☺",
  interaction_patterns: "∞",
  custom_categories: "✧",
};

function EditorialDivider() {
  return (
    <div className="flex items-center justify-center gap-3" aria-hidden="true">
      <span className="h-px w-16 bg-[var(--paper-rule)] sm:w-24" />
      <span className="text-[11px] tracking-[0.3em] text-[var(--paper-muted)]">· · ·</span>
      <span className="h-px w-16 bg-[var(--paper-rule)] sm:w-24" />
    </div>
  );
}

function Section({
  id,
  eyebrow,
  title,
  icon,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  icon?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-12 pt-16 sm:pt-20">
      <EditorialDivider />
      <div className="mt-10 flex flex-col items-center text-center">
        <span
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--paper-rule)] bg-[var(--paper-surface)] text-base text-[var(--paper-ink)]"
          aria-hidden="true"
        >
          {icon ?? "✦"}
        </span>
        <p className="editorial-label mt-4">{eyebrow}</p>
        <h2 className="editorial-serif mt-2 text-3xl leading-[1.15] sm:text-4xl">{title}</h2>
        <p className="mt-4 text-[11px] tracking-[0.3em] text-[var(--paper-muted)]" aria-hidden="true">· · ·</p>
      </div>
      <div className="mt-10">{children}</div>
    </section>
  );
}

function ScoreRow({ label, value }: { label: string; value: number }) {
  const pct = Math.max(0, Math.min(10, value)) * 10;
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="text-[var(--paper-muted)]">{label}</span>
        <span className="font-[family-name:var(--font-editorial-sans)] text-[var(--paper-ink)]">{value}/10</span>
      </div>
      <div className="mt-1.5 h-1 rounded-full bg-[var(--paper-rule)]">
        <div className="h-1 rounded-full bg-[var(--paper-accent)]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function confidenceTone(c?: string) {
  const v = (c || "").toLowerCase();
  if (v === "high") return "text-[var(--positive)]";
  if (v === "low") return "text-[var(--caution)]";
  return "text-[var(--paper-muted)]";
}

function receiptQuote(author: string, timestamp: string, message: string): ChatQuote {
  return {
    author,
    timestamp,
    content: message.trim().replace(/^[“"']+|[”"']+$/g, ""),
  };
}

function renderSpecialSection(section: SpecialSection) {
  const items = section.items || [];
  return (
    <div className="space-y-10">
      {section.summary && <EditorialText text={section.summary} />}
      {items.length === 0 ? (
        <p className="editorial-prose text-center text-[var(--paper-muted)]">
          Not enough evidence to call this one confidently.
        </p>
      ) : (
        items.map((item, i) => (
          <article key={i} className="avoid-break border-t border-[var(--paper-rule)] pt-6">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {item.heading && (
                <h3 className="editorial-serif text-xl sm:text-2xl">{item.heading}</h3>
              )}
              {item.who && <p className="editorial-label">{item.who}</p>}
              {item.confidence && (
                <span className={`editorial-label ml-auto ${confidenceTone(item.confidence)}`}>
                  {item.confidence} confidence
                </span>
              )}
            </div>
            {item.body && <EditorialText text={item.body} className="mt-3" />}
            {item.evidence && <EditorialText text={item.evidence} className="mt-3" />}
          </article>
        ))
      )}
    </div>
  );
}

export default function ReportPageClient() {
  const [data, setData] = useState<Stored | null>(null);
  const [report, setReport] = useState<FinalReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const d = readFlowData<Stored>();
    setData(d);
  }, []);

  const generate = async (d: Stored) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          relationship: d.relationship,
          source: d.source,
          me: d.me,
          participants: d.participants,
          messages: d.messages,
          stats: d.stats,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        const message = json?.hint ? `${json.error}: ${json.hint}` : (json?.error || "Failed to generate report.");
        throw new Error(message);
      }
      setReport(json.report as FinalReport);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to generate report.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (data && !report && !loading && !error) void generate(data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  if (!data) {
    return (
      <main className="editorial-report flex min-h-screen items-center justify-center px-6 py-20 text-center">
        <div className="mx-auto max-w-xl">
          <p className="editorial-label">No report data</p>
          <h1 className="editorial-serif mt-4 text-4xl sm:text-5xl">Start from the beginning.</h1>
          <p className="mt-4 text-[15px] leading-[1.65] text-[var(--paper-muted)]">
            Upload a chat first so we have something to investigate.
          </p>
          <Link href="/analyze/type" className="mt-8 inline-flex h-11 items-center justify-center rounded-full bg-[var(--paper-accent)] px-6 text-sm font-medium text-white">Let&apos;s Analyse</Link>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="editorial-report flex min-h-screen items-center justify-center px-6 py-20 text-center">
        <div className="mx-auto max-w-xl">
          <p className="editorial-label">Building your report</p>
          <h1 className="editorial-serif mt-4 text-4xl sm:text-5xl">Reading the receipts...</h1>
          <p className="mt-4 text-[15px] leading-[1.65] text-[var(--paper-muted)]">
            The analyst is reading the actual messages. This can take a moment.
          </p>
          <div className="mx-auto mt-8 h-1 w-48 overflow-hidden rounded-full bg-[var(--paper-rule)]">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-[var(--paper-accent)]" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !report) {
    return (
      <main className="editorial-report flex min-h-screen items-center justify-center px-6 py-20 text-center">
        <div className="mx-auto max-w-xl">
          <p className="editorial-label">Report error</p>
          <h1 className="editorial-serif mt-4 text-4xl">The investigation hit a snag.</h1>
          <p className="mt-4 text-sm text-[var(--paper-muted)]">{error || "Something went wrong."}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button onClick={() => data && generate(data)} className="inline-flex h-11 items-center justify-center rounded-full bg-[var(--paper-accent)] px-6 text-sm font-medium text-white">Try again</button>
            <Link href="/analyze/upload" className="inline-flex h-11 items-center justify-center rounded-full border border-[var(--paper-rule)] px-6 text-sm font-medium">Back</Link>
          </div>
        </div>
      </main>
    );
  }

  const r = report;
  const config = getConversationTypeConfig(r.meta.relationship);
  const sectionById = new Map((r.special_sections || []).map((s) => [s.id, s]));
  const timeline = r.timeline || [];
  const hasJudge = Boolean(r.judge?.intro || r.judge?.case_summary || r.judge?.final_ruling || r.judge?.closing_statement);
  const otherName = r.meta.participants.find((p) => p !== r.meta.me) || "the other person";
  const isGroup = r.meta.participants.length > 2;

  const renderCoreSection = (sec: SectionDef) => {
    const icon = SECTION_ICONS[sec.id];
    switch (sec.id) {
      case "judge":
        if (!hasJudge) return null;
        return (
          <Section key={sec.id} id="judge" eyebrow={sec.eyebrow} title={sec.title} icon={icon}>
            <EditorialText text={r.judge.intro} />
            <EditorialText text={r.judge.case_summary} className="mt-6" />
            {/* Masonry columns let shorter blocks pack upward with no blank rows */}
            <div className="stat-grid mt-8 sm:columns-2 sm:[column-gap:2rem]">
              <div className="avoid-break mb-8 break-inside-avoid border-t border-[var(--paper-rule)] pt-4">
                <p className="editorial-label">Most significant evidence</p>
                <EditorialText text={r.judge.most_significant_evidence} className="mt-2" />
              </div>
              <div className="avoid-break mb-8 break-inside-avoid border-t border-[var(--paper-rule)] pt-4">
                <p className="editorial-label">Arguments</p>
                <p className="mt-3 text-sm font-medium text-[var(--positive)]">For {r.meta.me}</p>
                <EditorialText text={r.judge.argument_for_a} className="mt-1" />
                <p className="mt-4 text-sm font-medium text-[var(--paper-accent)]">Against {r.meta.me}</p>
                <EditorialText text={r.judge.argument_against_a} className="mt-1" />
              </div>
              <div className="avoid-break mb-8 break-inside-avoid border-t border-[var(--paper-rule)] pt-4">
                <p className="editorial-label">For {isGroup ? "the rest of the group" : otherName}</p>
                <EditorialText text={r.judge.argument_for_b} className="mt-1" />
                <p className="mt-4 text-sm font-medium text-[var(--paper-accent)]">Against {isGroup ? "the rest of the group" : otherName}</p>
                <EditorialText text={r.judge.argument_against_b} className="mt-1" />
              </div>
            </div>
            <div className="avoid-break mt-10 border-l-2 border-[var(--paper-accent)] pl-5">
              <p className="editorial-label">Final ruling</p>
              <EditorialText text={r.judge.final_ruling} lead className="mt-2" />
              {r.judge.contradictory_evidence && (
                <EditorialText text={`Contradictory evidence: ${r.judge.contradictory_evidence}`} className="mt-4" />
              )}
            </div>
          </Section>
        );

      case "summary":
        return (
          <Section key={sec.id} id="summary" eyebrow={sec.eyebrow} title={sec.title} icon={icon}>
            <EditorialText text={r.executive_summary} />
            <div className="mt-8 text-center">
              <p className="editorial-label">Vibe score</p>
              <p className="editorial-serif mt-2 text-6xl text-[var(--paper-accent)]">
                {r.vibe_score}<span className="text-2xl text-[var(--paper-muted)]">/100</span>
              </p>
              <p className="mx-auto mt-3 max-w-md text-xs leading-5 text-[var(--paper-muted)]">{r.vibe_score_explanation}</p>
            </div>
            {r.major_findings.length > 0 && (
              <div className="mt-10 space-y-5">
                {r.major_findings.map((f, i) => (
                  <div key={i} className="avoid-break border-t border-[var(--paper-rule)] pt-4">
                    <p className="editorial-label">Finding {i + 1} · {f.confidence} confidence</p>
                    <EditorialText text={f.finding} className="mt-2" />
                  </div>
                ))}
              </div>
            )}
            <div className="stat-grid mt-10 grid gap-6 border-t border-[var(--paper-rule)] pt-6 sm:grid-cols-2">
              <div className="avoid-break">
                <p className="editorial-label">Biggest green flag</p>
                <EditorialText text={r.biggest_green_flag} className="mt-2" />
              </div>
              <div className="avoid-break">
                <p className="editorial-label">Biggest red flag</p>
                <EditorialText text={r.biggest_red_flag} className="mt-2" />
              </div>
            </div>
            {r.most_surprising_discovery && (
              <div className="avoid-break mt-8 border-t border-[var(--paper-rule)] pt-6">
                <p className="editorial-label">Most surprising discovery</p>
                <EditorialText text={r.most_surprising_discovery} className="mt-2" />
              </div>
            )}

            {/* Stats snapshot (computed from the real, user-filtered chat data) */}
            {data?.stats && (
              <div className="mt-12">
                <p className="editorial-label text-center">Stats snapshot · from the actual chat</p>
                <div className="stat-grid mt-6 grid grid-cols-2 gap-6 border-t border-[var(--paper-rule)] pt-6 sm:grid-cols-4">
                  <div className="stat-block">
                    <p className="editorial-label">Total messages</p>
                    <p className="editorial-serif mt-1 text-3xl">{data.stats.totalMessages.toLocaleString()}</p>
                  </div>
                  <div className="stat-block">
                    <p className="editorial-label">Participants</p>
                    <p className="editorial-serif mt-1 text-3xl">{data.stats.participants.length}</p>
                  </div>
                  <div className="stat-block">
                    <p className="editorial-label">Most active day</p>
                    <p className="editorial-serif mt-1 text-3xl">{data.stats.mostActiveDay?.count ?? "—"}</p>
                    <p className="mt-1 text-xs text-[var(--paper-muted)]">{data.stats.mostActiveDay?.date}</p>
                  </div>
                  <div className="stat-block">
                    <p className="editorial-label">Longest silence</p>
                    <p className="editorial-serif mt-1 text-3xl">{data.stats.longestSilenceLabel}</p>
                  </div>
                </div>
                <div className="mt-8 space-y-5 border-t border-[var(--paper-rule)] pt-6">
                  {data.stats.participants.map((p) => (
                    <div key={p.name} className="stat-block flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
                      <p className="text-sm font-medium">
                        {p.name} {p.name === r.meta.me && <span className="editorial-label ml-1">(you)</span>}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-[var(--paper-muted)]">
                        <span>{p.messageCount.toLocaleString()} messages · {Math.round(p.messageShare)}%</span>
                        <span>{p.initiationCount} starts</span>
                        <span>avg reply {p.avgResponseLabel}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Section>
        );

      case "characters":
        return (
          <Section key={sec.id} id="characters" eyebrow={sec.eyebrow} title={sec.title} icon={icon}>
            <div className="space-y-16">
              {r.participant_profiles.map((p, idx) => (
                <article key={p.participant_id || p.name} className={idx > 0 ? "border-t border-[var(--paper-rule)] pt-14" : ""}>
                  <p className="editorial-label text-center">
                    {p.name}{p.name === r.meta.me ? " · (YOU)" : ""}
                  </p>
                  <h3 className="editorial-serif mt-3 text-center text-3xl leading-tight sm:text-4xl">{p.character_title}</h3>
                  {p.character_tagline && (
                    <p className="editorial-serif mt-2 text-center text-base italic text-[var(--paper-muted)]">{p.character_tagline}</p>
                  )}
                  <EditorialText text={p.personality_portrait} className="mt-8" />

                  <div className="stat-grid mt-8 grid gap-8 sm:grid-cols-2">
                    <div className="avoid-break space-y-5">
                      {p.strengths.length > 0 && (
                        <div>
                          <p className="editorial-label">Strengths</p>
                          <ul className="editorial-prose mt-2 space-y-1">
                            {p.strengths.map((x, i) => <li key={i}>• {x}</li>)}
                          </ul>
                        </div>
                      )}
                      {p.weaknesses.length > 0 && (
                        <div>
                          <p className="editorial-label">Blind spots</p>
                          <ul className="editorial-prose mt-2 space-y-1">
                            {p.weaknesses.map((x, i) => <li key={i}>• {x}</li>)}
                          </ul>
                        </div>
                      )}
                      {p.self_awareness_insights?.length > 0 && (
                        <div>
                          <p className="editorial-label">Mirror moment</p>
                          <ul className="editorial-prose mt-2 space-y-1">
                            {p.self_awareness_insights.map((x, i) => <li key={i}>• {x}</li>)}
                          </ul>
                        </div>
                      )}
                      {p.contradictions.length > 0 && (
                        <div>
                          <p className="editorial-label">Contradictions</p>
                          <ul className="editorial-prose mt-2 space-y-1">
                            {p.contradictions.map((x, i) => <li key={i}>• {x}</li>)}
                          </ul>
                        </div>
                      )}
                    </div>
                    <div className="avoid-break space-y-3 border-t border-[var(--paper-rule)] pt-5 sm:border-t-0 sm:pt-0">
                      <ScoreRow label="Communication" value={p.character_scorecard.communication} />
                      <ScoreRow label="Expressiveness" value={p.character_scorecard.expressiveness} />
                      <ScoreRow label="Emotional attentiveness" value={p.character_scorecard.emotional_attentiveness} />
                      <ScoreRow label="Humour" value={p.character_scorecard.humour} />
                      <ScoreRow label="Consistency" value={p.character_scorecard.consistency} />
                      <ScoreRow label="Conflict handling" value={p.character_scorecard.conflict_handling} />
                      <ScoreRow label="Initiative" value={p.character_scorecard.initiative} />
                      <ScoreRow label="Accountability" value={p.character_scorecard.accountability} />
                      {p.character_scorecard.notes && <p className="pt-2 text-xs text-[var(--paper-muted)]">{p.character_scorecard.notes}</p>}
                    </div>
                  </div>

                  <div className="stat-grid mt-8 grid gap-x-8 gap-y-6 border-t border-[var(--paper-rule)] pt-6 sm:grid-cols-2">
                    <div className="stat-block">
                      <p className="editorial-label">Defining trait</p>
                      <EditorialText text={p.defining_trait} className="mt-1" />
                    </div>
                    <div className="stat-block">
                      <p className="editorial-label">Biggest misconception</p>
                      <EditorialText text={p.biggest_misconception} className="mt-1" />
                    </div>
                    <div className="stat-block">
                      <p className="editorial-label">Green flag</p>
                      <EditorialText text={p.biggest_green_flag} className="mt-1" />
                    </div>
                    <div className="stat-block">
                      <p className="editorial-label">Red flag</p>
                      <EditorialText text={p.biggest_red_flag} className="mt-1" />
                    </div>
                  </div>

                  <div className="avoid-break mt-8 border-l-2 border-[var(--paper-accent)] pl-5">
                    <p className="editorial-label">Final character verdict</p>
                    <EditorialText text={p.final_character_verdict} className="mt-2" />
                  </div>
                </article>
              ))}
            </div>
          </Section>
        );

      case "receipts":
        return (
          <Section key={sec.id} id="receipts" eyebrow={sec.eyebrow} title={sec.title} icon={icon}>
            <div className="space-y-10">
              {r.receipts.map((rec) => (
                <article key={rec.receipt_number} className="avoid-break border-t border-[var(--paper-rule)] pt-6">
                  <p className="editorial-label">Receipt #{rec.receipt_number} · {rec.category}</p>
                  <BubbleGroupSingle quote={receiptQuote(rec.participant, rec.timestamp, rec.message)} />
                  {rec.context && <EditorialText text={`Context: ${rec.context}`} className="mt-3" />}
                  <EditorialText text={rec.observation} className="mt-4" />
                  <EditorialText text={`Why it matters: ${rec.why_it_matters}`} className="mt-3" />
                  <p className={`editorial-label mt-3 ${confidenceTone(rec.confidence)}`}>{rec.confidence} confidence</p>
                </article>
              ))}
            </div>
          </Section>
        );

      case "awards":
        return (
          <Section key={sec.id} id="awards" eyebrow={config.awardsEyebrow} title={config.awardsTitle} icon={icon}>
            <div className="space-y-8">
              {r.superlative_awards.map((a, i) => (
                <article key={i} className="avoid-break border-t border-[var(--paper-rule)] pt-5">
                  <p className="editorial-label">{config.awardsLabel} #{i + 1}{a.interpretive ? " · interpretive" : ""}</p>
                  <h3 className="editorial-serif mt-2 text-2xl sm:text-3xl">{a.award}</h3>
                  <p className="mt-1 text-sm font-medium text-[var(--paper-accent)]">→ {a.winner}</p>
                  <EditorialText text={a.reason} className="mt-3" />
                  {a.evidence && <EditorialText text={a.evidence} className="mt-3" />}
                </article>
              ))}
            </div>
          </Section>
        );

      case "verdict":
        return (
          <Section key={sec.id} id="verdict" eyebrow={sec.eyebrow} title={sec.title} icon={icon}>
            <div className="stat-grid grid gap-8 border-t border-[var(--paper-rule)] pt-6 sm:grid-cols-2">
              <div className="avoid-break">
                <p className="editorial-label">{r.final_verdict.participant_a_takeaway.name}’s takeaway</p>
                <EditorialText text={r.final_verdict.participant_a_takeaway.takeaway} className="mt-2" />
              </div>
              <div className="avoid-break">
                <p className="editorial-label">{r.final_verdict.participant_b_takeaway.name}’s takeaway</p>
                <EditorialText text={r.final_verdict.participant_b_takeaway.takeaway} className="mt-2" />
              </div>
            </div>
            <div className="avoid-break mt-10 border-t border-[var(--paper-rule)] pt-6">
              <p className="editorial-label">Overall assessment</p>
              <EditorialText text={r.final_verdict.relationship_assessment} className="mt-2" />
              <EditorialText text={`Biggest takeaway: ${r.final_verdict.biggest_takeaway}`} lead className="mt-6" />
            </div>
            {r.judge.closing_statement && (
              <blockquote className="avoid-break editorial-serif mt-10 border-l-2 border-[var(--paper-accent)] pl-5 text-xl italic leading-[1.5] sm:text-2xl">
                {r.judge.closing_statement}
              </blockquote>
            )}
            <p className="mt-12 text-center text-xs leading-5 text-[var(--paper-muted)]">
              This report is an interpretive, evidence-based reading generated from parsed chat statistics and sampled excerpts. It is not a clinical, legal, or scientific assessment.
            </p>
          </Section>
        );

      case "timeline": {
        if (timeline.length === 0) return null;
        return (
          <Section key={sec.id} id="timeline" eyebrow={sec.eyebrow || "Timeline"} title={sec.title || "How everything evolved"} icon={icon}>
            <div className="space-y-6">
              {timeline.map((t, i) => (
                <div key={i} className="avoid-break flex gap-5">
                  <div className="flex flex-col items-center">
                    <span className={`mt-1.5 h-2.5 w-2.5 rounded-full ${t.turning_point ? "bg-[var(--paper-accent)]" : "bg-[var(--paper-rule)]"}`} />
                    {i < timeline.length - 1 && <span className="mt-1 w-px flex-1 bg-[var(--paper-rule)]" />}
                  </div>
                  <div className="pb-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="editorial-serif text-xl sm:text-2xl">{t.period}</h3>
                      {t.turning_point && <span className="editorial-label text-[var(--paper-accent)]">turning point</span>}
                    </div>
                    <p className="editorial-label mt-1">{t.date_range}</p>
                    {t.atmosphere && <EditorialText text={`Atmosphere: ${t.atmosphere}`} className="mt-3" />}
                    <EditorialText text={t.what_happened} className="mt-2" />
                  </div>
                </div>
              ))}
            </div>
          </Section>
        );
      }

      default: {
        const special = sectionById.get(sec.id);
        if (!special) return null;
        return (
          <Section key={sec.id} id={sec.id} eyebrow={sec.eyebrow} title={special.title || sec.title} icon={icon}>
            {renderSpecialSection(special)}
          </Section>
        );
      }
    }
  };

  return (
    <main className="editorial-report min-h-screen">
      <article className="mx-auto w-full max-w-[680px] px-6 pb-8 pt-12 sm:px-8 sm:pt-16">
        {/* Title block */}
        <header id="title" className="text-center">
          <p className="editorial-label">{config.label} conversation investigation</p>
          <h1 className="editorial-serif mt-5 text-4xl leading-[1.08] sm:text-6xl">
            {r.report_title}
          </h1>
          <p className="editorial-serif mx-auto mt-5 max-w-xl text-lg italic leading-[1.5] text-[var(--paper-muted)]">
            {r.report_subtitle}
          </p>
          <p className="editorial-label mt-8">
            {r.meta.participants.join(" · ")} &nbsp;|&nbsp; {r.meta.relationship} &nbsp;|&nbsp; {r.meta.totalMessages.toLocaleString()} messages &nbsp;|&nbsp; {r.meta.dateRange}
          </p>
        </header>

        {config.sections.map((sec) => renderCoreSection(sec))}

        {/* Render timeline if it exists but wasn't in config */}
        {timeline.length > 0 && !config.sections.find((s) => s.id === "timeline") && (
          <Section id="timeline" eyebrow="Timeline & evolution" title="How this conversation changed over time" icon={SECTION_ICONS.timeline}>
            <div className="space-y-6">
              {timeline.map((t, i) => (
                <div key={i} className="avoid-break flex gap-5">
                  <div className="flex flex-col items-center">
                    <span className={`mt-1.5 h-2.5 w-2.5 rounded-full ${t.turning_point ? "bg-[var(--paper-accent)]" : "bg-[var(--paper-rule)]"}`} />
                    {i < timeline.length - 1 && <span className="mt-1 w-px flex-1 bg-[var(--paper-rule)]" />}
                  </div>
                  <div className="pb-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="editorial-serif text-xl sm:text-2xl">{t.period}</h3>
                      {t.turning_point && <span className="editorial-label text-[var(--paper-accent)]">turning point</span>}
                    </div>
                    <p className="editorial-label mt-1">{t.date_range}</p>
                    {t.atmosphere && <EditorialText text={`Atmosphere: ${t.atmosphere}`} className="mt-3" />}
                    <EditorialText text={t.what_happened} className="mt-2" />
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Bottom actions: download PDF, re-analyse, new chat */}
        <footer className="report-actions mt-16 border-t border-[var(--paper-rule)] pt-10 text-center">
          <p className="editorial-serif text-lg italic text-[var(--paper-muted)]">End of report.</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-10 items-center justify-center rounded-full border border-[var(--paper-rule)] bg-[var(--paper-surface)] px-5 text-xs font-medium text-[var(--paper-ink)] transition-colors hover:border-[var(--paper-accent)] hover:text-[var(--paper-accent)]"
            >
              Download PDF
            </button>
            <button
              type="button"
              onClick={() => data && generate(data)}
              className="inline-flex h-10 items-center justify-center rounded-full border border-[var(--paper-rule)] bg-[var(--paper-surface)] px-5 text-xs font-medium text-[var(--paper-ink)] transition-colors hover:border-[var(--paper-accent)] hover:text-[var(--paper-accent)]"
            >
              Re-analyse
            </button>
            <Link
              href="/analyze/type"
              className="inline-flex h-10 items-center justify-center rounded-full bg-[var(--paper-accent)] px-5 text-xs font-medium text-white transition-opacity hover:opacity-90"
            >
              New chat
            </Link>
          </div>
          <p className="editorial-label mt-8">WhatCherryThinks</p>
        </footer>
      </article>
    </main>
  );
}

function BubbleGroupSingle({ quote }: { quote: ChatQuote }) {
  return (
    <div className="bubble-group my-4">
      <WhatsAppBubble quote={quote} />
    </div>
  );
}
