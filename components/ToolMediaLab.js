"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { bytes as humanBytes } from "../lib/nerd";
import { FORMATS, parseSubs } from "../lib/subs";
import { encodeWav, normalise, trimSamples } from "../lib/wav";
import { nameFor, saveBlob } from "../lib/save";
import { mediaType } from "../lib/tools";
import FileDrop from "./FileDrop";
import { audioPeaks, audioWav } from "../lib/wasm/client";

/* ---------------------------------------------------------------------------
   TOOLS/ — MEDIA.EXE

   Six things a clip needs before it goes anywhere: a waveform to show, a still
   to keep, a trim with fades at either end, a recording from the microphone or
   the screen, a subtitle file in the shape somebody else's player wants, and a
   straight answer about what the file is.

   The audio is decoded by the browser's own decoder and the trim is written as
   16-bit WAV. Video trim and mute capture the local player into MediaRecorder;
   support varies by browser, and the original file is never changed.
   --------------------------------------------------------------------------- */

const TABS = ["Waveform", "Frame", "Trim", "Record", "Subs", "Info"];
const BARS = 240;

const SUFFIX = { srt: "srt", vtt: "vtt", ass: "ass", plain: "txt" };

function peaksOf(data, bars = BARS) {
  const values = [];
  const block = Math.max(1, Math.floor(data.length / bars));
  for (let i = 0; i < bars; i += 1) {
    let peak = 0;
    const start = i * block;
    for (let j = 0; j < block; j += 1) {
      const value = Math.abs(data[start + j] || 0);
      if (value > peak) peak = value;
    }
    values.push(peak);
  }
  return values;
}

export default function ToolMediaLab({ onBack, initialPayload }) {
  const [tab, setTab] = useState("Waveform");
  const [kind, setKind] = useState("");
  const [url, setUrl] = useState("");
  const [info, setInfo] = useState(null);
  const [at, setAt] = useState("1");
  const [still, setStill] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [trim, setTrim] = useState({ start: "0", end: "", fadeIn: "0.1", fadeOut: "0.2", level: true });
  const [live, setLive] = useState(false);
  const [recording, setRecording] = useState(null);
  const [subsText, setSubsText] = useState("");
  const [subsTarget, setSubsTarget] = useState("vtt");
  const [videoCut, setVideoCut] = useState({ start: "0", end: "", mute: false });
  const [videoOutput, setVideoOutput] = useState(null);
  const [videoExporting, setVideoExporting] = useState(false);

  const wave = useRef(null);
  const video = useRef(null);
  const stillCanvas = useRef(null);
  const urls = useRef([]);
  const audioData = useRef(null);
  const fileName = useRef("recording");
  const recorder = useRef(null);
  const videoRecorder = useRef(null);
  const videoStream = useRef(null);
  // Which clock is watching for the end of a trimmed export: a video frame
  // callback where the browser has one, a paint frame otherwise.
  const videoFrame = useRef(0);
  const videoFrameKind = useRef("rvfc");

  // Every blob this window made goes when the window does. A per-render
  // cleanup would revoke the file still on screen, which is exactly the kind of
  // bug a video element makes impossible to see from the code alone.
  const remember = (value) => {
    urls.current.push(value);
    return value;
  };

  useEffect(() => () => {
    urls.current.forEach((value) => URL.revokeObjectURL(value));
    recorder.current?.stream?.getTracks?.().forEach((track) => track.stop());
    const encoding = videoRecorder.current;
    videoRecorder.current = null;
    if (encoding?.state !== "inactive") encoding?.stop();
    videoStream.current?.getTracks().forEach((track) => track.stop());
    videoStream.current = null;
  }, []);

  function paintWave(values) {
    const canvas = wave.current;
    if (!canvas) return;
    const width = 720;
    const height = 160;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    context.fillStyle = "#0b0912";
    context.fillRect(0, 0, width, height);
    const middle = height / 2;
    const step = width / values.length;
    context.fillStyle = "#8ef7b0";
    values.forEach((peak, index) => {
      const bar = Math.max(2, Math.round(peak * middle * 1.8));
      context.fillRect(Math.round(index * step), Math.round(middle - bar / 2), Math.max(2, Math.round(step) - 1), bar);
    });
    context.strokeStyle = "rgba(255, 216, 138, 0.45)";
    context.beginPath();
    context.moveTo(0, middle);
    context.lineTo(width, middle);
    context.stroke();
  }

  async function readAudio(file) {
    setBusy(true);
    try {
      const buffer = await file.arrayBuffer();
      // An offline context decodes without needing a gesture and without
      // opening an output device, so a sound is read before it is played.
      const context = new OfflineAudioContext(1, 44100, 44100);
      const audio = await context.decodeAudioData(buffer);
      const channels = [];
      for (let channel = 0; channel < audio.numberOfChannels; channel += 1) {
        channels.push(audio.getChannelData(channel));
      }
      // The samples stay for the trim, which is why they are kept rather than
      // reduced to peaks: a waveform is a drawing, a trim is the audio itself.
      audioData.current = { channels, rate: audio.sampleRate, duration: audio.duration };
      // The engine reduces the samples to one bar each. It gets a copy: the
      // original array is what the trim exports, and a transferred buffer would
      // arrive on the other side and leave this one detached.
      const values = await audioPeaks(Float32Array.from(channels[0]), BARS)
        .then((out) => Array.from(out.peaks).slice(0, -1))
        .catch(() => peaksOf(channels[0]));
      setInfo({
        kind: "audio",
        duration: audio.duration,
        channels: audio.numberOfChannels,
        rate: audio.sampleRate,
      });
      setTrim((current) => ({ ...current, start: "0", end: audio.duration.toFixed(2) }));
      paintWave(values);
      setNote(`${values.length} bars of ${audio.duration.toFixed(2)}s, drawn in this tab`);
    } catch {
      setNote("The browser could not decode that audio. WAV, MP3, M4A and OGG all usually work.");
    } finally {
      setBusy(false);
    }
  }

  function read(picked) {
    if (!picked) return;
    const type = mediaType(picked);
    const isAudio = type.startsWith("audio/");
    const isVideo = type.startsWith("video/");
    if (!isAudio && !isVideo) {
      setNote("That is neither audio nor video. This window reads a recording.");
      return;
    }
    fileName.current = picked.name;
    audioData.current = null;
    if (url) URL.revokeObjectURL(url);
    setStill(null);
    setVideoOutput(null);
    setVideoCut({ start: "0", end: "", mute: false });
    setInfo({ kind: isAudio ? "audio" : "video", duration: 0 });
    setKind(isAudio ? "audio" : "video");
    setTab(isAudio ? "Waveform" : "Frame");
    setUrl(remember(URL.createObjectURL(picked)));
    setNote(`${picked.name} · ${humanBytes(picked.size)}${isAudio ? "" : " · waiting for the video's own header"}`);
    if (isAudio) readAudio(picked);
  }

  useEffect(() => {
    if (!initialPayload?.file || !["audio", "video"].includes(initialPayload.kind)) return;
    read(initialPayload.file);
  }, [initialPayload?.token]);

  function grab() {
    const element = video.current;
    if (!element) {
      setNote("Choose a video first.");
      return;
    }
    const duration = element.duration || 0;
    const wanted = Math.min(Math.max(0, Number(at) || 0), Math.max(0, duration - 0.05));
    // Setting the same time twice fires no seeked event, so a second grab at
    // the same second would paint nothing. A hair off is still the same frame.
    element.currentTime = Math.abs(element.currentTime - wanted) < 0.001 ? Math.max(0, wanted - 0.002) : wanted;
  }

  function paintStill() {
    const element = video.current;
    const canvas = stillCanvas.current;
    if (!element || !canvas || !element.videoWidth) return;
    canvas.width = element.videoWidth;
    canvas.height = element.videoHeight;
    canvas.getContext("2d").drawImage(element, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) {
        setNote("The browser would not write that frame.");
        return;
      }
      setStill((old) => {
        if (old?.url) URL.revokeObjectURL(old.url);
        return { url: remember(URL.createObjectURL(blob)), w: canvas.width, h: canvas.height, bytes: blob.size, at: element.currentTime || 0 };
      });
      setNote(`Frame at ${(element.currentTime || 0).toFixed(2)}s · ${canvas.width}×${canvas.height}`);
    }, "image/png");
  }

  // A trim is slicing the samples that are already decoded, so it costs one
  // copy and no encoder: fades are a gain ramp, the level pass is one divide.
  async function writeWav() {
    const data = audioData.current;
    if (!data) {
      setNote("Choose an audio file first — the trim reads the samples the decoder already gave it.");
      return;
    }
    try {
      const cut = data.channels.map((channel) => trimSamples(channel, data.rate, {
        start: Number(trim.start) || 0,
        end: Number(trim.end) || 0,
        fadeIn: Number(trim.fadeIn) || 0,
        fadeOut: Number(trim.fadeOut) || 0,
      }));
      const shaped = trim.level ? cut.map((channel) => normalise(channel)) : cut;
      // `trim_wav` writes a mono file by design, so a stereo trim keeps the
      // writer in `lib/wav.js` rather than silently dropping a channel.
      const wav = shaped.length === 1
        ? await audioWav(shaped[0], data.rate, 0, 0, 0, 0)
          .then((out) => out.wav)
          .catch(() => encodeWav(shaped, data.rate))
        : encodeWav(shaped, data.rate);
      saveBlob(new Blob([wav], { type: "audio/wav" }), nameFor(fileName.current, "wav"));
      setNote(`${(shaped[0].length / data.rate).toFixed(2)}s written as 16-bit WAV at ${data.rate} Hz.`);
    } catch (error) {
      setNote(String(error?.message || error));
    }
  }

  async function startRecording(source) {
    try {
      const media = navigator.mediaDevices;
      if (!media) {
        setNote("This browser has no capture API. Microphone and screen recording need one.");
        return;
      }
      const stream = source === "mic"
        ? await media.getUserMedia({ audio: true })
        : await media.getDisplayMedia({ video: true, audio: true });
      const made = new MediaRecorder(stream);
      const chunks = [];
      made.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      made.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunks, { type: made.mimeType || "audio/webm" });
        setRecording((old) => ({ blob, url: remember(URL.createObjectURL(blob)), bytes: blob.size, kind: source, type: made.mimeType }));
        setNote(`${source === "mic" ? "Microphone" : "Screen"} capture, ${humanBytes(blob.size)}. It was written in this tab.`);
      };
      made.start();
      recorder.current = made;
      setLive(true);
      setNote(source === "mic" ? "Recording the microphone. The tab holds it, nothing sends it." : "Recording the screen. Stop the browser's own share bar to finish.");
    } catch {
      setNote("The browser did not allow that capture. It needs a click, a secure page and permission — and a phone will often refuse the screen.");
    }
  }

  function stopRecording() {
    const made = recorder.current;
    if (!made) return;
    made.stop();
    recorder.current = null;
    setLive(false);
  }

  function stopVideoExport() {
    const frame = videoFrame.current;
    videoFrame.current = 0;
    if (frame && videoFrameKind.current === "rvfc") video.current?.cancelVideoFrameCallback?.(frame);
    else if (frame) cancelAnimationFrame(frame);
    const made = videoRecorder.current;
    if (!made || made.state === "inactive") {
      video.current?.pause();
      return;
    }
    made.stop();
    video.current?.pause();
  }

  async function exportVideo() {
    const element = video.current;
    if (!element || !Number.isFinite(element.duration)) {
      setNote("Choose a playable video first.");
      return;
    }
    const start = Number(videoCut.start);
    const end = videoCut.end === "" ? element.duration : Number(videoCut.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end > element.duration || start >= end) {
      setNote(`Choose a start and end inside the ${element.duration.toFixed(2)}s video; the start must come first.`);
      return;
    }
    if (!element.captureStream && !element.mozCaptureStream) {
      setNote("This browser cannot capture a local video for export. Try a current desktop browser.");
      return;
    }
    if (typeof window.MediaRecorder !== "function" || !window.MediaRecorder.isTypeSupported) {
      setNote("This browser has no supported video recorder, so it cannot export a trimmed clip.");
      return;
    }
    const mime = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
      "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
      "video/mp4",
    ].find((type) => window.MediaRecorder.isTypeSupported(type));
    if (!mime) {
      setNote("This browser cannot encode a video format it can export. No file was changed.");
      return;
    }

    element.pause();
    if (Math.abs(element.currentTime - start) > 0.02) {
      try {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error("The video did not seek to the chosen start.")), 5000);
          const done = () => { clearTimeout(timer); resolve(); };
          element.addEventListener("seeked", done, { once: true });
          element.currentTime = start;
        });
      } catch (error) {
        setNote(String(error?.message || error));
        return;
      }
    }

    let captured;
    let stream;
    try {
      const capture = element.captureStream || element.mozCaptureStream;
      captured = capture.call(element);
      const videoTracks = captured.getVideoTracks();
      if (!videoTracks.length) throw new Error("The browser did not provide a video track.");
      if (videoCut.mute) {
        captured.getAudioTracks().forEach((track) => track.stop());
        stream = new MediaStream(videoTracks);
      } else stream = captured;
    } catch (error) {
      captured?.getTracks().forEach((track) => track.stop());
      stream?.getTracks().forEach((track) => track.stop());
      setNote(`The browser could not capture this video: ${String(error?.message || error)}`);
      return;
    }

    const chunks = [];
    let made;
    try {
      made = new window.MediaRecorder(stream, { mimeType: mime });
    } catch (error) {
      stream.getTracks().forEach((track) => track.stop());
      setNote(`The browser refused its video recorder: ${String(error?.message || error)}`);
      return;
    }
    made.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    made.onstop = () => {
      if (videoRecorder.current !== made) return;
      videoRecorder.current = null;
      videoStream.current = null;
      stream.getTracks().forEach((track) => track.stop());
      setVideoExporting(false);
      const blob = new Blob(chunks, { type: made.mimeType || mime });
      if (!blob.size) {
        setNote("The browser stopped before it wrote any video. Try a longer clip.");
        return;
      }
      setVideoOutput({ blob, url: remember(URL.createObjectURL(blob)), size: blob.size, type: blob.type });
      setNote(`${(element.currentTime - start).toFixed(2)}s · ${humanBytes(blob.size)} · ${blob.type} written in this tab.`);
    };
    made.onerror = () => {
      if (videoRecorder.current !== made) return;
      videoRecorder.current = null;
      videoStream.current = null;
      stream.getTracks().forEach((track) => track.stop());
      setVideoExporting(false);
      setNote("The browser stopped the video export. The original file is unchanged; try a shorter clip.");
    };
    videoRecorder.current = made;
    videoStream.current = stream;
    setVideoOutput(null);
    try {
      made.start(100);
      setVideoExporting(true);
      await element.play();
      setNote(`Exporting ${start.toFixed(2)}–${end.toFixed(2)}s${videoCut.mute ? " without audio" : " with audio"}…`);
      /* `timeupdate` fires about four times a second, so a clip asked for half
         a second could run a quarter second past its end and the recorder writes
         whatever it was given. The picture's own frame clock is the only clock
         that knows when the requested range has been shown. */
      const watch = () => {
        if (videoRecorder.current !== made) return;
        if (element.ended || (Number.isFinite(end) && element.currentTime >= end)) {
          stopVideoExport();
          return;
        }
        if (typeof element.requestVideoFrameCallback === "function") {
          videoFrameKind.current = "rvfc";
          videoFrame.current = element.requestVideoFrameCallback(watch);
        } else {
          videoFrameKind.current = "raf";
          videoFrame.current = requestAnimationFrame(watch);
        }
      };
      watch();
    } catch {
      videoRecorder.current = null;
      videoStream.current = null;
      made.onstop = null;
      made.ondataavailable = null;
      if (made.state !== "inactive") made.stop();
      stream.getTracks().forEach((track) => track.stop());
      setVideoExporting(false);
      setNote("Playback was blocked, so no clip was exported. Press Export again after starting the video once.");
    }
  }

  const subs = useMemo(() => {
    if (!subsText.trim()) return { empty: true };
    try {
      return { parsed: parseSubs(subsText) };
    } catch (error) {
      return { error: String(error?.message || error) };
    }
  }, [subsText]);

  const subsOutput = subs.parsed
    ? (FORMATS.find(([id]) => id === subsTarget) || FORMATS[0])[2](subs.parsed.cues)
    : "";

  return (
    <div className="wb">
      <div className="wb-head">
        <button type="button" className="px-btn" onClick={onBack}>← Folders</button>
        <b>MEDIA.EXE</b>
        <span>nothing leaves this tab</span>
      </div>

      <div className="wb-row">
        <FileDrop
          title="Audio or video input"
          description="Choose a local audio or video file · up to 100 MiB"
          buttonLabel="Choose audio or video"
          inputLabel="Choose a local recording"
          accept={["audio/*", "video/*"]}
          onFiles={(files) => read(files[0])}
        />
        {busy && <span className="wb-note">Reading the file…</span>}
      </div>

      <div className="wb-row" role="group" aria-label="Media tabs">
        {TABS.map((name) => (
          <button key={name} type="button" className="px-btn" aria-pressed={tab === name} onClick={() => setTab(name)}>
            {name}
          </button>
        ))}
      </div>

      {kind === "audio" && url && <audio controls src={url} className="wb-audio" aria-label="The chosen audio, played locally" />}
      {kind === "video" && url && (
        <video
          ref={video}
          src={url}
          className="wb-video"
          controls
          playsInline
          preload="metadata"
          aria-label="The chosen video, played locally"
          onLoadedMetadata={(event) => {
            const element = event.currentTarget;
            setInfo({
              kind: "video",
              duration: element.duration,
              width: element.videoWidth,
              height: element.videoHeight,
            });
            setAt(String(Math.min(1, Math.max(0, (element.duration || 1) / 2)).toFixed(2)));
            setVideoCut((current) => ({ ...current, start: "0", end: element.duration.toFixed(2) }));
          }}
          onSeeked={paintStill}
          onTimeUpdate={(event) => {
            const end = Number(videoCut.end);
            if (videoRecorder.current && Number.isFinite(end) && event.currentTarget.currentTime >= end) stopVideoExport();
          }}
          onEnded={stopVideoExport}
          onError={() => setNote("The browser could not play this video. Try another local format.")}
        />
      )}

      {tab === "Waveform" && (
        <>
          <div className="wb-stage">
            <canvas ref={wave} width="720" height="160" aria-label="The audio's waveform" />
            {kind !== "audio" && <p className="wb-note">A waveform needs a sound. Choose an audio file and it is drawn here.</p>}
          </div>
          <div className="wb-row">
            <button
              type="button"
              className="px-btn"
              onClick={() => {
                const canvas = wave.current;
                if (!canvas || kind !== "audio") {
                  setNote("There is no waveform to keep yet.");
                  return;
                }
                canvas.toBlob((blob) => {
                  if (blob) saveBlob(blob, "waveform.png");
                }, "image/png");
              }}
            >
              Download the waveform
            </button>
            <span className="wb-note">720 × 160 PNG, black behind, one bar per block of samples.</span>
          </div>
        </>
      )}

      {tab === "Frame" && (
        <>
          <div className="wb-row">
            <label className="tool-label" htmlFor="md-at" style={{ flex: "0 0 auto" }}>Seconds</label>
            <input id="md-at" className="tool-input tool-input-short" value={at} onChange={(event) => setAt(event.target.value)} inputMode="decimal" />
            <button type="button" className="px-btn" onClick={grab}>Grab that frame</button>
            {still && (
              <button type="button" className="px-btn" onClick={() => {
                const canvas = stillCanvas.current;
                if (!canvas) return;
                canvas.toBlob((blob) => {
                  if (blob) saveBlob(blob, `${nameFor("frame", "png")}`);
                }, "image/png");
              }}>
                Download {still.w} × {still.h}
              </button>
            )}
          </div>
          <div className="wb-stage">
            <canvas ref={stillCanvas} width="320" height="180" aria-label="The frame taken from the video" />
            {!still && <p className="wb-note">Play the video, stop where it matters, then grab that frame at full resolution.</p>}
          </div>
          {still && <p className="wb-note">{still.at.toFixed(2)}s · {humanBytes(still.bytes)} · the video's own size, not the player's.</p>}
        </>
      )}

      {tab === "Trim" && kind === "video" && (
        <>
          <p className="wb-note">Trim and export uses the browser's local video capture and encoder. Support varies by browser; the original stays untouched.</p>
          <div className="wb-grid2">
            <div>
              <label className="tool-label" htmlFor="vd-start">From (seconds)</label>
              <input id="vd-start" className="tool-input" type="number" min="0" step="0.01" value={videoCut.start} onChange={(event) => setVideoCut((current) => ({ ...current, start: event.target.value }))} />
            </div>
            <div>
              <label className="tool-label" htmlFor="vd-end">To (seconds)</label>
              <input id="vd-end" className="tool-input" type="number" min="0" step="0.01" value={videoCut.end} onChange={(event) => setVideoCut((current) => ({ ...current, end: event.target.value }))} />
            </div>
          </div>
          <label className="tool-label" htmlFor="vd-mute">
            <input id="vd-mute" type="checkbox" checked={videoCut.mute} onChange={(event) => setVideoCut((current) => ({ ...current, mute: event.target.checked }))} /> Remove audio from the export
          </label>
          <div className="wb-row">
            <button type="button" className="px-btn" onClick={exportVideo} disabled={videoExporting}>Export video clip</button>
            <button type="button" className="px-btn" onClick={stopVideoExport} disabled={!videoExporting}>Finish clip</button>
          </div>
          {videoOutput && (
            <>
              <video controls playsInline src={videoOutput.url} className="wb-video" aria-label="Trimmed video preview" />
              <button type="button" className="px-btn" onClick={() => saveBlob(videoOutput.blob, nameFor(fileName.current, videoOutput.type.includes("mp4") ? "mp4" : "webm"))}>
                Download trimmed clip · {humanBytes(videoOutput.size)}
              </button>
            </>
          )}
        </>
      )}

      {tab === "Trim" && kind !== "video" && (
        <>
          <div className="wb-grid3">
            <div>
              <label className="tool-label" htmlFor="tr-start">From (seconds)</label>
              <input id="tr-start" className="tool-input" value={trim.start} onChange={(event) => setTrim((current) => ({ ...current, start: event.target.value }))} inputMode="decimal" />
            </div>
            <div>
              <label className="tool-label" htmlFor="tr-end">To (seconds)</label>
              <input id="tr-end" className="tool-input" value={trim.end} onChange={(event) => setTrim((current) => ({ ...current, end: event.target.value }))} inputMode="decimal" placeholder="the end" />
            </div>
            <div>
              <span className="tool-label">Level</span>
              <label className="tool-label" htmlFor="tr-level" style={{ display: "block" }}>
                <input
                  id="tr-level"
                  type="checkbox"
                  checked={trim.level}
                  onChange={(event) => setTrim((current) => ({ ...current, level: event.target.checked }))}
                />{" "}
                {trim.level ? "Normalised peak" : "As recorded"}
              </label>
            </div>
          </div>

          <div className="wb-grid2">
            <div>
              <label className="tool-label" htmlFor="tr-fadein">Fade in (seconds)</label>
              <input id="tr-fadein" className="tool-input" value={trim.fadeIn} onChange={(event) => setTrim((current) => ({ ...current, fadeIn: event.target.value }))} inputMode="decimal" />
            </div>
            <div>
              <label className="tool-label" htmlFor="tr-fadeout">Fade out (seconds)</label>
              <input id="tr-fadeout" className="tool-input" value={trim.fadeOut} onChange={(event) => setTrim((current) => ({ ...current, fadeOut: event.target.value }))} inputMode="decimal" />
            </div>
          </div>

          <div className="wb-row">
            <button type="button" className="px-btn" onClick={writeWav}>Trim and download a WAV</button>
            <span className="wb-note">{audioData.current ? `${audioData.current.duration.toFixed(2)}s read` : "no audio read yet"}</span>
          </div>

          <p className="wb-note">
            A trim is the samples between two times, with a linear fade at either end, written as 16-bit PCM.
            Empty the end field to keep everything after the start. Nothing is re-encoded, so nothing is lost
            beyond the 16 bits a WAV spends on each sample.
          </p>
        </>
      )}

      {tab === "Record" && (
        <>
          <div className="wb-row">
            <button type="button" className="px-btn" disabled={live} onClick={() => startRecording("mic")}>Record the microphone</button>
            <button type="button" className="px-btn" disabled={live} onClick={() => startRecording("screen")}>Record the screen</button>
            <button type="button" className="px-btn" disabled={!live} onClick={stopRecording}>Stop</button>
          </div>
          {live && <p className="wb-band" style={{ fontSize: "0.85rem" }}>Recording. Stop when it is done — the tab is the only place this exists.</p>}
          {recording && (
            <div className="wb-stage">
              {recording.kind === "mic"
                ? <audio controls src={recording.url} className="wb-audio" aria-label="The recording, played back locally" />
                : <video controls src={recording.url} className="wb-video" aria-label="The screen capture, played back locally" />}
              <button
                type="button"
                className="px-btn"
                onClick={() => {
                  const type = recording.type || "";
                  const extension = type.includes("mp4") ? "mp4" : type.includes("wav") ? "wav" : "webm";
                  saveBlob(recording.blob, `recording.${extension}`);
                }}
              >
                Download {humanBytes(recording.bytes)}
              </button>
            </div>
          )}
          <p className="wb-note">
            Capture is `MediaRecorder` on a stream the browser hands over after a click and a permission.
            A phone will usually refuse the screen and allow the microphone; a desktop does both. The
            recording is a blob in this tab until the window closes.
          </p>
        </>
      )}

      {tab === "Subs" && (
        <>
          <label className="tool-label" htmlFor="md-subs">Paste SRT, VTT or ASS</label>
          <textarea
            id="md-subs"
            className="tool-area"
            value={subsText}
            onChange={(event) => setSubsText(event.target.value)}
            rows={6}
            spellCheck="false"
            placeholder={"1\n00:00:01,000 --> 00:00:03,500\nA cue is a timecode and a line."}
          />

          {subs.error && <p className="tool-error" role="status">{subs.error}</p>}

          {subs.parsed && (
            <>
              <div className="wb-row" role="group" aria-label="Subtitle formats">
                {FORMATS.map(([id, label]) => (
                  <button key={id} type="button" className="px-btn" aria-pressed={subsTarget === id} onClick={() => setSubsTarget(id)}>
                    {label}
                  </button>
                ))}
                <span className="wb-note">
                  {subs.parsed.cues.length} cues from {subs.parsed.format.toUpperCase()}
                </span>
              </div>
              <label className="tool-label" htmlFor="md-subs-out">{`As ${(FORMATS.find(([id]) => id === subsTarget) || FORMATS[0])[1]}`}</label>
              <textarea id="md-subs-out" className="tool-area" readOnly rows={8} value={subsOutput} spellCheck="false" />
              <div className="wb-row">
                <button
                  type="button"
                  className="px-btn"
                  onClick={() => saveBlob(new Blob([subsOutput], { type: "text/plain" }), `subtitles.${SUFFIX[subsTarget] || "txt"}`)}
                >
                  Download it
                </button>
                <button
                  type="button"
                  className="px-btn"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(subsOutput);
                      setNote("The cues are copied.");
                    } catch {
                      setNote("This browser will not copy without a click on the field itself.");
                    }
                  }}
                >
                  Copy it
                </button>
              </div>
            </>
          )}

          <p className="wb-note">
            A cue is `{"{ start, end, text }"}` in milliseconds, which is the one shape all four formats survive.
            Styling tags are stripped rather than translated, because a bold word in SRT has no honest
            equivalent in plain text.
          </p>
        </>
      )}

      {tab === "Info" && (
        <dl className="wb-kv">
          <div><dt>Kind</dt><dd>{info?.kind || "—"}</dd></div>
          <div><dt>Duration</dt><dd>{info?.duration ? `${info.duration.toFixed(2)}s` : "—"}</dd></div>
          <div><dt>Size</dt><dd>{info?.width ? `${info.width} × ${info.height}` : "—"}</dd></div>
          <div><dt>Channels</dt><dd>{info?.channels ? `${info.channels} at ${Math.round((info.rate || 0) / 1000)} kHz` : "—"}</dd></div>
        </dl>
      )}

      {note && <p className="wb-note" role="status">{note}</p>}

      <p className="wb-note">
        Frame rate, codec and bitrate are in the container, and reading them means parsing
        it. What this window shows is what playback itself reports.
      </p>
    </div>
  );
}
