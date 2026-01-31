import type { Denops } from "jsr:@denops/core@~7.0.0";
import * as fn from "jsr:@denops/std@~7.4.0/function";
import type { ActionData, MarkRepository, VimMark } from "./types.ts";

const expandTildePath = (path: string, home: string): string => {
  if (path === "~") {
    return home;
  }
  if (path.startsWith("~/")) {
    return home + path.slice(1);
  }
  return path;
};

const isValidMarkName = (mark: string): boolean => {
  if (mark.length !== 2 || mark[0] !== "'") {
    return false;
  }
  const char = mark[1];
  return (char >= "a" && char <= "z") || (char >= "A" && char <= "Z");
};

const convertVimMarkToActionData = (
  vimMark: VimMark,
  isLocal: boolean,
  localBuffer?: { path: string; bufNr: number },
): ActionData => {
  const [posBufNr, lineNr, col] = vimMark.pos;
  const markName = vimMark.mark.slice(1);
  const path = isLocal ? localBuffer?.path ?? "" : vimMark.file ?? "";
  const bufNr = isLocal ? localBuffer?.bufNr : posBufNr > 0 ? posBufNr : undefined;

  const data: ActionData = {
    mark: markName,
    path,
    lineNr,
    col,
    isLocal,
  };
  if (bufNr !== undefined) {
    data.bufNr = bufNr;
  }
  return data;
};

const filterValidMarks = (
  marks: VimMark[],
  existingFiles?: Set<string>,
): VimMark[] => {
  return marks.filter((mark) => {
    if (!isValidMarkName(mark.mark)) {
      return false;
    }

    const lineNr = mark.pos[1];
    if (lineNr === 0) {
      return false;
    }

    if (mark.file && existingFiles && !existingFiles.has(mark.file)) {
      return false;
    }

    return true;
  });
};

const fileExists = async (denops: Denops, path: string): Promise<boolean> => {
  const result = await fn.filereadable(denops, path);
  return result === 1;
};

export const createMarkRepository = (): MarkRepository => ({
  async getGlobalMarks(denops: Denops, cwd: string): Promise<ActionData[]> {
    const rawMarks = (await fn.getmarklist(denops)) as VimMark[];
    const home = (await fn.expand(denops, "~")) as string;

    const marks = rawMarks.map((mark) => ({
      ...mark,
      file: mark.file ? expandTildePath(mark.file, home) : mark.file,
    }));

    const existingFiles = new Set<string>();
    for (const mark of marks) {
      if (mark.file && (await fileExists(denops, mark.file))) {
        existingFiles.add(mark.file);
      }
    }

    const validMarks = filterValidMarks(marks, existingFiles)
      .filter((mark) => mark.file?.startsWith(cwd + "/") ?? false);

    return validMarks.map((mark) => convertVimMarkToActionData(mark, false));
  },

  async getLocalMarks(denops: Denops, bufNr: number): Promise<ActionData[]> {
    const marks = (await fn.getmarklist(denops, bufNr)) as VimMark[];
    const bufferPath = (await fn.bufname(denops, bufNr)) as string;
    const fullPath = (await fn.fnamemodify(
      denops,
      bufferPath,
      ":p",
    )) as string;

    const validMarks = filterValidMarks(marks);

    return validMarks.map((mark) =>
      convertVimMarkToActionData(mark, true, { path: fullPath, bufNr })
    );
  },

  async deleteMark(denops: Denops, mark: string): Promise<void> {
    await denops.cmd(`delmarks ${mark}`);
  },
});
