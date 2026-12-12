import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { Input, BlobSource, ALL_FORMATS } from "mediabunny";

const base = process.env.STUDIO_URL ?? "http://127.0.0.1:3214";
const evidence =
  process.env.STUDIO_EVIDENCE ??
  (await mkdtemp(join(tmpdir(), "dawat-check-")));
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1370, height: 910 },
    acceptDownloads: true,
  });
  page.setDefaultTimeout(30000);
  const faults = [];
  page.on("pageerror", (error) => faults.push(error.message));
  await page.goto(base);
  await page.getByRole("button", { name: "تكبير المعاينة" }).waitFor();
  await page.waitForFunction(
    () =>
      document.querySelector('button[aria-label="تكبير المعاينة"]')
        ?.disabled === false,
  );
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  await page.screenshot({ path: join(evidence, "studio.png"), fullPage: true });
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Templates" })
    .click();
  for (const name of [
    "Indigo Night",
    "Pomegranate Weave",
    "Rose Petals",
    "Engagement Ribbon",
    "Graduation Tassel",
    "Najd Garden",
  ]) {
    await page.getByRole("button", { name: new RegExp(name) }).click();
    assert.equal(
      await page.getByLabel("Names or event name").inputValue(),
      name === "Graduation Tassel" ? "ريم" : "نورة وخالد",
    );
    await page
      .getByRole("navigation")
      .getByRole("button", { name: "Templates" })
      .click();
  }
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Studio" })
    .click();
  await page.locator("input[type=file]").setInputFiles("public/art/najd.webp");
  await page.getByLabel("Reference focus 1").selectOption("artwork");
  await page
    .getByLabel("Reference note 1")
    .fill("Use this original garden engraving.");
  const services = await (await page.request.get(base + "/api/design")).json();
  console.log("All six templates are editable and the reference is attached.");
  const brief =
    "أبي دعوة تخرج كحلي وذهبي. الاسم: ريم. المكان: دار النخيل. 2027-06-17 الساعة 19:30";
  await page.getByLabel("What do you have in mind?").fill(brief);
  if (services.provider === "nebius") {
    assert(services.localAvailable, "The smoke test requires a local model.");
    await page.route("**/api/design", route => {
      const req = route.request();
      if (req.method() === "POST" && req.postDataJSON().localOnly !== true) {
        return route.fulfill({ status: 503, json: { error: "billing", upstream: 402 } });
      }
      return route.continue();
    });
    await page.getByRole("button", { name: "Generate invitation" }).click();
    await page.getByText(/Nebius requires billing credit/).waitFor();
    await page.getByLabel("Use the on-device model").check();
  }
  const completed = page.waitForResponse(
    (r) => r.url().endsWith("/api/design") && r.request().method() === "POST",
    { timeout: 210000 },
  );
  await page.getByRole("button", { name: "Generate invitation" }).click();
  const response = await completed;
  const data = await response.json();
  assert.equal(response.status(), 200, JSON.stringify(data));
  assert.equal(data.proof.provider, "local");
  assert.equal(data.invitation.facts.names, "ريم");
  assert.equal(data.invitation.facts.venue, "دار النخيل");
  assert.equal(data.invitation.design.paper, "#223454");
  console.log("Live generation returned a grounded draft.", data.proof);
  await page.getByLabel("Names or event name").fill("ريم و Lina");
  await page
    .getByLabel("Invitation wording", { exact: true })
    .fill("يا هلا بمن يشاركنا فرحتنا");
  await page
    .getByLabel("RSVP email", { exact: false })
    .fill("host@example.com");
  await page.getByText("Saved on this device", { exact: true }).waitFor();
  await page.reload();
  await page
    .locator(".tabs")
    .getByRole("button", { name: "Edit text" })
    .click();
  assert.equal(
    await page.getByLabel("Names or event name").inputValue(),
    "ريم و Lina",
  );
  console.log("Edited wording and names survived reload.");
  async function download(ext, stem = "invitation") {
    const waiting = page.waitForEvent("download", { timeout: 150000 });
    await page
      .getByRole("button", { name: "Download invitation", exact: true })
      .click();
    const item = await waiting;
    assert(item.suggestedFilename().endsWith("." + ext));
    const file = join(evidence, stem + "." + ext);
    await item.saveAs(file);
    console.log("Downloaded " + ext);
    return file;
  }
  await page.getByLabel("Paper", { exact: true }).fill("#f1ede4");
  await page.getByLabel("Accent", { exact: true }).fill("#8c5944");
  await page.getByRole("button", { name: "Framed", exact: true }).click();
  await page.getByText("Saved on this device", { exact: true }).waitFor();
  await page.reload();
  await page
    .locator(".tabs")
    .getByRole("button", { name: "Edit text" })
    .click();
  assert.equal(
    await page.getByLabel("Accent", { exact: true }).inputValue(),
    "#8c5944",
  );
  assert.equal(
    await page
      .getByRole("button", { name: "Framed", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  const png = await readFile(await download("png"));
  assert.equal(png.readUInt32BE(16), 1080);
  assert.equal(png.readUInt32BE(20), 1920);
  await page.getByRole("radio", { name: /Video/ }).check();
  const silent = await download("mp4");
  const player = page.locator("video");
  await player.waitFor();
  await page.waitForFunction(() => {
    const v = document.querySelector("video");
    return v?.readyState >= 2;
  });
  const video = await player.evaluate(async (v) => {
    async function frame(time) {
      await new Promise((r) => {
        v.addEventListener("seeked", r, { once: true });
        v.currentTime = time;
      });
      const c = document.createElement("canvas");
      c.width = 100;
      c.height = 178;
      const ctx = c.getContext("2d");
      ctx.drawImage(v, 0, 0, 100, 178);
      return c.toDataURL();
    }
    return {
      width: v.videoWidth,
      height: v.videoHeight,
      duration: v.duration,
      moves: (await frame(0.12)) !== (await frame(6)),
    };
  });
  assert.deepEqual([video.width, video.height], [1080, 1920]);
  assert(Math.abs(video.duration - 14) < 0.1);
  assert(video.moves);
  async function tracks(path) {
    const input = new Input({
      source: new BlobSource(new Blob([await readFile(path)])),
      formats: ALL_FORMATS,
    });
    try {
      return {
        audio: !!(await input.getPrimaryAudioTrack()),
        duration: await input.computeDuration(),
      };
    } finally {
      input.dispose();
    }
  }
  assert.equal((await tracks(silent)).audio, false);
  await page.locator(".video-settings input[type=file]").setInputFiles(silent);
  await page.getByRole("alert").filter({ hasText: "no audio track" }).waitFor();
  await page.getByLabel("Video length").selectOption("20");
  await page.getByRole("button", { name: "Browse music library" }).click();
  const library = page.getByRole("dialog", { name: "Music library" });
  for (const category of ["Wedding", "Engagement", "Graduation"]) {
    await library.getByRole("button", { name: category, exact: true }).click();
    assert.equal(await library.locator(".music-list li").count(), 3);
    await library.locator(".listen").first().click();
    await page.waitForFunction(
      () => document.querySelector(".music-dialog audio")?.currentTime > 0.05,
    );
  }
  const playingTrack = library.locator(".listen").first();
  await playingTrack.click();
  const seek = library.getByRole("slider", { name: "Preview position" });
  await seek.focus();
  await seek.press("End");
  assert(Number(await seek.inputValue()) >= 19);
  await library.locator(".listen").nth(1).click();
  await library.locator(".listen").nth(2).click();
  await page.waitForFunction(() => {
    const rows = document.querySelectorAll(".music-list li");
    return rows[2].querySelector(".listen").getAttribute("aria-pressed") === "true" &&
      !document.querySelector(".music-dialog audio").paused &&
      !rows[1].querySelector(".audition-timeline");
  });
  await library.press("Escape");
  assert.equal(
    await page.getByLabel("Soundtrack", { exact: true }).inputValue(),
    "silent",
  );
  await page.getByRole("button", { name: "Browse music library" }).click();
  await library
    .getByRole("button", { name: "Graduation", exact: true })
    .click();
  await library.getByRole("button", { name: "Use Happy", exact: true }).click();
  assert.equal(
    await page.getByLabel("Soundtrack", { exact: true }).inputValue(),
    "library",
  );
  await page.getByRole("button", { name: /Play · 20s/ }).click();
  await page.waitForFunction(() =>
    document
      .querySelector(".preview-foot button")
      ?.textContent.includes("Stop"),
  );
  await page.getByRole("button", { name: /Stop · 20s/ }).click();
  const piano = await download("mp4", "piano");
  const music = await tracks(piano);
  assert(
    music.audio && music.duration <= 20 && music.duration >= 19.99,
    JSON.stringify(music),
  );
  const assertAudible = async () => {
    const rms = await page.locator("video").evaluate(async (v) => {
      const bytes = await (await fetch(v.src)).arrayBuffer();
      const ctx = new OfflineAudioContext(2, 48000, 48000);
      const audio = await ctx.decodeAudioData(bytes);
      const samples = audio
        .getChannelData(0)
        .subarray(audio.sampleRate, 5 * audio.sampleRate);
      return Math.sqrt(
        samples.reduce((sum, x) => sum + x * x, 0) / samples.length,
      );
    });
    assert(rms > 0.001, "The exported soundtrack must contain audible samples");
  };
  await assertAudible();
  await page.locator("video").evaluate(async (v) => {
    const transfer = new DataTransfer();
    transfer.items.add(
      new File([await (await fetch(v.src)).blob()], "My piano.mp4", {
        type: "video/mp4",
      }),
    );
    document.querySelector(".sound-drop").dispatchEvent(
      new DragEvent("drop", {
        dataTransfer: transfer,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await page
    .getByRole("option", { name: "My piano.mp4" })
    .waitFor({ state: "attached" });
  await page.getByText("Saved on this device", { exact: true }).waitFor();
  await page.reload();
  await page
    .getByRole("option", { name: "My piano.mp4" })
    .waitFor({ state: "attached" });
  assert.equal(
    await page.getByLabel("Soundtrack", { exact: true }).inputValue(),
    "upload",
  );
  await page.getByLabel("Video length").selectOption("10");
  const imported = await tracks(await download("mp4", "imported"));
  assert(
    imported.audio && imported.duration <= 10 && imported.duration >= 9.99,
  );
  await assertAudible();
  console.log(
    "Verified audible library and dropped-MP4 soundtracks, local reload and the 20-second cap.",
  );
  await page.getByRole("radio", { name: /Webpage/ }).check();
  await page.getByRole("button", { name: "Preview guest page" }).click();
  const live = page.frameLocator(".guest-preview");
  await live.locator("summary").press("Enter");
  await live.getByRole("heading", { name: "ريم و Lina" }).waitFor();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  const html = await readFile(await download("html"), "utf8");
  assert(!html.includes("/art/"));
  assert(!html.includes(brief));
  const guest = await browser.newPage();
  await guest.clock.install({ time: new Date("2027-06-16T16:30:00Z") });
  await guest.setContent(html);
  await guest.screenshot({ path: join(evidence, "envelope.png") });
  await guest.locator("summary").press("Enter");
  await guest.getByText(/باقي على الموعد/).waitFor();
  await guest.getByRole("button", { name: "الوضع الليلي" }).click();
  assert(await guest.locator("html").getAttribute("data-theme"));
  await guest.clock.fastForward(86400005);
  await guest.getByText("حلّ موعد المناسبة").waitFor();
  const basic = await browser.newPage({
    javaScriptEnabled: false,
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  await basic.setContent(html);
  await basic.locator("summary").press("Enter");
  await basic.getByRole("link", { name: "إضافة للتقويم" }).waitFor();
  assert(
    await basic.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await basic.close();
  assert.equal(await guest.getByRole("heading").innerText(), "ريم و Lina");
  assert.equal(
    await guest.getByText("يا هلا بمن يشاركنا فرحتنا", { exact: true }).count(),
    1,
  );
  const calendar = decodeURIComponent(
    await guest
      .getByRole("link", { name: "إضافة للتقويم" })
      .getAttribute("href"),
  );
  assert(calendar.includes("DTSTART:20270617T163000Z"));
  assert(
    (
      await guest
        .getByRole("link", { name: "فتح الخريطة" })
        .getAttribute("href")
    ).includes(encodeURIComponent("دار النخيل")),
  );
  assert(
    (
      await guest.getByRole("link", { name: "سأحضر" }).getAttribute("href")
    ).startsWith("mailto:host@example.com?"),
  );
  const img = guest.locator("img");
  await img.evaluate((i) => i.decode());
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Studio" })
    .click();
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  );
  const overlaps = await page.evaluate(() => {
    const copy = document.createRange();
    copy.selectNodeContents(document.querySelector(".brief-label"));
    const selector = document
      .querySelector(".brief-language select")
      .getBoundingClientRect();
    return Array.from(copy.getClientRects()).some(
      (r) =>
        r.left < selector.right &&
        r.right > selector.left &&
        r.top < selector.bottom &&
        r.bottom > selector.top,
    );
  });
  assert.equal(
    overlaps,
    false,
    "Prompt heading must clear the language selector",
  );
  await page.screenshot({ path: join(evidence, "mobile.png"), fullPage: true });
  await page
    .locator(".tabs")
    .getByRole("button", { name: "Edit text" })
    .click();
  await page.getByLabel("Venue", { exact: true }).fill("");
  await page.getByRole("button", { name: "Download invitation" }).click();
  await page.getByText(/Complete the heading/).waitFor();
  const bad = await page.request.post(base + "/api/design", {
    data: { prompt: "x", refs: [], illustration: false, language: "ar" },
  });
  assert.equal(bad.status(), 400);
  assert.deepEqual(faults, []);
  await writeFile(
    join(evidence, "generated.json"),
    JSON.stringify(data, null, 2),
  );
  console.log(
    JSON.stringify(
      {
        templates: 6,
        localModel: data.proof.model,
        reference: true,
        editedAndRestored: true,
        png: [1080, 1920],
        video,
        music,
        imported,
        guestPage: "calendar, map and email RSVP",
        mobile: 390,
        evidence,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
