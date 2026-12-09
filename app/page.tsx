import ThemeToggle from "@/components/ThemeToggle";

const steps = [
  {
    n: "01",
    title: "Gather the fragments",
    text: "The move, the messages you kept re-reading, the photo you never posted. You bring the raw pieces — a few lines each is enough.",
  },
  {
    n: "02",
    title: "Find the thread",
    text: "Your moments are arranged into chapters with a beginning, a turn, and an ending — the shape every good year secretly has.",
  },
  {
    n: "03",
    title: "Keep the story",
    text: "You get a finished piece you can re-read on a quiet night, or send to the one person who lived it with you.",
  },
];

const chapters = [
  {
    label: "Chapter One",
    title: "The January I Almost Quit",
    text: "It opens in a small kitchen, with a resignation letter drafted and never sent — and the phone call that changed the plan.",
  },
  {
    label: "Chapter Four",
    title: "A Train, A Stranger, A New City",
    text: "By spring the story has moved. New streets, a wrong turn that became the favourite route, and people who started as strangers.",
  },
  {
    label: "Final Chapter",
    title: "What December Knows",
    text: "It closes where it started — same kitchen, different person. The year makes sense only from here, looking back.",
  },
];

export default function Home() {
  return (
    <div className="noise relative isolate overflow-hidden">
      {/* Ambient background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="animate-glow absolute -top-40 left-1/2 h-[34rem] w-[54rem] -translate-x-1/2 rounded-full bg-amber-400/14 blur-3xl dark:bg-amber-500/12" />
        <div className="absolute top-[38rem] -left-40 h-96 w-96 rounded-full bg-rose-400/10 blur-3xl dark:bg-rose-500/8" />
        <div className="absolute top-[62rem] -right-40 h-96 w-96 rounded-full bg-indigo-400/10 blur-3xl dark:bg-indigo-500/8" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#faf7f2] dark:to-[#0b0a08]" />
      </div>

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6 sm:px-10">
        <a
          href="#top"
          className="font-display text-lg font-semibold tracking-tight"
        >
          Stories<span className="text-amber-600 dark:text-amber-400"> of the </span>Year
        </a>
        <div className="flex items-center gap-4">
          <a
            href="#how"
            className="hidden text-sm text-zinc-500 transition hover:text-zinc-900 sm:inline dark:text-zinc-400 dark:hover:text-white"
          >
            How it works
          </a>
          <a
            href="#sample"
            className="hidden text-sm text-zinc-500 transition hover:text-zinc-900 sm:inline dark:text-zinc-400 dark:hover:text-white"
          >
            Sample story
          </a>
          <ThemeToggle />
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="mx-auto w-full max-w-6xl px-6 pt-16 pb-24 text-center sm:px-10 sm:pt-24 sm:pb-32">
          <p className="animate-rise mx-auto inline-flex items-center gap-2 rounded-full border border-zinc-300/70 px-4 py-1.5 text-xs font-medium tracking-[0.18em] uppercase text-zinc-500 dark:border-white/12 dark:text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
            Your 2026, in chapters
          </p>

          <h1 className="animate-rise animate-rise-1 font-display mx-auto mt-8 max-w-3xl text-5xl leading-[1.04] font-medium tracking-tight text-balance sm:text-7xl">
            Stories of the Year
          </h1>

          <p className="animate-rise animate-rise-2 mx-auto mt-7 max-w-2xl text-xl leading-relaxed text-pretty text-zinc-600 sm:text-2xl dark:text-zinc-300">
            Turn the chaos of your year into a beautiful, personal story.
          </p>

          <p className="animate-rise animate-rise-3 mx-auto mt-5 max-w-xl text-base leading-relaxed text-zinc-500 dark:text-zinc-400">
            Twelve months of half-remembered moments, screenshots and
            almosts — gathered, ordered, and written back to you as the
            story they always were.
          </p>

          <div className="animate-rise animate-rise-4 mt-11">
            <a
              href="/create"
              className="inline-flex items-center gap-2.5 rounded-full bg-zinc-900 px-9 py-4 text-base font-semibold text-white shadow-[0_18px_40px_-12px_rgba(0,0,0,0.45)] transition hover:-translate-y-0.5 hover:bg-zinc-700 focus-visible:outline-amber-500 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[0_18px_40px_-12px_rgba(245,158,11,0.45)] dark:hover:bg-amber-300"
            >
              Create My Story
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </a>
            <p className="mt-4 text-sm text-zinc-400 dark:text-zinc-500">
              Free to start · Takes about five minutes · Yours to keep
            </p>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto w-full max-w-6xl scroll-mt-24 px-6 pb-24 sm:px-10 sm:pb-32">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
              A year is messy. A story isn&rsquo;t.
            </h2>
            <p className="mt-4 leading-relaxed text-zinc-500 dark:text-zinc-400">
              You don&rsquo;t need to remember everything, or remember it in
              order. That part is handled for you.
            </p>
          </div>
          <ol className="mt-14 grid gap-5 md:grid-cols-3">
            {steps.map((step) => (
              <li
                key={step.n}
                className="rounded-3xl border border-zinc-200/90 bg-white/60 p-8 backdrop-blur transition hover:-translate-y-1 hover:shadow-[0_24px_50px_-24px_rgba(0,0,0,0.25)] dark:border-white/10 dark:bg-white/[0.03] dark:hover:shadow-[0_24px_50px_-24px_rgba(0,0,0,0.8)]"
              >
                <span className="font-display text-sm tracking-[0.2em] text-amber-600 dark:text-amber-400">
                  {step.n}
                </span>
                <h3 className="font-display mt-4 text-xl font-medium">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {step.text}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* Sample chapters */}
        <section id="sample" className="mx-auto w-full max-w-6xl scroll-mt-24 px-6 pb-24 sm:px-10 sm:pb-32">
          <div className="rounded-[2rem] border border-zinc-200/90 bg-white/50 p-8 backdrop-blur sm:p-12 dark:border-white/10 dark:bg-white/[0.02]">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium tracking-[0.18em] uppercase text-amber-600 dark:text-amber-400">
                  Sample — illustration only
                </p>
                <h2 className="font-display mt-3 text-3xl font-medium tracking-tight sm:text-4xl">
                  What yours could read like
                </h2>
              </div>
              <p className="max-w-xs text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                A short preview with invented details, so you can feel the
                shape before you begin. Your story uses only your own moments.
              </p>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {chapters.map((chapter) => (
                <article
                  key={chapter.title}
                  className="rounded-2xl bg-[#faf7f2] p-7 ring-1 ring-zinc-200/80 dark:bg-[#12100d] dark:ring-white/8"
                >
                  <p className="text-xs font-medium tracking-[0.16em] uppercase text-zinc-400 dark:text-zinc-500">
                    {chapter.label}
                  </p>
                  <h3 className="font-display mt-3 text-lg leading-snug font-medium italic">
                    {chapter.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                    {chapter.text}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Create — the input screen is open; generation is the next step */}
        <section id="create" className="mx-auto w-full max-w-6xl scroll-mt-24 px-6 pb-28 sm:px-10 sm:pb-36">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-4xl leading-tight font-medium tracking-tight text-balance sm:text-5xl">
              Your year already happened. Now let it be told.
            </h2>
            <p className="mx-auto mt-5 max-w-lg leading-relaxed text-zinc-500 dark:text-zinc-400">
              The writing desk is open. Bring the fragments, choose a tone,
              and your draft is kept safe on your device — the engine that
              turns drafts into finished stories is the next step, and your
              words will be waiting for it.
            </p>
            <div className="mt-9">
              <a
                href="/create"
                className="inline-flex items-center gap-2.5 rounded-full bg-zinc-900 px-9 py-4 text-base font-semibold text-white shadow-[0_18px_40px_-12px_rgba(0,0,0,0.45)] transition hover:-translate-y-0.5 hover:bg-zinc-700 focus-visible:outline-amber-500 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[0_18px_40px_-12px_rgba(245,158,11,0.45)] dark:hover:bg-amber-300"
              >
                Create My Story
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200/80 dark:border-white/8">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-6 py-8 text-sm text-zinc-400 sm:flex-row sm:px-10 dark:text-zinc-500">
          <p>
            <span className="font-display font-semibold text-zinc-600 dark:text-zinc-300">
              Stories of the Year
            </span>{" "}
            — built for Netlify Unwrapped, Week 2.
          </p>
          <p>Your moments stay yours. No story is written without you.</p>
        </div>
      </footer>
    </div>
  );
}
