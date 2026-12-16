import OpenAI from "openai";
import type { Language } from "./invitation";

// Writing help through Nebius Token Factory: invitation messages, reminders, thank-you notes and change notices.
// The model only writes words. It never sees guest names, emails or numbers, only the event title and the host's notes.

export const writerKinds = ["invite", "reminder", "thanks", "update"] as const;
export type WriterKind = (typeof writerKinds)[number];
export const writerTones = ["warm", "formal", "short", "playful"] as const;
export type WriterTone = (typeof writerTones)[number];
export const defaultWriterModel = "Qwen/Qwen3-235B-A22B-Instruct-2507";

export type WriterRequest = { kind: WriterKind; tone: WriterTone; language: Language; title: string; notes: string; channel: "email" | "whatsapp" | "links" };
export type WriterResult = { message: string; subject: string; model: string; latencyMs: number; promptTokens: number | null; completionTokens: number | null };

const purpose: Record<WriterKind, string> = {
  invite: "an invitation message that goes with each guest's personal invitation link",
  reminder: "a gentle reminder to guests who were invited but have not replied yet, asking them to reply through their link",
  thanks: "a thank-you message after the event, for guests who came",
  update: "a short notice that something about the event changed, as described in the host's notes, pointing guests to their link for the latest details",
};
const tones: Record<WriterTone, string> = {
  warm: "warm and personal", formal: "formal and elegant", short: "very short, two lines at most before the link", playful: "light and cheerful, at most one emoji",
};

const instructions = `You write short messages that hosts send to their guests with Dawat, an invitation app.
Rules:
- Write only the message body. No placeholders other than the ones below, no hashtags, no sign-off with a made-up name.
- Put {first_name} in the greeting so each guest sees their own name. Never write a real name in its place.
- Put {link} exactly once, on its own line, where the guest opens their invitation or replies.
- Use only facts from the title and the host's notes. Never invent a date, time, venue, dress code or name.
- Arabic: natural Saudi white dialect, warm and respectful, and address the guest in the plural (أنتم) so it suits everyone.
- English: natural, plain and kind.
- At most 60 words, unless the host's notes ask for more detail.
- subject: a short email subject line in the same language, under 60 characters, with no placeholders.`;

const schema = {
  type: "object",
  additionalProperties: false,
  properties: { message: { type: "string" }, subject: { type: "string" } },
  required: ["message", "subject"],
};

export function writerAvailable() {
  return !!process.env.NEBIUS_API_KEY;
}

export async function writeMessage(request: WriterRequest, signal?: AbortSignal): Promise<WriterResult> {
  const baseURL = (process.env.NEBIUS_BASE_URL || "https://api.tokenfactory.nebius.com/v1").replace(/\/+$/, "");
  if (!/^https:\/\/api\.tokenfactory(?:\.[a-z0-9-]+)?\.nebius\.com\/v1$/.test(baseURL)) throw Error("Invalid Nebius endpoint");
  // Try the chosen model, then the designer's model, then a small model every account has.
  const models = [...new Set([process.env.NEBIUS_WRITER_MODEL, defaultWriterModel, process.env.NEBIUS_MODEL_ID, "Qwen/Qwen3-30B-A3B-Instruct-2507"].filter((m): m is string => !!m))];
  const client = new OpenAI({ apiKey: process.env.NEBIUS_API_KEY, baseURL, timeout: 25000, maxRetries: 0 });
  const prompt = JSON.stringify({
    write: purpose[request.kind],
    tone: tones[request.tone],
    language: request.language === "ar" ? "Arabic (Saudi white dialect)" : "English",
    sentBy: request.channel === "email" ? "email" : "WhatsApp or a text message",
    eventTitle: request.title,
    hostNotes: request.notes || "none",
  });
  const ask = (name: string, structured: boolean) => client.chat.completions.create({
    model: name,
    messages: [
      { role: "system", content: instructions + (structured ? "" : "\nReply with JSON only, like {\"message\": \"...\", \"subject\": \"...\"}.") },
      { role: "user", content: prompt },
    ],
    temperature: 0.6,
    max_tokens: 500,
    ...(structured ? { response_format: { type: "json_schema" as const, json_schema: { name: "message", strict: true, schema } } } : {}),
  }, { signal });
  const start = performance.now();
  let result: Awaited<ReturnType<typeof ask>> | null = null;
  let model = models[0];
  const problems: string[] = [];
  for (const name of models) {
    for (const structured of [true, false]) {
      try { result = await ask(name, structured); model = name; break; }
      catch (error) {
        const status = error && typeof error === "object" && "status" in error ? Number(error.status) : 0;
        problems.push(name + (structured ? " json" : " text") + " " + (status || (error instanceof Error ? error.message : "error")));
        if (status === 401 || status === 429 || signal?.aborted) throw Object.assign(Error("provider_" + status), { problems });
        // A bad request may mean the model can't do structured output, so try plain text. Anything else, such as no access to a model (403), moves to the next model.
        if (status !== 400 && status !== 422) break;
      }
    }
    if (result) break;
  }
  if (!result) throw Object.assign(Error("no_model"), { problems });
  const latencyMs = Math.max(1, Math.round(performance.now() - start));
  const raw = (result.choices?.[0]?.message?.content ?? "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
  // Read the JSON even if the model wrapped it in a code block, and accept plain text as the message.
  const block = raw.replace(/^```(?:json)?\s*|\s*```$/g, "");
  let parsed: { message?: unknown; subject?: unknown };
  try { parsed = JSON.parse(block.slice(block.indexOf("{"), block.lastIndexOf("}") + 1)); }
  catch { parsed = { message: block, subject: "" }; }
  let message = typeof parsed.message === "string" ? parsed.message : "";
  // Keep only the placeholders Dawat fills in, and make sure the link is there once.
  message = message.replace(/\{(?!(?:prefix|first_name|last_name|name|link)\})[^{}\n]{1,40}\}/g, "").replace(/\r/g, "").trim().slice(0, 1100);
  if (!message) throw Error("empty");
  if (!message.includes("{link}")) message += "\n{link}";
  else message = message.replace(/\{link\}/g, (match, offset) => offset === message.indexOf("{link}") ? match : "");
  const subject = (typeof parsed.subject === "string" ? parsed.subject : "").replace(/[{}]/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
  return {
    message, subject, model: result.model || model, latencyMs,
    promptTokens: result.usage?.prompt_tokens ?? null, completionTokens: result.usage?.completion_tokens ?? null,
  };
}
