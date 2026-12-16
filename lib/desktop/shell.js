/* ---------------------------------------------------------------------------
   lib/desktop/shell.js — a real shell over lib/desktop/vfs.js.

   It parses one line into stages, runs the built-in commands with real
   arguments, pipes stdout between stages, writes redirects to the filesystem,
   and returns an exit code with an error message on stderr. No command pretends:
   `cd` into nothing is ENOENT and exit 1, `cat` on a folder is EISDIR, `wc`
   counts real bytes, `df` reads the real tree.

   Not a Unix shell: no globbing beyond `find`'s pattern, no environment
   expansion, no job control. Those are named in the reply as limits.
   --------------------------------------------------------------------------- */

import {
  FsError,
  HOME,
  basename,
  dirname,
  list,
  mkdir,
  move,
  nodeAt,
  readFile,
  resolvePath,
  search,
  splitPath,
  trash,
  usage,
  copy,
  writeFile,
  appendFile,
  touch,
  remove,
} from "./vfs.js";

export const COMMANDS = [
  "help", "ls", "cd", "pwd", "cat", "echo", "mkdir", "touch", "rm", "mv", "cp",
  "open", "edit", "write", "find", "grep", "head", "tail", "wc", "date", "whoami",
  "df", "js", "clear",
];

const fail = (code, message) => ({ out: "", err: message, code });

/* Split a line into stages at top-level pipes, keeping quotes intact. */
export function tokenize(line) {
  const chars = [...String(line)];
  const tokens = [];
  let current = "";
  let quote = null;
  let started = false;
  const flush = () => {
    if (started || current) tokens.push(current);
    current = "";
    started = false;
  };
  for (let index = 0; index < chars.length; index += 1) {
    const char = chars[index];
    if (quote) {
      if (char === quote) quote = null;
      else current += char;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      started = true;
      continue;
    }
    if (/\s/.test(char)) {
      flush();
      continue;
    }
    // Sequencing is part of the language, not an argument: `a && b`, `a; b`.
    if (char === ";") {
      flush();
      tokens.push(";");
      continue;
    }
    if (char === "&" && chars[index + 1] === "&") {
      flush();
      tokens.push("&&");
      index += 1;
      continue;
    }
    if (char === "|" && chars[index + 1] === "|") {
      flush();
      tokens.push("||");
      index += 1;
      continue;
    }
    // A redirect works with or without a space around it: `echo hi>a.txt`.
    if (char === ">") {
      flush();
      if (chars[index + 1] === ">") {
        tokens.push(">>");
        index += 1;
      } else {
        tokens.push(">");
      }
      continue;
    }
    current += char;
    started = true;
  }
  flush();
  return tokens;
}

/*
 * A line is a list of pipelines joined by `;`, `&&` or `||`. Each pipeline is a
 * list of stages joined by `|`. `sep` is the operator that came before it.
 */
export function parseSequence(line) {
  const pipelines = [];
  let stages = [];
  let argv = [];
  let redirect = null;
  let sep = null;

  const closeStage = () => {
    if (argv.length) stages.push({ argv, redirect });
    argv = [];
    redirect = null;
  };
  const closePipeline = () => {
    closeStage();
    if (stages.length) pipelines.push({ stages, sep });
    stages = [];
    sep = null;
  };

  for (const token of tokenize(line)) {
    if (token === ";" || token === "&&" || token === "||") {
      closePipeline();
      sep = token;
      continue;
    }
    if (token === "|") {
      if (!argv.length) throw new FsError("EINVAL", "syntax error near '|'");
      closeStage();
      continue;
    }
    if (token === ">" || token === ">>") {
      argv.push(token);
      continue;
    }
    const last = argv[argv.length - 1];
    if (last === ">" || last === ">>") {
      redirect = { mode: last === ">>" ? "append" : "write", target: token };
      argv.pop();
      continue;
    }
    argv.push(token);
  }
  closePipeline();
  return pipelines;
}

/* The stages of the first pipeline: kept for callers that just want one line. */
export function parse(line) {
  return parseSequence(line)[0]?.stages ?? [];
}

function bytes(text) {
  return new TextEncoder().encode(String(text)).length;
}

function numberFlag(argv, flag, fallback) {
  const at = argv.indexOf(flag);
  if (at === -1) return fallback;
  const value = Number(argv[at + 1]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

/* One command, one stage. `stdin` is the previous stage's stdout. */
export function runStage(tree, stage, io) {
  // Flags out; the value after `-n` stays out too, so `head -n 5 a.txt` reads 5.
  const args = [];
  const flags = [];
  for (let index = 0; index < stage.argv.length; index += 1) {
    const token = stage.argv[index];
    if (/^-[a-z]+$/i.test(token)) {
      flags.push(token);
      if (token === "-n") index += 1;
      continue;
    }
    args.push(token);
  }
  const [name, ...rest] = args;
  const firstArg = rest[0] ?? "";
  const path = (input = ".") => resolvePath(io.cwd, input);
  const out = (value) => ({ out: value.endsWith("\n") || !value ? value : `${value}\n`, err: "", code: 0 });

  switch (name) {
    case "help":
      return out(
        [
          "Built-in commands:",
          ...COMMANDS.map((command) => `  ${command}`),
          "",
          "Pipes and redirects: cat a.txt | grep shy, echo hi > b.txt, ls >> log.txt",
          "Paths: ~ is the home folder, .. is the parent, / is the root.",
        ].join("\n"),
      );

    case "pwd":
      return out(io.cwd);

    case "ls": {
      const target = firstArg ? path(firstArg) : io.cwd;
      const rows = list(tree, target);
      if (flags.includes("-l")) {
        return out(
          rows
            .map((row) => `${row.kind === "dir" ? "drwxr-xr-x" : "-rw-r--r--"}  ${String(row.bytes).padStart(7)}  ${row.name}${row.kind === "dir" ? "/" : ""}`)
            .join("\n"),
        );
      }
      return out(rows.map((row) => row.name + (row.kind === "dir" ? "/" : "")).join("  "));
    }

    case "cd": {
      const target = path(firstArg || HOME);
      const node = nodeAt(tree, target);
      if (!node) throw new FsError("ENOENT", `cd: no such file or directory: ${firstArg || HOME}`);
      if (node.kind !== "dir") throw new FsError("ENOTDIR", `cd: not a directory: ${firstArg}`);
      io.cwd = target;
      return { out: "", err: "", code: 0, cwd: target };
    }

    case "cat": {
      if (!rest.length) return io.stdin !== undefined ? out(io.stdin) : fail(1, "cat: missing file operand");
      return out(rest.map((item) => readFile(tree, path(item))).join(""));
    }

    case "echo": {
      // The redirect is the runner's job: echo only produces text, so `>` and
      // `>>` behave the same for every command that writes to stdout.
      return out(rest.join(" ").replace(/\$HOME/g, HOME));
    }

    case "mkdir": {
      if (!rest.length) return fail(1, "mkdir: missing operand");
      for (const item of rest) mkdir(tree, path(item), { parents: flags.includes("-p") });
      return { out: "", err: "", code: 0, effect: { type: "write" } };
    }

    case "touch": {
      if (!rest.length) return fail(1, "touch: missing file operand");
      for (const item of rest) touch(tree, path(item), io.now);
      return { out: "", err: "", code: 0, effect: { type: "write" } };
    }

    case "rm": {
      if (!rest.length) return fail(1, "rm: missing operand");
      for (const item of rest) {
        const target = path(item);
        if (target === "/") return fail(1, "rm: refusing to remove the root");
        if (flags.includes("-r") || flags.includes("-rf")) remove(tree, target, { recursive: true });
        else trash(tree, target, io.now);
      }
      return { out: "", err: "", code: 0, effect: { type: "write", trashed: true } };
    }

    case "mv": {
      if (rest.length < 2) return fail(1, "mv: needs a source and a destination");
      const to = path(rest[rest.length - 1]);
      const target = nodeAt(tree, to)?.kind === "dir" ? `${to}/${basename(path(rest[0]))}` : to;
      move(tree, path(rest[0]), target);
      return { out: "", err: "", code: 0, effect: { type: "write" } };
    }

    case "cp": {
      if (rest.length < 2) return fail(1, "cp: needs a source and a destination");
      const to = path(rest[1]);
      copy(tree, path(rest[0]), to);
      return { out: "", err: "", code: 0, effect: { type: "write" } };
    }

    case "write": {
      if (!rest.length) return fail(1, "write: needs a file name");
      const target = path(rest[0]);
      const text = rest.slice(1).join(" ");
      writeFile(tree, target, text ? `${text}\n` : "", io.now);
      return { out: `wrote ${bytes(text) + 1} bytes to ${target}`, err: "", code: 0, effect: { type: "write" } };
    }

    case "open":
      if (!firstArg) return fail(1, "open: which file?");
      return { out: "", err: "", code: 0, effect: { type: "open", path: path(firstArg) } };

    case "edit":
      if (!firstArg) return fail(1, "edit: which file?");
      return { out: "", err: "", code: 0, effect: { type: "edit", path: path(firstArg) } };

    case "find": {
      const root = path(rest[0] && !rest[0].startsWith("-") ? rest[0] : ".");
      const pattern = rest.find((item) => item.includes("*")) || "*";
      const regex = new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`);
      return out(
        search(tree, pattern.includes("*") ? "" : pattern, root)
          .filter((row) => regex.test(basename(row.path)))
          .map((row) => row.path)
          .join("\n"),
      );
    }

    case "grep": {
      const pattern = firstArg;
      if (!pattern) return fail(2, "usage: grep pattern [file]");
      const lines = [];
      const sources = rest.length > 1 ? rest.slice(1).map((item) => [item, readFile(tree, path(item))]) : null;
      const regex = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      if (sources) {
        for (const [item, text] of sources) {
          text.split("\n").forEach((line, index) => {
            if (regex.test(line)) lines.push(`${item}:${index + 1}: ${line}`);
          });
        }
      } else {
        const stdin = io.stdin ?? "";
        stdin.split("\n").forEach((line, index) => {
          if (regex.test(line)) lines.push(`${index + 1}: ${line}`);
        });
      }
      return { out: lines.length ? `${lines.join("\n")}\n` : "", err: "", code: lines.length ? 0 : 1 };
    }

    case "head":
    case "tail": {
      const count = numberFlag(stage.argv, "-n", 10);
      let text = io.stdin ?? "";
      if (!text && firstArg) text = readFile(tree, path(firstArg));
      if (!text) return fail(1, `${name}: needs a file or a pipe`);
      const lines = text.replace(/\n$/, "").split("\n");
      const slice = name === "head" ? lines.slice(0, count) : lines.slice(-count);
      return out(slice.join("\n"));
    }

    case "wc": {
      let text = io.stdin ?? "";
      if (!text && firstArg) text = readFile(tree, path(firstArg));
      const lines = text ? text.replace(/\n$/, "").split("\n").length : 0;
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      return out(`${lines} ${words} ${bytes(text)}`);
    }

    case "date":
      return out(new Date(io.now).toString());

    case "whoami":
      return out(io.user);

    case "df": {
      const { files, dirs, bytes: total } = usage(tree);
      return out(
        [
          "Filesystem    Size     Used   Files  Dirs  Mounted",
          `idb:desk      64 MiB   ${(total / 1024).toFixed(1)} KiB  ${files}  ${dirs}  ~`,
        ].join("\n"),
      );
    }

    case "js": {
      const source = rest.join(" ");
      if (!source) return fail(1, "js: give it an expression, e.g. js 1+1");
      try {
        const value = new Function(`"use strict"; return (${source});`)();
        return out(String(value));
      } catch (error) {
        return fail(1, `js: ${error.message}`);
      }
    }

    case "clear":
      return { out: "", err: "", code: 0, effect: { type: "clear" } };

    default:
      return fail(127, `shy: command not found: ${name}`);
  }
}

/* One pipeline: every stage, the redirect, the exit code from the last stage. */
function runPipeline(tree, stages, context) {
  let out = "";
  let err = "";
  let code = 0;
  let effect = null;
  stages.forEach((stage, index) => {
    try {
      const result = runStage(tree, stage, { ...context, stdin: index === 0 ? undefined : out });
      out = result.out ?? "";
      if (result.err) err += `${result.err}\n`;
      if (result.cwd) context.cwd = result.cwd;
      if (result.effect) effect = result.effect;
      code = result.code ?? 0;
      const redirect = stage.redirect;
      if (redirect && index === stages.length - 1) {
        const target = resolvePath(context.cwd, redirect.target);
        if (redirect.mode === "append") appendFile(tree, target, out, context.now);
        else writeFile(tree, target, out, context.now);
        effect = { type: "write", path: target };
        out = "";
      }
    } catch (error) {
      const known = error instanceof FsError;
      code = known ? 1 : 2;
      err += `${known ? error.message : `shy: ${error.message}`}\n`;
      out = "";
    }
  });
  return { out, err, code, effect };
}

/*
 * One line: pipelines joined by `;`, `&&` and `||`. `&&` runs the next one only
 * when the last succeeded, `||` only when it failed, `;` always. The exit code
 * is the last pipeline's, as in a real shell.
 */
export function run(tree, line, io = {}) {
  const context = { cwd: io.cwd || HOME, user: io.user || "shy", now: io.now ?? Date.now(), stdin: undefined };
  let pipelines;
  try {
    pipelines = parseSequence(line);
  } catch (error) {
    return { out: "", err: error.message, code: 2, cwd: context.cwd };
  }

  let out = "";
  let err = "";
  let code = 0;
  let effect = null;
  for (const pipeline of pipelines) {
    if (pipeline.sep === "&&" && code !== 0) continue;
    if (pipeline.sep === "||" && code === 0) continue;
    const result = runPipeline(tree, pipeline.stages, context);
    out += result.out;
    if (result.err) err += `${result.err}\n`;
    code = result.code;
    if (result.effect) effect = result.effect;
  }
  return { out, err, code, cwd: context.cwd, effect };
}

/* Tab completion: the longest common prefix of the matches, or the one match. */
export function complete(tree, line, cwd) {
  const words = line.split(/\s+/);
  const partial = words.pop() || "";
  const space = partial.includes("/");
  const base = space ? partial.slice(0, partial.lastIndexOf("/") + 1) : "";
  const stem = space ? partial.slice(partial.lastIndexOf("/") + 1) : partial;
  const target = resolvePath(cwd, base || ".");
  let names;
  try {
    names = list(tree, words.length === 0 || base ? target : ".").map((row) => row.name);
  } catch {
    return line;
  }
  const matches = names.filter((name) => name.startsWith(stem));
  if (!matches.length) return line;
  if (matches.length === 1) return [...words, base + matches[0]].join(" ");
  let prefix = matches[0];
  for (const name of matches) while (!name.startsWith(prefix)) prefix = prefix.slice(0, -1);
  return [...words, base + (prefix || stem)].join(" ");
}

export { dirname, splitPath };
