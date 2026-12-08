import { describe, expect, it } from "vitest";
import { kannadaOnly } from "./path";

describe("kannadaOnly", () => {
  it("keeps Kannada, drops Telugu, Latin and empty", () => {
    expect(kannadaOnly(" ನೀವು ಚೆನ್ನಾಗಿ ಮಾಡುತ್ತಿದ್ದೀರಿ. ")).toBe("ನೀವು ಚೆನ್ನಾಗಿ ಮಾಡುತ್ತಿದ್ದೀರಿ.");
    expect(kannadaOnly("మీరు సులభమైన వాక్యాలను")).toBeUndefined();
    expect(kannadaOnly("Well done")).toBeUndefined();
    expect(kannadaOnly("")).toBeUndefined();
  });
});
