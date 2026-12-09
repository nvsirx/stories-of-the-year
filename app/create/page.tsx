import type { Metadata } from "next";
import Link from "next/link";
import CreateForm from "@/components/CreateForm";
import ThemeToggle from "@/components/ThemeToggle";

export const metadata: Metadata = {
  title: "Create My Story — Stories of the Year",
  description:
    "Pour out the notes, wins and messy thoughts of your year, choose a tone, and begin turning them into a story worth keeping.",
};

export default function CreatePage() {
  return (
    <div className="noise relative isolate min-h-screen overflow-hidden">
      {/* Ambient background — quieter than the landing page, on purpose */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="animate-glow absolute -top-48 left-1/2 h-[28rem] w-[46rem] -translate-x-1/2 rounded-full bg-amber-400/10 blur-3xl dark:bg-amber-500/8" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#faf7f2] dark:to-[#0b0a08]" />
      </div>

      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6 sm:px-10">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-zinc-300/70 px-4 py-2 text-sm font-medium text-zinc-600 transition duration-300 hover:border-zinc-400 hover:text-zinc-900 active:scale-[0.98] dark:border-white/15 dark:text-zinc-300 dark:hover:border-white/30 dark:hover:text-white"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M19 12H5M11 18l-6-6 6-6" />
          </svg>
          Back
        </Link>

        <Link
          href="/"
          className="font-display absolute left-1/2 -translate-x-1/2 text-base font-semibold tracking-tight whitespace-nowrap sm:text-lg"
          aria-label="Stories of the Year — home"
        >
          Stories<span className="text-amber-600 dark:text-amber-400"> of the </span>Year
        </Link>

        <ThemeToggle />
      </header>

      <main className="mx-auto w-full max-w-3xl px-6 pt-10 pb-24 sm:px-10 sm:pt-16 sm:pb-32">
        <div className="text-center">
          <p className="animate-rise mx-auto inline-flex items-center gap-2 rounded-full border border-zinc-300/70 px-4 py-1.5 text-xs font-medium tracking-[0.18em] uppercase text-zinc-500 dark:border-white/12 dark:text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
            Step one — the raw material
          </p>

          <h1 className="animate-rise animate-rise-1 font-display mx-auto mt-8 max-w-2xl text-4xl leading-[1.08] font-medium tracking-tight text-balance sm:text-6xl">
            Begin with the fragments
          </h1>

          <p className="animate-rise animate-rise-2 mx-auto mt-6 max-w-xl leading-relaxed text-pretty text-zinc-500 sm:text-lg dark:text-zinc-400">
            Don&rsquo;t write the story. Just bring the pieces — in any order,
            in your own words. Gathering them honestly is your part; shaping
            them into a story is ours.
          </p>
        </div>

        <div className="animate-rise animate-rise-3 mt-14">
          <CreateForm />
        </div>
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
