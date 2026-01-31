import type { ActionData } from "./types.ts";

export type Highlight = {
  name: string;
  hl_group: string;
  col: number;
  width: number;
};

export const getRelativePath = (
  absolutePath: string,
  cwd: string,
): string => {
  if (!absolutePath.startsWith(cwd)) {
    return absolutePath;
  }

  const relative = absolutePath.slice(cwd.length);
  if (relative.startsWith("/")) {
    return relative.slice(1);
  }

  return relative;
};

export const formatMark = (actionData: ActionData, cwd: string): string => {
  const relativePath = getRelativePath(actionData.path, cwd);
  return `${actionData.mark}  ${relativePath}:${actionData.lineNr}`;
};

export const createHighlights = (word: string): Highlight[] => {
  const markWidth = 1;
  const separatorWidth = 2;
  const pathStart = markWidth + separatorWidth + 1;
  const colonIndex = word.lastIndexOf(":");
  const pathWidth = colonIndex - pathStart + 1;

  return [
    { name: "mark", hl_group: "Statement", col: 1, width: markWidth },
    { name: "path", hl_group: "Directory", col: pathStart, width: pathWidth },
  ];
};
