"use client";
import { useEffect, useRef, useState } from "react";
import { bytes as humanBytes } from "../lib/nerd";
import { nameFor, saveBlob } from "../lib/save";

/* ---------------------------------------------------------------------------
   TOOLS/ — MEDIA.EXE

   Three things a clip needs before it goes anywhere: a waveform to show, a
   still to keep, and a straight answer about what the file is. The audio is
   decoded by the browser's own decoder into a buffer that never leaves the tab;
   the still is one frame of the browser's own playback, painted on a canvas.

   This window does not re-encode video. Trimming and muting a track without an
   encoder is a promise a browser cannot keep, so the panel keeps the two it can.
   --------------------------------------------------------------------------- */

const TABS = ["Waveform", "Frame", "Info"];
const BARS = 240;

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

export default function ToolMediaLab({ onBack }) {
  const [tab, setTab] = useState("Waveform");
  const [kind, setKind] = useState("");
  const [url, setUrl] = useState("");
  const [info, setInfo] = useState(null);
  const [at, setAt] = useState("1");
  const [still, setStill] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const wave = useRef(null);
  const video = useRef(null);
  const stillCanvas = useRef(null);
  const input = useRef(null);
  const urls = useRef([]);

  // Every blob this window made goes when the window does. A per-render
  // cleanup would revoke the file still on screen, which is exactly the kind of
  // bug a video element makes impossible to see from the code alone.
  const remember = (value) => {
    urls.current.push(value);
    return value;
  };

  useEffect(() => () => {
    urls.current.forEach((value) => URL.revokeObjectURL(value));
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
      const values = peaksOf(audio.getChannelData(0));
      setInfo({
        kind: "audio",
        duration: audio.duration,
        channels: audio.numberOfChannels,
        rate: audio.sampleRate,
      });
      paintWave(values);
      setNote(`${values.length} bars of ${audio.duration.toFixed(2)}s, drawn in this tab`);
    } catch {
      setNote("The browser could not decode that audio. WAV, MP3, M4A and OGG all usually work.");
    } finally {
      setBusy(false);
    }
  }

  function read(event) {
    const picked = event.target.files?.[0];
    if (!picked) return;
    const isAudio = picked.type.startsWith("audio/");
    const isVideo = picked.type.startsWith("video/");
    if (!isAudio && !isVideo) {
      setNote("That is neither audio nor video. This window reads a recording.");
      return;
    }
    if (url) URL.revokeObjectURL(url);
    setStill(null);
    setInfo({ kind: isAudio ? "audio" : "video", duration: 0 });
    setKind(isAudio ? "audio" : "video");
    setUrl(remember(URL.createObjectURL(picked)));
    setNote(`${picked.name} · ${humanBytes(picked.size)}${isAudio ? "" : " · waiting for the video's own header"}`);
    if (isAudio) readAudio(picked);
  }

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

  return (
    <div className="wb">
      <div className="wb-head">
        <button type="button" className="px-btn" onClick={onBack}>← Folders</button>
        <b>MEDIA.EXE</b>
        <span>nothing leaves this tab</span>
      </div>

      <div className="wb-row">
        <button type="button" className="px-btn" onClick={() => input.current?.click()}>Choose audio or video</button>
        <input ref={input} type="file" accept="audio/*,video/*" className="wb-hidden" onChange={read} aria-label="Choose a local recording" />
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
          }}
          onSeeked={paintStill}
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
