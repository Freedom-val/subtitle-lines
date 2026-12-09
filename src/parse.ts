import type { Cue } from "./types.js";

const TIME =
  /^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})$/;

function padMs(raw: string): number {
  const n = Number(raw.padEnd(3, "0").slice(0, 3));
  return Number.isFinite(n) ? n : 0;
}

export function parseTimestamp(
  h: string,
  m: string,
  s: string,
  ms: string,
): number {
  return (
    Number(h) * 3600000 +
    Number(m) * 60000 +
    Number(s) * 1000 +
    padMs(ms)
  );
}

export function formatTimestamp(ms: number): string {
  const clamped = Math.max(0, Math.round(ms));
  const h = Math.floor(clamped / 3600000);
  const m = Math.floor((clamped % 3600000) / 60000);
  const s = Math.floor((clamped % 60000) / 1000);
  const milli = clamped % 1000;
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${p(h)}:${p(m)}:${p(s)},${p(milli, 3)}`;
}

/**
 * Parse SRT text, or plain subtitle text (one cue per non-empty paragraph).
 * Plain mode invents sequential 2s cues starting at 0.
 */
export function parseSubtitles(input: string): Cue[] {
  const normalized = input
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");
  if (normalized.includes("-->")) return parseSrt(normalized);
  return parsePlain(normalized);
}

function parseSrt(text: string): Cue[] {
  const lines = text.split("\n");
  const cues: Cue[] = [];
  let i = 0;

  const skipBlanks = () => {
    while (i < lines.length && lines[i]!.trim() === "") i++;
  };

  while (i < lines.length) {
    skipBlanks();
    if (i >= lines.length) break;

    // Optional index line
    if (/^\d+$/.test(lines[i]!.trim())) {
      i++;
      skipBlanks();
    }
    if (i >= lines.length) break;

    const match = lines[i]!.trim().match(TIME);
    if (!match) {
      // Not a valid cue start; skip this line to avoid infinite loop
      i++;
      continue;
    }
    const startMs = parseTimestamp(match[1], match[2], match[3], match[4]);
    const endMs = parseTimestamp(match[5], match[6], match[7], match[8]);
    i++;

    const textLines: string[] = [];
    while (i < lines.length) {
      const raw = lines[i]!;
      // A new cue starts at a blank line followed by index/time, OR at a time line.
      // Collect until a blank line that is followed by end / index / timestamp.
      if (raw.trim() === "") {
        let j = i + 1;
        while (j < lines.length && lines[j]!.trim() === "") j++;
        const next = lines[j] ?? "";
        const nextIsCue =
          j >= lines.length ||
          /^\d+$/.test(next.trim()) ||
          TIME.test(next.trim());
        if (nextIsCue) {
          // end of this cue; keep blank for cleaner to remove from textLines (already skipped)
          i = j;
          break;
        }
        // Internal blank — record empty line so cleaner can count removals
        textLines.push("");
        i++;
        continue;
      }
      if (TIME.test(raw.trim()) && textLines.length > 0) {
        // Timestamp without blank separator — start of next cue
        break;
      }
      textLines.push(raw.trimEnd());
      i++;
    }

    const kept = textLines;
    if (!kept.some((l) => l.trim() !== "")) continue;
    cues.push({
      index: cues.length + 1,
      startMs,
      endMs,
      lines: kept,
    });
  }
  return cues;
}

function parsePlain(text: string): Cue[] {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) =>
      p
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .join("\n"),
    )
    .filter(Boolean);

  const units =
    paragraphs.length > 1
      ? paragraphs
      : text
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);

  const cueMs = 2000;
  return units.map((unit, idx) => ({
    index: idx + 1,
    startMs: idx * cueMs,
    endMs: (idx + 1) * cueMs,
    lines: unit.split("\n"),
  }));
}
