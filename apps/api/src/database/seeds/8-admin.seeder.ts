import * as bcrypt from "bcrypt";
import { DataSource } from "typeorm";
import { Seeder } from "typeorm-extension";
import { User } from "@/users/entities/user.entity";

export default class AdminSeeder implements Seeder {
  public async run(dataSource: DataSource) {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      throw new Error(
        "ADMIN_EMAIL and ADMIN_PASSWORD must be set to seed the admin user",
      );
    }

    const userRepository = dataSource.getRepository(User);

    const existing = await userRepository.findOneBy({ email });

    if (existing) {
      if (!existing.isAdmin) {
        throw new Error(
          `User ${email} already exists and is not an admin. Use a different ADMIN_EMAIL or re-run the seed.`,
        );
      }
      return;
    }

    const admin = userRepository.create({
      name: "Admin",
      email,
      password: await bcrypt.hash(password, 10),
      isAdmin: true,
    });

    await userRepository.save(admin);
  }
}
