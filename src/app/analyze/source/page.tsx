"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { patchFlow, readFlow, type ChatSource } from "@/lib/flow";

const OPTIONS: { value: ChatSource; label: string; desc: string; badge: string }[] = [
  {
    value: "whatsapp",
    label: "WhatsApp",
    desc: "Upload the .txt or .zip export from WhatsApp (iOS or Android).",
    badge: ".txt / .zip",
  },
  {
    value: "instagram",
    label: "Instagram",
    desc: "Upload the Instagram messages JSON export (message_1.json).",
    badge: ".json",
  },
];

export default function AnalyzeSourcePage() {
  const router = useRouter();
  const [selected, setSelected] = useState<ChatSource | null>(null);

  const choose = (value: ChatSource) => {
    setSelected(value);
    const flow = readFlow();
    if (!flow.relationship) {
      router.push("/analyze/type");
      return;
    }
    patchFlow({ source: value });
    router.push("/analyze/upload");
  };

  return (
    <main className="min-h-screen bg-[var(--background)] px-6 py-16 text-center text-[var(--foreground)] sm:px-10">
      <div className="mx-auto w-full max-w-3xl">
        <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.22em] text-[var(--cherry)]">
          Step 2 of 3
        </p>
        <h1 className="editorial-serif mt-4 text-4xl sm:text-5xl">
          Where&apos;s the chat from?
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-[var(--muted)]">
          We&apos;ll parse it in your browser. The raw file stays on your device.
        </p>

        <div className="mt-10 grid gap-4 text-left sm:grid-cols-2">
          {OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => choose(opt.value)}
              className={`group rounded-2xl border p-6 transition-all hover:border-[var(--cherry)] hover:bg-[var(--card)] ${
                selected === opt.value
                  ? "border-[var(--cherry)] bg-[var(--cherry-soft)]"
                  : "border-[var(--border)] bg-[var(--card)]/60"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xl font-semibold tracking-tight text-[var(--foreground)]">
                  {opt.label}
                </span>
                <span className="rounded-full bg-[var(--cherry-soft)] px-2.5 py-1 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.12em] text-[var(--cherry)]">
                  {opt.badge}
                </span>
              </div>
              <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{opt.desc}</p>
            </button>
          ))}
        </div>

        <div className="mt-10">
          <button
            type="button"
            onClick={() => router.push("/analyze/type")}
            className="font-[family-name:var(--font-geist-mono)] text-xs text-[var(--muted)] underline decoration-[var(--border)] underline-offset-4 hover:text-[var(--foreground)]"
          >
            ← Back
          </button>
        </div>
      </div>
    </main>
  );
}
