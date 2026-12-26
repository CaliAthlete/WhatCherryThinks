import Link from "next/link";

export default function Home() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--background)] px-6 text-[var(--foreground)]">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute left-1/2 top-[-10%] h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-[var(--cherry-soft)] blur-3xl opacity-70" />
        <div className="absolute bottom-[-10%] right-[10%] h-[260px] w-[260px] rounded-full bg-[var(--cherry-soft)] blur-3xl opacity-50" />
      </div>

      <div className="relative mx-auto flex w-full max-w-2xl flex-col items-center text-center">
        <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.28em] text-[var(--cherry)]">
          The receipts, editorialized
        </p>

        <h1 className="mt-6 text-5xl font-semibold tracking-tight text-[var(--foreground)] sm:text-7xl">
          WhatCherry
          <span className="text-[var(--cherry)]">Thinks</span>
        </h1>

        <p className="mt-6 max-w-md text-base leading-7 text-[var(--muted)] sm:text-lg">
          An investigative read of your chats. Patterns, receipts, and the story
          hiding between the lines.
        </p>

        <div className="mt-10">
          <Link
            href="/analyze/type"
            className="group inline-flex items-center gap-3 rounded-full bg-[var(--cherry)] px-8 py-4 text-sm font-medium text-white shadow-sm transition-all hover:bg-[var(--cherry-dark)] hover:shadow-md"
          >
            <span>Let&apos;s Analyse</span>
            <span
              aria-hidden="true"
              className="transition-transform group-hover:translate-x-1"
            >
              →
            </span>
          </Link>
        </div>

        <p className="mt-8 font-[family-name:var(--font-geist-mono)] text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
          Private by design · WhatsApp &amp; Instagram
        </p>
      </div>

      <div className="absolute bottom-6 left-0 right-0 flex justify-center">
        <p className="font-[family-name:var(--font-geist-mono)] text-[10px] tracking-[0.14em] text-[var(--muted)]">
          WHATCHERRYTHINKS
        </p>
      </div>
    </main>
  );
}
