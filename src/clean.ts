import { formatTimestamp } from "./parse.js";
import type { CleanOptions, CleanResult, Cue, DurationFlag } from "./types.js";

export const DEFAULT_OPTIONS: CleanOptions = {
  maxChars: 16,
  minDurationMs: 800,
  maxDurationMs: 7000,
};

/** Count "display characters" — CJK as 1, ASCII as 1 (simple, predictable). */
export function charLen(text: string): number {
  return Array.from(text).length;
}

/**
 * Wrap a single line to maxChars, preferring breaks after punctuation or spaces.
 */
export function wrapLine(text: string, maxChars: number): string[] {
  const chars = Array.from(text.trim());
  if (!chars.length) return [];
  if (chars.length <= maxChars) return [chars.join("")];

  const lines: string[] = [];
  let i = 0;
  while (i < chars.length) {
    if (chars.length - i <= maxChars) {
      lines.push(chars.slice(i).join("").trim());
      break;
    }
    let breakAt = i + maxChars;
    const window = chars.slice(i, i + maxChars);
    const prefer = ["，", "。", "！", "？", "、", "；", "：", ",", ".", "!", "?", " ", "　"];
    let found = -1;
    for (let k = window.length - 1; k >= Math.floor(maxChars * 0.4); k--) {
      if (prefer.includes(window[k]!)) {
        found = k + 1;
        break;
      }
    }
    if (found > 0) breakAt = i + found;
    const piece = chars.slice(i, breakAt).join("").trim();
    if (piece) lines.push(piece);
    i = breakAt;
    while (i < chars.length && (chars[i] === " " || chars[i] === "　")) i++;
  }
  return lines.filter(Boolean);
}

export function wrapCueLines(lines: string[], maxChars: number): { lines: string[]; wrapped: number } {
  let wrapped = 0;
  const out: string[] = [];
  for (const line of lines) {
    const parts = wrapLine(line, maxChars);
    if (parts.length > 1 || (parts[0] && charLen(line) > maxChars)) wrapped += 1;
    out.push(...parts);
  }
  return { lines: out, wrapped };
}

export function cleanSubtitles(
  cues: Cue[],
  options: Partial<CleanOptions> = {},
): CleanResult {
  const opts: CleanOptions = { ...DEFAULT_OPTIONS, ...options };
  let wrappedLines = 0;
  let blankLinesRemoved = 0;

  const cleaned: Cue[] = cues.map((cue, idx) => {
    const trimmed = cue.lines
      .map((l) => l.replace(/[ \t]+$/g, "").replace(/^[ \t]+/g, ""))
      .filter((l) => {
        if (l.trim() === "") {
          blankLinesRemoved += 1;
          return false;
        }
        return true;
      });
    const { lines, wrapped } = wrapCueLines(trimmed, opts.maxChars);
    wrappedLines += wrapped;
    return {
      index: idx + 1,
      startMs: cue.startMs,
      endMs: cue.endMs,
      lines,
    };
  });

  const flags: DurationFlag[] = [];
  for (const cue of cleaned) {
    const durationMs = cue.endMs - cue.startMs;
    const text = cue.lines.join(" / ");
    if (durationMs < opts.minDurationMs) {
      flags.push({
        index: cue.index,
        startMs: cue.startMs,
        endMs: cue.endMs,
        durationMs,
        kind: "too_short",
        text,
      });
    } else if (durationMs > opts.maxDurationMs) {
      flags.push({
        index: cue.index,
        startMs: cue.startMs,
        endMs: cue.endMs,
        durationMs,
        kind: "too_long",
        text,
      });
    }
  }

  const srt = cleaned
    .map(
      (cue) =>
        `${cue.index}\n${formatTimestamp(cue.startMs)} --> ${formatTimestamp(cue.endMs)}\n${cue.lines.join("\n")}`,
    )
    .join("\n\n")
    .concat(cleaned.length ? "\n" : "");

  return {
    cues: cleaned,
    srt,
    flags,
    stats: {
      cueCount: cleaned.length,
      wrappedLines,
      blankLinesRemoved,
    },
  };
}

export function formatFlags(flags: DurationFlag[]): string {
  if (!flags.length) return "时长告警: 无";
  const lines = [`时长告警 (${flags.length}):`];
  for (const f of flags) {
    const label = f.kind === "too_short" ? "过短" : "过长";
    lines.push(
      `- #${f.index} ${label} ${f.durationMs}ms — ${f.text.slice(0, 40)}`,
    );
  }
  return lines.join("\n");
}
