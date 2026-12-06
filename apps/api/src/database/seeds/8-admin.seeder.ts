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

    if (await userRepository.findOneBy({ email })) {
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
