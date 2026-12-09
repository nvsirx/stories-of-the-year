"use client";

import { useEffect, useRef, useState } from "react";

const TEXT_KEY = "soty-draft-text";
const TONE_KEY = "soty-draft-tone";

const tones = [
  {
    value: "reflective",
    label: "Reflective",
    hint: "Quiet and thoughtful — for looking back and making sense of it.",
  },
  {
    value: "celebratory",
    label: "Celebratory",
    hint: "Bright and proud — for the wins that deserve their moment.",
  },
  {
    value: "honest",
    label: "Honest",
    hint: "Plain and unvarnished — the year as it actually was.",
  },
] as const;

type Tone = (typeof tones)[number]["value"];

type Notice = { kind: "nudge" | "saved" | "error"; text: string } | null;

export default function CreateForm() {
  const [text, setText] = useState("");
  const [tone, setTone] = useState<Tone>("reflective");
  const [fileName, setFileName] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [restored, setRestored] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Restore an autosaved draft on revisit.
  useEffect(() => {
    try {
      const savedText = localStorage.getItem(TEXT_KEY);
      const savedTone = localStorage.getItem(TONE_KEY);
      if (savedText) {
        setText(savedText);
        setRestored(true);
      }
      if (savedTone === "reflective" || savedTone === "celebratory" || savedTone === "honest") {
        setTone(savedTone);
      }
    } catch {
      /* storage unavailable — the page still works without autosave */
    }
  }, []);

  // Autosave text + tone so nothing is ever lost mid-thought.
  useEffect(() => {
    try {
      if (text) {
        localStorage.setItem(TEXT_KEY, text);
      } else {
        localStorage.removeItem(TEXT_KEY);
      }
      localStorage.setItem(TONE_KEY, tone);
    } catch {
      /* storage unavailable — ignore */
    }
  }, [text, tone]);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const charCount = text.length;
  const selectedTone = tones.find((t) => t.value === tone) ?? tones[0];

  function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-picking the same file later
    if (!file) return;

    const name = file.name.toLowerCase();
    if (!name.endsWith(".txt") && !name.endsWith(".md")) {
      setNotice({
        kind: "error",
        text: "That file type won't work here — only plain text (.txt) or Markdown (.md) files can be added.",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      if (!content.trim()) {
        setNotice({
          kind: "error",
          text: `“${file.name}” looks empty, so nothing was added.`,
        });
        return;
      }
      setText((prev) =>
        prev.trim() ? `${prev.replace(/\s+$/, "")}\n\n${content}` : content,
      );
      setFileName(file.name);
      setRestored(false);
      setNotice({
        kind: "saved",
        text: `Added “${file.name}” to your draft below. Read it over — it's yours to edit.`,
      });
    };
    reader.onerror = () => {
      setNotice({
        kind: "error",
        text: `We couldn't read “${file.name}”. Try copying its text and pasting it in instead.`,
      });
    };
    reader.readAsText(file);
  }

  function clearFile() {
    setFileName(null);
    setNotice(null);
    fileInputRef.current?.focus();
  }

  function handleWrite() {
    if (!text.trim()) {
      setNotice({
        kind: "nudge",
        text: "A few lines first — even three honest sentences is enough to begin. Paste a note, a win, a hard week; it doesn't have to be tidy.",
      });
      document.getElementById("year-notes")?.focus();
      return;
    }
    setNotice({
      kind: "saved",
      text: "Your words are saved on this device — nothing is lost. The writing engine is the next step we're building; when it arrives, this draft and the tone you chose will be the first thing it reads.",
    });
  }

  return (
    <div>
      {/* Notes */}
      <div>
        <label
          htmlFor="year-notes"
          className="font-display text-lg font-medium tracking-tight"
        >
          Your year, in your own words
        </label>
        <p id="year-notes-help" className="mt-1.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
          Notes, journal scraps, screenshot descriptions, the message you
          never sent — if it mattered, it belongs here.
        </p>
        <textarea
          id="year-notes"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            if (notice?.kind === "nudge") setNotice(null);
          }}
          aria-describedby="year-notes-help year-count"
          rows={14}
          placeholder={
            "January started with… I didn't expect… The thing I'm still proud of is…\n\nPour it out as it comes — half-sentences, 2am notes, the win you never posted, the week you'd rather forget. Out of order is fine. Messy is fine. We'll find the story in it together."
          }
          className="mt-5 w-full resize-y rounded-3xl border border-zinc-200/90 bg-white/60 p-6 text-base leading-relaxed text-zinc-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] backdrop-blur transition placeholder:text-zinc-400 focus:border-amber-400/70 focus:outline-none sm:p-7 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-100 dark:shadow-none dark:placeholder:text-zinc-500 dark:focus:border-amber-400/50"
        />
      </div>

      {/* File + count row */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <input
          ref={fileInputRef}
          id="notes-file"
          type="file"
          accept=".txt,.md,text/plain,text/markdown"
          onChange={handleFile}
          className="sr-only"
          aria-label="Add a text or Markdown file to your notes"
        />
        <label
          htmlFor="notes-file"
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-zinc-300/70 px-4 py-2 text-sm font-medium text-zinc-600 transition hover:border-zinc-400 hover:text-zinc-900 dark:border-white/15 dark:text-zinc-300 dark:hover:border-white/30 dark:hover:text-white"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 16V4M6 10l6-6 6 6" />
            <path d="M4 20h16" />
          </svg>
          Add a .txt or .md file
        </label>

        {fileName && (
          <span className="inline-flex items-center gap-2 rounded-full bg-amber-500/10 px-3.5 py-1.5 text-sm text-amber-700 ring-1 ring-amber-500/25 dark:text-amber-300 dark:ring-amber-400/20">
            {fileName}
            <button
              type="button"
              onClick={clearFile}
              aria-label={`Remove ${fileName} from your notes`}
              className="inline-flex h-5 w-5 items-center justify-center rounded-full transition hover:bg-amber-500/20"
            >
              <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </span>
        )}

        <p
          id="year-count"
          className="ml-auto text-xs tracking-wide text-zinc-400 tabular-nums dark:text-zinc-500"
          aria-live="off"
        >
          {wordCount.toLocaleString()} {wordCount === 1 ? "word" : "words"} ·{" "}
          {charCount.toLocaleString()}{" "}
          {charCount === 1 ? "character" : "characters"}
        </p>
      </div>

      {/* Tone */}
      <fieldset className="mt-12">
        <legend className="font-display text-lg font-medium tracking-tight">
          How should it sound?
        </legend>
        <div
          role="radiogroup"
          aria-label="Story tone"
          className="mt-4 grid grid-cols-3 gap-1.5 rounded-full border border-zinc-200/90 bg-white/50 p-1.5 backdrop-blur dark:border-white/10 dark:bg-white/[0.03]"
        >
          {tones.map((option) => {
            const selected = tone === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setTone(option.value)}
                className={`rounded-full px-3 py-2.5 text-sm font-medium transition sm:text-base ${
                  selected
                    ? "bg-zinc-900 text-white shadow-[0_10px_24px_-10px_rgba(0,0,0,0.5)] dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[0_10px_24px_-10px_rgba(245,158,11,0.5)]"
                    : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400" aria-live="polite">
          {selectedTone.hint}
        </p>
      </fieldset>

      {/* Action */}
      <div className="mt-12 text-center">
        <button
          type="button"
          onClick={handleWrite}
          className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-zinc-900 px-9 py-4 text-base font-semibold text-white shadow-[0_18px_40px_-12px_rgba(0,0,0,0.45)] transition hover:-translate-y-0.5 hover:bg-zinc-700 sm:w-auto sm:min-w-72 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[0_18px_40px_-12px_rgba(245,158,11,0.45)] dark:hover:bg-amber-300"
        >
          Write My Story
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
        </button>
        <p className="mt-4 text-sm text-zinc-400 dark:text-zinc-500">
          Takes about 30–60 seconds
        </p>
        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-zinc-400 dark:text-zinc-500">
          Your draft autosaves on this device as you type
          {restored ? " — welcome back, we kept your words" : ""}. The writing
          engine arrives in the next step; until then, everything you pour in
          here stays safe.
        </p>
      </div>

      {/* Status */}
      <div aria-live="polite">
        {notice && (
          <div
            role={notice.kind === "error" ? "alert" : "status"}
            className={`animate-rise mt-9 rounded-3xl border p-6 text-center backdrop-blur sm:p-7 ${
              notice.kind === "error"
                ? "border-rose-300/60 bg-rose-50/70 dark:border-rose-400/20 dark:bg-rose-500/[0.06]"
                : "border-zinc-200/90 bg-white/60 dark:border-white/10 dark:bg-white/[0.03]"
            }`}
          >
            <p className="font-display text-base leading-relaxed font-medium text-pretty sm:text-lg">
              {notice.text}
            </p>
            {notice.kind === "saved" && (
              <p className="mt-2.5 text-sm text-zinc-500 dark:text-zinc-400">
                Tone saved: {selectedTone.label.toLowerCase()} ·{" "}
                {wordCount.toLocaleString()}{" "}
                {wordCount === 1 ? "word" : "words"} kept
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
