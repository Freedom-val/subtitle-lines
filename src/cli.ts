#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanSubtitles, DEFAULT_OPTIONS, formatFlags } from "./clean.js";
import { parseSubtitles } from "./parse.js";

function printHelp(): void {
  console.log(`subtitle-lines — 竖屏字幕小工具

用法:
  subtitle-lines <input.srt|txt> [-o out.srt] [--max-chars 16]
                 [--min-ms 800] [--max-ms 7000] [--flags-only]

功能:
  - 按最大字数折行（默认 16，适合中文竖屏）
  - 标出过短 / 过长的字幕条
  - 去掉多余空行并重新编号

退出码: 0 正常；1 有时长告警（仍写出结果）；2 用法 / 读写错误
`);
}

function readArg(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  if (i >= 0 && args[i + 1] && !args[i + 1]!.startsWith("-")) return args[i + 1];
  return undefined;
}

function main(argv: string[]): number {
  const args = argv.slice(2);
  if (args.includes("-h") || args.includes("--help") || args.length === 0) {
    printHelp();
    return args.length === 0 ? 2 : 0;
  }

  const file = args.find((a) => !a.startsWith("-") && a !== readArg(args, "-o"));
  // Re-find positional input more carefully
  const outPath = readArg(args, "-o") ?? readArg(args, "--output");
  const positionals = args.filter((a, i) => {
    if (a.startsWith("-")) return false;
    const prev = args[i - 1];
    if (prev === "-o" || prev === "--output" || prev === "--max-chars" || prev === "--min-ms" || prev === "--max-ms")
      return false;
    return true;
  });
  const input = positionals[0] ?? file;
  if (!input) {
    console.error("请提供输入文件。");
    return 2;
  }

  const maxChars = Number(readArg(args, "--max-chars") ?? DEFAULT_OPTIONS.maxChars);
  const minDurationMs = Number(readArg(args, "--min-ms") ?? DEFAULT_OPTIONS.minDurationMs);
  const maxDurationMs = Number(readArg(args, "--max-ms") ?? DEFAULT_OPTIONS.maxDurationMs);
  const flagsOnly = args.includes("--flags-only");

  let text: string;
  try {
    text = readFileSync(resolve(input), "utf8");
  } catch (err) {
    console.error(`无法读取 ${input}: ${(err as Error).message}`);
    return 2;
  }

  const cues = parseSubtitles(text);
  if (!cues.length) {
    console.error("没有解析到任何字幕条。");
    return 2;
  }

  const result = cleanSubtitles(cues, { maxChars, minDurationMs, maxDurationMs });

  if (!flagsOnly) {
    if (outPath) {
      writeFileSync(resolve(outPath), result.srt, "utf8");
      console.error(`已写入 ${outPath}`);
    } else {
      process.stdout.write(result.srt);
    }
  }

  console.error(
    `条数 ${result.stats.cueCount} · 折行 ${result.stats.wrappedLines} · 去掉空行 ${result.stats.blankLinesRemoved}`,
  );
  console.error(formatFlags(result.flags));
  return result.flags.length ? 1 : 0;
}

process.exit(main(process.argv));
