"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { patchFlow, type RelationshipCategory } from "@/lib/flow";

const OPTIONS: { value: RelationshipCategory; emoji: string; label: string; desc: string }[] = [
  { value: "Romantic", emoji: "💌", label: "Romantic", desc: "Partner, situationship, ex..." },
  { value: "Friends group", emoji: "😂", label: "Friends group", desc: "Uni crew, trip chat, sports team..." },
  { value: "Any friend", emoji: "🫶", label: "Any friend", desc: "Best friend, childhood friend, work bestie..." },
  { value: "Family", emoji: "🏠", label: "Family", desc: "Family group, mum or dad, siblings..." },
  { value: "Work / team", emoji: "📋", label: "Work / team", desc: "Team chat, colleagues, boss..." },
  { value: "Other", emoji: "🤷‍♂️", label: "Other", desc: "Roommates, neighbours, anything else..." },
];

export default function AnalyzeTypePage() {
  const router = useRouter();
  const [selected, setSelected] = useState<RelationshipCategory | null>(null);

  const choose = (value: RelationshipCategory) => {
    setSelected(value);
    patchFlow({ relationship: value });
    router.push("/analyze/source");
  };

  return (
    <main className="min-h-screen bg-[var(--background)] px-6 py-16 text-[var(--foreground)] sm:px-10">
      <div className="mx-auto w-full max-w-3xl">
        <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.22em] text-[var(--cherry)]">
          Step 1 of 3
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
          What kind of chat are we analysing?
        </h1>
        <p className="mt-4 max-w-xl text-base leading-7 text-[var(--muted)]">
          Pick the vibe. It shapes how the report reads the room.
        </p>

        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          {OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => choose(opt.value)}
              className={`group flex items-start gap-4 rounded-2xl border px-5 py-5 text-left transition-all hover:border-[var(--cherry)] hover:bg-[var(--card)] ${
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
