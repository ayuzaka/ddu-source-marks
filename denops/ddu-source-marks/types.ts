import type { Denops } from "jsr:@denops/core@~7.0.0";

export type ActionData = {
  mark: string;
  path: string;
  lineNr: number;
  col: number;
  bufNr: number;
  isLocal: boolean;
};

export type SourceParams = {
  includeLocal: boolean;
  includeGlobal: boolean;
  sortOrder: "filepath" | "mark";
};

export type VimMark = {
  mark: string;
  pos: [number, number, number, number]; // [bufnr, lnum, col, off]
  file?: string;
};

export type KindParams = Record<string, never>;

export type MarkRepository = {
  getGlobalMarks(denops: Denops, cwd: string): Promise<ActionData[]>;
  getLocalMarks(denops: Denops, bufNr: number): Promise<ActionData[]>;
  deleteMark(denops: Denops, mark: string): Promise<void>;
};
