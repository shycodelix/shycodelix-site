import assert from "node:assert/strict";
import { open, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, firefox, webkit } from "playwright";

const base = (process.env.BASE || "http://127.0.0.1:3001").replace(/\/$/, "");
const browser = await chromium.launch({ headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
const context = await browser.newContext({ reducedMotion: "reduce", acceptDownloads: true });
const page = await context.newPage({ viewport: { width: 1280, height: 900 } });
const pageErrors = [];
const pageConsole = [];
page.on("pageerror", (error) => pageErrors.push(error.message));
page.on("console", (message) => {
  // A boundary-swallowed crash is invisible to pageerror alone: React logs the
  // thrown error through console.error in some paths, and a tool's own failure
  // sentence may be the only thing the window printed.
  if (message.type() === "error") pageConsole.push(message.text());
});

function wavFile() {
  const rate = 8000;
  const samples = rate;
  const wav = Buffer.alloc(44 + samples * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i += 1) wav.writeInt16LE(Math.round(Math.sin((i / rate) * Math.PI * 440 * 2) * 8000), 44 + i * 2);
  return wav;
}

async function paste(text) {
  await page.evaluate((value) => {
    const target = document.querySelector(".tools-smart");
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", value);
    target.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, clipboardData }));
  }, text);
}

async function waitForValue(selector, value) {
  await page.waitForFunction(({ target, expected }) => document.querySelector(target)?.value === expected, { target: selector, expected: value });
}

// The scratchpad shows a file with its name above the text, so the handoff is
// read as "the file's own text arrived", not as "the box equals the bytes".
async function waitForDraft(smoke, needle) {
  await smoke.waitForFunction(
    (text) => (document.querySelector("#wb-draft")?.value || "").includes(text),
    needle,
    { timeout: 30000 }
  );
}

async function holdKey(key, duration) {
  await page.keyboard.down(key);
  try {
    await page.waitForTimeout(duration);
  } finally {
    await page.keyboard.up(key);
  }
}

async function walkToPrompt(label, turnLeftMs = 0) {
  // The room draws itself twice — a WebGL canvas and the 2D fallback, one of
  // them hidden — so the walk waits on the room itself. Movement is handled on
  // the window, so nothing has to hold keyboard focus for the walk to happen.
  await page.locator(".rw").waitFor({ timeout: 20000 });
  // The action row is the last part of the room to mount, and it is the part
  // that answers the keys a walk uses. A walk that starts before it is up is a
  // walk into a room that is not listening yet.
  await page.locator(".rw-actions .rw-btn").first().waitFor({ timeout: 20000 });
  if (turnLeftMs) await holdKey("ArrowLeft", turnLeftMs);
  const target = page.locator(".rw-prompt").filter({ hasText: label });
  const seen = (ms) => target.waitFor({ timeout: ms }).then(() => true).catch(() => false);
  // Walking is held, not timed: the prompt is the room saying the prop is in
  // reach, and the walk stops when it says so. A pass that sees nothing turns a
  // step and walks again, which is how a person finds the desk in a dark room.
  await page.keyboard.down("w");
  try {
    for (let pass = 0; pass < 4; pass += 1) {
      if (await seen(4000)) return;
      await page.keyboard.up("w");
      await holdKey("ArrowLeft", 240);
      await page.keyboard.down("w");
    }
    throw new Error(`no [${label}] prompt after walking the room`);
  } finally {
    await page.keyboard.up("w");
  }
}

async function usePrompt() {
  // The prompt is a button, and [E] and a click run the same action. A synthetic
  // key is not reliably delivered to a page that is driving a canvas in
  // headless Chromium, so the control is clicked — it is the affordance a mouse
  // visitor uses, and the one a keyboard reaches with Enter.
  await page.locator(".rw-prompt").waitFor({ timeout: 10000 });
  // Found and clicked in the same task: the prompt is a live element over a
  // moving picture, and a pointer click waits for it to hold still long enough
  // to be aimed at. The button is the same control either way.
  const used = await page.evaluate(async () => {
    const deadline = performance.now() + 8000;
    while (performance.now() < deadline) {
      const prompt = document.querySelector(".rw-prompt");
      if (prompt) {
        prompt.click();
        return true;
      }
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
    return false;
  });
  assert.ok(used, "the prompt is on screen when it is used");
}

async function dismissWelcome(target) {
  const welcome = target.locator('.win[data-win="welcome"]');
  // The note is one per session: a context that has already seen it never
  // mounts it, so a fresh run waits for it and an already-welcomed one
  // continues without it — a wait that errors when it is absent is a flow
  // that fails on its own second visit.
  const shown = await welcome.waitFor({ state: "attached", timeout: 12000 }).then(() => true).catch(() => false);
  if (!shown) return;
  await welcome.getByRole("button", { name: "Just looking around" }).click();
  await welcome.waitFor({ state: "detached" });
}

async function videoFile() {
  const file = await readFile(new URL("../public/avante/lower-thirds.webm", import.meta.url));
  const metadata = await page.evaluate(async () => {
    if (!HTMLMediaElement.prototype.captureStream) return null;
    const video = document.createElement("video");
    video.src = "/avante/lower-thirds.webm";
    video.muted = true;
    await new Promise((resolve, reject) => {
      video.addEventListener("loadedmetadata", resolve, { once: true });
      video.addEventListener("error", () => reject(new Error("The shipped WebM fixture could not be decoded.")), { once: true });
    });
    const stream = video.captureStream();
    const result = { duration: video.duration, audioTracks: stream.getAudioTracks().length };
    stream.getTracks().forEach((track) => track.stop());
    return result;
  });
  if (!metadata) return null;
  return {
    type: "video/webm",
    base64: file.toString("base64"),
    duration: metadata.duration,
    audioTracks: metadata.audioTracks,
  };
}

async function crossBrowserSmoke(engine, name, oversizedPath) {
  let runner;
  try {
    runner = await engine.launch({ headless: true });
  } catch (error) {
    // An engine the host cannot run is a missing system library, not a broken
    // page. It is reported as skipped, and the suite still fails if no engine
    // ran at all, so a machine that can run nothing does not pass quietly.
    if (!/Host system is missing dependencies|Executable doesn't exist/i.test(error.message)) throw error;
    console.log(`${name} skipped: this host cannot run the engine (${error.message.split("\n")[0] || "missing libraries"}).`);
    return false;
  }
  try {
    const context = await runner.newContext({ reducedMotion: "reduce" });
    const smoke = await context.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    smoke.on("pageerror", (error) => errors.push(error.message));
    await smoke.goto(`${base}/os/desktop/`, { waitUntil: "domcontentloaded" });
    await smoke.locator(".desk[data-pixel='8bit']").waitFor();
    await dismissWelcome(smoke);
    await smoke.getByRole("button", { name: "TOOLS" }).click();
    await smoke.locator('.win[data-win="tools"] .tools-smart').waitFor();

    const picker = () => smoke.locator('.win[data-win="tools"] .tools-smart input[type="file"]');
    await picker().setInputFiles({ name: "archive.zip", mimeType: "application/zip", buffer: Buffer.from([0x50, 0x4b, 0x03, 0x04]) });
    await smoke.getByText(/archive\.zip is not supported here/).waitFor({ timeout: 15000 });

    // A path, not a buffer: the file is too large to hand over inline, and the
    // picker reads it as a file the way a person choosing it would.
    await picker().setInputFiles(oversizedPath);
    await smoke.getByText(/large\.txt is over the 100 MiB limit/).waitFor({ timeout: 60000 });

    // A generic MIME type must use the extension map, then the successful
    // handoff proves both errors left the picker usable.
    await picker().setInputFiles({ name: "settings.json", mimeType: "application/octet-stream", buffer: Buffer.from('{"fallback":true}') });
    await waitForDraft(smoke, '{"fallback":true}');
    await smoke.getByRole("button", { name: /Folders/ }).click();
    await smoke.locator('.win[data-win="tools"] .tools-smart').waitFor();
    await picker().setInputFiles({ name: "second-handoff.md", mimeType: "application/octet-stream", buffer: Buffer.from("Second handoff kept the new text.") });
    await waitForDraft(smoke, "Second handoff kept the new text.");
    assert.deepEqual(errors, [], `${name} has no uncaught browser errors: ${errors.join("; ")}`);
    console.log(`${name} workbench smoke passed: unsupported/oversized rejection, extension MIME fallback, recovery and repeated handoffs.`);
    await context.close();
    return true;
  } finally {
    await runner.close();
  }
}

async function crossBrowserSmokeSuite() {
  // The picker's gate is 100 MiB, so the oversized fixture is 100 MiB plus one
  // byte. It is written once, sparsely, because a buffer that size cannot be
  // handed to a browser directly and three engines should not copy it anyway.
  const oversizedPath = join(tmpdir(), "large.txt");
  const handle = await open(oversizedPath, "w");
  await handle.truncate(100 * 1024 * 1024 + 1);
  await handle.close();
  let ran = 0;
  for (const [name, engine] of [["Chromium", chromium], ["Firefox", firefox], ["WebKit", webkit]]) {
    if (await crossBrowserSmoke(engine, name, oversizedPath)) ran += 1;
  }
  assert.ok(ran > 0, "at least one browser engine runs the workbench smoke");
}

try {
  await page.goto(`${base}/os/desktop/`, { waitUntil: "domcontentloaded" });
  await page.locator(".desk[data-pixel='8bit']").waitFor();
  await dismissWelcome(page);
  await page.getByRole("button", { name: "TOOLS" }).click();
  const tools = page.locator('.win[data-win="tools"]');
  await tools.locator(".tools-smart").waitFor();

  await paste('{"from":"paste"}');
  const json = page.locator("#tool-json-in");
  await waitForValue("#tool-json-in", '{"from":"paste"}');
  assert.equal(await json.inputValue(), '{"from":"paste"}', "pasted JSON reaches JSON.TXT");
  await page.locator('.win[data-win="tooljson"] button[aria-label="Close"]').click();
  await page.locator('.win[data-win="tooljson"]').waitFor({ state: "detached" });

  await paste("#28a8ef");
  const colour = page.locator("#wb-colour");
  await waitForValue("#wb-colour", "#28a8ef");
  assert.equal(await colour.inputValue(), "#28a8ef", "pasted colour reaches COLOUR.TXT");
  await page.getByRole("button", { name: /Folders/ }).click();

  await paste("https://example.com/work");
  await waitForValue("#cd-text", "https://example.com/work");
  assert.equal(await page.locator("#cd-text").inputValue(), "https://example.com/work", "pasted URL reaches the QR tool");
  await page.getByRole("button", { name: /Folders/ }).click();

  await paste("00:01:02:03");
  await waitForValue("#wb-clock", "00:01:02:03");
  assert.equal(await page.locator("#wb-clock").inputValue(), "00:01:02:03", "pasted timecode reaches STUDIO.TXT");
  await page.getByRole("button", { name: /Folders/ }).click();

  await paste("A pasted note");
  await waitForValue("#wb-draft", "A pasted note");
  assert.equal(await page.locator("#wb-draft").inputValue(), "A pasted note", "plain text reaches the scratchpad");
  await page.getByRole("button", { name: /Folders/ }).click();

  await tools.locator('.tools-smart input[type="file"]').setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("A local note") });
  await waitForValue("#wb-draft", "A local note");
  assert.equal(await page.locator("#wb-draft").inputValue(), "A local note", "a text file reaches the scratchpad");
  await page.getByRole("button", { name: /Folders/ }).click();

  const pdf = Buffer.from("%PDF-1.4\n1 0 obj << /Type /Page /Parent 2 0 R >>\n2 0 obj << /Type /Pages /Count 1 >>\n%%EOF");
  await tools.locator('.tools-smart input[type="file"]').setInputFiles({ name: "scan.pdf", mimeType: "application/pdf", buffer: pdf });
  await page.getByText("1 page object found in scan.pdf.").waitFor();
  const pdfInfo = await page.locator(".wb-kv").innerText();
  assert.match(pdfInfo, /Version\s+1\.4/);
  assert.match(pdfInfo, /Pages\s+1/);
  await page.getByRole("button", { name: /Folders/ }).click();

  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/7WQAAAAASUVORK5CYII=", "base64");
  await tools.locator('.tools-smart input[type="file"]').setInputFiles({ name: "pixel.png", mimeType: "image/png", buffer: png });
  await page.getByText(/1×1 ·/).waitFor();
  assert.equal(await page.locator(".wb-head b").innerText(), "PIXELS.EXE", "a dropped image opens the image lab");
  await page.getByRole("button", { name: "ASCII", exact: true }).click();
  await page.getByRole("button", { name: "Generate ASCII art" }).click();
  await page.locator("#px-ascii-out").waitFor();
  assert.ok((await page.locator("#px-ascii-out").inputValue()).length > 0, "the image can be read as ASCII");
  await page.getByRole("button", { name: /Folders/ }).click();

  // RASTER.TXT: the divider is the only place the source and the result meet,
  // so it is dragged rather than trusted — the clip moves with it.
  await page.locator("#tools-search").fill("dither");
  await page.locator('.win[data-win="tools"] .tools-list button', { hasText: "RASTER.TXT" }).click();
  await page.locator("#wb-compare").waitFor();
  assert.equal(await page.locator("#wb-compare").isDisabled(), true, "the divider waits for a picture");
  await page.locator('.win[data-win="tools"] input[type="file"]').setInputFiles({ name: "pixel.png", mimeType: "image/png", buffer: png });
  await page.waitForFunction(() => !document.querySelector("#wb-compare")?.disabled, undefined, { timeout: 20000 });
  await page.locator("#wb-compare").fill("40");
  const clip = await page.locator(".wb-compare canvas").nth(1).evaluate((element) => element.style.clipPath);
  assert.match(clip, /inset\(0(?:px)? 60% 0(?:px)? 0(?:px)?\)/, `the divider moved the source (${clip})`);
  await page.getByText(/Processed in \d+ms ·/).waitFor();

  // A stopped run costs nothing: the project's balance sheet is the engine
  // panel's "Last task", which is the last run that *finished*, so a run a
  // visitor stops has to leave the line exactly where the finished one put it.
  // The picture is not the lever: `prepare()` in ToolRaster caps a sheet at
  // MAX (900 px), so a 2 000 px file and a 6 000 px file are the same work,
  // which is why the ladder of sizes that used to stand here climbed rungs
  // that were never longer. The dither is the work, so the ladder climbs the
  // tool's own settings, and the click comes from the page's own poll: a
  // round trip to the test is longer than the run it is trying to catch.
  const lastLine = page.locator(".tools-engine-panel").getByText(/^Last task:|^No task has run/);
  // The badge lives in the folder, not inside a tool panel: Tools.js renders the
  // list view or the tool panel, never both, so the balance sheet is read from
  // the folder and the stop happens back in RASTER.
  await page.getByRole("button", { name: /Folders/ }).click();
  await page.locator(".tools-engine").click();
  await lastLine.waitFor({ timeout: 10000 });
  const beforeStop = (await lastLine.innerText()).trim();
  await page.getByRole("dialog", { name: "The workbench engine" }).getByRole("button", { name: "Close" }).click();
  await page.locator("#tools-search").fill("dither");
  await page.locator('.win[data-win="tools"] .tools-list button', { hasText: "RASTER.TXT" }).click();
  await page.locator("#wb-compare").waitFor({ timeout: 10000 });
  let stopped = false;
  const climbed = [];
  for (const dither of ["none", "ordered", "floyd"]) {
    climbed.push(dither);
    await page.locator("#wb-dither").selectOption(dither);
    // The arguments are passed in, not closed over: a page function is
    // serialised into the page, so a loop variable read inside it is
    // `dither is not defined` there rather than a name the test can use — which
    // is exactly how this check failed the first time it ran.
    const clicked = await page.evaluate(({ dither, size }) => new Promise((resolve) => {
      // The file is built in the page, and the poll that clicks Stop runs in
      // the page too. A round trip to the test is longer than these runs:
      // the first click from outside missed the button on a fast runner, and
      // the picture could not be made big enough to wait for it, because the
      // sheet is capped at 900 px before it reaches the worker.
      const win = document.querySelector('.win[data-win="tools"]');
      const stopButton = () => [...win.querySelectorAll("button")]
        .find((candidate) => candidate.textContent.trim() === "Stop");
      const timer = setInterval(() => {
        const stop = stopButton();
        if (!stop) return;
        clearInterval(timer);
        stop.click();
        resolve(true);
      }, 0);
      // A picture past the cap: the sheet is the tool's 900 px ceiling, and
      // the dither named by the argument is the whole of the work on it.
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext("2d");
      const gradient = context.createLinearGradient(0, 0, size, size);
      gradient.addColorStop(0, "#ff4a00");
      gradient.addColorStop(0.5, "#cfe0f7");
      gradient.addColorStop(1, "#145cff");
      context.fillStyle = gradient;
      context.fillRect(0, 0, size, size);
      canvas.toBlob((blob) => {
        const input = win.querySelector('input[type="file"]');
        const transfer = new DataTransfer();
        transfer.items.add(new File([blob], `stop-${dither}.png`, { type: "image/png" }));
        input.files = transfer.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }, "image/png");
      setTimeout(() => {
        clearInterval(timer);
        resolve(false);
      }, 30000);
    }), { dither, size: 1600 });
    if (clicked) {
      await page.getByText("The workbench stopped this run.").waitFor({ timeout: 15000 });
      stopped = true;
      break;
    }
    // The run finished before its Stop was ever painted: let the stage settle
    // and climb to a heavier dither rather than pressing a button that is not
    // there. `aria-busy` is what the stage carries while a run is going.
    await page.waitForFunction(
      () => !document.querySelector('.win[data-win="tools"] .wb-stage[aria-busy]'),
      undefined,
      { timeout: 60000 }
    );
  }
  assert.ok(stopped, `the tool painted no Stop during a 900 px dither (${climbed.join(", ")})`);
  // The balance sheet is read from the folder again, where the badge lives, and
  // RASTER is re-opened for the 1×1 announce the tab below reads.
  await page.getByRole("button", { name: /Folders/ }).click();
  await page.locator(".tools-engine").click();
  await lastLine.waitFor({ timeout: 10000 });
  const afterStop = (await lastLine.innerText()).trim();
  // The line has to be the finished run's, and not the run that was stopped:
  // the 1×1 announce the folder makes when it opens costs a few milliseconds,
  // and the 900 px pipeline the Stop cut short is a hundred or more. Comparing
  // the whole line made this a race on machine speed — 0ms before and 8ms after
  // are the same fact about the page — so the task and the order are what is
  // compared, and a stopped run would never read as two figures of milliseconds.
  assert.match(
    afterStop,
    /^(No task has run in this window yet\.|Last task: image\.pipeline in \d{1,2}ms, )/,
    `a stopped run leaves no time behind (${beforeStop} → ${afterStop})`
  );
  await page.getByRole("dialog", { name: "The workbench engine" }).getByRole("button", { name: "Close" }).click();
  await page.locator("#tools-search").fill("dither");
  await page.locator('.win[data-win="tools"] .tools-list button', { hasText: "RASTER.TXT" }).click();
  await page.locator("#wb-compare").waitFor({ timeout: 10000 });
  // The stop told the desk "unknown", which is true of the client at that
  // moment; the tab below reads the engine a *finished* run announced, so the
  // 1×1 picture is drawn once more — the same file the folder opened with.
  await page.locator('.win[data-win="tools"] input[type="file"]').setInputFiles({ name: "pixel.png", mimeType: "image/png", buffer: png });
  await page.getByText(/Processed in \d+ms ·/).waitFor({ timeout: 30000 });

  // The tab that names the window says where its work ran: appended to TOOLS,
  // from the same event the badge in the folder reads.
  await page.waitForFunction(
    () => [...document.querySelectorAll(".task .tabs button")].some((button) => /^TOOLS · (Rust|JS)/.test(button.textContent.trim())),
    undefined,
    { timeout: 20000 }
  );

  // Two slots, in parallel: the client's pool is two workers, and the proof is
  // a sample that *answers* while the folder's picture is still running. The
  // badge says "working" while any run is in flight, so with one slot the
  // sample's worker call would queue behind the picture and the badge would be
  // idle by the time the sample answered — an idle badge here is the failure,
  // and it is the only place in the flow where two runs overlap, because the
  // folder mounts the list or a panel and never both.
  await page.locator("#wb-dither").selectOption("floyd");
  const overlapping = await page.evaluate(() => new Promise((resolve) => {
    const win = document.querySelector('.win[data-win="tools"]');
    const stage = () => win.querySelector(".wb-stage");
    const size = 1600;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    const gradient = context.createLinearGradient(0, 0, size, size);
    gradient.addColorStop(0, "#ff4a00");
    gradient.addColorStop(0.5, "#cfe0f7");
    gradient.addColorStop(1, "#145cff");
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
    canvas.toBlob((blob) => {
      const input = win.querySelector('input[type="file"]');
      const transfer = new DataTransfer();
      transfer.items.add(new File([blob], "overlap.png", { type: "image/png" }));
      input.files = transfer.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }, "image/png");
    const timer = setInterval(() => {
      if (!stage()?.hasAttribute("aria-busy")) return;
      clearInterval(timer);
      resolve(true);
    }, 0);
    setTimeout(() => {
      clearInterval(timer);
      resolve(false);
    }, 30000);
  }));
  assert.ok(overlapping, "a floyd dither on the folder's picture is still running when the sample starts");
  await page.locator(".tools-engine").click();
  await page.getByRole("button", { name: "Run a sample" }).waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: "Run a sample" }).click();
  await page.getByText(/One sample: \d+ms/).waitFor({ timeout: 30000 });
  assert.match(
    await page.locator(".tools-engine").innerText(),
    /working/,
    "the sample answered while the folder's picture was still in flight"
  );
  await page.getByRole("dialog", { name: "The workbench engine" }).getByRole("button", { name: "Close" }).click();
  // The picture is stopped so the next panel opens on a quiet client; its Stop
  // is clicked from the page's poll for the same reason as above.
  await page.evaluate(() => new Promise((resolve) => {
    const win = document.querySelector('.win[data-win="tools"]');
    const stopButton = () => [...win.querySelectorAll("button")]
      .find((candidate) => candidate.textContent.trim() === "Stop");
    const timer = setInterval(() => {
      const stop = stopButton();
      if (!stop) return;
      clearInterval(timer);
      stop.click();
      resolve(true);
    }, 0);
    setTimeout(() => {
      clearInterval(timer);
      resolve(false);
    }, 30000);
  }));
  await page.getByText("The workbench stopped this run.").waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: /Folders/ }).click();

  // PAGES.PDF: the writer is the engine's, and the file it made is read back by
  // the reader — a round trip through the bytes a visitor would download.
  await page.locator("#tools-search").fill("pdf");
  await page.locator('.win[data-win="tools"] .tools-list button', { hasText: "PAGES.PDF" }).click();
  await page.getByRole("button", { name: "Build the PDF" }).waitFor();
  await page.locator('.win[data-win="tools"] input[type="file"]').setInputFiles([
    { name: "first.png", mimeType: "image/png", buffer: png },
    { name: "second.png", mimeType: "image/png", buffer: png },
  ]);
  await page.getByText(/2 pages added\./).waitFor();
  const pdfDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Build the PDF" }).click();
  const pdfButton = page.getByRole("button", { name: /^Download ·/ });
  await pdfButton.waitFor({ timeout: 30000 });
  await pdfButton.click();
  const pdfDownload = await pdfDownloadPromise;
  const pdfPath = await pdfDownload.path();
  assert.ok(pdfPath, "the PDF download completed");
  const built = await readFile(pdfPath);
  assert.equal(built.toString("ascii", 0, 5), "%PDF-", "the download is a PDF");
  assert.equal(built.toString("latin1").split("/Type /Page ").length - 1, 2, "one page a picture");
  await page.getByRole("button", { name: /Folders/ }).click();
  await tools.locator('.tools-smart input[type="file"]').setInputFiles({ name: "built.pdf", mimeType: "application/pdf", buffer: built });
  await page.getByText("2 page objects found in built.pdf.").waitFor();
  assert.equal(await page.locator(".wb-head b").innerText(), "PAGES.PDF", "the built file is opened by the same tool");
  await page.getByRole("button", { name: /Folders/ }).click();

  await tools.locator('.tools-smart input[type="file"]').setInputFiles({ name: "tone.wav", mimeType: "audio/wav", buffer: wavFile() });
  await page.getByText(/240 bars of 1\.00s/).waitFor();
  assert.equal(await page.locator(".wb-head b").innerText(), "MEDIA.EXE", "a dropped audio file opens the media lab");
  await page.getByRole("button", { name: "Trim", exact: true }).click();
  await page.getByText("1.00s read").waitFor();
  await page.locator("#tr-start").fill("0.1");
  await page.locator("#tr-end").fill("0.6");
  const audioDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Trim and download a WAV" }).click();
  const audioDownload = await audioDownloadPromise;
  const wavPath = await audioDownload.path();
  assert.ok(wavPath, "the trimmed WAV download completed");
  const wav = await readFile(wavPath);
  assert.equal(wav.toString("ascii", 0, 4), "RIFF");
  assert.equal(wav.toString("ascii", 8, 12), "WAVE");
  assert.ok(Math.abs(wav.readUInt32LE(40) / wav.readUInt32LE(28) - 0.5) < 0.01, "the WAV contains the requested half-second trim");
  await page.getByRole("button", { name: /Folders/ }).click();

  const video = await videoFile();
  assert.ok(video, "the shipped WebM provides a playable fixture for the export check");
  assert.ok(video.duration > 0.65, `the fixture is long enough to trim (${video.duration}s)`);
  const fixture = Buffer.from(video.base64, "base64");
  await tools.locator('.tools-smart input[type="file"]').setInputFiles({
    name: "test-clip.webm",
    mimeType: video.type,
    buffer: fixture,
  });
  await page.getByRole("button", { name: "Trim", exact: true }).click();
  await page.locator("#vd-end").waitFor();
  await page.waitForFunction(() => {
    const element = document.querySelector('video[aria-label="The chosen video, played locally"]');
    return element && Number.isFinite(element.duration) && element.duration > 0;
  }, undefined, { timeout: 10000 });
  await page.locator("#vd-start").fill("0.1");
  await page.locator("#vd-end").fill("0.65");
  await page.locator("#vd-mute").check();
  await page.getByRole("button", { name: "Export video clip" }).click();
  try {
    await page.getByRole("button", { name: /Download trimmed clip/ }).waitFor({ timeout: 15000 });
  } catch (error) {
    const state = await page.evaluate(() => {
      const element = document.querySelector('video[aria-label="The chosen video, played locally"]');
      return {
        note: document.querySelector('.wb p[role="status"]')?.textContent || "no status note",
        duration: Number.isFinite(element?.duration) ? element.duration : null,
        currentTime: Number.isFinite(element?.currentTime) ? element.currentTime : null,
      };
    });
    throw new Error(`${error.message}\nVideo export state: ${JSON.stringify(state)}`);
  }
  const output = page.locator('video[aria-label="Trimmed video preview"]');
  await output.waitFor();
  const playback = await output.evaluate(async (element) => {
    element.muted = true;
    const ended = new Promise((resolve) => element.addEventListener("ended", () => resolve(true), { once: true }));
    await element.play();
    const reachedEnd = await Promise.race([ended, new Promise((resolve) => setTimeout(() => resolve(false), 5000))]);
    const duration = element.currentTime;
    element.pause();
    return { reachedEnd, duration };
  });
  assert.ok(playback.reachedEnd, `the exported clip reaches EOF at ${playback.duration}s`);
  assert.ok(playback.duration > 0.3 && playback.duration < 0.9, `the exported video is trimmed to the requested range (${playback.duration}s)`);
  const outputAudioTracks = await output.evaluate(async (element) => {
    const stream = element.captureStream();
    element.muted = true;
    await element.play();
    await new Promise((resolve) => setTimeout(resolve, 150));
    const count = stream.getAudioTracks().length;
    stream.getTracks().forEach((track) => track.stop());
    element.pause();
    return count;
  });
  if (video.audioTracks > 0) {
    assert.equal(outputAudioTracks, 0, "the muted export removes the source audio track");
  } else {
    assert.equal(outputAudioTracks, 0, "the silent source remains without an audio track");
    console.log("The shipped WebM has no audio track; muting a source track is not covered by this fixture.");
  }

  // A link into the folder opens the panel it names, and the list afterwards is
  // not a panel in the address.
  // A link into the folder opens the panel it names; the address then follows
  // the panel, and a reload keeps both — an address that names a panel has to
  // be a place a visitor can send, not a moment that is already over.
  await page.goto(`${base}/os/desktop/?win=tools&tool=raster`, { waitUntil: "domcontentloaded" });
  await page.locator('.win[data-win="tools"] .wb-head b').waitFor({ timeout: 20000 });
  assert.equal(await page.locator('.win[data-win="tools"] .wb-head b').innerText(), "RASTER.TXT", "the link opens the panel it names");
  await page.getByRole("button", { name: /Folders/ }).click();
  await page.waitForFunction(() => !window.location.search.includes("tool="), undefined, { timeout: 10000 });
  assert.ok(!page.url().includes("tool="), `the list leaves no panel in the address (${page.url()})`);

  await page.goto(`${base}/os/desktop/?win=tools&tool=raster`, { waitUntil: "domcontentloaded" });
  await page.locator('.win[data-win="tools"] .wb-head b').waitFor({ timeout: 20000 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator('.win[data-win="tools"] .wb-head b').waitFor({ timeout: 20000 });
  assert.equal(await page.locator('.win[data-win="tools"] .wb-head b').innerText(), "RASTER.TXT", "a reload keeps the panel the address names");
  assert.ok(page.url().includes("tool=raster"), `the address still names the panel (${page.url()})`);
  await page.getByRole("button", { name: /Folders/ }).click();
  await page.waitForFunction(() => !window.location.search.includes("tool="), undefined, { timeout: 10000 });

  // The panel and the engine panel are two runs through one client: the folder
  // finished one, and a sample from the badge is the second. Both have to
  // answer, and the sample says which engine answered it.
  await page.locator(".tools-engine").click();
  await page.getByRole("button", { name: "Run a sample" }).click();
  await page.getByText(/One sample: \d+ms/).waitFor({ timeout: 30000 });
  const sample = await page.locator(".tools-engine-title").innerText();
  assert.match(sample, /Rust|JS/, `the engine panel names the engine (${sample})`);
  await page.getByRole("dialog", { name: "The workbench engine" }).getByRole("button", { name: "Close" }).click();

  // Two slots, in parallel: the panel sends two real pipelines in one task, so
  // the pool's second slot is the thing under test. The wall is held to the
  // runs' own durations — a serial pool answers with their sum, a shared one
  // with the slower of the two — so the fixture's absolute cost is measured by
  // nobody, and a fixture slow enough to overlap is not needed.
  await page.locator(".tools-engine").click();
  await page.getByRole("button", { name: "Run two at once" }).click();
  await page.getByText(/Two at once: \d+ms wall for \d+ms \+ \d+ms/).waitFor({ timeout: 60000 });
  const pair = /Two at once: (\d+)ms wall for (\d+)ms \+ (\d+)ms/.exec(
    await page.locator(".tools-engine-panel .tools-engine-pair").innerText(),
  );
  const [pairWall, firstRun, secondRun] = pair.slice(1).map(Number);
  assert.ok(
    pairWall * 4 <= (firstRun + secondRun) * 3,
    `the two runs shared the pool's slots (${pairWall}ms wall for ${firstRun}ms + ${secondRun}ms of work)`,
  );
  await page.getByRole("dialog", { name: "The workbench engine" }).getByRole("button", { name: "Close" }).click();

  // A thumb-width bar with three tabs is the one width where the folder could
  // scroll sideways instead of wrapping: 320px is where that would show.
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto(`${base}/os/desktop/`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "TOOLS" }).click({ force: true });
  await page.locator('.win[data-win="tools"] .tools-smart').waitFor();
  const sideways = await page.evaluate(() => {
    const el = document.querySelector('.win[data-win="tools"]');
    return el ? el.scrollWidth - el.clientWidth : -1;
  });
  assert.ok(sideways <= 1, `the folder does not scroll sideways on a thumb (${sideways}px)`);

  // STUDIO.TXT's side-by-side diff on the same thumb: two columns of one word
  // each is not a comparison, so the pair has to stack into one column. The
  // computed track count is what says which of the two it is.
  await page.goto(`${base}/os/desktop/?win=tools&tool=studio`, { waitUntil: "domcontentloaded" });
  await page.locator(".win[data-win='tools'] #wb-left").waitFor({ timeout: 20000 });
  await page.locator("#wb-left").fill("one\ntwo");
  await page.locator("#wb-right").fill("one\nTWO");
  await page.getByRole("button", { name: "Side by side" }).click();
  const tracks = () =>
    page.evaluate(() => {
      const el = document.querySelector(".wb-diff-pair");
      if (!el) return -1;
      return getComputedStyle(el).gridTemplateColumns.split(" ").length;
    });
  assert.equal(await tracks(), 1, "a paired diff stacks into one column on a thumb");
  await page.setViewportSize({ width: 1280, height: 900 });
  assert.equal(await tracks(), 2, "a paired diff is two columns on a desk");

  // The walked room. Movement is held until the game itself reports the prop in
  // reach, so the assertion waits on the room rather than on a guessed travel
  // duration. Only the walk that starts at the spawn is taken: turning is a rate
  // per simulation step, so the same 220ms hold is a different heading on a cold
  // first second than on a warm one, and a visited prop is not worth an assertion
  // that fails when the machine is busy. The rest of the room is read through
  // controls that do not depend on a heading.
  await page.goto(`${base}/os/?mode=room`, { waitUntil: "domcontentloaded" });
  // The HUD is the room's own nameplate: the district card says where the
  // player is standing, and the radar draws the map beside it.
  const district = page.locator(".rw-district .rw-card-label");
  await district.waitFor({ timeout: 20000 });
  assert.equal(await district.innerText(), "PENTHOUSE STUDIO", "the room names the place the player is standing in");
  await page.locator(".rw-map").waitFor();
  await walkToPrompt("BOOT SHYCODELIX OS");
  await usePrompt();
  await page.waitForURL((url) => url.pathname.endsWith("/os/desktop/") && url.searchParams.get("from") === "room", { timeout: 15000 });
  await page.locator(".room-back").waitFor({ timeout: 15000 });

  // The door back is a real address, not a one-way trip: the desk it opened from
  // is one press away, and pressing it returns to the room on the site.
  await page.locator(".room-back").click();
  await page.waitForURL((url) => url.pathname.endsWith("/os/"), { timeout: 15000 });
  await page.locator(".room").waitFor({ timeout: 20000 });
  assert.equal(await page.locator(".rw").count(), 0, "the door back leaves the walk");

  // The city past the room's doorway is the generated one. Fast travel is how a
  // visitor reaches a district without driving there, and the district it lands
  // in has to be the district the menu named: the HUD label and the car's
  // position are two readings of the same `zoneAt`.
  await page.goto(`${base}/os/?mode=room&debug=1`, { waitUntil: "domcontentloaded" });
  const placeLabel = page.locator(".rw-district .rw-card-label");
  await placeLabel.waitFor({ timeout: 25000 });
  await page.locator(".rw-actions .rw-btn").first().waitFor({ timeout: 20000 });
  assert.equal(await placeLabel.innerText(), "PENTHOUSE STUDIO", "the room is where the walk starts");
  await page.keyboard.press("Escape");
  await page.locator(".ow-pause").waitFor({ timeout: 15000 });
  await page.locator('.ow-travel button', { hasText: "Hillside Switchbacks" }).click();
  await page.waitForTimeout(1200);
  assert.equal(await placeLabel.innerText(), "HILLSIDE SWITCHBACKS", "the district card names the district travelled to");
  const landed = await page.evaluate(() => window.__avante?.());
  assert.ok(landed?.car?.active, "district travel puts the visitor in the car");
  assert.ok(Math.hypot(landed.car.x, landed.car.z) > 24, `the car left the room (${landed.car.x}, ${landed.car.z})`);
  // A held throttle has to move the car on generated ground, not just in the
  // room: collision here comes from the chunk the car is standing in.
  const before = { x: landed.car.x, z: landed.car.z };
  await page.evaluate(async () => {
    for (let index = 0; index < 40; index += 1) {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "w", repeat: true }));
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
  });
  const driven = await page.evaluate(() => window.__avante?.());
  const travelled = Math.hypot(driven.car.x - before.x, driven.car.z - before.z);
  assert.ok(travelled > 0.5, `the car drives on the streamed city (${travelled.toFixed(2)} units)`);

  // The phone is where the map lives, and the map is drawn from the generator
  // rather than shipped as a picture: a canvas with nothing on it is a phone
  // showing a blank sheet, which is what this checks against.
  await page.keyboard.press("m");
  await page.locator(".ow-phone").waitFor({ timeout: 15000 });
  const lit = await page.evaluate(() => {
    const canvas = document.querySelector(".ow-phone-map");
    const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    let painted = 0;
    for (let index = 3; index < data.length; index += 4) if (data[index] > 0) painted += 1;
    return painted / (canvas.width * canvas.height);
  });
  assert.ok(lit > 0.5, `the phone draws the city (${Math.round(lit * 100)}% of the glass)`);
  assert.equal(await page.locator(".ow-phone .ow-travel button").count(), 5, "every district is on the phone");
  // The overlay's motion is Rune's spring, sampled into a CSS `linear()` easing:
  // if the token sheet ever stops loading, this is a cubic-bezier again.
  // The flow runs under reduced motion, so the springs are asked for with the
  // preference lifted and then put back: both halves of the contract are the
  // point — a spring when it is wanted, nothing when it is not.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const motion = await page.evaluate(() => {
    const style = getComputedStyle(document.querySelector(".ow-phone"));
    const root = getComputedStyle(document.documentElement);
    return {
      name: style.animationName,
      ease: style.animationTimingFunction,
      token: root.getPropertyValue("--rune-spring-snap").trim().length,
      duration: root.getPropertyValue("--rune-duration-snap").trim(),
    };
  });
  assert.equal(motion.name, "runeSettle", "the overlay arrives on the token's spring");
  assert.ok(motion.ease.startsWith("linear("), `the easing is the sampled spring (${motion.ease.slice(0, 24)}…)`);
  assert.ok(motion.token > 20, "the token sheet is loaded, not a fallback");
  // Seconds or milliseconds: a token sheet may write either, and the point is
  // that the token resolved to a time at all rather than to an empty value.
  assert.match(motion.duration, /^\.?\d+(?:\.\d+)?m?s$/, `and the duration is a real one (${motion.duration})`);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const still = await page.evaluate(() => ({
    name: getComputedStyle(document.querySelector(".ow-phone")).animationName,
    duration: getComputedStyle(document.documentElement).getPropertyValue("--rune-duration-settle").trim(),
  }));
  assert.equal(still.name, "none", "a reader who asked for less motion gets none of the spring");
  assert.equal(still.duration, "1ms", "and the tokens collapse rather than disappear");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector(".ow-phone"), undefined, { timeout: 5000 });

  // The props the room promises are on the desk as well as in the room: the rig
  // opens the specs window, and its deep link is the address the prop promises.
  // The TV's skit is read in its own section below, from the same address.
  await page.goto(`${base}/os/desktop/?win=specs`, { waitUntil: "domcontentloaded" });
  await page.locator('.win[data-win="specs"]').waitFor({ timeout: 20000 });

  await page.goto(`${base}/os/desktop/?win=kit`, { waitUntil: "domcontentloaded" });
  await page.locator('.win[data-win="kit"] .kit').waitFor({ timeout: 20000 });

  // The HUD's switches are controls, not decor: each flips its own state. The
  // stream line is the room's scene state, and the low-poly switch is the PS1
  // look the district grew up with, kept as a toggle.
  await page.goto(`${base}/os/?mode=room`, { waitUntil: "domcontentloaded" });
  await page.locator(".rw").waitFor({ timeout: 20000 });
  assert.match(await page.locator(".rw-radio .rw-card-sub").innerText(), /STREAM (LIVE|OFF)/, "the room reports its stream scene");
  const sound = page.locator(".rw-btn[aria-pressed]", { hasText: "Sound" });
  const soundBefore = await sound.getAttribute("aria-pressed");
  await sound.click();
  const soundAfter = await sound.getAttribute("aria-pressed");
  assert.notEqual(soundBefore, soundAfter, "the sound switch flips its own state");
  const lowPoly = page.locator(".rw-btn[aria-pressed]", { hasText: "Low-poly" });
  const lowPolyBefore = await lowPoly.getAttribute("aria-pressed");
  await lowPoly.click();
  const lowPolyAfter = await lowPoly.getAttribute("aria-pressed");
  assert.notEqual(lowPolyBefore, lowPolyAfter, "the low-poly switch flips its own state");

  // NIGHT_RUN.EXE: the corridor is played for a wreck, and the best survives a
  // reload — the two things a score is for. Steering into a fixed lane is how
  // the wreck arrives; the spawn guard keeps one lane open, not all three.
  await page.goto(`${base}/os/desktop/?win=nightrun`, { waitUntil: "domcontentloaded" });
  const run = page.locator('.win[data-win="nightrun"]');
  await run.locator(".run-canvas").waitFor({ timeout: 20000 });
  await run.getByRole("button", { name: "Start engine" }).click();
  await run.getByRole("button", { name: "Lane left" }).click();
  await run.locator(".px-overlay").filter({ hasText: "The corridor won." }).waitFor({ timeout: 90000 });
  const wrecked = Number((await run.locator(".px-hud span").nth(1).locator("b").innerText()).replace(/\D/g, ""));
  assert.ok(wrecked > 0, `a wreck keeps its distance (${wrecked})`);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator('.win[data-win="nightrun"] .px-hud').waitFor({ timeout: 20000 });
  const kept = Number((await page.locator('.win[data-win="nightrun"] .px-hud span').nth(1).locator("b").innerText()).replace(/\D/g, ""));
  assert.equal(kept, wrecked, "the best distance survives a reload");

  // The workbench remembers its recent tools, and the memory survives a
  // reload: the list a visitor used once is the list they come back to.
  await page.goto(`${base}/os/desktop/?win=tools`, { waitUntil: "domcontentloaded" });
  await page.locator('.win[data-win="tools"] .tools-recent button').first().waitFor({ timeout: 20000 });
  const recentBefore = await page.locator('.win[data-win="tools"] .tools-recent button').allInnerTexts();
  assert.ok(recentBefore.length > 0, "a used tool is listed as recent");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator('.win[data-win="tools"] .tools-recent button').first().waitFor({ timeout: 20000 });
  const recentAfter = await page.locator('.win[data-win="tools"] .tools-recent button').allInnerTexts();
  assert.deepEqual(recentAfter, recentBefore, "the recent list does not drift after a reload");

  // The boundary's fixture: the error window opens already throwing, and the
  // desk — taskbar, Start button, the fault notice — outlives it. The window is
  // reloaded rather than the page: a fault is one program's, not the desk's.
  await page.goto(`${base}/os/desktop/?win=error&fault=1`, { waitUntil: "domcontentloaded" });
  const fault = page.locator(".win-fault");
  await fault.waitFor({ timeout: 20000 });
  assert.match(await fault.innerText(), /stopped/i, "the fault notice names the window");
  assert.ok(await page.locator(".startbtn").count(), "the taskbar outlives a window's fault");
  await fault.getByRole("button", { name: "Reload this app" }).click();
  await page.locator('.win[data-win="error"] .px-note').waitFor({ timeout: 10000 });
  assert.equal(await page.locator(".win-fault").count(), 0, "reloading the app clears the fault");
  await page.locator('.win[data-win="error"] button[aria-label="Close"]').click();

  // SKULLMUG_TV.EXE: one press of X lands on the line a sticker lives on,
  // reading it to the end grants the sticker, the dialogue is a status a
  // screen reader reads, and no TOOLS window opened.
  await page.goto(`${base}/os/desktop/?win=skullmug`, { waitUntil: "domcontentloaded" });
  const skit = page.locator('.win[data-win="skullmug"]');
  await skit.locator(".sm-box[role='status']").waitFor({ timeout: 20000 });
  await page.keyboard.press("x");
  // The caret empties when the line is fully typed — the moment a sticker can
  // be granted. Waiting on the text, not the clock, is what keeps this stable.
  await page.waitForFunction(() => {
    const caret = document.querySelector(".sm-caret");
    return !!caret && !caret.textContent.length;
  }, undefined, { timeout: 6000 });
  await skit.locator('.sm-sticker[data-found="true"]').first().waitFor({ timeout: 10000 });
  const foundSticker = await skit.locator('.sm-sticker[data-found="true"]').first().innerText();
  assert.ok(foundSticker.trim().length > 0, `a read line grants its sticker (${foundSticker})`);
  assert.equal(await page.locator('.win[data-win="tools"] .sm-box').count(), 0, "the skit stays out of the workbench");
  await skit.locator('button[aria-label="Close"]').click();

  // WANGAN.EXE: the cabinet drives on the engine's one vehicle solver, and its
  // race view draws through the same 2D pass every frame. A held throttle has
  // to reach real speed through the gearbox, and the draw loop has to survive
  // it: a first-frame throw used to leave this HUD at zero forever, which is
  // exactly what this section is here to catch.
  await page.goto(`${base}/os/desktop/?win=wangan`, { waitUntil: "domcontentloaded" });
  // A background tab gets its animation frames throttled to about one a second,
  // and the cabinet's step is capped per frame: seven seconds of held throttle
  // in a background tab is a few metres of road. The tab is brought forward so
  // the run is measured at the frame rate a visitor actually gets.
  await page.bringToFront();
  const cabinet = page.locator('.win[data-win="wangan"]');
  await cabinet.waitFor({ timeout: 20000 });
  await page.evaluate(() => {
    const dialog = document.querySelector('.win[data-win="welcome"]');
    if (dialog) [...dialog.querySelectorAll("button")].at(-1)?.click();
  });
  // The frame mounts before its program does (every window is a lazy chunk), so
  // the card is waited for, then clicked through the DOM: the welcome dialog
  // can still be over the desk at this point.
  await cabinet.getByRole("button", { name: /Insert card/i }).waitFor({ timeout: 20000 });
  const carded = await page.evaluate(() => {
    const start = [...document.querySelectorAll('.win[data-win="wangan"] button')]
      .find((button) => /Insert card/i.test(button.textContent));
    start?.click();
    return Boolean(start);
  });
  assert.ok(carded, "the cabinet offers its card");
  // A saved desktop can come back with the cabinet behind another window, and
  // the arcade games only take the keyboard when they are the top window: the
  // window is clicked shut-cap first, the way a visitor brings one forward.
  await cabinet.locator(".wmm-head").click({ timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(800);
  // A held key repeats itself, so the throttle is held the same way a keyboard
  // holds it, and the run is watched rather than clocked: a headless tab can
  // have its frames throttled, and the cabinet's step is capped per frame, so
  // the only honest target is the speed itself, not a number of seconds.
  const raced = await page.evaluate(async () => {
    const read = () => {
      const node = document.querySelector('.win[data-win="wangan"] [role="status"]');
      const found = /(\d+) kilometres per hour, gear (\d+)/.exec(node?.textContent || "");
      return found ? { kmh: Number(found[1]), gear: Number(found[2]), text: node.textContent } : null;
    };
    const deadline = performance.now() + 45000;
    let seen = read() || { kmh: 0, gear: 0, text: "" };
    while (performance.now() < deadline) {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "w", repeat: true }));
      await new Promise((resolve) => setTimeout(resolve, 80));
      seen = read() || seen;
      if (seen.kmh > 150 && seen.gear >= 3) return { ...seen, ok: true };
    }
    return { ...seen, ok: false };
  });
  assert.ok(raced.ok, `a held throttle reaches speed (${raced.kmh} km/h in gear ${raced.gear}: "${raced.text}")`);

  // The taskbar's tab at 360px: the engine tag is whole and the bar scrolls
  // rather than clipping the name mid-word.
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`${base}/os/desktop/?win=tools`, { waitUntil: "domcontentloaded" });
  await page.locator('.win[data-win="tools"] .tools-smart').waitFor({ timeout: 20000 });
  const tabWhole = await page.evaluate(() => {
    const tab = [...document.querySelectorAll(".task .tabs button")].find((el) => el.textContent.includes("TOOLS"));
    if (!tab) return -1;
    return tab.scrollWidth - tab.clientWidth;
  });
  assert.ok(tabWhole >= 0 && tabWhole <= 1, `the taskbar's tab is whole at 360px (${tabWhole}px clipped)`);
  await page.setViewportSize({ width: 1280, height: 900 });

  await crossBrowserSmokeSuite();
  // The deliberate fault is the only error this flow allows, and it was checked
  // where it happened.
  const unexpectedErrors = pageErrors.filter((message) => !/threw, on purpose/.test(message));
  assert.deepEqual(unexpectedErrors, [], `no uncaught browser errors: ${unexpectedErrors.join("; ")}`);
  console.log(
    "Workbench browser flows passed: paste and file routing, error recovery, extension fallback, image/ASCII, " +
      "the raster divider, the taskbar's engine tag, a PDF written and read back, a deep link, WAV trimming, " +
      "muted video export, the room's BOOT prompt and its door back, a window's fault and its reload, the skit's " +
      "sticker and its isolation, the cabinet reaching speed through its gears, a district reached and driven, the phone's map, and the cross-browser smoke."
  );
} catch (error) {
  // A failure two hundred lines in is a step, not a cause: the page's own
  // errors are what say why, and the log tail is the only part that is read.
  console.error(`Workbench browser flows failed: ${error?.message || error}`);
  console.error(`Page errors: ${pageErrors.join(" | ") || "none"}`);
  console.error(`Console errors: ${pageConsole.join(" | ") || "none"}`);
  throw error;
} finally {
  await browser.close();
}
