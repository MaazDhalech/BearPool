import { initialsAvatarUrl, randomAvatarColor } from "../avatar";

describe("initialsAvatarUrl", () => {
  const params = (url: string) => new URL(url).searchParams;

  it("uses uppercase first+last initials", () => {
    expect(params(initialsAvatarUrl("oski", "bear", "3498DB")).get("name")).toBe("OB");
  });

  it("trims whitespace before taking initials", () => {
    expect(params(initialsAvatarUrl("  ada ", " lovelace", "3498DB")).get("name")).toBe("AL");
  });

  it("falls back to 'U' when no name is given", () => {
    expect(params(initialsAvatarUrl(undefined, "", "3498DB")).get("name")).toBe("U");
  });

  it("uses the given background color and requests a PNG", () => {
    const p = params(initialsAvatarUrl("a", "b", "E74C3C"));
    expect(p.get("background")).toBe("E74C3C");
    expect(p.get("format")).toBe("png");
  });
});

describe("randomAvatarColor", () => {
  it("returns a 6-digit hex color without '#'", () => {
    for (let i = 0; i < 50; i++) expect(randomAvatarColor()).toMatch(/^[0-9A-F]{6}$/);
  });
});
