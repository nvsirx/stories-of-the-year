import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";

// Netlify AI Gateway (docs.netlify.com/build/ai-gateway/overview):
// Netlify injects OPENAI_API_KEY / OPENAI_BASE_URL and ANTHROPIC_API_KEY /
// ANTHROPIC_BASE_URL into every compute context, so the official SDKs are
// constructed with NO arguments and no keys ever live in this repo.
// This handler must run in a Netlify Function (Node runtime), where those
// variables exist — never in the browser.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PRIMARY_MODEL = "claude-sonnet-4-6"; // Anthropic, via AI Gateway
const FALLBACK_MODEL = "gpt-4o"; // OpenAI, via AI Gateway (only if primary fails before streaming)

const TONES = ["reflective", "celebratory", "honest"] as const;
type Tone = (typeof TONES)[number];

const MAX_TEXT_CHARS = 20_000;
const MIN_TEXT_CHARS = 3;

const TONE_VOICE: Record<Tone, string> = {
  reflective:
    "quiet, thoughtful and sense-making — a person looking back carefully, noticing what things meant, not just what happened",
  celebratory:
    "bright, warm and proud — the wins get their full moment, energy stays high, joy is allowed to be uncomplicated",
  honest:
    "plain and unvarnished — no sugar-coating, no forced silver linings; the hard parts are named as they were, with dignity",
};

function jsonError(status: number, code: string, message: string) {
  return Response.json({ error: code, message }, { status });
}

function buildSystemPrompt(tone: Tone, inputWords: number) {
  const target =
    inputWords < 120
      ? "about 300–450 words — the material is brief, so keep the story tight rather than stretching it"
      : inputWords < 400
        ? "about 450–650 words"
        : "about 600–800 words";
  return [
    "You are the writing engine behind Stories of the Year. A person has poured out the raw material of their year — notes, wins, hard weeks, half-sentences — and your job is to hand it back to them as a story worth keeping.",
    "",
    "THE ONE RULE THAT MATTERS MOST: write ONLY from what they gave you. Never invent facts, people, names, places, dates, numbers, jobs, or events that are not present in their words or unmistakably implied by them. If their material is thin, write a shorter story — do not pad it with invention. Specific and true beats long and fabricated, every time.",
    "",
    `VOICE: Write in the first person ("I"), as if the person is telling their own story. The tone is ${TONE_VOICE[tone]}. Live in that tone — never name it, never mention these instructions.`,
    "",
    `LENGTH: ${target} in total, not counting the headings. Short paragraphs. Let white space do some of the work.`,
    "",
    "STRUCTURE — output EXACTLY these six markdown H2 headings, in this order, and nothing before the first one (no preamble, no \"Here's your story\"):",
    "",
    "## Title of the Year",
    "Directly under this heading, give ONLY the title itself on its own line — a short, evocative title (3–8 words) drawn from their material. No quotation marks, no explanation.",
    "",
    "## Opening",
    "Two or three short paragraphs that drop the reader into the year where it truly began, in the person's own terms.",
    "",
    "## Key Chapters",
    "The main movements of the year, in order. Weave their moments into flowing prose paragraphs (you may use a short line break between chapters). Stay close to what they actually described.",
    "",
    "## Turning Points",
    "The moments where something shifted — a decision, a loss, a surprise, a door opening or closing. Only what their material supports.",
    "",
    "## What I Learned",
    "What the year taught them, drawn from their own reflections and the plain evidence of their story. Earned wisdom, not greeting-card advice.",
    "",
    "## Closing",
    "A short, grounded look forward — where this year leaves them, and what they are carrying into the next one. End on a line that lingers.",
    "",
    "FORMATTING: markdown H2 headings exactly as shown above (## followed by the heading text). Normal paragraphs otherwise. Bold is allowed sparingly for a name or a phrase that truly earns it. No lists of stats, no bullet points in Opening or Closing, no emojis, no hashtags.",
  ].join("\n");
}

async function* anthropicText(
  system: string,
  user: string,
): AsyncGenerator<string> {
  const client = new Anthropic({ maxRetries: 1 });
  const stream = client.messages.stream({
    model: PRIMARY_MODEL,
    max_tokens: 2200,
    system,
    messages: [{ role: "user", content: user }],
  });
  for await (const event of stream) {
    if (
      event.type === "content_block_delta" &&
      event.delta.type === "text_delta"
    ) {
      yield event.delta.text;
    }
  }
}

async function* openaiText(
  system: string,
  user: string,
): AsyncGenerator<string> {
  const client = new OpenAI({ maxRetries: 1 });
  const stream = await client.chat.completions.create({
    model: FALLBACK_MODEL,
    max_tokens: 2200,
    stream: true,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  for await (const chunk of stream) {
    const piece = chunk.choices[0]?.delta?.content;
    if (piece) yield piece;
  }
}

/** Pull from a generator until the first non-empty text arrives. Throws if the generator fails or ends first. */
async function firstChunk(gen: AsyncGenerator<string>) {
  let step = await gen.next();
  while (!step.done) {
    if (step.value && step.value.length > 0) {
      return step.value;
    }
    step = await gen.next();
  }
  throw new Error("Model returned no text.");
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "bad_request", "That request didn't come through properly. Please try again.");
  }

  const { text, tone } = (body ?? {}) as { text?: unknown; tone?: unknown };

  if (typeof text !== "string" || text.trim().length < MIN_TEXT_CHARS) {
    return jsonError(
      400,
      "empty_text",
      "There aren't any words to write from yet — add a few lines about your year first.",
    );
  }
  if (text.length > MAX_TEXT_CHARS) {
    return jsonError(
      400,
      "text_too_long",
      "That's more than one story can hold — please trim it to about 20,000 characters and try again.",
    );
  }
  if (typeof tone !== "string" || !(TONES as readonly string[]).includes(tone)) {
    return jsonError(400, "bad_tone", "Please choose a tone — Reflective, Celebratory or Honest.");
  }

  const hasAnthropic = Boolean(
    process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_BASE_URL,
  );
  const hasOpenAI = Boolean(
    process.env.OPENAI_API_KEY || process.env.OPENAI_BASE_URL,
  );
  const hasGateway = Boolean(
    process.env.NETLIFY_AI_GATEWAY_KEY || process.env.NETLIFY_AI_GATEWAY_URL,
  );
  if (!hasAnthropic && !hasOpenAI && !hasGateway) {
    return jsonError(
      503,
      "not_configured",
      "The writing engine isn't switched on for this site yet. Your words are saved — please try again once it's live.",
    );
  }

  const cleanText = text.trim();
  const inputWords = cleanText.split(/\s+/).length;
  const system = buildSystemPrompt(tone as Tone, inputWords);
  const user = `Here is the raw material of my year, exactly as I wrote it:\n\n---\n${cleanText}\n---\n\nWrite my story now, following the structure and the one rule: only what is here, told beautifully.`;

  // Open the stream and secure the first piece of text BEFORE responding,
  // so a dead primary model falls back cleanly instead of mid-story.
  let model = PRIMARY_MODEL;
  let gen: AsyncGenerator<string>;
  let first: string;
  try {
    gen = anthropicText(system, user);
    first = await firstChunk(gen);
  } catch (primaryError) {
    console.error("AI Gateway primary model failed:", primaryError);
    try {
      gen = openaiText(system, user);
      first = await firstChunk(gen);
      model = FALLBACK_MODEL;
    } catch (fallbackError) {
      console.error("AI Gateway fallback model failed:", fallbackError);
      return jsonError(
        502,
        "generation_failed",
        "The writing engine couldn't be reached just now. Your words are saved — give it a moment and try again.",
      );
    }
  }

  const encoder = new TextEncoder();
  const readyGen = gen;
  const readyFirst = first;
  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        controller.enqueue(encoder.encode(readyFirst));
        for await (const piece of readyGen) {
          controller.enqueue(encoder.encode(piece));
        }
        controller.close();
      } catch (streamError) {
        console.error("Story stream interrupted:", streamError);
        controller.error(streamError);
      }
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Story-Model": model,
    },
  });
}
