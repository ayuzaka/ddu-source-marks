import { assertEquals } from "jsr:@std/assert@1";
import { createMarkRepository } from "./markRepository.ts";
import type { Denops } from "jsr:@denops/core@~7.0.0";
import type { VimMark } from "./types.ts";

type MockConfig = {
  globalMarks?: VimMark[];
  localMarks?: VimMark[];
  home?: string;
  bufName?: string;
  fullPath?: string;
  readableFiles?: Set<string>;
  executedCommands?: string[];
};

const createMockDenops = (config: MockConfig = {}): Denops => {
  const {
    globalMarks = [],
    localMarks = [],
    home = "/home/user",
    bufName = "file.ts",
    fullPath = "/current/file.ts",
    readableFiles = new Set<string>(),
    executedCommands = [],
  } = config;

  const dispatcher = {};

  return {
    name: "test",
    meta: {
      host: "nvim" as const,
      mode: "release" as const,
      version: "0.10.0",
      platform: "linux",
    },
    context: {},
    dispatcher,
    call: (fn: string, ...args: unknown[]): Promise<unknown> => {
      if (fn === "getmarklist" && args[0] == null) {
        return Promise.resolve(globalMarks);
      }
      if (fn === "getmarklist" && args[0] != null) {
        return Promise.resolve(localMarks);
      }
      if (fn === "expand" && args[0] === "~") {
        return Promise.resolve(home);
      }
      if (fn === "filereadable") {
        return Promise.resolve(readableFiles.has(args[0] as string) ? 1 : 0);
      }
      if (fn === "bufname") {
        return Promise.resolve(bufName);
      }
      if (fn === "fnamemodify") {
        return Promise.resolve(fullPath);
      }
      return Promise.resolve(null);
    },
    batch: (..._args: unknown[]): Promise<unknown[]> => Promise.resolve([]),
    cmd: (cmd: string): Promise<void> => {
      executedCommands.push(cmd);
      return Promise.resolve();
    },
    eval: (_expr: string): Promise<unknown> => Promise.resolve(null),
    dispatch: (
      _name: string,
      _fn: string,
      ..._args: unknown[]
    ): Promise<unknown> => Promise.resolve(null),
    redraw: () => Promise.resolve(),
  } satisfies Denops;
};

Deno.test("getGlobalMarks", async (t) => {
  await t.step("should return valid global marks", async () => {
    // Arrange
    const denops = createMockDenops({
      globalMarks: [
        { mark: "'A", pos: [0, 10, 5, 0], file: "~/project/file.ts" },
        { mark: "'B", pos: [0, 20, 1, 0], file: "~/project/main.ts" },
      ],
      home: "/home/user",
      readableFiles: new Set([
        "/home/user/project/file.ts",
        "/home/user/project/main.ts",
      ]),
    });
    const repo = createMarkRepository();

    // Act
    const result = await repo.getGlobalMarks(denops, "/home/user/project");

    // Assert
    assertEquals(result.length, 2);
    assertEquals(result[0].mark, "A");
    assertEquals(result[0].path, "/home/user/project/file.ts");
    assertEquals(result[0].lineNr, 10);
    assertEquals(result[0].col, 5);
    assertEquals(result[0].isLocal, false);
    assertEquals(result[1].mark, "B");
  });

  await t.step("should expand tilde in file paths", async () => {
    // Arrange
    const denops = createMockDenops({
      globalMarks: [
        { mark: "'A", pos: [0, 10, 1, 0], file: "~/project/file.ts" },
      ],
      home: "/home/user",
      readableFiles: new Set(["/home/user/project/file.ts"]),
    });
    const repo = createMarkRepository();

    // Act
    const result = await repo.getGlobalMarks(denops, "/home/user/project");

    // Assert
    assertEquals(result.length, 1);
    assertEquals(result[0].path, "/home/user/project/file.ts");
  });

  await t.step("should filter out special marks", async () => {
    // Arrange
    const denops = createMockDenops({
      globalMarks: [
        { mark: "'A", pos: [0, 10, 1, 0], file: "/path/file.ts" },
        { mark: "'<", pos: [0, 5, 1, 0], file: "/path/file.ts" },
        { mark: "'>", pos: [0, 15, 1, 0], file: "/path/file.ts" },
        { mark: "'0", pos: [0, 20, 1, 0], file: "/path/file.ts" },
      ],
      readableFiles: new Set(["/path/file.ts"]),
    });
    const repo = createMarkRepository();

    // Act
    const result = await repo.getGlobalMarks(denops, "/path");

    // Assert
    assertEquals(result.length, 1);
    assertEquals(result[0].mark, "A");
  });

  await t.step("should filter out marks with line number 0", async () => {
    // Arrange
    const denops = createMockDenops({
      globalMarks: [
        { mark: "'A", pos: [0, 10, 1, 0], file: "/path/file.ts" },
        { mark: "'B", pos: [0, 0, 1, 0], file: "/path/file.ts" },
      ],
      readableFiles: new Set(["/path/file.ts"]),
    });
    const repo = createMarkRepository();

    // Act
    const result = await repo.getGlobalMarks(denops, "/path");

    // Assert
    assertEquals(result.length, 1);
    assertEquals(result[0].mark, "A");
  });

  await t.step(
    "should filter out marks pointing to non-existent files",
    async () => {
      // Arrange
      const denops = createMockDenops({
        globalMarks: [
          { mark: "'A", pos: [0, 10, 1, 0], file: "/existing/file.ts" },
          {
            mark: "'B",
            pos: [0, 20, 1, 0],
            file: "/non/existent/file.ts",
          },
        ],
        readableFiles: new Set(["/existing/file.ts"]),
      });
      const repo = createMarkRepository();

      // Act
      const result = await repo.getGlobalMarks(denops, "/existing");

      // Assert
      assertEquals(result.length, 1);
      assertEquals(result[0].mark, "A");
    },
  );

  await t.step(
    "should only return marks under cwd",
    async () => {
      // Arrange
      const denops = createMockDenops({
        globalMarks: [
          { mark: "'A", pos: [0, 10, 1, 0], file: "/project/src/file.ts" },
          { mark: "'B", pos: [0, 20, 1, 0], file: "/other/file.ts" },
          { mark: "'C", pos: [0, 30, 1, 0], file: "/project/main.ts" },
        ],
        readableFiles: new Set([
          "/project/src/file.ts",
          "/other/file.ts",
          "/project/main.ts",
        ]),
      });
      const repo = createMarkRepository();

      // Act
      const result = await repo.getGlobalMarks(denops, "/project");

      // Assert
      assertEquals(result.length, 2);
      assertEquals(result[0].mark, "A");
      assertEquals(result[0].path, "/project/src/file.ts");
      assertEquals(result[1].mark, "C");
      assertEquals(result[1].path, "/project/main.ts");
    },
  );
  await t.step(
    "should not include bufNr when pos[0] is 0",
    async () => {
      // Arrange
      const denops = createMockDenops({
        globalMarks: [
          { mark: "'A", pos: [0, 10, 5, 0], file: "/project/file.ts" },
        ],
        readableFiles: new Set(["/project/file.ts"]),
      });
      const repo = createMarkRepository();

      // Act
      const result = await repo.getGlobalMarks(denops, "/project");

      // Assert
      assertEquals(result.length, 1);
      assertEquals("bufNr" in result[0], false);
    },
  );

  await t.step(
    "should include bufNr when pos[0] is positive",
    async () => {
      // Arrange
      const denops = createMockDenops({
        globalMarks: [
          { mark: "'A", pos: [3, 10, 5, 0], file: "/project/file.ts" },
        ],
        readableFiles: new Set(["/project/file.ts"]),
      });
      const repo = createMarkRepository();

      // Act
      const result = await repo.getGlobalMarks(denops, "/project");

      // Assert
      assertEquals(result.length, 1);
      assertEquals(result[0].bufNr, 3);
    },
  );
});

Deno.test("getLocalMarks", async (t) => {
  await t.step("should return valid local marks", async () => {
    // Arrange
    const denops = createMockDenops({
      localMarks: [
        { mark: "'a", pos: [1, 20, 3, 0] },
        { mark: "'b", pos: [1, 5, 1, 0] },
      ],
      fullPath: "/current/file.ts",
    });
    const repo = createMarkRepository();

    // Act
    const result = await repo.getLocalMarks(denops, 1);

    // Assert
    assertEquals(result.length, 2);
    assertEquals(result[0].mark, "a");
    assertEquals(result[0].path, "/current/file.ts");
    assertEquals(result[0].lineNr, 20);
    assertEquals(result[0].col, 3);
    assertEquals(result[0].isLocal, true);
    assertEquals(result[1].mark, "b");
  });

  await t.step("should filter out special marks", async () => {
    // Arrange
    const denops = createMockDenops({
      localMarks: [
        { mark: "'a", pos: [1, 10, 1, 0] },
        { mark: "'<", pos: [1, 5, 1, 0] },
        { mark: "']", pos: [1, 15, 1, 0] },
      ],
    });
    const repo = createMarkRepository();

    // Act
    const result = await repo.getLocalMarks(denops, 1);

    // Assert
    assertEquals(result.length, 1);
    assertEquals(result[0].mark, "a");
  });

  await t.step("should filter out marks with line number 0", async () => {
    // Arrange
    const denops = createMockDenops({
      localMarks: [
        { mark: "'a", pos: [1, 10, 1, 0] },
        { mark: "'b", pos: [1, 0, 1, 0] },
      ],
    });
    const repo = createMarkRepository();

    // Act
    const result = await repo.getLocalMarks(denops, 1);

    // Assert
    assertEquals(result.length, 1);
    assertEquals(result[0].mark, "a");
  });

  await t.step(
    "should set bufNr from the argument, not from pos[0]",
    async () => {
      // Arrange
      const denops = createMockDenops({
        localMarks: [
          { mark: "'a", pos: [0, 10, 1, 0] },
        ],
        fullPath: "/current/file.ts",
      });
      const repo = createMarkRepository();

      // Act
      const result = await repo.getLocalMarks(denops, 5);

      // Assert
      assertEquals(result.length, 1);
      assertEquals(result[0].bufNr, 5);
    },
  );
});

Deno.test("deleteMark", async (t) => {
  await t.step("should execute delmarks command", async () => {
    // Arrange
    const executedCommands: string[] = [];
    const denops = createMockDenops({ executedCommands });
    const repo = createMarkRepository();

    // Act
    await repo.deleteMark(denops, "a");

    // Assert
    assertEquals(executedCommands, ["delmarks a"]);
  });
});
