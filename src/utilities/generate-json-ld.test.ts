import { describe, expect, it } from "vitest";
import {
  generatePersonSchema,
  generateProfilePageSchema,
  getSiteEntitySchemas,
} from "./generate-json-ld";
import {
  getKnownLyovsonContactEmail,
  getLyovsonContactEmail,
  PUBLIC_CONTACT_EMAIL,
} from "./site-config";

describe("contact email configuration", () => {
  it("resolves per-person public emails and falls back to hello@", () => {
    expect(getLyovsonContactEmail("rafa")).toBe("rafa@lyovson.com");
    expect(getLyovsonContactEmail("jess")).toBe("jess@lyovson.com");
    expect(getLyovsonContactEmail("RAFA")).toBe("rafa@lyovson.com");
    expect(getLyovsonContactEmail("guest")).toBe(PUBLIC_CONTACT_EMAIL);
    expect(getLyovsonContactEmail(undefined)).toBe(PUBLIC_CONTACT_EMAIL);
    expect(getKnownLyovsonContactEmail("guest")).toBeUndefined();
  });
});

describe("structured data emails", () => {
  it("includes hello@ on Organization and per-person emails on members and authors", () => {
    const [website, organization] = getSiteEntitySchemas();

    expect(organization.email).toBe("hello@lyovson.com");
    expect(organization.member?.map((member) => member.email)).toEqual([
      "rafa@lyovson.com",
      "jess@lyovson.com",
    ]);
    expect(
      Array.isArray(website.author)
        ? website.author.map((author) => author.email)
        : []
    ).toEqual(["rafa@lyovson.com", "jess@lyovson.com"]);
  });

  it("sets per-person email on Person and ProfilePage schemas", () => {
    const rafa = generatePersonSchema({
      name: "Rafa Lyóvson",
      username: "rafa",
    });
    const jess = generatePersonSchema({
      name: "Jess Lyóvson",
      username: "jess",
    });
    const guest = generatePersonSchema({
      name: "Guest Author",
      username: "guest",
    });

    expect(rafa.email).toBe("rafa@lyovson.com");
    expect(jess.email).toBe("jess@lyovson.com");
    expect(guest.email).toBeUndefined();

    const profilePage = generateProfilePageSchema({
      person: rafa,
      url: "https://www.lyovson.com/rafa/bio",
    });
    expect(profilePage.mainEntity.email).toBe("rafa@lyovson.com");
  });
});
