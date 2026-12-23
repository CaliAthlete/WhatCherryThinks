"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { parseWhatsApp, type ParsedMessage, type ParseResult } from "@/lib/parseWhatsApp";
import { parseInstagram } from "@/lib/parseInstagram";
import { computeStats, formatShareInt } from "@/lib/stats";
import { patchFlow, readFlow, saveFlowData, type ChatSource, type RelationshipCategory } from "@/lib/flow";

type Phase = "upload" | "confirm" | "stats";

function fmtDateTime(d: Date | null): string {
  if (!d) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function fmtDay(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(d);
}

function Bubble({
  msg,
  source,
  me,
}: {
  msg: ParsedMessage;
  source: ChatSource;
  me: string;
}) {
  const mine = msg.author === me;
  if (source === "instagram") {
    return (
      <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
        <div className={`max-w-[85%] ${mine ? "items-end" : "items-start"}`}>
          {!mine && <p className="mb-1 px-1 text-[10px] text-[var(--muted)]">{msg.author}</p>}
          <div
            className={`rounded-3xl px-4 py-2.5 text-sm leading-6 ${
              mine
                ? "bg-[var(--cherry)] text-white rounded-br-md"
                : "bg-[var(--border)]/60 text-[var(--foreground)] rounded-bl-md"
            }`}
          >
            <p className="whitespace-pre-wrap break-words">{msg.content}</p>
          </div>
          <p className={`mt-1 px-1 font-[family-name:var(--font-geist-mono)] text-[9px] text-[var(--muted)] ${mine ? "text-right" : ""}`}>
            {fmtDateTime(msg.timestamp)}
          </p>
        </div>
      </div>
    );
  }
  // WhatsApp
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-lg px-3 py-2 shadow-[0_1px_0_rgba(0,0,0,0.06)] ${
          mine
            ? "bg-[#dcf8c6] text-[#1c1917] dark:bg-[#1f3a2a] dark:text-[#e8efe9] rounded-tr-none"
            : "bg-white text-[#1c1917] dark:bg-[#252321] dark:text-[#f3eeea] rounded-tl-none"
        }`}
      >
        {!mine && (
          <p className="mb-0.5 text-[11px] font-semibold text-[var(--cherry)]">{msg.author}</p>
        )}
        <p className="whitespace-pre-wrap break-words text-[13px] leading-5">{msg.content}</p>
        <p className="mt-1 text-right font-[family-name:var(--font-geist-mono)] text-[9px] text-[#6b6560] dark:text-[#a8a29d]">
          {fmtDateTime(msg.timestamp)}
        </p>
      </div>
    </div>
  );
}

function Heatmap({ dailyCounts }: { dailyCounts: { date: string; count: number }[] }) {
  const [hover, setHover] = useState<{ x: number; y: number; date: string; count: number; levelLabel: string } | null>(null);

  if (dailyCounts.length === 0) {
    return <p className="text-sm text-[var(--muted)]">No dated messages found.</p>;
  }

  const countByDate = new Map(dailyCounts.map((d) => [d.date, d.count]));
  const start = new Date(dailyCounts[0].date + "T00:00:00");
  const end = new Date(dailyCounts[dailyCounts.length - 1].date + "T00:00:00");

  // Align grid to Monday (row 0) through Sunday (row 6)
  const startDay = start.getDay(); // 0 Sun
  const mondayOffset = startDay === 0 ? -6 : 1 - startDay;
  const gridStart = new Date(start);
  gridStart.setDate(start.getDate() + mondayOffset);

  const endDay = end.getDay();
  const sundayOffset = endDay === 0 ? 0 : 7 - endDay;
  const gridEnd = new Date(end);
  gridEnd.setDate(end.getDate() + sundayOffset);

  const cells: { date: string; count: number; inRange: boolean; month: number; day: number; year: number }[] = [];
  const cursor = new Date(gridStart);
  while (cursor <= gridEnd) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
    const inRange = cursor >= start && cursor <= end;
    cells.push({
      date: key,
      count: inRange ? (countByDate.get(key) || 0) : 0,
      inRange,
      month: cursor.getMonth(),
      day: cursor.getDate(),
      year: cursor.getFullYear(),
    });
    cursor.setDate(cursor.getDate() + 1);
    if (cells.length > 4000) break; // safety for very long ranges
  }

  const weeks: typeof cells[] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  // Sensible thresholds based on distribution of active (non-zero) days
  const activeCounts = dailyCounts.map((d) => d.count).filter((c) => c > 0).sort((a, b) => a - b);
  const q = (p: number) => {
    if (activeCounts.length === 0) return 1;
    const idx = Math.min(activeCounts.length - 1, Math.max(0, Math.ceil(p * activeCounts.length) - 1));
    return activeCounts[idx];
  };
  const t1 = Math.max(1, q(0.25));
  const t2 = Math.max(t1 + 1, q(0.5));
  const t3 = Math.max(t2 + 1, q(0.75));

  const levelFor = (count: number) => {
    if (count <= 0) return 0;
    if (count <= t1) return 1;
    if (count <= t2) return 2;
    if (count <= t3) return 3;
    return 4;
  };
  const levelLabel = (level: number) => {
    if (level === 0) return "No activity";
    if (level === 1) return "Very low activity";
    if (level === 2) return "Low activity";
    if (level === 3) return "Medium activity";
    return "High activity";
  };
  const levelClass = (level: number) => {
    // 0 = no messages, 4 = highest. IMPORTANT: higher = brighter/more prominent.
    if (level === 0) return "bg-[#eadfe0] dark:bg-[#2a1f20]"; // muted/empty but visible
    if (level === 1) return "bg-[#5a2a31] dark:bg-[#4a2328]"; // dark burgundy
    if (level === 2) return "bg-[#8f3a46] dark:bg-[#7a2f3a]"; // muted red
    if (level === 3) return "bg-[#d45a6c] dark:bg-[#c44d61]"; // brighter rose
    return "bg-[#f06a82] dark:bg-[#e45a74]"; // vivid pink/red (high)
  };

  const monthLabels = weeks.map((week, wi) => {
    const firstInRange = week.find((c) => c.inRange);
    const prevFirstInRange = wi > 0 ? weeks[wi - 1].find((c) => c.inRange) : undefined;
    const month = firstInRange?.month;
    const year = firstInRange?.year;
    const prevMonth = prevFirstInRange?.month;
    const prevYear = prevFirstInRange?.year;
    const changed = firstInRange && (wi === 0 || month !== prevMonth || year !== prevYear);
    if (!changed || month === undefined || year === undefined) return "";
    // avoid overlap: don't show if previous label was very recent
    const prevLabelIndex = (() => {
      for (let i = wi - 1; i >= 0; i--) {
        const f = weeks[i].find((c) => c.inRange);
        const pf = i > 0 ? weeks[i - 1].find((c) => c.inRange) : undefined;
        if (f && (i === 0 || f.month !== pf?.month || f.year !== pf?.year)) return i;
      }
      return -999;
    })();
    if (wi - prevLabelIndex < 2 && wi !== 0) return "";
    const d = new Date(year, month, 1);
    const monthName = new Intl.DateTimeFormat("en-GB", { month: "short" }).format(d);
    const showYear = month === 0 || wi === 0 || (prevYear !== undefined && year !== prevYear);
    return showYear ? `${monthName} ${year}` : monthName;
  });

  const dayLabels = ["Mon", "", "Wed", "", "Fri", "", "Sun"];
  const rangeLabel = `${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(start)} – ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(end)}`;

  const cell = 12; // px
  const gap = 3; // px

  return (
    <div className="relative">
      <p className="mb-3 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">{rangeLabel}</p>
      <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 sm:p-5">
        <div className="overflow-x-auto pb-2">
          <div style={{ minWidth: Math.max(weeks.length * (cell + gap) + 34, 280) }}>
            {/* Month labels */}
            <div className="mb-2 flex" style={{ gap, paddingLeft: 30 }}>
              {weeks.map((_, wi) => (
                <div
                  key={wi}
                  className="shrink-0 font-[family-name:var(--font-geist-mono)] text-[10px] leading-3 text-[var(--muted)]"
                  style={{ width: cell }}
                >
                  <span className="whitespace-nowrap">{monthLabels[wi]}</span>
                </div>
              ))}
            </div>

            <div className="flex" style={{ gap }}>
              {/* Weekday labels */}
              <div className="flex shrink-0 flex-col pr-1" style={{ gap, width: 26 }}>
                {dayLabels.map((label, i) => (
                  <div
                    key={i}
                    className="font-[family-name:var(--font-geist-mono)] text-[10px] text-[var(--muted)]"
                    style={{ height: cell, lineHeight: `${cell}px` }}
                  >
                    {label}
                  </div>
                ))}
              </div>

              {/* Grid */}
              <div className="flex" style={{ gap }}>
                {weeks.map((week, wi) => (
                  <div key={wi} className="flex flex-col" style={{ gap }}>
                    {week.map((d) => {
                      const level = d.inRange ? levelFor(d.count) : -1;
                      return (
                        <div
                          key={d.date}
                          className={`rounded-[3px] ${d.inRange ? levelClass(level) : "bg-transparent"}`}
                          style={{ width: cell, height: cell }}
                          onMouseEnter={(e) => {
                            if (!d.inRange) return;
                            const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
                            setHover({
                              x: rect.left + rect.width / 2,
                              y: rect.top,
                              date: d.date,
                              count: d.count,
                              levelLabel: levelLabel(level),
                            });
                          }}
                          onMouseLeave={() => setHover(null)}
                          aria-label={d.inRange ? `${d.date}: ${d.count} messages` : undefined}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-2 font-[family-name:var(--font-geist-mono)] text-[10px] text-[var(--muted)]">
            <span>Less</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className={`inline-block rounded-[3px] ${levelClass(lvl)}`}
                style={{ width: cell, height: cell }}
                aria-hidden="true"
              />
            ))}
            <span>More</span>
          </div>
          <p className="font-[family-name:var(--font-geist-mono)] text-[10px] text-[var(--muted)]">
            Darker and brighter squares indicate more conversation activity.
          </p>
        </div>
      </div>

      {/* Tooltip */}
      {hover && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[calc(100%+8px)] rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2 shadow-lg"
          style={{ left: hover.x, top: hover.y }}
        >
          <p className="whitespace-nowrap font-[family-name:var(--font-geist-mono)] text-[10px] text-[var(--foreground)]">
            {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(hover.date + "T00:00:00"))}
            {" — "}
            {hover.count === 0 ? "No messages" : `${hover.count} message${hover.count === 1 ? "" : "s"}`}
          </p>
          <p className="mt-0.5 whitespace-nowrap font-[family-name:var(--font-geist-mono)] text-[9px] text-[var(--muted)]">{hover.levelLabel}</p>
        </div>
      )}
    </div>
  );
}
export default function UploadFlow() {
  const router = useRouter();
  const [relationship, setRelationship] = useState<RelationshipCategory | null>(null);
  const [source, setSource] = useState<ChatSource | null>(null);
  const [phase, setPhase] = useState<Phase>("upload");
  const [error, setError] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [me, setMe] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const flow = readFlow();
    if (!flow.relationship || !flow.source) {
      router.replace("/analyze/type");
      return;
    }
    setRelationship(flow.relationship);
    setSource(flow.source);
  }, [router]);

  const stats = useMemo(() => (parseResult ? computeStats(parseResult.messages) : null), [parseResult]);

  const onFile = async (file: File) => {
    if (!source) return;
    setError(null);
    const name = file.name.toLowerCase();
    if (source === "whatsapp" && !name.endsWith(".txt")) {
      setError("Please upload a WhatsApp .txt export.");
      return;
    }
    if (source === "instagram" && !name.endsWith(".json")) {
      setError("Please upload the Instagram message .json export (like message_1.json).");
      return;
    }
    const text = await file.text();
    const result = source === "instagram" ? parseInstagram(text) : parseWhatsApp(text);
    if (result.messages.length === 0) {
      setError(source === "instagram"
        ? "Couldn't find messages in that JSON. Make sure it's the Instagram messages file (message_1.json)."
        : "Couldn't find WhatsApp messages in that file. Make sure it's a WhatsApp .txt export.");
      return;
    }
    if (result.participants.length < 2) {
      setError("Found messages, but only one participant. This works best with a conversation between two or more people.");
      return;
    }
    setParseResult(result);
    setFileName(file.name);
    setMe(result.participants[0]);
    setPhase("confirm");
  };

  const onDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await onFile(file);
  };

  const onDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    if (e.type === "dragleave") setDragActive(false);
  };

  const createReport = () => {
    if (!parseResult || !stats || !me || !relationship || !source) return;
    patchFlow({ me });
    saveFlowData({
      relationship,
      source,
      me,
      participants: parseResult.participants,
      messages: parseResult.messages,
      stats,
      fileName,
    });
    setPhase("stats");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goToReport = () => {
    router.push("/report");
  };

  if (!relationship || !source) {
    return <main className="min-h-screen bg-[var(--background)]" />;
  }

  const accept = source === "whatsapp" ? ".txt,text/plain" : ".json,application/json";
  const title = source === "whatsapp" ? "Upload your WhatsApp chat" : "Upload your Instagram chat";

  return (
    <main className="min-h-screen bg-[var(--background)] px-6 py-16 text-[var(--foreground)] sm:px-10">
      <div className="mx-auto w-full max-w-5xl">
        <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.22em] text-[var(--cherry)]">
          Step 3 of 3 · {source === "whatsapp" ? "WhatsApp" : "Instagram"} · {relationship}
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
          {phase === "stats" ? "The basics, laid bare." : title}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--muted)]">
          {phase === "stats"
            ? "Here’s what the numbers say before the full investigation."
            : "Drop the export file, tell us who you are, and we’ll build the report."}
        </p>

        {error && (
          <div className="mt-6 rounded-lg border border-[#e7caca] bg-[#fbf2f2] px-4 py-3 text-sm text-[#8a3a3a] dark:border-[#4a2a2d] dark:bg-[#2a1719] dark:text-[#f0b8be]">
            {error}
          </div>
        )}

        {phase === "upload" && (
          <div className="mt-8 max-w-2xl">
            <div
              onDragEnter={onDrag}
              onDragOver={onDrag}
              onDragLeave={onDrag}
              onDrop={onDrop}
              onClick={() => fileRef.current?.click()}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") fileRef.current?.click(); }}
              role="button"
              tabIndex={0}
              className={`flex min-h-[260px] cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-10 text-center transition-colors ${
                dragActive ? "border-[var(--cherry)] bg-[var(--cherry-soft)]" : "border-[var(--border)] bg-[var(--card)] hover:border-[var(--cherry)]"
              }`}
            >
              <input ref={fileRef} type="file" accept={accept} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); }} />
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--cherry-soft)] text-[var(--cherry)]">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-5 w-5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
                </svg>
              </div>
              <p className="mt-4 text-sm font-medium text-[var(--foreground)]">
                Drop your {source === "whatsapp" ? "WhatsApp .txt" : "Instagram .json"} file here
              </p>
              <p className="mt-2 max-w-sm text-xs leading-5 text-[var(--muted)]">
                or click to browse. Parsed locally in your browser.
              </p>
            </div>
            <button type="button" onClick={() => router.push("/analyze/source")} className="mt-8 font-[family-name:var(--font-geist-mono)] text-xs text-[var(--muted)] underline decoration-[var(--border)] underline-offset-4 hover:text-[var(--foreground)]">
              ← Back
            </button>
          </div>
        )}

        {phase === "confirm" && parseResult && (
          <div className="mt-8 max-w-2xl rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
            <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
              {fileName} · {parseResult.messages.length} messages · {parseResult.participants.length} people
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight">Who are you?</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">We&apos;ll frame the report from your side.</p>
            <div className="mt-5 space-y-2">
              {parseResult.participants.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setMe(name)}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors ${
                    me === name ? "border-[var(--cherry)] bg-[var(--cherry-soft)]" : "border-[var(--border)] bg-[var(--background)] hover:border-[var(--muted)]"
                  }`}
                >
                  <span className="text-sm font-medium">{name}</span>
                  {me === name && <span className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.1em] text-[var(--cherry)]">you</span>}
                </button>
              ))}
            </div>
            <div className="mt-6 flex items-center justify-between gap-3">
              <button type="button" onClick={() => { setPhase("upload"); setParseResult(null); setError(null); }} className="text-sm text-[var(--muted)] underline decoration-[var(--border)] underline-offset-4 hover:text-[var(--foreground)]">Start over</button>
              <button type="button" onClick={createReport} disabled={!me} className="inline-flex h-11 items-center justify-center rounded-full bg-[var(--cherry)] px-6 text-sm font-medium text-white transition-colors hover:bg-[var(--cherry-dark)] disabled:opacity-50">
                Create my report
              </button>
            </div>
          </div>
        )}
        {phase === "stats" && stats && me && parseResult && source && (
          <div className="mt-8 space-y-6">
            {/* Heatmap */}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
              <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.18em] text-[var(--cherry)]">Every day you talked</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">The conversation calendar</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">Darker means more messages that day.</p>
              <div className="mt-5">
                <Heatmap dailyCounts={stats.dailyCounts} />
              </div>
            </section>

            {/* Texts sent + who starts */}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
              <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.18em] text-[var(--cherry)]">Who showed up</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">Texts sent & conversation starters</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {stats.participants.map((p) => {
                  const isMe = p.name === me;
                  return (
                    <div key={p.name} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${isMe ? "bg-[var(--cherry)]" : "bg-[var(--muted)]"}`} />
                        <p className="text-sm font-semibold">{p.name} {isMe && <span className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.1em] text-[var(--cherry)]">(you)</span>}</p>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-4">
                        <div>
                          <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Texts sent</p>
                          <p className="mt-1 text-2xl font-semibold tracking-tight">{p.messageCount}</p>
                          <p className="mt-1 text-sm text-[var(--cherry)]">{formatShareInt(p.messageShare)}</p>
                        </div>
                        <div>
                          <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Starts the convo</p>
                          <p className="mt-1 text-2xl font-semibold tracking-tight">{formatShareInt(p.initiationShare)}</p>
                          <p className="mt-1 text-xs text-[var(--muted)]">of conversations started</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Activity highlights */}
            <section className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
                <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Most messages in a day</p>
                <p className="mt-2 text-2xl font-semibold tracking-tight">{stats.mostActiveDay?.count ?? "—"}</p>
                <p className="mt-1 text-sm text-[var(--muted)]">{stats.mostActiveDay ? fmtDay(stats.mostActiveDay.date) : "No date data"}</p>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
                <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Longest streak</p>
                <p className="mt-2 text-2xl font-semibold tracking-tight">{stats.longestStreakDays} {stats.longestStreakDays === 1 ? "day" : "days"}</p>
                <p className="mt-1 text-sm text-[var(--muted)]">consecutive days talking</p>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
                <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Longest silence</p>
                <p className="mt-2 text-2xl font-semibold tracking-tight">{stats.longestSilenceLabel}</p>
                <p className="mt-1 text-sm text-[var(--muted)]">without a word</p>
              </div>
            </section>

            {/* Longest messages */}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
              <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.18em] text-[var(--cherry)]">The long ones</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">Longest message each of you ever sent</h2>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {stats.participants.map((p) => (
                  <div key={p.name} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold">{p.name}</p>
                      <span className="font-[family-name:var(--font-geist-mono)] text-[10px] text-[var(--muted)]">{p.longestMessage?.charCount ?? 0} chars</span>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[var(--muted)]">
                      {p.longestMessage ? `“${p.longestMessage.content.length > 320 ? p.longestMessage.content.slice(0, 320) + "…" : p.longestMessage.content}”` : "—"}
                    </p>
                    {p.longestMessage?.timestamp && (
                      <p className="mt-2 font-[family-name:var(--font-geist-mono)] text-[10px] text-[var(--muted)]">{fmtDateTime(p.longestMessage.timestamp)}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* First and last messages */}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
              <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.18em] text-[var(--cherry)]">How it started / how it’s going</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">The first 5 and the last 5</h2>
              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <div>
                  <p className="mb-3 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">How it started</p>
                  <div className={`space-y-2 rounded-xl border border-[var(--border)] p-4 ${source === "whatsapp" ? "bg-[#efeae2] dark:bg-[#1a1817]" : "bg-[var(--background)]"}`}>
                    {stats.firstMessages.map((m, i) => <Bubble key={`f-${i}`} msg={m} source={source} me={me} />)}
                  </div>
                </div>
                <div>
                  <p className="mb-3 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">The last messages</p>
                  <div className={`space-y-2 rounded-xl border border-[var(--border)] p-4 ${source === "whatsapp" ? "bg-[#efeae2] dark:bg-[#1a1817]" : "bg-[var(--background)]"}`}>
                    {stats.lastMessages.map((m, i) => <Bubble key={`l-${i}`} msg={m} source={source} me={me} />)}
                  </div>
                </div>
              </div>
            </section>

            {/* Words & emojis */}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
              <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.18em] text-[var(--cherry)]">The fingerprints</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">Most used words & emojis</h2>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {stats.participants.map((p) => (
                  <div key={p.name} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
                    <p className="text-sm font-semibold">{p.name} {p.name === me && <span className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.1em] text-[var(--cherry)]">(you)</span>}</p>
                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <div>
                        <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Top words</p>
                        <div className="mt-2 space-y-1.5">
                          {p.topWords.slice(0, 3).length > 0 ? p.topWords.slice(0, 3).map((w) => (
                            <div key={w.word} className="flex items-center justify-between text-sm">
                              <span className="text-[var(--foreground)]">{w.word}</span>
                              <span className="font-[family-name:var(--font-geist-mono)] text-[11px] text-[var(--muted)]">{w.count}</span>
                            </div>
                          )) : <p className="text-sm text-[var(--muted)]">—</p>}
                        </div>
                      </div>
                      <div>
                        <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Top emojis</p>
                        <div className="mt-2 space-y-1.5">
                          {p.topEmojis.slice(0, 3).length > 0 ? p.topEmojis.slice(0, 3).map((e) => (
                            <div key={e.emoji} className="flex items-center justify-between text-sm">
                              <span>{e.emoji}</span>
                              <span className="font-[family-name:var(--font-geist-mono)] text-[11px] text-[var(--muted)]">{e.count}</span>
                            </div>
                          )) : <p className="text-sm text-[var(--muted)]">—</p>}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <div className="flex items-center justify-between gap-4 border-t border-[var(--border)] pt-6">
              <button type="button" onClick={() => router.push("/analyze/source")} className="font-[family-name:var(--font-geist-mono)] text-xs text-[var(--muted)] underline decoration-[var(--border)] underline-offset-4 hover:text-[var(--foreground)]">
                ← Start over
              </button>
              <button type="button" onClick={goToReport} className="inline-flex h-11 items-center justify-center rounded-full bg-[var(--cherry)] px-7 text-sm font-medium text-white transition-colors hover:bg-[var(--cherry-dark)]">
                See my report →
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
