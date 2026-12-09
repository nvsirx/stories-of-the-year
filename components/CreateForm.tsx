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

type Phase = "input" | "writing" | "story" | "error";

type Section = { heading: string; body: string };

const KNOWN_HEADINGS = [
  "Title of the Year",
  "Opening",
  "Key Chapters",
  "Turning Points",
  "What I Learned",
  "Closing",
];

/**
 * Turn the streamed markdown into sections. Safe on partial text:
 * a heading that is still arriving (no body yet, or a half-typed heading
 * on the last line) is held back until it is recognisable.
 */
function parseSections(raw: string): Section[] {
  let text = raw.replace(/\r\n/g, "\n");

  // Hold back a trailing line that looks like a heading still being typed.
  const lastBreak = text.lastIndexOf("\n");
  const lastLine = lastBreak >= 0 ? text.slice(lastBreak + 1) : text;
  if (/^#{1,3}\s?[\w ]{0,24}$/.test(lastLine.trim()) && lastLine.trim().startsWith("#")) {
    const candidate = lastLine.replace(/^#{1,3}\s?/, "").trim();
    if (!KNOWN_HEADINGS.includes(candidate)) {
      text = lastBreak >= 0 ? text.slice(0, lastBreak) : "";
    }
  }

  const sections: Section[] = [];
  const parts = text.split(/^##\s+/m);
  for (const part of parts) {
    const trimmed = part.replace(/^\s+/, "");
    if (!trimmed) continue;
    const newlineAt = trimmed.indexOf("\n");
    if (newlineAt === -1) {
      // A complete heading with no body yet (or a lone line of prose).
      const maybeHeading = trimmed.trim();
      if (KNOWN_HEADINGS.includes(maybeHeading)) {
        sections.push({ heading: maybeHeading, body: "" });
      } else if (sections.length > 0) {
        const last = sections[sections.length - 1];
        last.body = last.body ? `${last.body}\n${trimmed}` : trimmed;
      } else {
        sections.push({ heading: "", body: trimmed });
      }
      continue;
    }
    const heading = trimmed.slice(0, newlineAt).trim();
    const body = trimmed.slice(newlineAt + 1).replace(/^\s+/, "");
    if (KNOWN_HEADINGS.includes(heading)) {
      sections.push({ heading, body });
    } else if (sections.length > 0) {
      const last = sections[sections.length - 1];
      const extra = body ? `${heading}\n${body}` : heading;
      last.body = last.body ? `${last.body}\n\n${extra}` : extra;
    } else {
      sections.push({ heading: "", body: trimmed });
    }
  }
  return sections;
}

function storyToPlainText(sections: Section[]): string {
  return sections
    .map((s) => {
      const body = s.body.trim();
      if (s.heading === "Title of the Year") return body;
      return s.heading ? `${s.heading}\n\n${body}` : body;
    })
    .filter(Boolean)
    .join("\n\n");
}

function Paragraphs({ body }: { body: string }) {
  const paras = body
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
  return (
    <>
      {paras.map((p, i) => (
        <p key={i} className={i > 0 ? "mt-4" : undefined}>
          {p}
        </p>
      ))}
    </>
  );
}

export default function CreateForm() {
  const [text, setText] = useState("");
  const [tone, setTone] = useState<Tone>("reflective");
  const [fileName, setFileName] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [restored, setRestored] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [phase, setPhase] = useState<Phase>("input");
  const [storyRaw, setStoryRaw] = useState("");
  const [errorText, setErrorText] = useState("");
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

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

  const sections = parseSections(storyRaw);
  const titleSection = sections.find((s) => s.heading === "Title of the Year");
  const storyTitle = titleSection?.body.trim().split("\n")[0]?.trim() ?? "";
  const bodySections = sections.filter((s) => s !== titleSection);
  const isWriting = phase === "writing";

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

  async function startGeneration() {
    if (!text.trim()) {
      setNotice({
        kind: "nudge",
        text: "A few lines first — even three honest sentences is enough to begin. Paste a note, a win, a hard week; it doesn't have to be tidy.",
      });
      document.getElementById("year-notes")?.focus();
      return;
    }
    setNotice(null);
    setCopied(false);
    setStoryRaw("");
    setPhase("writing");

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim(), tone }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        let message =
          "The writing engine couldn't be reached just now. Your words are saved — give it a moment and try again.";
        try {
          const data = (await res.json()) as { message?: string };
          if (data?.message) message = data.message;
        } catch {
          /* keep the plain fallback message */
        }
        setErrorText(message);
        setPhase("error");
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let received = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        received += decoder.decode(value, { stream: true });
        setStoryRaw(received);
      }
      received += decoder.decode();
      setStoryRaw(received);

      if (!received.trim()) {
        setErrorText(
          "The writing engine answered with silence this time. Your words are saved — please try again.",
        );
        setPhase("error");
        return;
      }
      setPhase("story");
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return;
      setErrorText(
        "Something interrupted the writing before it could finish. Your words are saved — please try again.",
      );
      setPhase("error");
    } finally {
      abortRef.current = null;
    }
  }

  async function copyStory() {
    const plain = storyToPlainText(sections);
    if (!plain) return;
    try {
      await navigator.clipboard.writeText(plain);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(false);
    }
  }

  function startOver() {
    abortRef.current?.abort();
    setStoryRaw("");
    setCopied(false);
    setPhase("input");
    document.getElementById("year-notes")?.focus();
  }

  /* ------------------------------ Story view ------------------------------ */
  if (phase === "writing" || phase === "story" || phase === "error") {
    return (
      <div>
        <div aria-live="polite" aria-busy={isWriting}>
          {isWriting && (
            <div className="mb-10 flex items-center justify-center gap-3 text-sm text-zinc-500 dark:text-zinc-400">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
              </span>
              <span className="tracking-wide">
                Writing your story — in a {selectedTone.label.toLowerCase()} voice, from your words alone
              </span>
            </div>
          )}

          {storyTitle && (
            <div className="animate-rise text-center">
              <p className="text-xs font-medium tracking-[0.22em] uppercase text-zinc-400 dark:text-zinc-500">
                Title of the Year
              </p>
              <h2 className="font-display mx-auto mt-4 max-w-2xl text-4xl leading-[1.1] font-medium tracking-tight text-balance sm:text-5xl">
                {storyTitle}
              </h2>
              <div
                className="mx-auto mt-8 h-px w-24 bg-gradient-to-r from-transparent via-amber-500/60 to-transparent"
                aria-hidden="true"
              />
            </div>
          )}

          <div className="mt-12 space-y-6">
            {bodySections.map((section, i) => (
              <section
                key={`${section.heading}-${i}`}
                className="animate-rise rounded-3xl border border-zinc-200/90 bg-white/60 p-7 backdrop-blur sm:p-9 dark:border-white/10 dark:bg-white/[0.03]"
                style={{ animationDelay: `${Math.min(i * 90, 360)}ms` }}
              >
                {section.heading && (
                  <h3 className="text-xs font-semibold tracking-[0.22em] uppercase text-amber-700 dark:text-amber-400">
                    {section.heading}
                  </h3>
                )}
                <div
                  className={`leading-[1.85] text-pretty text-zinc-700 dark:text-zinc-200 ${section.heading ? "mt-4 text-base sm:text-lg" : "text-base sm:text-lg"}`}
                >
                  {section.body.trim() ? (
                    <Paragraphs body={section.body} />
                  ) : (
                    <p className="text-zinc-400 italic dark:text-zinc-500">…</p>
                  )}
                </div>
              </section>
            ))}
          </div>

          {phase === "error" && (
            <div
              role="alert"
              className="animate-rise rounded-3xl border border-rose-300/60 bg-rose-50/70 p-7 text-center backdrop-blur sm:p-9 dark:border-rose-400/20 dark:bg-rose-500/[0.06]"
            >
              <p className="font-display text-lg leading-relaxed font-medium text-pretty sm:text-xl">
                {errorText}
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startGeneration}
                  className="inline-flex items-center justify-center rounded-full bg-zinc-900 px-7 py-3 text-sm font-semibold text-white transition hover:bg-zinc-700 dark:bg-amber-400 dark:text-zinc-950 dark:hover:bg-amber-300"
                >
                  Try again
                </button>
                <button
                  type="button"
                  onClick={startOver}
                  className="inline-flex items-center justify-center rounded-full border border-zinc-300/80 px-7 py-3 text-sm font-medium text-zinc-600 transition hover:border-zinc-400 hover:text-zinc-900 dark:border-white/15 dark:text-zinc-300 dark:hover:border-white/30 dark:hover:text-white"
                >
                  Back to your words
                </button>
              </div>
            </div>
          )}
        </div>

        {phase === "story" && (
          <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={copyStory}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-zinc-900 px-8 py-3.5 text-sm font-semibold text-white shadow-[0_18px_40px_-12px_rgba(0,0,0,0.45)] transition hover:-translate-y-0.5 hover:bg-zinc-700 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[0_18px_40px_-12px_rgba(245,158,11,0.45)] dark:hover:bg-amber-300"
            >
              {copied ? "Copied — it's yours" : "Copy story"}
            </button>
            <button
              type="button"
              onClick={startGeneration}
              className="inline-flex items-center justify-center rounded-full border border-zinc-300/80 px-8 py-3.5 text-sm font-medium text-zinc-600 transition hover:border-zinc-400 hover:text-zinc-900 dark:border-white/15 dark:text-zinc-300 dark:hover:border-white/30 dark:hover:text-white"
            >
              Generate again
            </button>
            <button
              type="button"
              onClick={startOver}
              className="inline-flex items-center justify-center rounded-full px-6 py-3.5 text-sm font-medium text-zinc-500 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            >
              Start over
            </button>
          </div>
        )}

        {isWriting && (
          <p className="mt-10 text-center text-sm text-zinc-400 dark:text-zinc-500">
            Stay on this page — the words arrive as they are written.
          </p>
        )}
      </div>
    );
  }

  /* ------------------------------ Input view ------------------------------ */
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
          onClick={startGeneration}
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
          {restored ? " — welcome back, we kept your words" : ""}. When you
          press the button, your words are sent to the writing engine and
          returned as a story; nothing of yours is kept on our side.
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
          </div>
        )}
      </div>
    </div>
  );
}
