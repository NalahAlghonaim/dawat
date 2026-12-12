import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const children = new Set();
function launch(cmd, args) {
  const child = spawn(cmd, args, { stdio: "inherit" });
  children.add(child);
  child.once("exit", () => children.delete(child));
  return child;
}
function stop() {
  for (const child of children) child.kill("SIGTERM");
}
process.once("SIGINT", () => {
  stop();
  process.exit(0);
});
process.once("SIGTERM", () => {
  stop();
  process.exit(0);
});
async function healthy() {
  try {
    return (
      await fetch("http://127.0.0.1:8176/health", {
        signal: AbortSignal.timeout(1250),
      })
    ).ok;
  } catch {
    return false;
  }
}
try {
  const cloudConfigured = Boolean(process.env.NEBIUS_API_KEY && process.env.NEBIUS_MODEL_ID);
  const installed = existsSync(".local-ai/invitation.gguf");
  if ((!cloudConfigured || installed) && !(await healthy())) {
    if (!installed) throw Error(
      "Install the local model with npm run model:setup or configure Nebius in .env.local.",
    );
    const model = launch("sh", ["scripts/start-model.sh"]);
    let ready = false;
    for (let i = 0; i < 90; i++) {
      if (model.exitCode !== null) break;
      if (await healthy()) {
        ready = true;
        break;
      }
      await delay(1000);
    }
    if (!ready && !cloudConfigured) throw Error("The local model could not start on port 8176.");
  }
  const web = launch(process.execPath, [
    "node_modules/next/dist/bin/next",
    "dev",
    "--webpack",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3214",
  ]);
  web.once("exit", (code) => {
    stop();
    process.exitCode = code ?? 1;
  });
} catch (e) {
  console.error(e.message);
  stop();
  process.exitCode = 1;
}
