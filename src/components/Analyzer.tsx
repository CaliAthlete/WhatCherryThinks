"use client";

import { useMemo, useRef, useState } from "react";
import { parseWhatsApp, type ParseResult } from "@/lib/parseWhatsApp";
import { computeStats, formatShare, type ChatStats } from "@/lib/stats";
import { SAMPLE_CHAT } from "@/lib/sampleChat";
import { buildSample } from "@/lib/sampleMessages";
import type { AnalysisReport, RelationshipCategory, ToneMode } from "@/lib/analyzeTypes";
import ReportView from "@/components/ReportView";

type Step = "input" | "confirm" | "results";
type InputTab = "upload" | "paste";

const RELATIONSHIPS: RelationshipCategory[] = [
  "Romantic",
  "Friend Group",
  "Ex",
  "Situationship",
  "Work",
];

const TONES: { value: ToneMode; label: string; hint: string }[] = [
  { value: "Classic Roast", label: "Classic Roast", hint: "witty & sharp" },
  { value: "Deep Read", label: "Deep Read", hint: "perceptive & editorial" },
  { value: "The Mirror", label: "The Mirror", hint: "direct & reflective" },
];

function formatDateRange(stats: ChatStats): string | null {
  if (!stats.dateRange) return null;
  const fmt = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const { start, end } = stats.dateRange;
  const a = fmt.format(start);
  const b = fmt.format(end);
  return a === b ? a : `${a} – ${b}`;
}

export default function Analyzer() {
  const [step, setStep] = useState<Step>("input");
  const [tab, setTab] = useState<InputTab>("upload");
  const [pasteValue, setPasteValue] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [selectedMe, setSelectedMe] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [relationship, setRelationship] = useState<RelationshipCategory>("Situationship");
  const [tone, setTone] = useState<ToneMode>("Deep Read");
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const stats = useMemo(() => {
    if (!parseResult) return null;
    return computeStats(parseResult.messages);
  }, [parseResult]);

  const handleParsed = (text: string, sourceName?: string) => {
    setError(null);
    setReport(null);
    setReportError(null);
    const result = parseWhatsApp(text);
    if (result.messages.length === 0) {
      setParseResult(null);
      setError(
        "We couldn't find any WhatsApp messages in that. Make sure it's a .txt export in the usual WhatsApp format."
      );
      return;
    }
    if (result.participants.length < 2) {
      setParseResult(null);
      setError(
        "We found messages, but only one participant. This works best with a conversation between two (or more) people."
      );
      return;
    }
    setParseResult(result);
    setSelectedMe(result.participants[0] ?? null);
    setFileName(sourceName ?? null);
    setStep("confirm");
  };

  const handleFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".txt")) {
      setError("Please use a WhatsApp .txt export file.");
      return;
    }
    const text = await file.text();
    handleParsed(text, file.name);
  };

  const onDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await handleFile(file);
  };

  const onDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    if (e.type === "dragleave") setDragActive(false);
  };

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await handleFile(file);
  };

  const handlePasteSubmit = () => {
    if (!pasteValue.trim()) {
      setError("Paste a WhatsApp chat first.");
      return;
    }
    handleParsed(pasteValue, "Pasted chat");
  };

  const handleSample = () => {
    setPasteValue(SAMPLE_CHAT);
    handleParsed(SAMPLE_CHAT, "Sample chat");
  };

  const reset = () => {
    setStep("input");
    setParseResult(null);
    setSelectedMe(null);
    setError(null);
    setFileName(null);
    setPasteValue("");
    setReport(null);
    setReportError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const generateReport = async () => {
    if (!parseResult || !stats || !selectedMe) return;
    setReportLoading(true);
    setReportError(null);
    setReport(null);
    try {
      const sample = buildSample(parseResult.messages);
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stats,
          participants: parseResult.participants,
          me: selectedMe,
          relationship,
          tone,
          sample,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data?.error || "Failed to generate report.";
        const hint = data?.hint ? ` ${data.hint}` : "";
        throw new Error(msg + hint);
      }
      setReport(data.report as AnalysisReport);
      // Scroll report into view on next paint
      setTimeout(() => {
        document.getElementById("report")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Something went wrong generating the report.";
      setReportError(message);
    } finally {
      setReportLoading(false);
    }
  };

  const meStats = selectedMe && stats ? stats.perPerson[selectedMe] : null;
  const otherStats = stats
    ? stats.participants.filter((p) => p.name !== selectedMe)
    : [];

  return (
    <div
      id="analyzer"
      className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm sm:p-8"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
            The analyzer
          </p>
          <p className="mt-1 text-lg font-medium tracking-tight text-[var(--foreground)]">
            {step === "input" && "Drop your chat. Get the receipts."}
            {step === "confirm" && "Who are you in this chat?"}
            {step === "results" && "The numbers behind the vibe."}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-[var(--cherry-soft)] px-3 py-1 font-[family-name:var(--font-geist-mono)] text-[11px] text-[var(--cherry)]">
          {step === "input" ? "private" : step === "confirm" ? "step 2" : "report"}
        </span>
      </div>

      {error ? (
        <div className="mt-4 rounded-lg border border-[#e7caca] bg-[#fbf2f2] px-4 py-3 text-sm text-[#8a3a3a] dark:border-[#4a2a2d] dark:bg-[#2a1719] dark:text-[#f0b8be]">
          {error}
        </div>
      ) : null}

      {step === "input" && (
        <div className="mt-5">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab("upload")}
              className={`rounded-full px-4 py-2 font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.12em] transition-colors ${
                tab === "upload"
                  ? "bg-[var(--foreground)] text-[var(--background)]"
                  : "border border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              Upload .txt
            </button>
            <button
              type="button"
              onClick={() => setTab("paste")}
              className={`rounded-full px-4 py-2 font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.12em] transition-colors ${
                tab === "paste"
                  ? "bg-[var(--foreground)] text-[var(--background)]"
                  : "border border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              Paste chat
            </button>
          </div>

          {tab === "upload" ? (
            <div
              onDragEnter={onDrag}
              onDragOver={onDrag}
              onDragLeave={onDrag}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
              }}
              role="button"
              tabIndex={0}
              className={`mt-4 flex min-h-[220px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition-colors ${
                dragActive
                  ? "border-[var(--cherry)] bg-[var(--cherry-soft)]"
                  : "border-[var(--border)] bg-[var(--background)] hover:border-[var(--cherry)]"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,text/plain"
                className="hidden"
                onChange={onFileChange}
              />
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--cherry-soft)] text-[var(--cherry)]">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-5 w-5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
                </svg>
              </div>
              <p className="mt-4 text-sm font-medium text-[var(--foreground)]">
                Drop your WhatsApp <span className="font-[family-name:var(--font-geist-mono)]">.txt</span> export here
              </p>
              <p className="mt-2 max-w-sm text-xs leading-5 text-[var(--muted)]">
                or click to browse. Everything is parsed in your browser — the file never leaves your device.
              </p>
              <p className="mt-4 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                iOS &amp; Android formats supported
              </p>
            </div>
          ) : (
            <div className="mt-4">
              <label htmlFor="chat-paste" className="sr-only">Paste your WhatsApp chat</label>
              <textarea
                id="chat-paste"
                value={pasteValue}
                onChange={(e) => setPasteValue(e.target.value)}
                placeholder={"[12/03/24, 21:14:02] Maya: hey...\n[12/03/24, 21:47:33] Jordan: lmao..."}
                className="min-h-[220px] w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 font-[family-name:var(--font-geist-mono)] text-xs leading-6 text-[var(--foreground)] placeholder:text-[var(--muted)]/70 focus:border-[var(--cherry)] focus:outline-none"
              />
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="text-xs text-[var(--muted)]">Paste the raw export text. We&apos;ll handle the rest.</p>
                <button
                  type="button"
                  onClick={handlePasteSubmit}
                  className="inline-flex h-9 items-center justify-center rounded-full bg-[var(--foreground)] px-4 text-xs font-medium text-[var(--background)] transition-opacity hover:opacity-90"
                >
                  Parse chat
                </button>
              </div>
            </div>
          )}

          <div className="mt-5 flex items-center gap-4 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              onClick={handleSample}
              className="inline-flex items-center gap-2 font-[family-name:var(--font-geist-mono)] text-xs text-[var(--cherry)] underline decoration-[var(--cherry)]/40 underline-offset-4 transition-colors hover:decoration-[var(--cherry)]"
            >
              <span aria-hidden="true">↳</span> Try a sample chat
            </button>
            <span className="text-xs text-[var(--muted)]">a dramatic situationship, pre-loaded</span>
          </div>
        </div>
      )}

      {step === "confirm" && parseResult && stats && (
        <div className="mt-5">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-[family-name:var(--font-geist-mono)] text-[11px] text-[var(--muted)]">
              <span className="uppercase tracking-[0.12em] text-[var(--foreground)]">{fileName ?? "Chat loaded"}</span>
              <span>{stats.totalMessages} messages</span>
              <span>{parseResult.participants.length} participants</span>
              <span className="uppercase tracking-[0.08em]">{parseResult.format === "unknown" ? "whatsapp" : `${parseResult.format} format`}</span>
            </div>
          </div>

          <p className="mt-5 text-sm text-[var(--muted)]">
            Pick which person is you. We&apos;ll frame the stats from your side.
          </p>

          <div className="mt-3 space-y-2">
            {parseResult.participants.map((name) => {
              const p = stats.perPerson[name];
              const selected = selectedMe === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setSelectedMe(name)}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors ${
                    selected
                      ? "border-[var(--cherry)] bg-[var(--cherry-soft)]"
                      : "border-[var(--border)] bg-[var(--background)] hover:border-[var(--muted)]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`flex h-5 w-5 items-center justify-center rounded-full border ${selected ? "border-[var(--cherry)] bg-[var(--cherry)]" : "border-[var(--muted)]"}`} aria-hidden="true">
                      {selected ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                    </span>
                    <span className="text-sm font-medium text-[var(--foreground)]">{name}</span>
                  </div>
                  <span className="font-[family-name:var(--font-geist-mono)] text-[11px] text-[var(--muted)]">{p?.messageCount ?? 0} msgs</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <button type="button" onClick={reset} className="text-sm text-[var(--muted)] underline decoration-[var(--border)] underline-offset-4 hover:text-[var(--foreground)]">
              Start over
            </button>
            <button
              type="button"
              onClick={() => setStep("results")}
              disabled={!selectedMe}
              className="inline-flex h-10 items-center justify-center rounded-full bg-[var(--cherry)] px-5 text-sm font-medium text-white transition-colors hover:bg-[var(--cherry-dark)] disabled:opacity-50"
            >
              See the stats
            </button>
          </div>
        </div>
      )}

      {step === "results" && stats && selectedMe && (
        <div className="mt-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-[family-name:var(--font-geist-mono)] text-[11px] text-[var(--muted)]">
            <span className="text-[var(--foreground)]">{stats.totalMessages} messages</span>
            <span aria-hidden="true">·</span>
            <span>{stats.participants.length} people</span>
            {formatDateRange(stats) ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{formatDateRange(stats)}</span>
              </>
            ) : null}
          </div>

          <div className="mt-5 space-y-6">
            {[meStats, ...otherStats].filter(Boolean).map((person) => {
              if (!person) return null;
              const isMe = person.name === selectedMe;
              return (
                <div key={person.name} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className={`inline-block h-2 w-2 rounded-full ${isMe ? "bg-[var(--cherry)]" : "bg-[var(--muted)]"}`} aria-hidden="true" />
                      <p className="text-sm font-semibold tracking-tight text-[var(--foreground)]">{person.name}</p>
                      {isMe ? <span className="rounded-full bg-[var(--cherry-soft)] px-2 py-0.5 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.1em] text-[var(--cherry)]">you</span> : null}
                    </div>
                    <p className="font-[family-name:var(--font-geist-mono)] text-[11px] text-[var(--muted)]">{person.messageCount} messages</p>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Message share</p>
                      <p className="mt-1 text-xl font-semibold tracking-tight text-[var(--foreground)]">{formatShare(person.messageShare)}</p>
                    </div>
                    <div>
                      <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Initiations</p>
                      <p className="mt-1 text-xl font-semibold tracking-tight text-[var(--foreground)]">{person.initiationCount}</p>
                      <p className="mt-0.5 text-[10px] text-[var(--muted)]">convos started</p>
                    </div>
                    <div>
                      <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Avg. reply</p>
                      <p className="mt-1 text-xl font-semibold tracking-tight text-[var(--foreground)]">{person.avgResponseLabel}</p>
                      <p className="mt-0.5 text-[10px] text-[var(--muted)]">when they respond</p>
                    </div>
                    <div>
                      <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Emojis</p>
                      <p className="mt-1 text-xl font-semibold tracking-tight text-[var(--foreground)]">{person.emojiCount}</p>
                      <p className="mt-0.5 text-[10px] text-[var(--muted)]">
                        {person.topEmojis.length > 0 ? person.topEmojis.slice(0, 4).map((e) => `${e.emoji} ${e.count}`).join("  ") : "none detected"}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* AI report config */}
          <div className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.18em] text-[var(--cherry)]">
                  Editorial AI report
                </p>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                  Turn these numbers into a read. We&apos;ll send only stats and a smart sample (first 80, busiest-week 80, last 120 messages) — never the full raw export.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                  Relationship
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {RELATIONSHIPS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRelationship(r)}
                      className={`rounded-full px-3 py-1.5 text-xs transition-colors ${
                        relationship === r
                          ? "bg-[var(--foreground)] text-[var(--background)]"
                          : "border border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                  Tone
                </p>
                <div className="mt-2 space-y-2">
                  {TONES.map((t) => {
                    const selected = tone === t.value;
                    return (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => setTone(t.value)}
                        className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                          selected
                            ? "border-[var(--cherry)] bg-[var(--cherry-soft)]"
                            : "border-[var(--border)] bg-[var(--background)] hover:border-[var(--muted)]"
                        }`}
                      >
                        <span className="text-xs font-medium text-[var(--foreground)]">{t.label}</span>
                        <span className="font-[family-name:var(--font-geist-mono)] text-[10px] text-[var(--muted)]">{t.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {reportError ? (
              <div className="mt-4 rounded-lg border border-[#e7caca] bg-[#fbf2f2] px-4 py-3 text-sm text-[#8a3a3a] dark:border-[#4a2a2d] dark:bg-[#2a1719] dark:text-[#f0b8be]">
                {reportError}
              </div>
            ) : null}

            <div className="mt-5 flex items-center justify-between gap-3">
              <p className="text-[11px] text-[var(--muted)]">
                Powered by Gemini. Sampled, not dumped.
              </p>
              <button
                type="button"
                onClick={generateReport}
                disabled={reportLoading}
                className="inline-flex h-10 items-center justify-center rounded-full bg-[var(--cherry)] px-5 text-sm font-medium text-white transition-colors hover:bg-[var(--cherry-dark)] disabled:opacity-60"
              >
                {reportLoading ? "Reading the receipts..." : report ? "Regenerate report" : "Generate editorial report"}
              </button>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
            <p className="text-xs leading-5 text-[var(--muted)]">
              <span className="font-[family-name:var(--font-geist-mono)] text-[var(--cherry)]">note </span>
              Stats are computed locally in your browser. &ldquo;Initiations&rdquo; count messages that start a new thread after a 6+ hour gap. Reply time is measured when someone answers the other person within a thread.
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              onClick={() => { setStep("confirm"); setReport(null); setReportError(null); }}
              className="text-sm text-[var(--muted)] underline decoration-[var(--border)] underline-offset-4 hover:text-[var(--foreground)]"
            >
              Change person
            </button>
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-9 items-center justify-center rounded-full border border-[var(--border)] px-4 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--cherry)]"
            >
              Analyze another chat
            </button>
          </div>
        </div>
      )}

      {report && stats && selectedMe ? (
        <div id="report">
          <ReportView report={report} stats={stats} me={selectedMe} />
        </div>
      ) : null}
    </div>
  );
}
