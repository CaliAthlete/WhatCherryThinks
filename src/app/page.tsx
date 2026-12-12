const features = [
  {
    title: "Client-side parsing",
    description:
      "Your WhatsApp export is read in the browser. Raw chat files never have to leave your device to be understood.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
        />
      </svg>
    ),
  },
  {
    title: "The numbers behind the vibe",
    description:
      "Reply latency, initiation balance, and conversation rhythms are measured before a single word of analysis is written.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"
        />
      </svg>
    ),
  },
  {
    title: "Editorial AI reads",
    description:
      "Gemini generates a psychological read that feels like a column, not a dashboard — structured and validated with Zod.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 0 1-2.25 2.25M16.5 7.5V18a2.25 2.25 0 0 0 2.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 0 0 2.25 2.25h13.5M6 7.5h3v3H6v-3Z"
        />
      </svg>
    ),
  },
  {
    title: "Receipts, cited",
    description:
      "Every claim points back to real messages. No vague vibes without evidence you can actually trace.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 0 1 .865-.501 48.172 48.172 0 0 0 3.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z"
        />
      </svg>
    ),
  },
];

const steps = [
  {
    number: "01",
    title: "Export a chat",
    description:
      "Drop in a WhatsApp export. Parsing happens on your side, so the raw text stays yours.",
  },
  {
    number: "02",
    title: "We read the patterns",
    description:
      "Latency, who starts the conversation, and message rhythm get computed into a clear signal.",
  },
  {
    number: "03",
    title: "Get the report",
    description:
      "An editorial AI read arrives with cited receipts, saved privately in your vault.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6 sm:px-10">
        <div className="flex items-center gap-2">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--cherry)]"
            aria-hidden="true"
          />
          <span className="font-[family-name:var(--font-geist-mono)] text-sm font-medium tracking-tight">
            WhatCherryThinks
          </span>
        </div>
        <a
          href="#how-it-works"
          className="rounded-full border border-[var(--border)] px-4 py-2 text-sm text-[var(--muted)] transition-colors hover:border-[var(--cherry)] hover:text-[var(--foreground)]"
        >
          How it works
        </a>
      </header>

      <main>
        <section className="mx-auto grid w-full max-w-6xl gap-12 px-6 pb-16 pt-10 sm:px-10 lg:grid-cols-2 lg:items-center lg:gap-16 lg:pb-24 lg:pt-16">
          <div>
            <p className="font-[family-name:var(--font-geist-mono)] text-xs uppercase tracking-[0.2em] text-[var(--cherry)]">
              The receipts, editorialized
            </p>
            <h1 className="mt-5 max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Your chats have a pattern.{" "}
              <span className="text-[var(--cherry)]">We read it.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-[var(--muted)] sm:text-lg">
              WhatCherryThinks turns raw WhatsApp exports into private editorial
              AI reports — measuring reply latency and who reaches out first,
              then delivering a psychological read backed by cited message
              receipts.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href="#how-it-works"
                className="inline-flex h-11 items-center justify-center rounded-full bg-[var(--cherry)] px-6 text-sm font-medium text-white transition-colors hover:bg-[var(--cherry-dark)]"
              >
                See how it works
              </a>
              <p className="text-sm text-[var(--muted)]">
                Private by design.{" "}
                <span className="text-[var(--foreground)]">
                  Your vault, your rules.
                </span>
              </p>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm sm:p-8">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
                <div>
                  <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
                    Report preview
                  </p>
                  <p className="mt-1 text-lg font-medium tracking-tight">
                    The Late-Night Correspondent
                  </p>
                </div>
                <span className="rounded-full bg-[var(--cherry-soft)] px-3 py-1 font-[family-name:var(--font-geist-mono)] text-[11px] text-[var(--cherry)]">
                  private
                </span>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-4">
                <div>
                  <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-wider text-[var(--muted)]">
                    Avg. reply
                  </p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight">
                    4m 12s
                  </p>
                </div>
                <div>
                  <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-wider text-[var(--muted)]">
                    You initiate
                  </p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight">
                    62%
                  </p>
                </div>
                <div>
                  <p className="font-[family-name:var(--font-geist-mono)] text-[11px] uppercase tracking-wider text-[var(--muted)]">
                    Peak hour
                  </p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight">
                    11pm
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-xl bg-[var(--background)] p-4">
                <p className="text-sm leading-6 text-[var(--muted)]">
                  <span className="font-medium text-[var(--foreground)]">
                    The read:{" "}
                  </span>
                  The tempo here is warm but uneven. You open the door more
                  often, yet when they do reply, the pace quickens — a pattern
                  that suggests attention on their terms, not absence of it.
                </p>
              </div>

              <div className="mt-4 flex items-start gap-3 border-l-2 border-[var(--cherry)] pl-4">
                <p className="text-xs leading-5 text-[var(--muted)]">
                  <span className="font-[family-name:var(--font-geist-mono)] text-[var(--cherry)]">
                    receipt #
                  </span>{" "}
                  &ldquo;haha no worries take your time&rdquo; — sent 3 min
                  after a 2-hour gap, 14 times.
                </p>
              </div>
            </div>
            <p className="mt-3 text-center font-[family-name:var(--font-geist-mono)] text-[11px] text-[var(--muted)]">
              Sample report. Not real data.
            </p>
          </div>
        </section>

        <section className="border-y border-[var(--border)] bg-[var(--card)]/60">
          <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 py-14 sm:px-10 md:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <div key={feature.title}>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--cherry-soft)] text-[var(--cherry)]">
                  {feature.icon}
                </div>
                <h2 className="mt-4 text-base font-semibold tracking-tight">
                  {feature.title}
                </h2>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section
          id="how-it-works"
          className="mx-auto w-full max-w-6xl px-6 py-16 sm:px-10 lg:py-24"
        >
          <div className="max-w-2xl">
            <p className="font-[family-name:var(--font-geist-mono)] text-xs uppercase tracking-[0.2em] text-[var(--cherry)]">
              How it works
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              From export to editorial, in three steps.
            </h2>
            <p className="mt-4 text-base leading-7 text-[var(--muted)]">
              No spreadsheets. No guesswork. Just a clear read of what the
              conversation has been saying all along.
            </p>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {steps.map((step) => (
              <div
                key={step.number}
                className="border-t border-[var(--border)] pt-6"
              >
                <p className="font-[family-name:var(--font-geist-mono)] text-sm text-[var(--cherry)]">
                  {step.number}
                </p>
                <h3 className="mt-3 text-xl font-semibold tracking-tight">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-6 pb-20 sm:px-10">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] px-6 py-10 sm:px-10 sm:py-12">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div className="max-w-xl">
                <p className="font-[family-name:var(--font-geist-mono)] text-xs uppercase tracking-[0.2em] text-[var(--cherry)]">
                  Private by default
                </p>
                <h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
                  Built for the kind of data you don&apos;t want wandering.
                </h2>
                <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
                  Chats are parsed client-side, reports are structured with
                  Zod-validated outputs, and your saved reads live inside an
                  RLS-protected Supabase vault. The point is insight — not
                  exposure.
                </p>
              </div>
              <div className="flex items-center gap-2 font-[family-name:var(--font-geist-mono)] text-xs text-[var(--muted)]">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>Vault protected by row-level security</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-10">
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-2 w-2 rounded-full bg-[var(--cherry)]"
              aria-hidden="true"
            />
            <span className="text-sm font-medium">WhatCherryThinks</span>
          </div>
          <p className="text-sm text-[var(--muted)]">
            Editorial AI reports from your WhatsApp exports.
          </p>
        </div>
      </footer>
    </div>
  );
}
