"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { readFlowData } from "@/lib/flow";
import type { ChatStats } from "@/lib/stats";
import type { ParsedMessage } from "@/lib/parseWhatsApp";
import type { FinalReport } from "@/lib/reportTypes";

type Stored = {
  relationship: string;
  source: "whatsapp" | "instagram";
  me: string;
  participants: string[];
  messages: ParsedMessage[];
  stats: ChatStats;
  fileName?: string;
};

function Section({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-b border-[var(--border)] px-6 py-10 sm:px-10">
      <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.2em] text-[var(--cherry)]">{eyebrow}</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full border border-[var(--border)] bg-[var(--background)] px-3 py-1 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">{children}</span>;
}

function ScoreRow({ label, value }: { label: string; value: number }) {
  const pct = Math.max(0, Math.min(10, value)) * 10;
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="text-[var(--muted)]">{label}</span>
        <span className="font-[family-name:var(--font-geist-mono)] text-[var(--foreground)]">{value}/10</span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full bg-[var(--border)]">
        <div className="h-1.5 rounded-full bg-[var(--cherry)]" style={{ width: `${pct}%` }} />
      </div>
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
      if (!res.ok) throw new Error(json?.hint ? `${json.error} ${json.hint}` : (json?.error || "Failed to generate report."));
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
      <main className="min-h-screen bg-[var(--background)] px-6 py-20 text-[var(--foreground)]">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.2em] text-[var(--cherry)]">No report data</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight">Start from the beginning.</h1>
          <p className="mt-4 text-[var(--muted)]">Upload a chat first so we have something to investigate.</p>
          <Link href="/analyze/type" className="mt-8 inline-flex h-11 items-center justify-center rounded-full bg-[var(--cherry)] px-6 text-sm font-medium text-white">Let&apos;s Analyse</Link>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[var(--background)] px-6 py-20 text-[var(--foreground)]">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.2em] text-[var(--cherry)]">Building your report</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight">Reading the receipts...</h1>
          <p className="mt-4 text-[var(--muted)]">The Judge is reviewing the case file. This can take a moment.</p>
          <div className="mx-auto mt-8 h-1.5 w-48 overflow-hidden rounded-full bg-[var(--border)]">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-[var(--cherry)]" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !report) {
    return (
      <main className="min-h-screen bg-[var(--background)] px-6 py-20 text-[var(--foreground)]">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.2em] text-[var(--cherry)]">Report error</p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight">The investigation hit a snag.</h1>
          <p className="mt-4 text-sm text-[var(--muted)]">{error || "Something went wrong."}</p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <button onClick={() => data && generate(data)} className="inline-flex h-11 items-center justify-center rounded-full bg-[var(--cherry)] px-6 text-sm font-medium text-white">Try again</button>
            <Link href="/analyze/upload" className="inline-flex h-11 items-center justify-center rounded-full border border-[var(--border)] px-6 text-sm font-medium">Back</Link>
          </div>
        </div>
      </main>
    );
  }

  const r = report;
  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <div className="mx-auto max-w-6xl px-6 py-8 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
          <Link href="/" className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--cherry)]" />
            <span className="font-[family-name:var(--font-geist-mono)] text-sm font-medium tracking-tight">WhatCherryThinks</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => window.print()} className="rounded-full border border-[var(--border)] px-4 py-2 text-xs text-[var(--muted)] hover:border-[var(--cherry)] hover:text-[var(--foreground)]">Export PDF</button>
            <button onClick={() => data && generate(data)} className="rounded-full border border-[var(--border)] px-4 py-2 text-xs text-[var(--muted)] hover:border-[var(--cherry)] hover:text-[var(--foreground)]">Re-analyse</button>
            <Link href="/analyze/type" className="rounded-full bg-[var(--cherry)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--cherry-dark)]">New report</Link>
          </div>
        </div>

        <div className="grid gap-8 py-10 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <div className="sticky top-8 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
              <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">Contents</p>
              <nav className="mt-3 space-y-1.5 text-sm">
                {[
                  ["title","Title"],["judge","The Judge"],["summary","Executive Summary"],["characters","Meet the Characters"],["dynamics","Relationship Dynamics"],
                  ["patterns","Behavioural Patterns"],["timeline","Timeline"],["conflicts","Conflict Files"],["receipts","Receipts"],["discoveries","Unexpected Discoveries"],
                  ["awards","Superlative Awards"],["verdict","Final Verdict"],
                ].map(([id,label]) => (
                  <a key={id} href={`#${id}`} className="block rounded-md px-2 py-1.5 text-[var(--muted)] hover:bg-[var(--background)] hover:text-[var(--foreground)]">{label}</a>
                ))}
              </nav>
            </div>
          </aside>

          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)]">
            {/* Title */}
            <section id="title" className="border-b border-[var(--border)] px-6 py-10 sm:px-10 sm:py-14">
              <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.24em] text-[var(--cherry)]">The Complete Conversation Investigation</p>
              <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.06] tracking-tight sm:text-6xl" style={{ fontFamily: "var(--font-geist-sans)" }}>
                {r.report_title}
              </h1>
              <p className="mt-5 max-w-3xl text-lg leading-8 text-[var(--muted)]">{r.report_subtitle}</p>
              <div className="mt-8 flex flex-wrap gap-2">
                <Pill>{r.meta.participants.join(" & ")}</Pill>
                <Pill>{r.meta.relationship}</Pill>
                <Pill>{r.meta.source}</Pill>
                <Pill>{r.meta.dateRange}</Pill>
                <Pill>{r.meta.totalMessages} messages</Pill>
              </div>
            </section>

            {/* Judge intro */}
            <Section id="judge" eyebrow="The Judge" title="An impartial third-party verdict">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-6">
                <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.16em] text-[var(--cherry)]">The Judge</p>
                <p className="mt-3 text-base leading-8 text-[var(--muted)]">{r.judge.intro}</p>
              </div>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
                  <p className="text-sm font-semibold">Case summary</p>
                  <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{r.judge.case_summary}</p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
                  <p className="text-sm font-semibold">Most significant evidence</p>
                  <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{r.judge.most_significant_evidence}</p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
                  <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">For {r.meta.me}</p>
                  <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{r.judge.argument_for_a}</p>
                  <p className="mt-4 text-sm font-semibold text-[var(--cherry)]">Against {r.meta.me}</p>
                  <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{r.judge.argument_against_a}</p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
                  <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">For {r.meta.participants.find(p=>p!==r.meta.me) || "the other person"}</p>
                  <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{r.judge.argument_for_b}</p>
                  <p className="mt-4 text-sm font-semibold text-[var(--cherry)]">Against {r.meta.participants.find(p=>p!==r.meta.me) || "the other person"}</p>
                  <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{r.judge.argument_against_b}</p>
                </div>
              </div>
              <div className="mt-4 rounded-xl border border-[var(--cherry)]/30 bg-[var(--cherry-soft)] p-5">
                <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.16em] text-[var(--cherry)]">Final ruling</p>
                <p className="mt-2 text-sm leading-7 text-[var(--foreground)]">{r.judge.final_ruling}</p>
                {r.judge.contradictory_evidence && <p className="mt-3 text-sm leading-7 text-[var(--muted)]"><span className="font-medium text-[var(--foreground)]">Contradictory evidence: </span>{r.judge.contradictory_evidence}</p>}
              </div>
            </Section>
            {/* Executive summary */}
            <Section id="summary" eyebrow="Executive summary" title="What is actually happening?">
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
                <div>
                  <p className="text-base leading-8 text-[var(--muted)]">{r.executive_summary}</p>
                  <div className="mt-6 space-y-3">
                    {r.major_findings.map((f, i) => (
                      <div key={i} className="flex gap-3 border-l-2 border-[var(--border)] pl-4">
                        <p className="text-sm leading-7 text-[var(--foreground)]">{f.finding}</p>
                        <span className="ml-auto shrink-0 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">{f.confidence}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
                  <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Vibe score</p>
                  <p className="mt-2 text-5xl font-semibold tracking-tight text-[var(--cherry)]">{r.vibe_score}<span className="text-2xl text-[var(--muted)]">/100</span></p>
                  <p className="mt-3 text-xs leading-5 text-[var(--muted)]">{r.vibe_score_explanation}</p>
                  <div className="mt-5 space-y-3 text-sm">
                    <div><p className="text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] font-[family-name:var(--font-geist-mono)]">Green flag</p><p className="mt-1 text-[var(--foreground)]">{r.biggest_green_flag}</p></div>
                    <div><p className="text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] font-[family-name:var(--font-geist-mono)]">Red flag</p><p className="mt-1 text-[var(--foreground)]">{r.biggest_red_flag}</p></div>
                  </div>
                </div>
              </div>
            </Section>

            {/* Characters */}
            <Section id="characters" eyebrow="Meet the characters" title="Detailed personality profiles">
              <div className="space-y-6">
                {r.participant_profiles.map((p) => (
                  <article key={p.participant_id || p.name} className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-6">
                    <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">{p.name}</p>
                    <h3 className="mt-3 text-3xl font-semibold leading-tight tracking-tight">{p.character_title}</h3>
                    <p className="mt-2 text-sm italic text-[var(--cherry)]">{p.character_tagline}</p>
                    <p className="mt-5 whitespace-pre-line text-sm leading-7 text-[var(--muted)]">{p.personality_portrait}</p>
                    <div className="mt-6 grid gap-6 md:grid-cols-2">
                      <div>
                        <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">Strengths</p>
                        <ul className="mt-2 space-y-1.5 text-sm text-[var(--muted)]">{p.strengths.map((x,i)=><li key={i}>• {x}</li>)}</ul>
                        <p className="mt-4 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--cherry)]">Weaknesses / blind spots</p>
                        <ul className="mt-2 space-y-1.5 text-sm text-[var(--muted)]">{p.weaknesses.map((x,i)=><li key={i}>• {x}</li>)}</ul>
                      </div>
                      <div className="space-y-2.5">
                        <ScoreRow label="Communication" value={p.character_scorecard.communication} />
                        <ScoreRow label="Expressiveness" value={p.character_scorecard.expressiveness} />
                        <ScoreRow label="Emotional attentiveness" value={p.character_scorecard.emotional_attentiveness} />
                        <ScoreRow label="Humour" value={p.character_scorecard.humour} />
                        <ScoreRow label="Consistency" value={p.character_scorecard.consistency} />
                        <ScoreRow label="Conflict handling" value={p.character_scorecard.conflict_handling} />
                        <ScoreRow label="Initiative" value={p.character_scorecard.initiative} />
                        <ScoreRow label="Accountability" value={p.character_scorecard.accountability} />
                        {p.character_scorecard.notes && <p className="pt-1 text-xs text-[var(--muted)]">{p.character_scorecard.notes}</p>}
                      </div>
                    </div>
                    {p.contradictions.length > 0 && (
                      <div className="mt-5">
                        <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Contradictions</p>
                        <ul className="mt-2 space-y-1.5 text-sm text-[var(--muted)]">{p.contradictions.map((x,i)=><li key={i}>• {x}</li>)}</ul>
                      </div>
                    )}
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-lg border border-[var(--border)] p-4"><p className="text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] font-[family-name:var(--font-geist-mono)]">Defining trait</p><p className="mt-1 text-sm">{p.defining_trait}</p></div>
                      <div className="rounded-lg border border-[var(--border)] p-4"><p className="text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] font-[family-name:var(--font-geist-mono)]">Biggest misconception</p><p className="mt-1 text-sm">{p.biggest_misconception}</p></div>
                      <div className="rounded-lg border border-[var(--border)] p-4"><p className="text-[10px] uppercase tracking-[0.12em] text-emerald-700 dark:text-emerald-400 font-[family-name:var(--font-geist-mono)]">Green flag</p><p className="mt-1 text-sm">{p.biggest_green_flag}</p></div>
                      <div className="rounded-lg border border-[var(--border)] p-4"><p className="text-[10px] uppercase tracking-[0.12em] text-[var(--cherry)] font-[family-name:var(--font-geist-mono)]">Red flag</p><p className="mt-1 text-sm">{p.biggest_red_flag}</p></div>
                    </div>
                    <div className="mt-5 border-l-2 border-[var(--cherry)] pl-4">
                      <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--cherry)]">Final character verdict</p>
                      <p className="mt-2 text-sm leading-7 text-[var(--foreground)]">{p.final_character_verdict}</p>
                    </div>
                  </article>
                ))}
              </div>
            </Section>

            {/* Dynamics */}
            <Section id="dynamics" eyebrow="Relationship dynamics" title="Two people, one conversation">
              <p className="text-sm leading-7 text-[var(--muted)]">{r.relationship_dynamics.summary}</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {[["Who drives", r.relationship_dynamics.who_drives],["Emotional availability", r.relationship_dynamics.emotional_availability],["Communication style", r.relationship_dynamics.communication_style],["Reciprocity", r.relationship_dynamics.reciprocity]].map(([label,val]) => (
                  <div key={label} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">{label}</p>
                    <p className="mt-2 text-sm leading-7 text-[var(--foreground)]">{val}</p>
                  </div>
                ))}
              </div>
              <ul className="mt-5 space-y-2">
                {r.relationship_dynamics.key_observations.map((o,i)=>(<li key={i} className="text-sm leading-7 text-[var(--muted)]">• {o}</li>))}
              </ul>
            </Section>

            {/* Behavioural patterns */}
            <Section id="patterns" eyebrow="Deep behavioural analysis" title="The patterns underneath">
              <div className="space-y-4">
                {r.behavioural_patterns.map((p,i)=>(
                  <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-[var(--foreground)]">{p.pattern}</p>
                      <span className="shrink-0 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">{p.confidence}</span>
                    </div>
                    <p className="mt-1 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.12em] text-[var(--cherry)]">{p.who}</p>
                    <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{p.evidence}</p>
                    <p className="mt-2 text-sm leading-7 text-[var(--foreground)]"><span className="text-[var(--muted)]">Why it matters: </span>{p.why_it_matters}</p>
                  </div>
                ))}
              </div>
            </Section>

            {/* Timeline */}
            <Section id="timeline" eyebrow="Relationship timeline" title="How everything evolved">
              <div className="space-y-4">
                {r.timeline.map((t,i)=>(
                  <div key={i} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <span className={`mt-1 h-2.5 w-2.5 rounded-full ${t.turning_point ? "bg-[var(--cherry)]" : "bg-[var(--border)]"}`} />
                      {i < r.timeline.length - 1 && <span className="mt-1 w-px flex-1 bg-[var(--border)]" />}
                    </div>
                    <div className="pb-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold">{t.period}</p>
                        {t.turning_point && <span className="rounded-full bg-[var(--cherry-soft)] px-2 py-0.5 font-[family-name:var(--font-geist-mono)] text-[9px] uppercase tracking-[0.1em] text-[var(--cherry)]">turning point</span>}
                      </div>
                      <p className="mt-0.5 font-[family-name:var(--font-geist-mono)] text-[10px] text-[var(--muted)]">{t.date_range}</p>
                      <p className="mt-2 text-sm leading-7 text-[var(--muted)]"><span className="text-[var(--foreground)]">Atmosphere: </span>{t.atmosphere}</p>
                      <p className="mt-1 text-sm leading-7 text-[var(--muted)]">{t.what_happened}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            {/* Conflicts */}
            <Section id="conflicts" eyebrow="The conflict files" title="Arguments and misunderstandings">
              <div className="space-y-5">
                {r.conflict_analyses.map((c,i)=>(
                  <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-base font-semibold">{c.title}</h3>
                      <span className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">{c.confidence}</span>
                    </div>
                    <div className="mt-4 space-y-3 text-sm leading-7 text-[var(--muted)]">
                      <p><span className="font-medium text-[var(--foreground)]">Trigger: </span>{c.what_triggered_it}</p>
                      <p><span className="font-medium text-[var(--foreground)]">{r.meta.me}: </span>{c.participant_a_perspective}</p>
                      <p><span className="font-medium text-[var(--foreground)]">{r.meta.participants.find(p=>p!==r.meta.me) || "Other"}: </span>{c.participant_b_perspective}</p>
                      <p><span className="font-medium text-[var(--foreground)]">The misunderstanding: </span>{c.misunderstanding}</p>
                      <p><span className="font-medium text-[var(--foreground)]">Resolution: </span>{c.resolution}</p>
                    </div>
                    {c.responsibility?.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {c.responsibility.map((resp, j) => (
                          <span key={j} className="rounded-full border border-[var(--border)] px-3 py-1 font-[family-name:var(--font-geist-mono)] text-[10px] text-[var(--muted)]">
                            {resp.name}: {resp.percent}% — {resp.reason}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-4 border-l-2 border-[var(--cherry)] pl-4">
                      <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.12em] text-[var(--cherry)]">The Judge&apos;s opinion</p>
                      <p className="mt-1 text-sm leading-7 text-[var(--foreground)]">{c.judge_opinion}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Section>
            {/* Receipts */}
            <Section id="receipts" eyebrow="The receipts" title="Let the messages speak">
              <div className="space-y-5">
                {r.receipts.map((rec) => (
                  <div key={rec.receipt_number} className="grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--background)] p-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.12em] text-[var(--cherry)]">Receipt #{rec.receipt_number}</span>
                        <span className="rounded-full bg-[var(--card)] px-2 py-0.5 font-[family-name:var(--font-geist-mono)] text-[9px] uppercase tracking-[0.1em] text-[var(--muted)]">{rec.category}</span>
                      </div>
                      <div className={`mt-3 rounded-lg p-3 ${r.meta.source === "whatsapp" ? "bg-[#efeae2] dark:bg-[#1a1817]" : "bg-[var(--card)]"}`}>
                        <p className="text-[11px] font-semibold text-[var(--cherry)]">{rec.participant}</p>
                        <p className="mt-1 text-sm leading-6 text-[var(--foreground)]">“{rec.message}”</p>
                        <p className="mt-2 font-[family-name:var(--font-geist-mono)] text-[9px] text-[var(--muted)]">{rec.timestamp}</p>
                      </div>
                    </div>
                    <div>
                      <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">Detective&apos;s observation</p>
                      <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{rec.observation}</p>
                      <p className="mt-3 text-sm leading-7 text-[var(--foreground)]"><span className="text-[var(--muted)]">Why it matters: </span>{rec.why_it_matters}</p>
                      <p className="mt-3 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">Confidence: {rec.confidence}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            {/* Discoveries */}
            <Section id="discoveries" eyebrow="Unexpected discoveries" title="Things you might have missed">
              <div className="grid gap-4 md:grid-cols-2">
                {r.unexpected_discoveries.map((d,i)=>(
                  <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-[var(--foreground)]">{d.discovery}</p>
                      <span className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">{d.confidence}</span>
                    </div>
                    <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{d.evidence}</p>
                  </div>
                ))}
              </div>
            </Section>

            {/* Awards */}
            <Section id="awards" eyebrow="Superlative awards" title="Petty, but fair">
              <div className="grid gap-4 sm:grid-cols-2">
                {r.superlative_awards.map((a,i)=>(
                  <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
                    <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Award #{i+1}{a.interpretive ? " · interpretive" : ""}</p>
                    <p className="mt-2 text-lg font-semibold tracking-tight">{a.award}</p>
                    <p className="mt-1 text-sm text-[var(--cherry)]">→ {a.winner}</p>
                    <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{a.reason}</p>
                    {a.evidence && <p className="mt-2 font-[family-name:var(--font-geist-mono)] text-[10px] text-[var(--muted)]">Evidence: {a.evidence}</p>}
                  </div>
                ))}
              </div>
            </Section>

            {/* Final verdict */}
            <Section id="verdict" eyebrow="The final verdict" title="The last word">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
                  <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">{r.final_verdict.participant_a_takeaway.name}’s takeaway</p>
                  <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{r.final_verdict.participant_a_takeaway.takeaway}</p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
                  <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">{r.final_verdict.participant_b_takeaway.name}’s takeaway</p>
                  <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{r.final_verdict.participant_b_takeaway.takeaway}</p>
                </div>
              </div>
              <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
                <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Relationship assessment</p>
                <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{r.final_verdict.relationship_assessment}</p>
                <p className="mt-4 text-sm font-medium text-[var(--foreground)]"><span className="text-[var(--cherry)]">Biggest takeaway: </span>{r.final_verdict.biggest_takeaway}</p>
              </div>
              <div className="mt-6 rounded-xl border border-[var(--cherry)]/30 bg-[var(--cherry-soft)] p-6">
                <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.16em] text-[var(--cherry)]">The Judge&apos;s closing statement</p>
                <p className="mt-3 text-base leading-8 text-[var(--foreground)]">{r.judge.closing_statement}</p>
              </div>
              <p className="mt-6 text-xs leading-5 text-[var(--muted)]">This report is an interpretive, evidence-based reading generated from parsed chat statistics and sampled excerpts. It is not a clinical or scientific assessment.</p>
            </Section>
          </div>
        </div>
      </div>
    </main>
  );
}
