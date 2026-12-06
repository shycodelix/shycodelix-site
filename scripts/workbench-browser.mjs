import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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

async function holdKey(key, duration) {
  await page.keyboard.down(key);
  try {
    await page.waitForTimeout(duration);
  } finally {
    await page.keyboard.up(key);
  }
}

async function walkToPrompt(label, turnLeftMs = 0) {
  const view = page.locator(".rw-view");
  await view.waitFor({ timeout: 20000 });
  await view.focus();
  if (turnLeftMs) await holdKey("ArrowLeft", turnLeftMs);
  await page.keyboard.down("w");
  try {
    await page.locator(".rw-prompt").filter({ hasText: label }).waitFor({ timeout: 15000 });
  } finally {
    await page.keyboard.up("w");
  }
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
  return page.evaluate(async () => {
    if (!HTMLCanvasElement.prototype.captureStream || typeof MediaRecorder !== "function") return null;
    const mime = ["video/webm;codecs=vp8,opus", "video/webm;codecs=vp8", "video/webm"].find((type) => MediaRecorder.isTypeSupported(type));
    if (!mime) return null;
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 36;
    const context = canvas.getContext("2d");
    const audioContext = new AudioContext();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const destination = audioContext.createMediaStreamDestination();
    gain.gain.value = 0.05;
    oscillator.frequency.value = 440;
    oscillator.connect(gain).connect(destination);
    oscillator.start();
    await audioContext.resume();
    const videoStream = canvas.captureStream(0);
    const videoTrack = videoStream.getVideoTracks()[0];
    if (typeof videoTrack?.requestFrame !== "function") return null;
    const audioTracks = destination.stream.getAudioTracks();
    const stream = new MediaStream([videoTrack, ...audioTracks]);
    const recorder = new MediaRecorder(stream, { mimeType: mime });
    const chunks = [];
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    const stopped = new Promise((resolve) => { recorder.onstop = resolve; });
    recorder.start();
    for (let frame = 0; frame < 18; frame += 1) {
      context.fillStyle = frame % 2 ? "#39d353" : "#1f6bd0";
      context.fillRect(0, 0, canvas.width, canvas.height);
      videoTrack.requestFrame();
      await new Promise((resolve) => setTimeout(resolve, 55));
    }
    recorder.stop();
    await stopped;
    oscillator.stop();
    stream.getTracks().forEach((track) => track.stop());
    await audioContext.close();
    const blob = new Blob(chunks, { type: recorder.mimeType || mime });
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    return { type: blob.type, base64: dataUrl.split(",")[1], audioTracks: audioTracks.length };
  });
}

async function crossBrowserSmoke(engine, name, oversizedText) {
  const runner = await engine.launch({ headless: true });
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
    await smoke.getByText(/That file is not one the folder reads yet/).waitFor();

    await picker().setInputFiles({ name: "large.txt", mimeType: "text/plain", buffer: oversizedText });
    await smoke.getByText(/Text files over 10 MiB are too large/).waitFor();

    // A generic MIME type must use the extension map, then the successful
    // handoff proves both errors left the picker usable.
    await picker().setInputFiles({ name: "settings.json", mimeType: "application/octet-stream", buffer: Buffer.from('{"fallback":true}') });
    await waitForValue("#wb-draft", '{"fallback":true}');
    await smoke.getByRole("button", { name: /Folders/ }).click();
    await smoke.locator('.win[data-win="tools"] .tools-smart').waitFor();
    await picker().setInputFiles({ name: "second-handoff.md", mimeType: "application/octet-stream", buffer: Buffer.from("Second handoff kept the new text.") });
    await waitForValue("#wb-draft", "Second handoff kept the new text.");
    assert.deepEqual(errors, [], `${name} has no uncaught browser errors: ${errors.join("; ")}`);
    console.log(`${name} workbench smoke passed: unsupported/oversized rejection, extension MIME fallback, recovery and repeated handoffs.`);
    await context.close();
  } finally {
    await runner.close();
  }
}

async function crossBrowserSmokeSuite() {
  const oversizedText = Buffer.alloc(10 * 1024 * 1024 + 1, 97);
  for (const [name, engine] of [["Chromium", chromium], ["Firefox", firefox], ["WebKit", webkit]]) {
    await crossBrowserSmoke(engine, name, oversizedText);
  }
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

  // The tab that names the window says where its work ran: appended to TOOLS,
  // from the same event the badge in the folder reads.
  await page.waitForFunction(
    () => [...document.querySelectorAll(".task .tabs button")].some((button) => /^TOOLS · (Rust|JS)/.test(button.textContent.trim())),
    undefined,
    { timeout: 20000 }
  );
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
  assert.ok(video, "Chromium can create a tiny video fixture for the export check");
  assert.ok(video.audioTracks > 0, "the video fixture includes audio so mute can be verified");
  let source = Buffer.from(video.base64, "base64");
  const ebmlId = Buffer.from([0x1a, 0x45, 0xdf, 0xa3]);
  const segmentId = Buffer.from([0x18, 0x53, 0x80, 0x67]);
  const infoId = Buffer.from([0x15, 0x49, 0xa9, 0x66]);
  let segmentAt = source.indexOf(segmentId);
  if (segmentAt < 0) {
    // Some recorder builds leave a bare EBML header before the media payload.
    // Add its missing Segment wrapper; playback below still proves the fixture.
    const headerAt = source.indexOf(ebmlId);
    assert.equal(
      headerAt,
      0,
      `the recorder fixture starts with an EBML header (type=${video.type}, bytes=${source.length}, prefix=${source.subarray(0, 24).toString("hex")})`,
    );
    const firstSize = source[headerAt + ebmlId.length];
    let sizeWidth = 1;
    while (sizeWidth <= 8 && !(firstSize & (0x80 >> (sizeWidth - 1)))) sizeWidth += 1;
    assert.ok(sizeWidth <= 8, "the EBML header has a valid size field");
    let headerSize = firstSize & (0xff >> sizeWidth);
    for (let index = 1; index < sizeWidth; index += 1) {
      headerSize = headerSize * 256 + source[headerAt + ebmlId.length + index];
    }
    const headerEnd = headerAt + ebmlId.length + sizeWidth + headerSize;
    assert.ok(headerEnd <= source.length, "the EBML header fits in the recorder output");
    source = Buffer.concat([
      source.subarray(0, headerEnd),
      segmentId,
      Buffer.from([0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]),
      source.subarray(headerEnd),
    ]);
    segmentAt = headerEnd;
  }
  const segmentSizeAt = segmentAt + 4;
  assert.equal(source[segmentSizeAt], 0x01, "the fixture Segment uses an eight-byte size");
  assert.ok(source.subarray(segmentSizeAt + 1, segmentSizeAt + 8).every((byte) => byte === 0xff), "the fixture Segment size is unknown");
  const segmentPayloadAt = segmentSizeAt + 8;
  const infoAt = source.indexOf(infoId, segmentPayloadAt);
  const duration = Buffer.alloc(11);
  duration.set([0x44, 0x89, 0x88]);
  duration.writeDoubleBE(1000, 3); // one second at WebM's default 1 ms timecode scale
  let fixture;
  if (infoAt >= segmentPayloadAt) {
    const sizeAt = infoAt + infoId.length;
    const infoSize = source[sizeAt] & 0x7f;
    assert.ok((source[sizeAt] & 0x80) && infoSize + duration.length < 0x7f, "the fixture Info size fits a one-byte EBML size");
    const infoEnd = sizeAt + 1 + infoSize;
    fixture = Buffer.concat([source.subarray(0, infoEnd), duration, source.subarray(infoEnd)]);
    fixture[sizeAt] = 0x80 | (infoSize + duration.length);
  } else {
    const info = Buffer.concat([infoId, Buffer.from([0x80 | duration.length]), duration]);
    fixture = Buffer.concat([source.subarray(0, segmentPayloadAt), info, source.subarray(segmentPayloadAt)]);
  }
  // `clip` above is the divider's clip-path reading; this is the video fixture
  // itself, so it keeps a name of its own.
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
  assert.equal(outputAudioTracks, 0, "the muted export has no audio track");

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
  await page.getByRole("button", { name: "Close" }).click();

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

  // The walked room: movement runs until the game itself reports the target in
  // reach, not for a guessed travel duration. Turning is a short bounded hold;
  // each walk ends on a prompt, so frame-rate variance cannot send the player
  // through a prop before the assertion sees it.
  await page.goto(`${base}/os/?mode=room`, { waitUntil: "domcontentloaded" });
  await page.locator(".rw-badge").filter({ hasText: "ROOM 03_LAB" }).waitFor({ timeout: 20000 });
  await page.locator(".rw-map").waitFor();
  await walkToPrompt("BOOT SHYCODELIX OS");
  await page.keyboard.press("e");
  await page.waitForURL((url) => url.pathname.endsWith("/os/desktop/") && url.searchParams.get("from") === "room", { timeout: 15000 });
  await page.locator(".room-back").waitFor({ timeout: 15000 });

  // From the spawn, a shallow left turn lines up the tower; E must land on the
  // address the prop promises, not merely draw a plausible prompt.
  await page.goto(`${base}/os/?mode=room`, { waitUntil: "domcontentloaded" });
  await walkToPrompt("INSPECT THE RIG", 220);
  await page.keyboard.press("e");
  await page.waitForURL((url) => url.pathname.endsWith("/os/desktop/") && url.searchParams.get("win") === "specs", { timeout: 15000 });
  await page.locator('.win[data-win="specs"]').waitFor({ timeout: 15000 });

  // Walk a little north first so the TV, not the arcade cabinet in front of it,
  // owns the prompt as the player passes. Then wait for the TV prompt itself.
  await page.goto(`${base}/os/?mode=room`, { waitUntil: "domcontentloaded" });
  await page.locator(".rw-view").waitFor({ timeout: 20000 });
  await page.locator(".rw-view").focus();
  await holdKey("w", 220);
  await walkToPrompt("TUNE SKULLMUG_TV.EXE", 720);
  await page.keyboard.press("e");
  await page.waitForURL((url) => url.pathname.endsWith("/os/desktop/") && url.searchParams.get("win") === "skullmug", { timeout: 15000 });
  await page.locator('.win[data-win="skullmug"] .sm-box').waitFor({ timeout: 15000 });

  // The microphone toggles the room's stream scene; KIT is a separate desktop
  // window with its own deep link, not the microphone's action.
  await page.goto(`${base}/os/?mode=room`, { waitUntil: "domcontentloaded" });
  await walkToPrompt("TOGGLE LIVE STREAM SCENE", 160);
  await page.keyboard.press("e");
  await page.waitForFunction(() => document.querySelector(".rw-badge")?.textContent.includes("STREAM LIVE"), undefined, { timeout: 10000 });
  await page.keyboard.press("e");
  await page.waitForFunction(() => document.querySelector(".rw-badge")?.textContent.includes("STREAM OFF"), undefined, { timeout: 10000 });
  await page.goto(`${base}/os/desktop/?win=kit`, { waitUntil: "domcontentloaded" });
  await page.locator('.win[data-win="kit"] .kit').waitFor({ timeout: 20000 });

  // A switch that is a control, not decor: pressing it flips its own state.
  await page.goto(`${base}/os/?mode=room`, { waitUntil: "domcontentloaded" });
  await page.locator(".rw-view").waitFor({ timeout: 20000 });
  const jitterBefore = await page.locator(".rw-btn[aria-pressed]").first().getAttribute("aria-pressed");
  await page.locator(".rw-btn", { hasText: "PSX" }).click();
  const jitterAfter = await page.locator(".rw-btn[aria-pressed]", { hasText: "PSX" }).getAttribute("aria-pressed");
  assert.notEqual(jitterBefore, jitterAfter, "the PSX switch flips its own state");
  await page.keyboard.press("Escape");
  await page.waitForURL(/\/os\/?$/, { timeout: 10000 });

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
  // desk — taskbar, Start button, the fault notice — outlives it. Reloading
  // the app remounts just that window.
  await page.goto(`${base}/os/desktop/?win=error&fault=1`, { waitUntil: "domcontentloaded" });
  await page.locator(".win-fault").waitFor({ timeout: 20000 });
  assert.ok(await page.locator(".startbtn").count(), "the taskbar outlives a window's fault");
  const faultText = await page.locator(".win-fault").innerText();
  assert.match(faultText, /stopped/i, "the fault notice names the window");
  await page.locator(".win-fault button", { hasText: "Reload this app" }).click();
  await page.locator('.win[data-win="error"] .px-note').waitFor({ timeout: 10000 });
  assert.ok(!(await page.locator(".win-fault").count()), "reloading the app clears the fault");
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
  assert.equal(await page.locator('.win[data-win="tools"]').count(), 0, "the skit never opens a TOOLS window");
  await skit.locator('button[aria-label="Close"]').click();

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
  assert.deepEqual(pageErrors, [], `no uncaught browser errors: ${pageErrors.join("; ")}`);
  console.log("Workbench browser flows passed: paste and file routing, error recovery, extension fallback, image/ASCII, the raster divider, the taskbar's engine tag, a PDF written and read back, a deep link, WAV trimming and muted video export.");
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
