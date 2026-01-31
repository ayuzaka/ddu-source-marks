import { assertEquals } from "jsr:@std/assert@1";
import {
  createHighlights,
  formatMark,
  getRelativePath,
} from "./markFormatter.ts";
import type { ActionData } from "./types.ts";

Deno.test("getRelativePath", async (t) => {
  await t.step("should return relative path from cwd", () => {
    const result = getRelativePath(
      "/home/user/project/src/file.ts",
      "/home/user/project",
    );
    assertEquals(result, "src/file.ts");
  });

  await t.step("should return filename if in same directory", () => {
    const result = getRelativePath(
      "/home/user/project/file.ts",
      "/home/user/project",
    );
    assertEquals(result, "file.ts");
  });

  await t.step("should return absolute path if not under cwd", () => {
    const result = getRelativePath(
      "/other/path/file.ts",
      "/home/user/project",
    );
    assertEquals(result, "/other/path/file.ts");
  });
});

Deno.test("formatMark", async (t) => {
  await t.step("should format mark with relative path", () => {
    // Arrange
    const actionData: ActionData = {
      mark: "a",
      path: "/home/user/project/src/file.ts",
      lineNr: 42,
      col: 5,
      bufNr: 1,
      isLocal: true,
    };
    const cwd = "/home/user/project";

    // Act
    const result = formatMark(actionData, cwd);

    // Assert
    assertEquals(result, "a  src/file.ts:42");
  });

  await t.step("should format global mark", () => {
    // Arrange
    const actionData: ActionData = {
      mark: "A",
      path: "/home/user/project/main.ts",
      lineNr: 100,
      col: 1,
      bufNr: 0,
      isLocal: false,
    };
    const cwd = "/home/user/project";

    // Act
    const result = formatMark(actionData, cwd);

    // Assert
    assertEquals(result, "A  main.ts:100");
  });
});

Deno.test("createHighlights", async (t) => {
  await t.step("should create highlight for mark name and path", () => {
    // Arrange
    const word = "a  src/file.ts:42";

    // Act
    const result = createHighlights(word);

    // Assert
    assertEquals(result.length, 2);
    assertEquals(result[0], {
      name: "mark",
      hl_group: "Statement",
      col: 1,
      width: 1,
    });
    assertEquals(result[1], {
      name: "path",
      hl_group: "Directory",
      col: 4,
      width: 11,
    });
  });
});
