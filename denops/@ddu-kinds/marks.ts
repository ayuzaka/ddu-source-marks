import { BaseKind } from "jsr:@shougo/ddu-vim@~9.4.0/kind";
import type { ActionArguments, Actions } from "jsr:@shougo/ddu-vim@~9.4.0/types";
import { ActionFlags } from "jsr:@shougo/ddu-vim@~9.4.0/types";
import type { ActionData, KindParams } from "../ddu-source-marks/types.ts";
import { createMarkRepository } from "../ddu-source-marks/markRepository.ts";

export class Kind extends BaseKind<KindParams> {
  override actions: Actions<KindParams> = {
    delete: async (args: ActionArguments<KindParams>) => {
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

  override params(): KindParams {
    return {};
  }
}
