"use client";

import { useEffect, useRef, useState } from "react";

const TEXT_KEY = "soty-draft-text";
const TONE_KEY = "soty-draft-tone";

const MAX_CHARS = 20_000;
const NEAR_LIMIT_CHARS = 18_000;

const SAMPLE_TEXT = `January started rough. I lost the contract I'd been counting on and spent two weeks pretending I wasn't panicking. Mum kept saying “something better is coming” and I didn't believe her.

In March I started walking every morning because I couldn't afford the gym anymore. Somewhere around week three the walks turned into thinking time. That's when I wrote down the idea I'd been avoiding for a year.

April: I finally started it. Tiny, embarrassing version. First attempt flopped in nine days. I almost deleted everything.

May was quiet. I fixed one small thing at a time. A stranger on the internet left a comment saying “this helped me” and honestly that one comment carried me for a month.

July — first paying customer. £20. I stared at the notification for ten minutes. Took a screenshot. It's still in my camera roll.

September nearly broke it. Everything broke at once, I worked 16 days straight, and I learned the hard way that rest is not a reward, it's maintenance.

October: I taught a small workshop. My hands were shaking for the first five minutes. By the end, three people asked when the next one was.

November I said no to two big opportunities that didn't fit. Old me would have said yes to everything. That felt like growth, even though it was scary.

December: it's not perfect, it's not finished, but it's mine and it's working. I ended the year owing less, sleeping better, and proud of something I built from a bad January.`;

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

function slugifyTitle(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return slug || "stories-of-the-year";
}

async function copyTextToClipboard(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
    throw new Error("Clipboard API unavailable");
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/** Render the light inline markdown the model is allowed: **bold** and *italic*. */
function renderInline(text: string, keyPrefix: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((part, i) => {
    if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong
          key={`${keyPrefix}-${i}`}
          className="font-semibold text-zinc-900 dark:text-white"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
      return <em key={`${keyPrefix}-${i}`}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

function Paragraphs({
  body,
  caret = false,
  dropCap = false,
}: {
  body: string;
  caret?: boolean;
  dropCap?: boolean;
}) {
  const paras = body
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
  return (
    <>
      {paras.map((p, i) => (
        <p
          key={i}
          className={[
            i > 0 ? "mt-5" : "",
            dropCap && i === 0
              ? "first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-[3.3rem] first-letter:leading-[0.85] first-letter:font-medium first-letter:text-amber-600 dark:first-letter:text-amber-400"
              : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {renderInline(p, `p${i}`)}
          {caret && i === paras.length - 1 && (
            <span className="story-caret" aria-hidden="true" />
          )}
        </p>
      ))}
    </>
  );
}

/* Small stroke icons, in the same hand as the rest of the site. */
function Icon({ d, size = 15 }: { d: string[]; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {d.map((path, i) => (
        <path key={i} d={path} />
      ))}
    </svg>
  );
}

const ICON_SPARKLE = [
  "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z",
  "M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z",
];
const ICON_COPY = [
  "M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1Z",
  "M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1",
];
const ICON_SHARE = [
  "M12 3v12",
  "M7.5 6.5 12 2l4.5 4.5",
  "M5 12v8a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 20v-8",
];
const ICON_DOWNLOAD = [
  "M12 4v11",
  "M6.5 11 12 16.5 17.5 11",
  "M4 20h16",
];
const ICON_REGENERATE = [
  "M20 12a8 8 0 1 1-2.34-5.66",
  "M20 3v4h-4",
];

const primaryBtn =
  "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-zinc-900 px-8 py-3.5 text-sm font-semibold text-white shadow-[0_18px_40px_-12px_rgba(0,0,0,0.45)] transition duration-300 hover:-translate-y-0.5 hover:bg-zinc-700 hover:shadow-[0_24px_48px_-12px_rgba(0,0,0,0.5)] active:translate-y-0 active:scale-[0.98] dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[0_18px_40px_-12px_rgba(245,158,11,0.45)] dark:hover:bg-amber-300 dark:hover:shadow-[0_24px_48px_-12px_rgba(245,158,11,0.55)]";
const secondaryBtn =
  "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-zinc-300/80 px-7 py-3.5 text-sm font-medium text-zinc-600 transition duration-300 hover:border-zinc-400 hover:text-zinc-900 active:scale-[0.98] dark:border-white/15 dark:text-zinc-300 dark:hover:border-white/30 dark:hover:text-white";
const ghostBtn =
  "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-medium text-zinc-500 transition duration-300 hover:text-zinc-900 active:scale-[0.98] dark:text-zinc-400 dark:hover:text-white";

export default function CreateForm() {
  const [text, setText] = useState("");
  const [tone, setTone] = useState<Tone>("reflective");
  const [fileName, setFileName] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [restored, setRestored] = useState(false);
  const [sampleConfirm, setSampleConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [phase, setPhase] = useState<Phase>("input");
  const [storyRaw, setStoryRaw] = useState("");
  const [errorText, setErrorText] = useState("");
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState("");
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
  const overLimit = charCount > MAX_CHARS;
  const nearLimit = !overLimit && charCount > NEAR_LIMIT_CHARS;
  const selectedTone = tones.find((t) => t.value === tone) ?? tones[0];

  const sections = parseSections(storyRaw);
  const titleSection = sections.find((s) => s.heading === "Title of the Year");
  const storyTitle = titleSection?.body.trim().split("\n")[0]?.trim() ?? "";
  const bodySections = sections.filter((s) => s !== titleSection);
  const isWriting = phase === "writing";

  // Calm status line, driven by what has actually arrived — never a timer.
  const arrivedBodySections = bodySections.filter((s) => s.body.trim().length > 0).length;
  const writingPhrase = !storyRaw.trim()
    ? "Reading your year…"
    : arrivedBodySections === 0
      ? "Finding the thread…"
      : arrivedBodySections < 3
        ? "Writing your story…"
        : "Bringing it home…";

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
      setSampleConfirm(false);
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

  function applySample() {
    setText(SAMPLE_TEXT);
    setFileName(null);
    setSampleConfirm(false);
    setRestored(false);
    setNotice({
      kind: "saved",
      text: "Sample loaded — read it over, make it yours, or press Write My Story and watch it be told.",
    });
  }

  function trySample() {
    // Never silently destroy the visitor's own words: if the box holds
    // their text (and it isn't already the sample), ask first, inline.
    if (!text.trim() || text === SAMPLE_TEXT) {
      applySample();
    } else {
      setSampleConfirm(true);
    }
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
    if (overLimit) {
      setNotice({
        kind: "nudge",
        text: `That's a little more than one story can hold — the limit is ${MAX_CHARS.toLocaleString()} characters. Trim about ${(charCount - MAX_CHARS).toLocaleString()} and the story can be written.`,
      });
      document.getElementById("year-notes")?.focus();
      return;
    }
    setNotice(null);
    setSampleConfirm(false);
    setCopied(false);
    setShareNote("");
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
      // Offline, DNS, a dropped connection — same calm card, never raw errors.
      setErrorText(
        "Something interrupted the writing before it could finish. Your words are saved — check your connection, give it a moment, and try again.",
      );
      setPhase("error");
    } finally {
      abortRef.current = null;
    }
  }

  async function copyStory() {
    const plain = storyToPlainText(sections);
    if (!plain) return;
    const ok = await copyTextToClipboard(plain);
    if (ok) {
      setCopied(true);
      setShareNote("");
      window.setTimeout(() => setCopied(false), 2600);
    } else {
      setShareNote(
        "Copying didn't work in this browser — you can still download the story as a text file below.",
      );
    }
  }

  async function shareStory() {
    const plain = storyToPlainText(sections);
    if (!plain) return;
    const siteUrl = `${window.location.origin}/`;
    const firstBody = bodySections.find((s) => s.body.trim())?.body.trim() ?? "";
    const excerpt =
      firstBody.length > 260 ? `${firstBody.slice(0, 260).trimEnd()}…` : firstBody;
    const shareTitle = storyTitle || "My Story of the Year";

    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({
          title: shareTitle,
          text: excerpt ? `${shareTitle}\n\n${excerpt}` : shareTitle,
          url: siteUrl,
        });
        return;
      } catch (error) {
        if ((error as Error)?.name === "AbortError") return; // they closed the sheet — fine
        /* fall through to the copy fallback */
      }
    }
    const ok = await copyTextToClipboard(
      `${shareTitle} — written with Stories of the Year\n${siteUrl}`,
    );
    setShareNote(
      ok
        ? "Sharing isn't built into this browser, so we copied the link for you instead."
        : "Sharing isn't available in this browser — the address bar link will take anyone to the start of the story.",
    );
  }

  function downloadStory() {
    const plain = storyToPlainText(sections);
    if (!plain) return;
    const blob = new Blob([plain], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slugifyTitle(storyTitle)}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    setShareNote("Saved as a text file — yours to keep, forever.");
  }

  function startOver() {
    abortRef.current?.abort();
    setStoryRaw("");
    setCopied(false);
    setShareNote("");
    setPhase("input");
    document.getElementById("year-notes")?.focus();
  }

  /* ------------------------------ Story view ------------------------------ */
  if (phase === "writing" || phase === "story" || phase === "error") {
    return (
      <div>
        <div aria-live="polite" aria-busy={isWriting}>
          {isWriting && (
            <div className="mb-12 text-center">
              <div className="flex items-center justify-center gap-3 text-sm text-zinc-500 dark:text-zinc-400">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
                </span>
                <span
                  key={writingPhrase}
                  className="animate-phrase font-medium tracking-wide text-zinc-600 dark:text-zinc-300"
                >
                  {writingPhrase}
                </span>
              </div>
              <p className="mt-2.5 text-xs tracking-wide text-zinc-400 dark:text-zinc-500">
                In a {selectedTone.label.toLowerCase()} voice, from your words alone — stay on this page while it writes.
              </p>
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
            {bodySections.map((section, i) => {
              const isCurrent = isWriting && i === bodySections.length - 1;
              return (
                <section
                  key={`${section.heading}-${i}`}
                  className={`animate-rise rounded-3xl border p-6 backdrop-blur transition-colors duration-700 sm:p-9 ${
                    isCurrent
                      ? "border-amber-400/40 bg-white/70 dark:border-amber-400/25 dark:bg-white/[0.04]"
                      : "border-zinc-200/90 bg-white/60 dark:border-white/10 dark:bg-white/[0.03]"
                  }`}
                  style={{ animationDelay: `${Math.min(i * 90, 360)}ms` }}
                >
                  {section.heading && (
                    <div className="flex items-baseline gap-3.5">
                      <span
                        className="font-display text-sm font-medium text-amber-600 tabular-nums dark:text-amber-400"
                        aria-hidden="true"
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <h3 className="text-xs font-semibold tracking-[0.22em] uppercase text-amber-700 dark:text-amber-400">
                        {section.heading}
                      </h3>
                      <span
                        className="h-px flex-1 self-center bg-gradient-to-r from-amber-500/40 via-amber-500/15 to-transparent"
                        aria-hidden="true"
                      />
                    </div>
                  )}
                  <div
                    className={`max-w-[65ch] leading-[1.85] text-pretty text-zinc-700 dark:text-zinc-200 ${section.heading ? "mt-5 text-base sm:text-lg" : "text-base sm:text-lg"}`}
                  >
                    {section.body.trim() ? (
                      <Paragraphs
                        body={section.body}
                        caret={isCurrent}
                        dropCap={section.heading === "Opening"}
                      />
                    ) : (
                      <p className="text-zinc-400 italic dark:text-zinc-500">
                        …
                        <span className="story-caret" aria-hidden="true" />
                      </p>
                    )}
                  </div>
                </section>
              );
            })}
          </div>

          {phase === "error" && (
            <div
              role="alert"
              className="animate-rise rounded-3xl border border-rose-300/60 bg-rose-50/70 p-7 text-center backdrop-blur sm:p-9 dark:border-rose-400/20 dark:bg-rose-500/[0.06]"
            >
              <p className="font-display mx-auto max-w-lg text-lg leading-relaxed font-medium text-pretty sm:text-xl">
                {errorText}
              </p>
              <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                <button type="button" onClick={startGeneration} className={primaryBtn}>
                  Try again
                </button>
                <button type="button" onClick={startOver} className={secondaryBtn}>
                  Back to your words
                </button>
              </div>
            </div>
          )}
        </div>

        {phase === "story" && (
          <>
            <div className="fixed inset-x-6 bottom-3 z-20 mt-12 rounded-[1.75rem] border border-zinc-200/90 bg-[#faf7f2]/85 p-3 shadow-[0_20px_45px_-20px_rgba(0,0,0,0.35)] backdrop-blur-md sm:static sm:border-transparent sm:bg-transparent sm:p-0 sm:shadow-none dark:border-white/10 dark:bg-[#161310]/85 dark:sm:border-transparent dark:sm:bg-transparent">
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={copyStory}
                  className={`${primaryBtn} max-sm:w-full`}
                >
                  <Icon d={ICON_COPY} size={16} />
                  {copied ? "Copied ✓ — it's yours" : "Copy full story"}
                </button>
                <button type="button" onClick={shareStory} className={secondaryBtn}>
                  <Icon d={ICON_SHARE} size={16} />
                  Share
                </button>
                <button type="button" onClick={downloadStory} className={secondaryBtn}>
                  <Icon d={ICON_DOWNLOAD} size={16} />
                  Download as text
                </button>
                <button type="button" onClick={startGeneration} className={secondaryBtn}>
                  <Icon d={ICON_REGENERATE} size={16} />
                  Generate again
                </button>
                <button type="button" onClick={startOver} className={ghostBtn}>
                  Start over
                </button>
              </div>
            </div>
            <div aria-live="polite">
              {shareNote && (
                <p className="animate-phrase mt-4 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  {shareNote}
                </p>
              )}
            </div>
            <p className="mt-8 text-center text-xs tracking-wide text-zinc-400 dark:text-zinc-500">
              Written from your words alone — nothing added, nothing kept on our side.
            </p>
            {/* Spacer so the floating mobile action bar never covers the closing line */}
            <div className="h-72 sm:hidden" aria-hidden="true" />
          </>
        )}
      </div>
    );
  }

  /* ------------------------------ Input view ------------------------------ */
  return (
    <div>
      {/* Notes */}
      <div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <label
              htmlFor="year-notes"
              className="font-display text-lg font-medium tracking-tight"
            >
              Your year, in your own words
            </label>
            <p id="year-notes-help" className="mt-1.5 max-w-md text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
              Notes, journal scraps, screenshot descriptions, the message you
              never sent — if it mattered, it belongs here.
            </p>
          </div>
          <button
            type="button"
            onClick={trySample}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 self-start rounded-full border border-amber-500/35 px-4 py-2 text-sm font-medium text-amber-700 transition duration-300 hover:border-amber-500/60 hover:bg-amber-500/8 active:scale-[0.98] sm:self-auto dark:border-amber-400/25 dark:text-amber-300 dark:hover:border-amber-400/50 dark:hover:bg-amber-400/10"
          >
            <Icon d={ICON_SPARKLE} size={15} />
            Try with sample story
          </button>
        </div>

        {sampleConfirm && (
          <div className="animate-rise mt-5 rounded-3xl border border-amber-500/30 bg-amber-500/[0.06] p-5 backdrop-blur sm:p-6 dark:border-amber-400/20 dark:bg-amber-400/[0.05]">
            <p className="font-display text-base leading-relaxed font-medium text-pretty">
              Your own words are in the box. Replace them with the sample?
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
              The sample is a made-up messy year — good for seeing how the
              writing feels. Your draft would be replaced, so only say yes if
              you&rsquo;ve kept it elsewhere.
            </p>
            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={applySample}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-zinc-900 px-6 py-2.5 text-sm font-semibold text-white transition duration-300 hover:bg-zinc-700 active:scale-[0.98] dark:bg-amber-400 dark:text-zinc-950 dark:hover:bg-amber-300"
              >
                Replace with sample
              </button>
              <button
                type="button"
                onClick={() => setSampleConfirm(false)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-zinc-300/80 px-6 py-2.5 text-sm font-medium text-zinc-600 transition duration-300 hover:border-zinc-400 hover:text-zinc-900 active:scale-[0.98] dark:border-white/15 dark:text-zinc-300 dark:hover:border-white/30 dark:hover:text-white"
              >
                Keep mine
              </button>
            </div>
          </div>
        )}

        <textarea
          id="year-notes"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            if (notice?.kind === "nudge") setNotice(null);
          }}
          aria-describedby="year-notes-help year-count"
          rows={13}
          placeholder={
            "January started with… I didn't expect… The thing I'm still proud of is…\n\nPour it out as it comes — half-sentences, 2am notes, the win you never posted, the week you'd rather forget. Out of order is fine. Messy is fine. We'll find the story in it together."
          }
          className="mt-5 min-h-[20rem] w-full resize-y rounded-3xl border border-zinc-200/90 bg-white/60 p-6 text-base leading-relaxed text-zinc-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] backdrop-blur transition duration-300 placeholder:text-zinc-400 focus:border-amber-400/70 focus:shadow-[0_0_0_5px_rgba(245,158,11,0.10)] focus:outline-none sm:p-7 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-100 dark:shadow-none dark:placeholder:text-zinc-500 dark:focus:border-amber-400/50 dark:focus:shadow-[0_0_0_5px_rgba(245,158,11,0.08)]"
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
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-zinc-300/70 px-4 py-2 text-sm font-medium text-zinc-600 transition duration-300 hover:border-zinc-400 hover:text-zinc-900 active:scale-[0.98] dark:border-white/15 dark:text-zinc-300 dark:hover:border-white/30 dark:hover:text-white"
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
          <span className="inline-flex min-h-[36px] items-center gap-2 rounded-full bg-amber-500/10 px-3.5 py-1.5 text-sm text-amber-700 ring-1 ring-amber-500/25 dark:text-amber-300 dark:ring-amber-400/20">
            {fileName}
            <button
              type="button"
              onClick={clearFile}
              aria-label={`Remove ${fileName} from your notes`}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full transition hover:bg-amber-500/20"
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

      {/* Length guidance — calm, appears only when it matters */}
      <div aria-live="polite">
        {overLimit && (
          <p className="animate-phrase mt-3 text-right text-xs leading-relaxed text-rose-600 dark:text-rose-300">
            That&rsquo;s more than one story can hold — the limit is{" "}
            {MAX_CHARS.toLocaleString()} characters, so trim about{" "}
            {(charCount - MAX_CHARS).toLocaleString()} and you&rsquo;re ready.
          </p>
        )}
        {nearLimit && (
          <p className="animate-phrase mt-3 text-right text-xs leading-relaxed text-amber-700 dark:text-amber-400/90">
            A rich year — you&rsquo;re nearing the {MAX_CHARS.toLocaleString()}
            -character limit for one story.
          </p>
        )}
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
                className={`min-h-[44px] rounded-full px-2 py-3 text-[13px] font-medium transition-all duration-300 active:scale-[0.97] sm:px-3 sm:text-base ${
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
          className="inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-full bg-zinc-900 px-9 py-4 text-base font-semibold text-white shadow-[0_18px_40px_-12px_rgba(0,0,0,0.45)] transition duration-300 hover:-translate-y-0.5 hover:bg-zinc-700 hover:shadow-[0_26px_50px_-12px_rgba(0,0,0,0.5)] active:translate-y-0 active:scale-[0.98] sm:w-auto sm:min-w-72 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[0_18px_40px_-12px_rgba(245,158,11,0.45)] dark:hover:bg-amber-300 dark:hover:shadow-[0_26px_50px_-12px_rgba(245,158,11,0.55)]"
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
