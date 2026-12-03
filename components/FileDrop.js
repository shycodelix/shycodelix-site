"use client";
import { useRef, useState } from "react";
import { mediaType } from "../lib/tools";

const MIB = 1024 * 1024;

function rulesFor(accept) {
  return (Array.isArray(accept) ? accept : String(accept || "").split(","))
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean);
}

function matches(file, rules) {
  const type = mediaType(file);
  return rules.some((rule) => rule.startsWith(".")
    ? String(file.name || "").toLowerCase().endsWith(rule)
    : rule.endsWith("/*")
      ? type.startsWith(rule.slice(0, -1))
      : type === rule);
}

export default function FileDrop({
  accept,
  buttonLabel = "Choose files",
  className = "",
  description = "One file · up to 100 MiB",
  inputLabel,
  maxBytes = 100 * MIB,
  maxFiles,
  maxTotalBytes,
  multiple = false,
  onFiles,
  onPaste,
  title,
  ...attributes
}) {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const picker = useRef(null);
  const rules = rulesFor(accept);
  const countLimit = maxFiles || (multiple ? 20 : 1);
  const sizeLabel = `${Math.round(maxBytes / MIB)} MiB`;

  function receive(list) {
    const files = Array.from(list || []);
    if (!files.length) return;
    if (files.length > countLimit) {
      setError(`Choose no more than ${countLimit} file${countLimit === 1 ? "" : "s"} at a time.`);
      return;
    }
    const tooLarge = files.find((file) => file.size > maxBytes);
    if (tooLarge) {
      setError(`${tooLarge.name} is over the ${sizeLabel} limit.`);
      return;
    }
    if (maxTotalBytes && files.reduce((total, file) => total + file.size, 0) > maxTotalBytes) {
      setError(`Those files are over the ${Math.round(maxTotalBytes / MIB)} MiB total limit.`);
      return;
    }
    const unsupported = files.find((file) => !matches(file, rules));
    if (unsupported) {
      setError(`${unsupported.name} is not supported here. Choose ${rules.join(", ")}.`);
      return;
    }
    setError("");
    onFiles?.(files);
  }

  function hasFiles(event) {
    return event.dataTransfer?.types?.includes("Files");
  }

  return (
    <div
      {...attributes}
      className={`${className} wb-drop`.trim()}
      data-state={dragging ? "over" : error ? "rejected" : "idle"}
      onPaste={onPaste}
      onDragEnter={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragOver={(event) => {
        if (hasFiles(event)) event.preventDefault();
      }}
      onDragLeave={(event) => {
        if (!hasFiles(event) || event.currentTarget.contains(event.relatedTarget)) return;
        setDragging(false);
      }}
      onDrop={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        setDragging(false);
        receive(event.dataTransfer.files);
      }}
    >
      {title && <b>{title}</b>}
      <p className="wb-drop-prompt">
        <span className="drop-drag">Drop {multiple ? "files" : "a file"} here or</span>
        <span className="drop-touch">Choose {multiple ? "files" : "a file"}</span>
      </p>
      <p className="wb-note">{description}</p>
      <button type="button" className="px-btn" onClick={() => picker.current?.click()}>{buttonLabel}</button>
      <input
        ref={picker}
        type="file"
        accept={rules.join(",")}
        multiple={multiple}
        className="wb-hidden"
        aria-label={inputLabel || buttonLabel}
        onChange={(event) => {
          receive(event.target.files);
          event.target.value = "";
        }}
      />
      {error && <p className="tool-error" role="status">{error}</p>}
    </div>
  );
}
