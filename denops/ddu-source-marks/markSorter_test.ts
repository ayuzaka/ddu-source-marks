import { assertEquals } from "jsr:@std/assert@1";
import { sortByFilepath, sortByMark } from "./markSorter.ts";
import type { ActionData } from "./types.ts";

const createMark = (
  mark: string,
  path: string,
  lineNr: number,
): ActionData => ({
  mark,
  path,
  lineNr,
  col: 1,
  bufNr: 1,
  isLocal: mark >= "a" && mark <= "z",
});

Deno.test("sortByFilepath", async (t) => {
  await t.step("should sort by filepath first, then line number", () => {
    // Arrange
    const marks: ActionData[] = [
      createMark("a", "/path/b.ts", 10),
      createMark("b", "/path/a.ts", 20),
      createMark("c", "/path/a.ts", 5),
    ];

    // Act
    const result = sortByFilepath(marks);

    // Assert
    assertEquals(result[0].path, "/path/a.ts");
    assertEquals(result[0].lineNr, 5);

    assertEquals(result[1].path, "/path/a.ts");
    assertEquals(result[1].lineNr, 20);

    assertEquals(result[2].path, "/path/b.ts");
  });
});

Deno.test("sortByMark", async (t) => {
  await t.step("should sort lowercase a-z first, then uppercase A-Z", () => {
    // Arrange
    const marks: ActionData[] = [
      createMark("A", "/path/file.ts", 10),
      createMark("z", "/path/file.ts", 20),
      createMark("a", "/path/file.ts", 30),
      createMark("Z", "/path/file.ts", 40),
    ];

    // Act
    const result = sortByMark(marks);

    // Assert
    assertEquals(result[0].mark, "a");
    assertEquals(result[1].mark, "z");
    assertEquals(result[2].mark, "A");
    assertEquals(result[3].mark, "Z");
  });

  await t.step("should sort within same case alphabetically", () => {
    // Arrange
    const marks: ActionData[] = [
      createMark("c", "/path/file.ts", 10),
      createMark("a", "/path/file.ts", 20),
      createMark("b", "/path/file.ts", 30),
    ];

    // Act
    const result = sortByMark(marks);

    // Assert
    assertEquals(result[0].mark, "a");
    assertEquals(result[1].mark, "b");
    assertEquals(result[2].mark, "c");
  });
});
