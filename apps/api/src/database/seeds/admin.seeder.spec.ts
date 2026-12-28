import * as bcrypt from "bcrypt";
import { DataSource } from "typeorm";
import { User } from "@/users/entities/user.entity";
import AdminSeeder from "./8-admin.seeder";

jest.mock("bcrypt", () => ({
  hash: jest.fn().mockResolvedValue("hashed-password"),
}));

describe("AdminSeeder", () => {
  let seeder: AdminSeeder;
  let dataSource: DataSource;

  const mockRepository = {
    findOneBy: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const originalEnv = process.env;

  beforeEach(() => {
    seeder = new AdminSeeder();
    dataSource = {
      getRepository: jest.fn().mockReturnValue(mockRepository),
    } as unknown as DataSource;

    process.env = {
      ...originalEnv,
      ADMIN_EMAIL: "admin@example.com",
      ADMIN_PASSWORD: "Admin#123",
    };

    jest.clearAllMocks();
    mockRepository.findOneBy.mockResolvedValue(null);
    mockRepository.create.mockImplementation((data: Partial<User>) => data);
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("should be defined", () => {
    expect(seeder).toBeDefined();
  });

  it("should create the admin user when it does not exist", async () => {
    await seeder.run(dataSource);

    expect(dataSource.getRepository).toHaveBeenCalledWith(User);
    expect(bcrypt.hash).toHaveBeenCalledWith("Admin#123", 10);
    expect(mockRepository.save).toHaveBeenCalledWith({
      name: "Admin",
      email: "admin@example.com",
      password: "hashed-password",
      isAdmin: true,
    });
  });

  it("should not create the admin user when it already exists", async () => {
    mockRepository.findOneBy.mockResolvedValue({ id: "1", isAdmin: true });

    await seeder.run(dataSource);

    expect(mockRepository.findOneBy).toHaveBeenCalledWith({
      email: "admin@example.com",
    });
    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  it("should throw when the email belongs to a non-admin user", async () => {
    mockRepository.findOneBy.mockResolvedValue({ id: "1", isAdmin: false });

    await expect(seeder.run(dataSource)).rejects.toThrow(
      "already exists and is not an admin",
    );
    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  it.each(["ADMIN_EMAIL", "ADMIN_PASSWORD"])(
    "should throw when %s is not set",
    async (variable) => {
      delete process.env[variable];

      await expect(seeder.run(dataSource)).rejects.toThrow(
        "ADMIN_EMAIL and ADMIN_PASSWORD must be set",
      );
      expect(mockRepository.save).not.toHaveBeenCalled();
    },
  );
});
