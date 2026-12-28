import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { CreateEventDto } from "./create-event.dto";
import { UpdateEventDto } from "./update-event.dto";

describe("CreateEventDto validation", () => {
  const base = { name: "FEUP Week", year: 2025 };

  const errorsFor = async (plain: object) =>
    (await validate(plainToInstance(CreateEventDto, plain))).map(
      (e) => e.property,
    );

  it("accepts an event with location", async () => {
    const errors = await errorsFor({
      ...base,
      location: "FEUP",
    });

    expect(errors).toEqual([]);
  });

  it("accepts an event without location", async () => {
    const errors = await errorsFor(base);

    expect(errors).toEqual([]);
  });

  it.each([[123], [true], [{ room: "B001" }]])(
    "rejects a non-string location (%p)",
    async (value) => {
      const errors = await errorsFor({ ...base, location: value });

      expect(errors).toEqual(["location"]);
    },
  );
});

describe("UpdateEventDto validation", () => {
  it("accepts updating only the location", async () => {
    const dto = plainToInstance(UpdateEventDto, { location: "Auditório B001" });

    expect(await validate(dto)).toEqual([]);
  });

  it("rejects a non-string location", async () => {
    const dto = plainToInstance(UpdateEventDto, { location: 42 });

    const errors = await validate(dto);

    expect(errors.map((e) => e.property)).toEqual(["location"]);
  });

  it("accepts null to clear location", async () => {
    const dto = plainToInstance(UpdateEventDto, { location: null });

    expect(await validate(dto)).toEqual([]);
  });
});
