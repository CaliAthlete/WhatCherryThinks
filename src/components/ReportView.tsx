"use client";

import { useState } from "react";
import type { AnalysisReport } from "@/lib/analyzeTypes";
import type { ChatStats } from "@/lib/stats";
import { formatShare } from "@/lib/stats";

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 6
): number {
  const words = text.split(/\s+/);
  let line = "";
  let lines = 0;
  for (let n = 0; n < words.length; n++) {
    const test = line ? line + " " + words[n] : words[n];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      y += lineHeight;
      lines++;
      line = words[n];
      if (lines >= maxLines - 1) {
        // last line, ellipsize remainder
        const rest = [line, ...words.slice(n + 1)].join(" ");
        let trimmed = rest;
        while (ctx.measureText(trimmed + "…").width > maxWidth && trimmed.length > 0) {
          trimmed = trimmed.slice(0, -1).trimEnd();
        }
        ctx.fillText(trimmed + (trimmed.length < rest.length ? "…" : ""), x, y);
        return y + lineHeight;
      }
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

async function generateShareImage(
  report: AnalysisReport,
  stats: ChatStats,
  me: string
): Promise<Blob | null> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Background
  ctx.fillStyle = "#FBF7F4";
  ctx.fillRect(0, 0, W, H);

  // Border
  ctx.strokeStyle = "#E8E1DB";
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, W - 80, H - 80);

  // Header label
  ctx.fillStyle = "#C84B5C";
  ctx.font = "500 22px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("WHATCHERRYTHINKS", 72, 100);

  ctx.fillStyle = "#6B6560";
  ctx.font = "400 20px ui-monospace, SFMono-Regular, Menlo, monospace";
  const meta = `${report.relationship.toUpperCase()} · ${report.tone.toUpperCase()}`;
  ctx.fillText(meta, 72, 132);

  // Headline
  ctx.fillStyle = "#1C1917";
  ctx.font = "700 58px Georgia, 'Times New Roman', serif";
  let y = 210;
  y = wrapText(ctx, report.headline, 72, y, W - 144, 68, 3);
  y += 10;

  // Divider
  ctx.strokeStyle = "#C84B5C";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(72, y);
  ctx.lineTo(220, y);
  ctx.stroke();
  y += 40;

  // Verdict
  ctx.fillStyle = "#3D3835";
  ctx.font = "400 28px Georgia, 'Times New Roman', serif";
  y = wrapText(ctx, report.executiveVerdict, 72, y, W - 144, 40, 5);
  y += 24;

  // Stats row
  const meStats = stats.perPerson[me];
  const statY = y;
  const boxes = [
    { label: "MESSAGES", value: String(stats.totalMessages) },
    { label: "YOU SENT", value: meStats ? formatShare(meStats.messageShare) : "—" },
    { label: "YOU INITIATED", value: meStats ? String(meStats.initiationCount) : "—" },
    { label: "AVG REPLY", value: meStats ? meStats.avgResponseLabel : "—" },
  ];
  const boxW = (W - 144 - 36) / 4;
  boxes.forEach((b, i) => {
    const bx = 72 + i * (boxW + 12);
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#E8E1DB";
    ctx.lineWidth = 1;
    ctx.fillRect(bx, statY, boxW, 110);
    ctx.strokeRect(bx, statY, boxW, 110);
    ctx.fillStyle = "#6B6560";
    ctx.font = "500 16px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(b.label, bx + 16, statY + 34);
    ctx.fillStyle = "#1C1917";
    ctx.font = "700 34px Georgia, 'Times New Roman', serif";
    ctx.fillText(b.value, bx + 16, statY + 80);
  });
  y = statY + 140;

  // Receipt
  const receipt = report.receipts[0];
  if (receipt) {
    ctx.fillStyle = "#6B6560";
    ctx.font = "500 18px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("THE RECEIPT", 72, y);
    y += 28;
    ctx.strokeStyle = "#C84B5C";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(72, y);
    ctx.lineTo(72, y + 90);
    ctx.stroke();
    ctx.fillStyle = "#1C1917";
    ctx.font = "italic 26px Georgia, 'Times New Roman', serif";
    y = wrapText(ctx, `"${receipt.quote}"`, 92, y + 24, W - 184, 36, 2);
    ctx.fillStyle = "#6B6560";
    ctx.font = "400 18px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(`— ${receipt.author}${receipt.timestamp ? `, ${receipt.timestamp}` : ""}`, 92, y + 10);
    y += 50;
  }

  // Awards
  if (report.groupAwards.length > 0) {
    y += 10;
    ctx.fillStyle = "#6B6560";
    ctx.font = "500 18px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("AWARDS", 72, y);
    y += 30;
    const awards = report.groupAwards.slice(0, 2);
    awards.forEach((a) => {
      ctx.fillStyle = "#1C1917";
      ctx.font = "700 24px Georgia, 'Times New Roman', serif";
      y = wrapText(ctx, `${a.award} → ${a.winner}`, 72, y, W - 144, 34, 1);
      ctx.fillStyle = "#6B6560";
      ctx.font = "400 22px Georgia, 'Times New Roman', serif";
      y = wrapText(ctx, a.reason, 72, y + 2, W - 144, 32, 2);
      y += 10;
    });
  }

  // Footer
  ctx.fillStyle = "#C84B5C";
  ctx.font = "500 18px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("whatcherrythinks.app · the receipts, editorialized", 72, H - 72);

  return await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

export default function ReportView({
  report,
  stats,
  me,
}: {
  report: AnalysisReport;
  stats: ChatStats;
  me: string;
}) {
  const [busy, setBusy] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const handleDownloadShare = async () => {
    setBusy(true);
    setShareNote(null);
    try {
      const blob = await generateShareImage(report, stats, me);
      if (!blob) throw new Error("Could not generate image");
      const file = new File([blob], "whatcherrythinks-report.png", {
        type: "image/png",
      });

      // Try native share with file
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
        share?: (data: ShareData) => Promise<void>;
      };
      if (nav.canShare && nav.share && nav.canShare({ files: [file] })) {
        await nav.share({
          files: [file],
          title: report.headline,
          text: "My WhatCherryThinks report",
        });
        setShareNote("Shared.");
      } else {
        // Fallback: download
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "whatcherrythinks-report.png";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        setShareNote("Image downloaded.");
      }
    } catch (err: unknown) {
      // User cancelled share is not an error worth showing loudly
      if (err instanceof DOMException && err.name === "AbortError") {
        setShareNote(null);
      } else {
        setShareNote("Couldn't generate the image. You can screenshot the report instead.");
      }
    } finally {
      setBusy(false);
      setTimeout(() => setShareNote(null), 3000);
    }
  };

  const meStats = stats.perPerson[me];

  return (
    <div className="mt-6">
      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)]">
        {/* Masthead */}
        <div className="border-b border-[var(--border)] px-6 py-6 sm:px-10 sm:py-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--cherry)]" aria-hidden="true" />
              <span className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
                WhatCherryThinks / Report
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[var(--border)] px-3 py-1 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                {report.relationship}
              </span>
              <span className="rounded-full bg-[var(--cherry-soft)] px-3 py-1 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.12em] text-[var(--cherry)]">
                {report.tone}
              </span>
            </div>
          </div>

          <p className="mt-6 font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.22em] text-[var(--cherry)]">
            The editorial read
          </p>
          <h2 className="mt-3 max-w-3xl font-[family-name:var(--font-geist-sans)] text-4xl font-semibold leading-[1.06] tracking-tight text-[var(--foreground)] sm:text-5xl">
            {report.headline}
          </h2>
          <p className="mt-5 max-w-3xl text-base leading-8 text-[var(--muted)] sm:text-lg">
            {report.executiveVerdict}
          </p>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Messages</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight">{stats.totalMessages}</p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">You sent</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight">{meStats ? formatShare(meStats.messageShare) : "—"}</p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">You initiated</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight">{meStats ? meStats.initiationCount : "—"}</p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Your avg reply</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight">{meStats ? meStats.avgResponseLabel : "—"}</p>
            </div>
          </div>
        </div>

        {/* Person takes */}
        <div className="border-b border-[var(--border)] px-6 py-8 sm:px-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.2em] text-[var(--cherry)]">
                The cast
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-tight">Per-person reads</h3>
            </div>
            <p className="font-[family-name:var(--font-geist-mono)] text-[11px] text-[var(--muted)]">
              based on stats + sampled excerpts
            </p>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {report.personTakes.map((p) => {
              const isMe = p.name === me;
              const pStats = stats.perPerson[p.name];
              return (
                <div
                  key={p.name}
                  className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`inline-block h-2 w-2 rounded-full ${isMe ? "bg-[var(--cherry)]" : "bg-[var(--muted)]"}`} aria-hidden="true" />
                        <p className="text-sm font-semibold text-[var(--foreground)]">{p.name}</p>
                        {isMe ? (
                          <span className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.1em] text-[var(--cherry)]">you</span>
                        ) : null}
                      </div>
                      <p className="mt-2 font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                        {p.title}
                      </p>
                    </div>
                    {pStats ? (
                      <span className="font-[family-name:var(--font-geist-mono)] text-[11px] text-[var(--muted)]">
                        {formatShare(pStats.messageShare)}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-4 text-sm leading-7 text-[var(--muted)]">{p.take}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Receipts */}
        <div className="border-b border-[var(--border)] px-6 py-8 sm:px-10">
          <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.2em] text-[var(--cherry)]">
            The receipts
          </p>
          <h3 className="mt-2 text-2xl font-semibold tracking-tight">Messages that say the quiet part out loud.</h3>

          <div className="mt-6 space-y-5">
            {report.receipts.map((r, i) => (
              <div key={`${r.author}-${i}`} className="grid gap-3 border-l-2 border-[var(--cherry)] pl-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-6">
                <div>
                  <p className="text-base leading-7 text-[var(--foreground)]">
                    &ldquo;{r.quote}&rdquo;
                  </p>
                  <p className="mt-2 font-[family-name:var(--font-geist-mono)] text-[11px] text-[var(--muted)]">
                    — {r.author}
                    {r.timestamp ? <span> · {r.timestamp}</span> : null}
                  </p>
                </div>
                <p className="text-sm leading-6 text-[var(--muted)]">
                  <span className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.12em] text-[var(--cherry)]">Why it matters </span>
                  {r.whyItMatters}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Awards */}
        <div className="px-6 py-8 sm:px-10">
          <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.2em] text-[var(--cherry)]">
            Group awards
          </p>
          <h3 className="mt-2 text-2xl font-semibold tracking-tight">Petty, but fair.</h3>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {report.groupAwards.map((a, i) => (
              <div key={`${a.award}-${i}`} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
                <p className="font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                  Award #{i + 1}
                </p>
                <p className="mt-2 text-lg font-semibold tracking-tight text-[var(--foreground)]">
                  {a.award}
                </p>
                <p className="mt-1 text-sm text-[var(--cherry)]">
                  → {a.winner}
                </p>
                <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{a.reason}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-3 border-t border-[var(--border)] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-md text-xs leading-5 text-[var(--muted)]">
              Generated from your chat stats and sampled excerpts. Parsing stayed in your browser; only the stats and sampled messages were sent for this report.
            </p>
            <div className="flex items-center gap-3">
              {shareNote ? (
                <span className="font-[family-name:var(--font-geist-mono)] text-[11px] text-[var(--muted)]">{shareNote}</span>
              ) : null}
              <button
                type="button"
                onClick={handleDownloadShare}
                disabled={busy}
                className="inline-flex h-10 items-center justify-center rounded-full bg-[var(--cherry)] px-5 text-sm font-medium text-white transition-colors hover:bg-[var(--cherry-dark)] disabled:opacity-60"
              >
                {busy ? "Making image..." : "Download Image / Share"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
