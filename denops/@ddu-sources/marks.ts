import type { GatherArguments } from "jsr:@shougo/ddu-vim@~11.0.0/source";
import { BaseSource } from "jsr:@shougo/ddu-vim@~11.0.0/source";
import type { Item } from "jsr:@shougo/ddu-vim@~11.0.0/types";
import * as fn from "jsr:@denops/std@~7.4.0/function";
import type { ActionData, SourceParams } from "../ddu-source-marks/types.ts";
import { createMarkRepository } from "../ddu-source-marks/markRepository.ts";
import {
  createHighlights,
  formatMark,
} from "../ddu-source-marks/markFormatter.ts";
import { sortByFilepath, sortByMark } from "../ddu-source-marks/markSorter.ts";

export class Source extends BaseSource<SourceParams, ActionData> {
  override kind = "marks";

  override gather(
    args: GatherArguments<SourceParams>,
  ): ReadableStream<Item<ActionData>[]> {
    const { denops, sourceParams } = args;
    const repository = createMarkRepository();

    return new ReadableStream({
      async start(controller) {
        try {
          const cwd = (await fn.getcwd(denops)) as string;
          const bufNr = (await fn.bufnr(denops)) as number;

          const marks: ActionData[] = [];

          if (sourceParams.includeGlobal) {
            const globalMarks = await repository.getGlobalMarks(denops, cwd);
            marks.push(...globalMarks);
          }

          if (sourceParams.includeLocal) {
            const localMarks = await repository.getLocalMarks(denops, bufNr);
            marks.push(...localMarks);
          }

          const sortedMarks = sourceParams.sortOrder === "mark"
            ? sortByMark(marks)
            : sortByFilepath(marks);

          const items: Item<ActionData>[] = sortedMarks.map((mark) => {
            const word = formatMark(mark, cwd);
            const highlights = createHighlights(word);

            return {
              word,
              action: mark,
              highlights,
            };
          });

          controller.enqueue(items);
        } catch (e) {
          console.error("ddu-source-marks:", e);
        } finally {
          controller.close();
        }
      },
    });
  }

  override params(): SourceParams {
    return {
      includeLocal: true,
      includeGlobal: true,
      sortOrder: "filepath",
    };
  }
}
