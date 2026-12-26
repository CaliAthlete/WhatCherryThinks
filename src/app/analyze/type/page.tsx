"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { patchFlow, type RelationshipCategory } from "@/lib/flow";
import { CONVERSATION_TYPE_CONFIGS } from "@/config/conversationTypes";

const OPTIONS = (Object.values(CONVERSATION_TYPE_CONFIGS) as Array<{ relationship: RelationshipCategory; emoji: string; label: string; step1Description: string }>).map((c) => ({
  value: c.relationship,
  emoji: c.emoji,
  label: c.label,
  desc: c.step1Description,
}));

export default function AnalyzeTypePage() {
  const router = useRouter();
  const [selected, setSelected] = useState<RelationshipCategory | null>(null);

  const choose = (value: RelationshipCategory) => {
    setSelected(value);
    patchFlow({ relationship: value });
    router.push("/analyze/source");
  };

  return (
    <main className="min-h-screen bg-[var(--background)] px-6 py-16 text-center text-[var(--foreground)] sm:px-10">
      <div className="mx-auto w-full max-w-3xl">
        <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.22em] text-[var(--cherry)]">
          Step 1 of 3
        </p>
        <h1 className="editorial-serif mt-4 text-4xl sm:text-5xl">
          What kind of chat are we analysing?
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-[var(--muted)]">
          Pick the vibe. It shapes how the report reads the room.
        </p>

        <div className="mt-10 grid gap-3 text-left sm:grid-cols-2">
          {OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => choose(opt.value)}
              className={`group flex items-start gap-4 rounded-2xl border px-5 py-5 transition-all hover:border-[var(--cherry)] hover:bg-[var(--card)] ${
                selected === opt.value
                  ? "border-[var(--cherry)] bg-[var(--cherry-soft)]"
                  : "border-[var(--border)] bg-[var(--card)]/60"
              }`}
            >
              <span className="mt-0.5 text-2xl" aria-hidden="true">{opt.emoji}</span>
              <span>
                <span className="block text-base font-semibold tracking-tight text-[var(--foreground)]">
                  {opt.label}
                </span>
                <span className="mt-1 block text-sm leading-6 text-[var(--muted)]">
                  {opt.desc}
                </span>
              </span>
            </button>
          ))}
        </div>

        <div className="mt-10">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="font-[family-name:var(--font-geist-mono)] text-xs text-[var(--muted)] underline decoration-[var(--border)] underline-offset-4 hover:text-[var(--foreground)]"
          >
            ← Back
          </button>
        </div>
      </div>
    </main>
  );
}
