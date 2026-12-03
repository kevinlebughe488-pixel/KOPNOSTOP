import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/slug";

describe("slugify", () => {
  it("supprime accents, ponctuation et majuscules", () => {
    expect(slugify("T-shirt Été Chrome !")).toBe("t-shirt-ete-chrome");
    expect(slugify("  Time Is Money  ")).toBe("time-is-money");
    expect(slugify("Ça & Là — n°2")).toBe("ca-la-n-2");
  });

  it("ne produit jamais de tiret en début/fin ni de tirets doublés", () => {
    expect(slugify("--Hello---World--")).toBe("hello-world");
  });

  it("borne la longueur à 80 caractères", () => {
    expect(slugify("a".repeat(200))).toHaveLength(80);
  });

  it("renvoie une chaîne vide si rien d'exploitable", () => {
    expect(slugify("!!!")).toBe("");
  });
});
