export type Cue = {
  index: number;
  startMs: number;
  endMs: number;
  lines: string[];
};

export type CleanOptions = {
  /** Max characters per visual line. Default 16 (Chinese short-video friendly). */
  maxChars: number;
  /** Flag cues shorter than this duration (ms). Default 800. */
  minDurationMs: number;
  /** Flag cues longer than this duration (ms). Default 7000. */
  maxDurationMs: number;
};

export type DurationFlag = {
  index: number;
  startMs: number;
  endMs: number;
  durationMs: number;
  kind: "too_short" | "too_long";
  text: string;
};

export type CleanResult = {
  cues: Cue[];
  srt: string;
  flags: DurationFlag[];
  stats: {
    cueCount: number;
    wrappedLines: number;
    blankLinesRemoved: number;
  };
};
