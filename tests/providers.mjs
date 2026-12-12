import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
const build = await mkdtemp(join(tmpdir(), "dawat-contract-"));
execFileSync("node_modules/.bin/tsc", [
  "--ignoreConfig",
  "--skipLibCheck",
  "--target",
  "ES2022",
  "--module",
  "commonjs",
  "--types",
  "node",
  "--outDir",
  build,
  "lib/generation.ts",
]);
await symlink(join(process.cwd(), "node_modules"), join(build, "node_modules"), "dir");
const { designInvitation, createIllustration, parseBrief } = createRequire(
  import.meta.url,
)(join(build, "generation.js"));
process.env.NEBIUS_API_KEY = "test-only";
process.env.NEBIUS_MODEL_ID = "test-catalog-model";
process.env.NEBIUS_VISION = "1";
process.env.OPENAI_API_KEY = "test-only";
const brief = {
  prompt: "An ivory wedding invitation. Names: Lina. Venue: Garden.",
  language: "en",
  refs: [],
  illustration: true,
};
const payload = {
  title: "Wedding",
  names: "Lina",
  wording: "Join us for our wedding.",
  venue: "Garden",
  date: "2027-01-01",
  time: "12:00",
  motif: "petals",
  layout: "ground",
  font: "classic",
  paper: "#f8f3e8",
  ink: "#242424",
  accent: "#837449",
};
const ref = {
  colours: ["#f0dcea", "#865468"],
  balance: "crown",
  focus: "palette",
  note: "Use these colours",
  preview: "data:image/jpeg;base64,/9j/2Q==",
};
assert(parseBrief({ ...brief, refs: [ref] }));
assert.equal(parseBrief({ ...brief, refs: Array(6).fill(ref) }), null);
let captured;
globalThis.fetch = async (url, opts) => {
  captured = { url, opts };
  return Response.json({
    model: "returned-model-id",
    choices: [{ message: { content: JSON.stringify(payload) } }],
    usage: { completion_tokens: 75 },
  });
};
const generated = await designInvitation({ ...brief, refs: [ref] });
assert.equal(
  captured.url,
  "https://api.tokenfactory.nebius.com/v1/chat/completions",
);
const request = JSON.parse(captured.opts.body);
assert.equal(request.model, "test-catalog-model");
assert.equal(request.messages[1].content[1].image_url.url, ref.preview);
assert.equal(generated.proof.model, "returned-model-id");
assert.equal(generated.proof.provider, "nebius");
assert.equal(generated.proof.completionTokens, 75);
assert.equal(generated.proof.tokensPerSec, Math.round(75 * 10000 / generated.proof.latencyMs) / 10);
assert.equal(generated.facts.date, "");
assert.equal(generated.facts.time, "");
assert.equal(generated.design.paper, ref.colours[0]);
assert.equal(parseBrief({ ...brief, localOnly: true }), null);
assert.equal(parseBrief({ ...brief, localOnly: "true" }), null);
const local = await designInvitation({ ...brief, illustration: false, localOnly: true });
assert.equal(local.proof.provider, "local");
assert.equal(captured.url, "http://127.0.0.1:8176/v1/chat/completions");
globalThis.fetch = async (url, opts) => {
  captured = { url, opts };
  return Response.json({ data: [{ b64_json: "UklGRg==" }] });
};
assert(
  (await createIllustration(brief, generated.design)).startsWith(
    "data:image/webp;base64,",
  ),
);
assert(captured.url.endsWith("/images/generations"));
assert(!JSON.parse(captured.opts.body).prompt.includes("test-only"));
await createIllustration({ ...brief, refs: [ref] }, generated.design);
assert(captured.url.endsWith("/images/edits"));
assert.equal(captured.opts.body.getAll("image[]").length, 1);
globalThis.fetch = async () =>
  Response.json({ choices: [{ message: { content: "incomplete" } }] });
await assert.rejects(() => designInvitation(brief));
globalThis.fetch = async () => new Response("", { status: 429 });
await assert.rejects(() => createIllustration(brief, generated.design));
await assert.rejects(() => designInvitation(brief));
console.log(
  "Passed offline provider contracts: reference and text requests, grounding, telemetry, malformed responses and upstream failure.",
);
