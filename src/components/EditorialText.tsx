"use client";

import { useMemo } from "react";
import { splitEditorialParagraphs, type ChatQuote, type EditorialSegment } from "@/lib/quoteParser";

export function WhatsAppBubble({ quote }: { quote: ChatQuote }) {
  return (
    <div className="flex w-full justify-start">
      <div className="w-fit max-w-[85%] rounded-xl rounded-tl-sm border border-[var(--bubble-border)] bg-[var(--bubble-bg)] px-4 py-2.5 text-[var(--bubble-ink)]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-[11px] font-semibold text-[var(--bubble-author)]">{quote.author}</span>
          {quote.timestamp && (
            <span className="font-[family-name:var(--font-geist-mono)] text-[10px] text-[var(--bubble-meta)]">
              {quote.timestamp}
            </span>
          )}
        </div>
        <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-[1.55] text-[var(--bubble-ink)]">
          {quote.content}
        </p>
      </div>
    </div>
  );
}

function BubbleGroup({ quotes }: { quotes: ChatQuote[] }) {
  return (
    <div className="bubble-group my-4 space-y-1.5">
      {quotes.map((q, i) => (
        <WhatsAppBubble key={i} quote={q} />
      ))}
    </div>
  );
}

function renderSegments(segments: EditorialSegment[], keyPrefix: string, lead: boolean) {
  const nodes: React.ReactNode[] = [];
  let pendingQuotes: ChatQuote[] = [];

  const flushQuotes = () => {
    if (pendingQuotes.length > 0) {
      nodes.push(<BubbleGroup key={`${keyPrefix}-q-${nodes.length}`} quotes={pendingQuotes} />);
      pendingQuotes = [];
    }
  };

  for (const seg of segments) {
    if (seg.type === "quote") {
      pendingQuotes.push(seg.quote);
      continue;
    }
    flushQuotes();
    const text = seg.text.trim();
    if (text) {
      nodes.push(
        <p
          key={`${keyPrefix}-t-${nodes.length}`}
          className={lead ? "editorial-serif whitespace-pre-line text-xl leading-[1.5] sm:text-2xl" : "whitespace-pre-line"}
        >
          {text}
        </p>
      );
    }
  }
  flushQuotes();
  return nodes;
}

/**
 * Renders narrative prose with any verbatim chat citations embedded inline as
 * WhatsApp-style message bubbles between paragraphs.
 */
export default function EditorialText({
  text,
  className = "",
  lead = false,
}: {
  text?: string | null;
  className?: string;
  lead?: boolean;
}) {
  const blocks = useMemo(() => splitEditorialParagraphs(text), [text]);
  if (blocks.length === 0) return null;

  return (
    <div className={`editorial-prose space-y-4 ${className}`}>
      {blocks.map((segments, i) => (
        <div key={i} className="space-y-3">
          {renderSegments(segments, `b${i}`, lead)}
        </div>
      ))}
    </div>
  );
}
