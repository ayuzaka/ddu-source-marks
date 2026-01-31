import { Kind as FileKind } from "jsr:@shougo/ddu-kind-file@~1.0.0";
import type { ActionArguments } from "jsr:@shougo/ddu-vim@~11.0.0/types";
import { ActionFlags } from "jsr:@shougo/ddu-vim@~11.0.0/types";
import type { ActionData } from "../ddu-source-marks/types.ts";
import { createMarkRepository } from "../ddu-source-marks/markRepository.ts";

export class Kind extends FileKind {
  constructor() {
    super();
    this.actions = {
      ...this.actions,

      delete: async (
        args: ActionArguments<Record<string, unknown>>,
      ): Promise<ActionFlags> => {
        const { denops, items } = args;
        const repository = createMarkRepository();

        for (const item of items) {
          const action = item.action as ActionData;
          if (!action) {
            continue;
          }

          await repository.deleteMark(denops, action.mark);
        }

        return ActionFlags.RefreshItems;
      },
    };
  }
}
