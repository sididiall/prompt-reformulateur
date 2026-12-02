import { describe, expect, test } from "bun:test";
import { composer as composerDepuisAssemble } from "../src/assemble";

describe("assemble", () => {
  test("expose composer", () => {
    expect(typeof composerDepuisAssemble).toBe("function");
  });
});
