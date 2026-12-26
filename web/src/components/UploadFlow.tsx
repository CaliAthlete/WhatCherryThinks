"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { parseWhatsApp, type ParsedMessage, type ParseResult } from "@/lib/parseWhatsApp";
import { parseInstagram } from "@/lib/parseInstagram";
import { computeStats, formatShareInt, type ChatStats } from "@/lib/stats";
import { filterMessagesBySenders, getDetectedSenders, type DetectedSender } from "@/lib/participants";
import { readChatZip } from "@/lib/unzip";
import { patchFlow, readFlow, saveFlowData, type ChatSource, type RelationshipCategory } from "@/lib/flow";

type Phase = "upload" | "participants" | "stats";
type ActiveData = {
  me: string;
  messages: ParsedMessage[];
  participants: string[];
  stats: ChatStats;
};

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
    if (cells.length > 4000) break; // safety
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
    // 0 = no messages, 4 = highest. Higher = brighter/more prominent.
    if (level === 0) return "bg-[#d9d9d9]/70 dark:bg-white/[0.12]";
    if (level === 1) return "bg-[#d8aeb4] dark:bg-[#5a2630]";
    if (level === 2) return "bg-[#c46b7a] dark:bg-[#8f3642]";
    if (level === 3) return "bg-[#d94f67] dark:bg-[#cb4e63]";
    return "bg-[#ef4762] dark:bg-[#f06a82]";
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
    // avoid overlap
    for (let i = wi - 1; i >= Math.max(0, wi - 2); i--) {
      const f = weeks[i].find((c) => c.inRange);
      const pf = i > 0 ? weeks[i - 1].find((c) => c.inRange) : undefined;
      if (f && (i === 0 || f.month !== pf?.month || f.year !== pf?.year)) return "";
    }
    const d = new Date(year, month, 1);
    return new Intl.DateTimeFormat("en-GB", { month: "short" }).format(d);
  });

  const dayLabels = ["Mon", "", "Wed", "", "Fri", "", "Sun"];
  const rangeLabel = `${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(start)} – ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(end)}`;

  const cell = 12; // px (exact 12x12 squares)
  const gap = 4; // px

  return (
    <div className="relative text-left">
      <p className="mb-3 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">{rangeLabel}</p>
      <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 sm:p-5">
        <div className="overflow-x-auto pb-2">
          <div style={{ minWidth: weeks.length * (cell + gap) + 34 }}>
            {/* Month labels row */}
            <div
              className="mb-2 grid font-[family-name:var(--font-geist-mono)] text-[10px] leading-3 text-[var(--muted)]"
              style={{
                gridTemplateColumns: `30px repeat(${weeks.length}, ${cell}px)`,
                columnGap: gap,
              }}
            >
              <div />
              {weeks.map((_, wi) => (
                <div key={wi} style={{ width: cell }}>
                  <span className="whitespace-nowrap">{monthLabels[wi]}</span>
                </div>
              ))}
            </div>

            {/* Grid body: weekday labels + contribution grid */}
            <div className="grid" style={{ gridTemplateColumns: `30px 1fr`, columnGap: gap }}>
              {/* Weekday labels (7 rows) */}
              <div
                className="grid font-[family-name:var(--font-geist-mono)] text-[10px] text-[var(--muted)]"
                style={{ gridTemplateRows: `repeat(7, ${cell}px)`, rowGap: gap }}
              >
                {dayLabels.map((label, i) => (
                  <div key={i} style={{ height: cell, lineHeight: `${cell}px` }}>
                    {label}
                  </div>
                ))}
              </div>

              {/* Contribution grid: 7 fixed weekday rows x N week columns */}
              <div
                className="grid"
                style={{
                  gridTemplateRows: `repeat(7, ${cell}px)`,
                  gridAutoFlow: "column",
                  gridAutoColumns: `${cell}px`,
                  gap,
                }}
              >
                {cells.map((d) => {
                  const level = d.inRange ? levelFor(d.count) : -1;
                  return (
                    <div
                      key={d.date}
                      className={`rounded-[2px] ${d.inRange ? levelClass(level) : "bg-transparent"}`}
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
                      title={d.inRange ? `${d.date}: ${d.count} message${d.count === 1 ? "" : "s"}` : undefined}
                      aria-label={d.inRange ? `${d.date}: ${d.count} messages` : undefined}
                    />
                  );
                })}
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
                className={`inline-block rounded-[2px] ${levelClass(lvl)}`}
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
  const [senders, setSenders] = useState<DetectedSender[]>([]);
  const [me, setMe] = useState<string | null>(null);
  const [activeData, setActiveData] = useState<ActiveData | null>(null);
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

  const stats = activeData?.stats ?? null;
  const checkedSenders = senders.filter((s) => s.checked);

  const onFile = async (file: File) => {
    if (!source) return;
    setError(null);
    setActiveData(null);
    const name = file.name.toLowerCase();
    if (source === "whatsapp" && !name.endsWith(".txt") && !name.endsWith(".zip")) {
      setError("Please upload a WhatsApp .txt or .zip export.");
      return;
    }
    if (source === "instagram" && !name.endsWith(".json")) {
      setError("Please upload the Instagram message .json export (like message_1.json).");
      return;
    }

    let text: string;
    try {
      if (name.endsWith(".zip")) {
        text = await readChatZip(await file.arrayBuffer());
      } else {
        text = await file.text();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Couldn't read that file.");
      return;
    }

    const result = source === "instagram" ? parseInstagram(text) : parseWhatsApp(text);
    if (result.messages.length === 0) {
      setError(source === "instagram"
        ? "Couldn't find messages in that JSON. Make sure it's the Instagram messages file (message_1.json)."
        : "Couldn't find WhatsApp messages in that file. Make sure it's a WhatsApp .txt or .zip export.");
      return;
    }
    if (result.participants.length < 2) {
      setError("Found messages, but only one participant. This works best with a conversation between two or more people.");
      return;
    }
    const detected = getDetectedSenders(result.messages);
    setParseResult(result);
    setSenders(detected);
    setFileName(file.name);
    setMe(detected.find((s) => s.isMe)?.name ?? result.participants[0]);
    setPhase("participants");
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

  const prepareFilteredData = (): ActiveData | null => {
    if (!parseResult || !relationship || !source || checkedSenders.length < 2 || !me) return null;
    const selectedNames = checkedSenders.map((s) => s.name);
    const selectedMe = selectedNames.includes(me) ? me : selectedNames[0];
    const messages = filterMessagesBySenders(parseResult.messages, selectedNames);
    const filteredStats = computeStats(messages);
    return { me: selectedMe, messages, participants: selectedNames, stats: filteredStats };
  };

  const persistFilteredData = (data: ActiveData) => {
    if (!relationship || !source) return;
    patchFlow({ me: data.me });
    saveFlowData({
      relationship,
      source,
      me: data.me,
      participants: data.participants,
      messages: data.messages,
      stats: data.stats,
      fileName,
    });
  };

  const createReport = () => {
    const data = prepareFilteredData();
    if (!data || !me) return;
    persistFilteredData(data);
    setActiveData(data);
    router.push("/report");
  };

  const previewStats = () => {
    const data = prepareFilteredData();
    if (!data) return;
    persistFilteredData(data);
    setActiveData(data);
    setPhase("stats");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goToReport = () => {
    router.push("/report");
  };

  if (!relationship || !source) {
    return <main className="min-h-screen bg-[var(--background)]" />;
  }

  const accept = source === "whatsapp" ? ".txt,.zip,text/plain,application/zip" : ".json,application/json";
  const title = source === "whatsapp" ? "Upload your WhatsApp chat" : "Upload your Instagram chat";

  return (
    <main className="min-h-screen bg-[var(--background)] px-6 py-16 text-center text-[var(--foreground)] sm:px-10">
      <div className="mx-auto w-full max-w-3xl">
        <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.22em] text-[var(--cherry)]">
          Step 3 of 3 · {source === "whatsapp" ? "WhatsApp" : "Instagram"} · {relationship}
        </p>
        <h1 className="editorial-serif mt-4 text-4xl sm:text-5xl">
          {phase === "stats"
            ? "The basics, laid bare."
            : phase === "participants"
              ? "Confirm participants"
              : title}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-[var(--muted)]">
          {phase === "stats"
            ? "Here’s what the numbers say for the people you selected."
            : phase === "participants"
              ? "Choose who belongs in this analysis. Unchecked senders are removed before any stats or AI reading."
              : "Drop the export file, confirm who's in it, and we'll build the report."}
        </p>

        {error && (
          <div className="mt-6 rounded-lg border border-[#e7caca] bg-[#fbf2f2] px-4 py-3 text-sm text-[#8a3a3a] dark:border-[#4a2a2d] dark:bg-[#2a1719] dark:text-[#f0b8be]">
            {error}
          </div>
        )}

        {phase === "upload" && (
          <div className="mx-auto mt-8 max-w-2xl">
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
                Drop your {source === "whatsapp" ? "WhatsApp .txt or .zip" : "Instagram .json"} file here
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

        {phase === "participants" && parseResult && (
          <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 text-left">
            <div className="text-center">
              <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
                {fileName} · {parseResult.messages.length.toLocaleString()} messages · {senders.length} detected senders
              </p>
              <h2 className="editorial-serif mt-3 text-2xl">Who&apos;s in this chat?</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Uncheck anyone you don&apos;t want in the report, and mark which sender is you.
              </p>
            </div>

            <div className="mt-5 space-y-2">
              {senders.map((sender) => {
                const isSelectedMe = me === sender.name;
                return (
                  <div
                    key={sender.name}
                    className={`flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${
                      sender.checked ? "border-[var(--cherry)]/60 bg-[var(--cherry-soft)]/40" : "border-[var(--border)] bg-[var(--background)]"
                    }`}
                  >
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={sender.checked}
                        onChange={() =>
                          setSenders((prev) =>
                            prev.map((s) => (s.name === sender.name ? { ...s, checked: !s.checked } : s))
                          )
                        }
                        className="h-4 w-4 shrink-0 accent-[var(--cherry)]"
                      />
                      <span className="truncate text-sm font-medium">
                        {sender.name}
                        {isSelectedMe && (
                          <span className="ml-2 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.1em] text-[var(--cherry)]">(YOU)</span>
                        )}
                      </span>
                      <span className="ml-auto shrink-0 rounded-full bg-[var(--card)] px-2.5 py-0.5 font-[family-name:var(--font-geist-mono)] text-[10px] text-[var(--muted)]">
                        {sender.messageCount.toLocaleString()} {sender.messageCount === 1 ? "message" : "messages"}
                      </span>
                    </label>
                    <label className="flex shrink-0 cursor-pointer items-center gap-1.5 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]">
                      <input
                        type="radio"
                        name="this-is-me"
                        checked={isSelectedMe}
                        onChange={() => {
                          setMe(sender.name);
                          setSenders((prev) =>
                            prev.map((s) => (s.name === sender.name ? { ...s, checked: true } : s))
                          );
                        }}
                        className="h-3.5 w-3.5 accent-[var(--cherry)]"
                      />
                      This is me
                    </label>
                  </div>
                );
              })}
            </div>

            <p className="mt-4 text-center font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
              {checkedSenders.length} of {senders.length} senders selected · select at least 2
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
              <button type="button" onClick={() => { setPhase("upload"); setParseResult(null); setSenders([]); setError(null); }} className="text-sm text-[var(--muted)] underline decoration-[var(--border)] underline-offset-4 hover:text-[var(--foreground)]">Start over</button>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={previewStats} disabled={checkedSenders.length < 2} className="text-xs text-[var(--muted)] underline decoration-[var(--border)] underline-offset-4 hover:text-[var(--foreground)] disabled:opacity-40">
                  Preview stats first
                </button>
                <button type="button" onClick={createReport} disabled={checkedSenders.length < 2 || !me} className="inline-flex h-11 items-center justify-center rounded-full bg-[var(--cherry)] px-6 text-sm font-medium text-white transition-colors hover:bg-[var(--cherry-dark)] disabled:opacity-50">
                  Generate Report
                </button>
              </div>
            </div>
          </div>
        )}
        {phase === "stats" && stats && me && activeData && source && (
          <div className="mx-auto mt-8 max-w-3xl space-y-6 text-left">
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
              <div className="stat-grid mt-6 grid gap-4 sm:grid-cols-2">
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
            <section className="stat-grid grid gap-4 sm:grid-cols-3">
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
