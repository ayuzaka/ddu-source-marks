import type { ActionData } from "./types.ts";

const isLowerCase = (char: string): boolean => {
  return char >= "a" && char <= "z";
};

export const sortByFilepath = (marks: ActionData[]): ActionData[] => {
  return [...marks].sort((a, b) => {
    const pathCompare = a.path.localeCompare(b.path);
    if (pathCompare !== 0) {
      return pathCompare;
    }

    return a.lineNr - b.lineNr;
  });
};

export const sortByMark = (marks: ActionData[]): ActionData[] => {
  return [...marks].sort((a, b) => {
    const aLower = isLowerCase(a.mark);
    const bLower = isLowerCase(b.mark);

    if (aLower && !bLower) {
      return -1;
    }

    if (!aLower && bLower) {
      return 1;
    }

    return a.mark.localeCompare(b.mark);
  });
};
