import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanSubtitles, wrapLine } from "../src/clean.js";
import { formatTimestamp, parseSubtitles, parseTimestamp } from "../src/parse.js";

describe("timestamps", () => {
  it("round-trips", () => {
    const ms = parseTimestamp("00", "01", "02", "345");
    expect(ms).toBe(62345);
    expect(formatTimestamp(ms)).toBe("00:01:02,345");
  });
});

describe("wrapLine", () => {
  it("wraps long Chinese text near punctuation", () => {
    const text = "这一条字幕实在是太长了，竖屏里一行根本看不完，需要自动折开。";
    const lines = wrapLine(text, 16);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.every((l) => Array.from(l).length <= 16)).toBe(true);
    expect(lines.join("")).toBe(text);
    expect(lines.join("")).toContain("太长了");
  });

  it("keeps short lines", () => {
    expect(wrapLine("门口有人在等你", 16)).toEqual(["门口有人在等你"]);
  });
});

describe("sample srt", () => {
  it("parses, wraps, renumbers, and flags durations", () => {
    const raw = readFileSync(resolve("examples/sample.srt"), "utf8");
    const cues = parseSubtitles(raw);
    expect(cues.length).toBe(4);
    const result = cleanSubtitles(cues, { maxChars: 16 });
    expect(result.stats.cueCount).toBe(4);
    expect(result.stats.blankLinesRemoved).toBeGreaterThanOrEqual(1);
    expect(result.stats.wrappedLines).toBeGreaterThanOrEqual(1);
    expect(result.flags.some((f) => f.kind === "too_short")).toBe(true);
    expect(result.flags.some((f) => f.kind === "too_long")).toBe(true);
    expect(result.srt.startsWith("1\n")).toBe(true);
    expect(result.cues[0]?.index).toBe(1);
    expect(result.cues[3]?.index).toBe(4);
  });

  it("parses plain text paragraphs", () => {
    const cues = parseSubtitles("第一句。\n\n第二句比较长，需要折行处理一下才好看。");
    expect(cues.length).toBe(2);
    const result = cleanSubtitles(cues, { maxChars: 10 });
    expect(result.cues[1]!.lines.length).toBeGreaterThan(1);
  });
});
