import "reflect-metadata";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { CreateProductDto } from "./create-product.dto";
import { ProductLinkTag } from "./product-link.dto";

describe("CreateProductDto", () => {
  const required = {
    title: "TimeTable Selector",
    slug: "timetable-selector",
    description: "A platform to plan semester timetables",
  };

  const errorProperties = async (plain: object) => {
    const dto = plainToInstance(CreateProductDto, plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property);
  };

  describe("Required fields", () => {
    it("accepts only title, slug and description", async () => {
      expect(await errorProperties(required)).toEqual([]);
    });

    it.each(["title", "slug", "description"])(
      "rejects a missing %s",
      async (field) => {
        const { [field as keyof typeof required]: _omitted, ...rest } =
          required;

        expect(await errorProperties(rest)).toContain(field);
      },
    );

    it.each(["title", "slug", "description"])(
      "rejects an empty %s",
      async (field) => {
        expect(await errorProperties({ ...required, [field]: "" })).toContain(
          field,
        );
      },
    );
  });

  describe("slug", () => {
    it.each(["uni", "timetable-selector", "project-2"])(
      "accepts %s",
      async (slug) => {
        expect(await errorProperties({ ...required, slug })).toEqual([]);
      },
    );

    it.each([
      "TimeTable-Selector",
      "timetable selector",
      "timetable_selector",
      "timetable--selector",
      "-timetable",
      "timetable-",
      "seleção",
      "projects/uni",
    ])("rejects %s", async (slug) => {
      expect(await errorProperties({ ...required, slug })).toContain("slug");
    });
  });

  describe("links", () => {
    const validItem = {
      label: "React",
      url: "https://react.dev",
      tag: ProductLinkTag.TECHNOLOGY,
    };

    it("accepts an empty list", async () => {
      expect(await errorProperties({ ...required, links: [] })).toEqual([]);
    });

    it("accepts a valid item", async () => {
      expect(
        await errorProperties({ ...required, links: [validItem] }),
      ).toEqual([]);
    });

    it.each(Object.values(ProductLinkTag))(
      "accepts an item tagged %s",
      async (tag) => {
        expect(
          await errorProperties({
            ...required,
            links: [{ ...validItem, tag }],
          }),
        ).toEqual([]);
      },
    );

    it.each([
      ["a malformed url", { ...validItem, url: "not a url" }],
      ["a javascript: url", { ...validItem, url: "javascript:alert(1)" }],
      ["a url without a protocol", { ...validItem, url: "react.dev" }],
      ["an ftp url", { ...validItem, url: "ftp://react.dev" }],
      [
        "a missing url",
        { label: validItem.label, tag: ProductLinkTag.TECHNOLOGY },
      ],
      [
        "a missing label",
        { url: validItem.url, tag: ProductLinkTag.TECHNOLOGY },
      ],
      ["an empty label", { ...validItem, label: "" }],
      ["a missing tag", { label: validItem.label, url: validItem.url }],
      ["an unknown tag", { ...validItem, tag: "Banana" }],
    ])("rejects an item with %s", async (_case, item) => {
      expect(await errorProperties({ ...required, links: [item] })).toContain(
        "links",
      );
    });

    it("rejects a string instead of a list", async () => {
      expect(
        await errorProperties({ ...required, links: "https://react.dev" }),
      ).toContain("links");
    });
  });

  describe("Other optional fields", () => {
    it("accepts a complete payload", async () => {
      expect(
        await errorProperties({
          ...required,
          slogan: "Planeia o teu semestre perfeito.",
          targetAudience: "Comunidade Académica da Universidade do Porto",
          isArchived: true,
        }),
      ).toEqual([]);
    });

    it("rejects a non-boolean isArchived", async () => {
      expect(
        await errorProperties({ ...required, isArchived: "yes" }),
      ).toContain("isArchived");
    });

    it("rejects a null isArchived", async () => {
      expect(
        await errorProperties({ ...required, isArchived: null }),
      ).toContain("isArchived");
    });
  });
});
